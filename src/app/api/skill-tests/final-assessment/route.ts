import "server-only";

import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { profileIncompleteResponse } from "@/lib/profile-gate";
import { QuestionBank } from "@/lib/question-bank";
import type { QuestionBankTopicKey } from "@/lib/question-bank";
import { FINAL_ASSESSMENT_QUESTION_COUNT, FINAL_ASSESSMENT_TIME_LIMIT_SEC, MASTERY_THRESHOLD, SKILL_TEST_PACE_SEC } from "@/lib/testConfig";
import { normKey, getActiveRoadmap, getRoadmapById, reconcileRoadmap } from "@/lib/skill-roadmap";

export const runtime = "nodejs";

const MAX_SKILLS_IN_FINAL = 10;

/**
 * POST /api/skill-tests/final-assessment
 *
 * Creates the 50-question final assessment over the skills the user has
 * actually assessed in their active Initial Skill Roadmap (unrelated
 * role-catalog skills are never borrowed to fill a quota). Gated: only
 * available after every item of the roadmap is completed. Questions are
 * distinct
 * (no repeats inside this test, and previously-seen questions from the
 * user's submitted sessions are filtered out where the bank allows).
 */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.ai(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const gate = await profileIncompleteResponse(req, session);
  if (gate) return gate;

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const targetRoleParam = typeof body?.targetRole === "string" ? body.targetRole.trim().slice(0, 120) : null;
  // Optional explicit stage ID: the exam is scoped to ONE stage roadmap when
  // provided (Stage N Finalized 50-Mark Exam lives under its own roadmapId).
  const roadmapIdParam =
    typeof body?.roadmapId === "number" && Number.isInteger(body.roadmapId) && body.roadmapId > 0
      ? body.roadmapId
      : null;

  try {
    await prisma.skillTestSession.updateMany({
      where: {
        userId: session.id,
        status: "in_progress",
        startedAt: { lt: new Date(Date.now() - 4 * 60 * 60 * 1000) },
      },
      data: { status: "expired" },
    });

    // ── Gate: all roadmap items must be completed ────────────────────
    const active =
      roadmapIdParam !== null
        ? await getRoadmapById(roadmapIdParam, session.id)
        : await getActiveRoadmap(session.id, targetRoleParam);
    if (!active) {
      return fail("No active skill roadmap found. Generate your roadmap first.", 409, { needsRoadmap: true });
    }

    // ── Absorbing mastery gate: a verified loop closes itself ──────────
    // Once a comprehensive final cleared the mastery threshold for THIS
    // target role, the loop is complete and verified - no second final
    // session may run. A failed retake would otherwise reclassify the
    // verified report as `not_reached` and regenerate gap modules over an
    // already-completed roadmap. Scoped to the active role: switching the
    // target role starts a fresh loop.
    const isRetake = Boolean(body?.retake || body?.isRetake);
    const verified = await prisma.skillGapAnalysis.findFirst({
      where: { userId: session.id, type: "comprehensive", masteryStatus: "achieved" },
      orderBy: { id: "desc" },
      select: { targetRole: true, version: true, assessmentRef: true },
    });
    if (!isRetake && verified && normKey(verified.targetRole) === normKey(active.roadmap.targetRole)) {
      // Stage-scoped mastery: a verified loop belongs to ONE stage (via the
      // triggering final session's answers.roadmapId). It must not block the
      // Finalized 50-Mark Exam of a NEW stage under the same target role.
      let verifiedStageRoadmapId: number | null = null;
      if (verified.assessmentRef != null) {
        const verifiedSession = await prisma.skillTestSession
          .findUnique({
            where: { id: verified.assessmentRef },
            select: { answers: true },
          })
          .catch(() => null);
        const verifiedAnswers = verifiedSession?.answers as Record<string, unknown> | null;
        const rawStageId =
          verifiedAnswers && verifiedAnswers.roadmapId != null ? Number(verifiedAnswers.roadmapId) : NaN;
        if (Number.isInteger(rawStageId)) verifiedStageRoadmapId = rawStageId;
      }
      if (verifiedStageRoadmapId === null || verifiedStageRoadmapId === active.roadmap.id) {
        return fail(
          `${active.roadmap.targetRole} mastery is already verified (≥${MASTERY_THRESHOLD}% on the ${FINAL_ASSESSMENT_QUESTION_COUNT}-question final assessment). Select a new target role to run a fresh loop.`,
          409,
          { masteryVerified: true, verifiedVersion: verified.version },
        );
      }
    }

    await reconcileRoadmap(active.roadmap.id, session.id).catch(() => null);
    const items = await prisma.roadmapItem.findMany({
      where: { initialRoadmapId: active.roadmap.id },
      select: { id: true, status: true, skillName: true },
      orderBy: { itemOrder: "asc" },
    });
    const remaining = items.filter((i) => i.status !== "completed" && i.status !== "skipped").length;
    if (remaining > 0) {
      return fail(
        `Finish all individual skill tests first: ${remaining} of ${items.length} roadmap items are still open.`,
        409,
        { completedItems: items.length - remaining, totalItems: items.length, remaining },
      );
    }

    // ── Blueprint from the skills the user actually assessed ────────────
    // Questions may only come from the evaluated roadmap skills - drawing
    // unrelated role-catalog skills in purely to fill a quota is prohibited.
    const assessedSkills: string[] = [];
    const seenSkills = new Set<string>();
    for (const item of items) {
      const key = normKey(item.skillName);
      if (!key || seenSkills.has(key)) continue;
      seenSkills.add(key);
      assessedSkills.push(item.skillName);
    }
    const participants = assessedSkills.slice(0, MAX_SKILLS_IN_FINAL);
    if (participants.length === 0) {
      return fail(`No assessed skills found in roadmap "${active.roadmap.title}".`, 404);
    }

    // ── Questions the user has already seen in submitted sessions ────
    const priorSessions = await prisma.skillTestSession.findMany({
      where: { userId: session.id, status: "submitted" },
      select: { questionIds: true },
      take: 60,
      orderBy: { submittedAt: "desc" },
    });
    const previouslySeen = new Set<string>();
    for (const s of priorSessions) for (const qid of s.questionIds) previouslySeen.add(String(qid));

    // ── Pull candidates purely from the persisted banks across skills and
    //    difficulty tiers. AI generation never runs on the user test-taking
    //    path; banks are replenished by the admin generator. If the banks
    //    cannot supply the quota, fail with an insufficient-bank message.
    const tiers = ["Easy", "Medium", "Hard"];
    const wanted = FINAL_ASSESSMENT_QUESTION_COUNT;
    const perTierTarget = Math.ceil(wanted / tiers.length); // ≥17 per tier before dedupe filtering

    const pool: Array<{ id: number; question: string; options: string[]; topic: string | null; difficulty: string; skillName: string }> = [];
    const inTest = new Set<string>();
    const tierInsuf: string[] = [];

    for (const tier of tiers) {
      let collectedForTier = 0;
      for (const skillName of participants) {
        if (collectedForTier >= perTierTarget + 20) break; // generous padding for seen-filtering
        const topicKey: QuestionBankTopicKey = { skillName, topic: skillName, difficulty: tier };
        const qs = await QuestionBank.fetchSkillQuestions(topicKey, wanted, { ui: tier, db: tier });
        for (const q of qs) {
          if (inTest.has(String(q.id))) continue;
          inTest.add(String(q.id));
          if (collectedForTier < perTierTarget * 2) collectedForTier += 1;
          pool.push(q);
        }
      }
      if (collectedForTier < perTierTarget) tierInsuf.push(`${tier} (${collectedForTier}/${perTierTarget})`);
    }

    // Distinct selection: prefer unseen questions, keep the tier balance.
    const fresh = pool.filter((q) => !previouslySeen.has(String(q.id)));
    const seen = pool.filter((q) => previouslySeen.has(String(q.id)));
    const selected: typeof pool = [];
    for (const q of [...fresh, ...seen]) {
      if (selected.length >= wanted) break;
      selected.push(q);
    }

    if (selected.length < wanted) {
      return fail(
        `The skill banks are insufficient for the final assessment: only ${selected.length} of ${wanted} questions are available (${tierInsuf.join(", ")}). Ask an administrator to replenish the bank via the admin question generator.`,
        409,
        { insufficientBank: true, tiers: tierInsuf },
      );
    }

    const now = new Date();
    const deadline = new Date(now.getTime() + FINAL_ASSESSMENT_TIME_LIMIT_SEC * 1000);

    // ── Duplicate prevention: resume the stage's live final exam ────────
    // A concurrent or repeated launch must not create a second Finalized
    // 50-Mark Exam for the same stage - the existing in-progress session is
    // returned as-is (mirrors the sequential skill-test resume behavior).
    const liveFinal = await prisma.skillTestSession.findFirst({
      where: {
        userId: session.id,
        skill: "final-assessment",
        roadmapId: active.roadmap.id,
        status: "in_progress",
      },
      orderBy: { startedAt: "desc" },
    });
    if (liveFinal) {
      const liveIds = liveFinal.questionIds.map((qid) => Number(qid));
      type LiveFinalQuestionRow = {
        id: number;
        question: string;
        options: unknown;
        difficulty: string;
        topic: string | null;
        skillName: string;
      };
      const liveQuestions: LiveFinalQuestionRow[] = await prisma.skillQuestion
        .findMany({ where: { id: { in: liveIds } }, select: { id: true, question: true, options: true, difficulty: true, topic: true, skillName: true } })
        .catch((): LiveFinalQuestionRow[] => []);
      const byIdLive = new Map(liveQuestions.map((q) => [q.id, q]));
      return ok({
        sessionId: liveFinal.id,
        testId: liveFinal.testCode ?? `TST-${String(liveFinal.id).padStart(6, "0")}`,
        attemptNo: liveFinal.attemptNo,
        resumed: true,
        skill: "final-assessment",
        config: {
          skill: "final-assessment",
          role: active.roadmap.targetRole,
          difficulty: "Mixed",
          totalQuestions: liveFinal.totalQuestions,
          finalAssessment: true,
          skillsCovered: participants,
          isFinal: true,
          timeLimitSec: FINAL_ASSESSMENT_TIME_LIMIT_SEC,
          paceSec: SKILL_TEST_PACE_SEC,
        },
        questions: liveIds
          .map((qid, i) => {
            const q = byIdLive.get(qid);
            return q
              ? { id: q.id, index: i, question: q.question, options: q.options, difficulty: q.difficulty, topic: q.topic || q.skillName, skillName: q.skillName }
              : null;
          })
          .filter((q): q is NonNullable<typeof q> => q !== null),
        sequence: {
          total: liveFinal.totalQuestions,
          skillsCovered: participants.length,
          roadmapId: active.roadmap.id,
        },
      });
    }

    const created = await prisma.skillTestSession.create({
      data: {
        userId: session.id,
        skill: "final-assessment",
        role: active.roadmap.targetRole,
        difficulty: "Mixed",
        questionIds: selected.map((q) => BigInt(q.id)),
        totalQuestions: selected.length,
        startedAt: now,
        deadline,
        // Typed stage linkage: the Finalized 50-Mark Exam belongs to its stage.
        roadmapId: active.roadmap.id,
        attemptNo:
          (await prisma.skillTestSession.count({
            where: { userId: session.id, skill: "final-assessment", roadmapId: active.roadmap.id },
          })) + 1,
        answers: {
          finalAssessment: true,
          roadmapId: active.roadmap.id,
          skillsCovered: participants,
          targetRole: active.roadmap.targetRole,
          savedAnswers: [],
        },
      },
    });

    // Immutable human-readable test ID for report tracking.
    const testCode = `TST-${String(created.id).padStart(6, "0")}`;
    await prisma.skillTestSession
      .update({ where: { id: created.id }, data: { testCode } })
      .catch(() => null);

    return ok({
      sessionId: created.id,
      testId: testCode,
      attemptNo: created.attemptNo,
      skill: "final-assessment",
      config: {
        skill: "final-assessment",
        role: active.roadmap.targetRole,
        difficulty: "Mixed",
        totalQuestions: selected.length,
        finalAssessment: true,
        skillsCovered: participants,
        isFinal: true,
        timeLimitSec: FINAL_ASSESSMENT_TIME_LIMIT_SEC,
        paceSec: SKILL_TEST_PACE_SEC,
      },
      questions: selected.map((q, i) => ({
        id: q.id,
        index: i,
        question: q.question,
        options: q.options,
        difficulty: q.difficulty,
        topic: q.topic || q.skillName,
        skillName: q.skillName,
      })),
      sequence: {
        total: selected.length,
        skillsCovered: participants.length,
        roadmapId: active.roadmap.id,
      },
    });
  } catch (e) {
    return prismaError(e);
  }
}

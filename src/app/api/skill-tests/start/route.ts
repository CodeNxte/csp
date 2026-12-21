import { z } from "zod";
import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { profileIncompleteResponse } from "@/lib/profile-gate";
import { QuestionBank } from "@/lib/question-bank";
import type { QuestionBankTopicKey } from "@/lib/question-bank";

export const runtime = "nodejs";

/** POST /api/skill-tests/start - create a session; questions WITHOUT answers.
 *
 * Backward-compatible with legacy clients: an absent body or an empty
 * skill/count default to a mixed 10-question test at "All"; fields that are
 * present are strictly validated (unknown difficulty values and out-of-range
 * counts are rejected instead of silently clamped).
 */
const SESSION_TTL_MS = 3 * 60 * 60 * 1000;
const MAX_QUESTIONS = 100;

const SkillTestStartSchema = z.object({
  skill: z.string().max(120).optional().transform((v) => {
    const t = v?.trim();
    return t ? t : undefined;
  }),
  role: z.string().max(120).optional().transform((v) => {
    const t = v?.trim();
    return t ? t : undefined;
  }),
  difficulty: z.enum(["All", "Easy", "Medium", "Hard", "Pro", "Expert"]).optional(),
  count: z.coerce.number().int().min(3).max(MAX_QUESTIONS).optional(),
  testType: z.string().max(100).optional(),
  isFinal: z.boolean().optional(),
  isCustom: z.boolean().optional(),
  roadmapEvaluation: z.boolean().optional(),
  customSkills: z.array(z.string().max(120)).optional(),
});

export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const gate = await profileIncompleteResponse(req, session);
  if (gate) return gate;

  // A single read of the body; empty/invalid payloads fall back to the legacy
  // default behavior (mixed, 10 questions) instead of 400ing blank posts.
  const rawBody = await req.json().then(
    (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {}),
    () => ({}) as Record<string, unknown>,
  );
  const parsed = SkillTestStartSchema.safeParse(rawBody);
  if (!parsed.success) {
    return fail("Invalid start payload: skill/role must be short strings, difficulty must be All|Easy|Medium|Hard|Pro|Expert and count 3-100.", 400);
  }
  const body = parsed.data;
  const skill = body.skill;
  const role = body.role;
  const difficulty = body.difficulty ?? "All";
  const requested = body.count ?? 10;

  try {
    // ── Duplicate-launch guard ───────────────────────────────────────────
    // An in-progress session for the SAME paper (user+skill+difficulty)
    // started within the last 60s is resumed instead of duplicated, so a
    // double click or retry never creates a second identical test entry.
    // Unlinked tests are outside the stage unique constraint, so this guard
    // is their duplicate-prevention layer.
    const duplicateGuard = await prisma.skillTestSession.findFirst({
      where: {
        userId: session.id,
        skill: skill || "mixed",
        difficulty,
        status: "in_progress",
        startedAt: { gt: new Date(Date.now() - 60 * 1000) },
      },
      orderBy: { startedAt: "desc" },
    });
    if (duplicateGuard && duplicateGuard.totalQuestions > 0) {
      const guardIds = duplicateGuard.questionIds.map((qid) => Number(qid));
      const guardQuestions = await prisma.skillQuestion.findMany({
        where: { id: { in: guardIds } },
        select: { id: true, question: true, options: true, difficulty: true, topic: true, skillName: true },
      });
      const byId = new Map(guardQuestions.map((q) => [q.id, q]));
      const meta = duplicateGuard.answers as Record<string, unknown> | null;
      const testType = typeof meta?.testType === "string" ? meta.testType : undefined;
      return ok({
        sessionId: duplicateGuard.id,
        resumed: true,
        testId: duplicateGuard.testCode ?? `TST-${String(duplicateGuard.id).padStart(6, "0")}`,
        attemptNo: duplicateGuard.attemptNo,
        config: {
          skill: duplicateGuard.skill,
          role: duplicateGuard.role,
          difficulty: duplicateGuard.difficulty,
          totalQuestions: duplicateGuard.totalQuestions,
          timeLimitSec: duplicateGuard.deadline
            ? Math.max(0, Math.round((new Date(duplicateGuard.deadline).getTime() - Date.now()) / 1000))
            : 0,
          deadline: duplicateGuard.deadline ? new Date(duplicateGuard.deadline).toISOString() : null,
          testType: testType ?? "First-Time",
          isFinal: Boolean(meta?.isFinal),
          isCustom: Boolean(meta?.isCustom),
        },
        questions: guardIds
          .map((qid, i) => {
            const q = byId.get(qid);
            return q
              ? { id: q.id, index: i, question: q.question, options: q.options, difficulty: q.difficulty, topic: q.topic || q.skillName, skillName: q.skillName }
              : null;
          })
          .filter((q): q is NonNullable<typeof q> => q !== null),
      });
    }

    // AI question generation never runs on the user test-taking path. Banks
    // are replenished by the admin question generator (Question Gen Center,
    // scheduled jobs); this route serves purely from the persisted bank and
    // fails fast with an insufficient-bank message when it runs short.
    // Pro/Expert map onto the bank's "Hard" tier - count the same way the
    // draw below filters.
    const dbDiff = difficulty === "All" ? "" : (difficulty === "Hard" || difficulty === "Pro" || difficulty === "Expert" ? "Hard" : difficulty);
    const topicKey: QuestionBankTopicKey = {
      skillName: skill || "mixed",
      topic: skill && skill !== "mixed" ? skill : null,
      difficulty: dbDiff || "Medium",
    };
    const countKey: QuestionBankTopicKey = { ...topicKey, difficulty: dbDiff };

    // ── One parallel wave: stale-session expiry, bank size and question draw
    //    are independent round-trips; previously they ran strictly
    //    sequentially (3 remote round-trips of latency before the create).
    const [, totalValid, filtered] = await Promise.all([
      prisma.skillTestSession.updateMany({
        where: {
          userId: session.id,
          status: "in_progress",
          startedAt: { lt: new Date(Date.now() - SESSION_TTL_MS) },
        },
        data: { status: "expired" },
      }),
      QuestionBank.countSkillQuestions(countKey),
      QuestionBank.fetchSkillQuestions(topicKey, requested, {
        ui: difficulty,
        db: dbDiff,
      }),
    ]);

    const bankResult = { totalValid, inserted: 0, source: "database" as const, model: null };

    let questionsToUse = filtered;
    if (questionsToUse.length === 0) {
      // Adaptive fallback: draw questions of any difficulty for this skill
      questionsToUse = await QuestionBank.fetchSkillQuestions(topicKey, requested);
    }

    if (questionsToUse.length === 0) {
      return fail(
        'No questions available for the selected skill/difficulty yet. Try "mixed" or another skill.',
        404,
      );
    }

    // If slightly short of requested, proceed with available questions and schedule replenishment
    if (questionsToUse.length < requested) {
      void QuestionBank.scheduleBankReplenishment(topicKey).catch(() => {});
    }

    const filteredCount = questionsToUse.length;
    const isFinalTest = Boolean(body.isFinal || requested === 50 || body.testType === "50-Mark Final Test");
    const timeLimitSec = isFinalTest ? 1500 : filteredCount * 30;
    const deadline = new Date(Date.now() + timeLimitSec * 1000);
    const resolvedTestType = body.testType || (isFinalTest ? "50-Mark Final Test" : body.isCustom ? "Custom User Skill Test" : "First-Time");

    const created = await prisma.skillTestSession.create({
      data: {
        userId: session.id,
        skill: skill || "mixed",
        role: role || null,
        difficulty: difficulty,
        questionIds: questionsToUse.map((q) => BigInt(q.id)),
        totalQuestions: filteredCount,
        startedAt: new Date(),
        deadline,
        answers: {
          testType: resolvedTestType,
          isFinal: isFinalTest,
          isCustom: Boolean(body.isCustom),
          roadmapEvaluation: Boolean(body.roadmapEvaluation),
          customSkills: body.customSkills ?? [],
          totalMarks: filteredCount,
          savedAnswers: [],
        },
      },
    });

    // Immutable human-readable test ID (TST-000001, ...) for report tracking.
    const testCode = `TST-${String(created.id).padStart(6, "0")}`;
    await prisma.skillTestSession
      .update({ where: { id: created.id }, data: { testCode } })
      .catch(() => null);

    return ok({
      sessionId: created.id,
      testId: testCode,
      attemptNo: created.attemptNo,
      config: {
        skill: created.skill,
        role: created.role,
        difficulty: created.difficulty,
        totalQuestions: filteredCount,
        timeLimitSec,
        deadline: deadline.toISOString(),
        testType: resolvedTestType,
        isFinal: isFinalTest,
        isCustom: Boolean(body.isCustom),
      },
      questions: questionsToUse.map((q, i) => ({
        id: q.id,
        index: i,
        question: q.question,
        options: q.options,
        difficulty: q.difficulty,
        topic: q.topic || q.skillName,
        skillName: q.skillName,
      })),
      questionBank: {
        totalValid: bankResult.totalValid,
        source: bankResult.source,
        inserted: bankResult.inserted,
        model: bankResult.model,
      },
    });
  } catch (e) {
    return prismaError(e);
  }
}

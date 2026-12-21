import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { getSessionUser } from "@/server/auth/auth";
import { prisma } from "@/server/db";
import { rateLimit } from "@/lib/rate-limit";
import { profileIncompleteResponse } from "@/lib/profile-gate";
import { QuestionBank } from "@/lib/question-bank";
import type { QuestionBankTopicKey } from "@/lib/question-bank";
import {
  PRACTICE_QUESTION_ADVANCED_COUNT,
  PRACTICE_QUESTION_FOUNDATIONAL_COUNT,
  PRACTICE_QUESTION_COUNT,
  PRACTICE_QUESTION_INTERMEDIATE_COUNT,
} from "@/lib/testConfig";
import { normKey } from "@/lib/normalization";
import { planTargetRoleCurriculum } from "@/lib/target-role-curriculum";
import { resolveTargetRoleForUser } from "@/lib/target-role-roadmap";
import { getRoleRowByTitle } from "@/lib/roles.server";
import { interleaveByTier } from "@/lib/interleave";
import type { Prisma } from "@prisma/client";

export const runtime = "nodejs";

interface FetchedQuestion {
  id: number;
  question: string;
  options: string[];
  topic: string | null;
  difficulty: string;
  skillName: string;
}

/**
 * POST /api/skill-tests/practice
 *
 * Starts one Main Target Role Roadmap practice test (CORE RULE 2): an
 * untimed 10-question focus paper (4 foundational / 3 intermediate / 3
 * advanced) drawn from the same persisted question banks for exactly one
 * topic of the full target-role curriculum. Sessions carry `mode:
 * "practice"` - their results progress the roadmap topic at the 50%
 * benchmark and are NEVER official Skill Scores (those stay in the Skill
 * Test Area). Practice is read-only against the roadmap content itself.
 */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const gate = await profileIncompleteResponse(req, session);
  if (gate) return gate;

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const topicParam = typeof body?.topic === "string" ? body.topic.trim().slice(0, 120) : "";
  const targetRoleParam = typeof body?.targetRole === "string" ? body.targetRole.trim().slice(0, 120) : undefined;
  if (!topicParam) return fail("A roadmap topic is required to start a practice test.", 400);

  try {
    // Expire forgotten in-progress sessions (3h grace) - same hygiene as the
    // official sequential flow.
    await prisma.skillTestSession.updateMany({
      where: {
        userId: session.id,
        status: "in_progress",
        startedAt: { lt: new Date(Date.now() - 3 * 60 * 60 * 1000) },
      },
      data: { status: "expired" },
    });

    // One in-flight practice at a time: resume the freshest unfinished one.
    const pending = await prisma.skillTestSession.findFirst({
      where: { userId: session.id, mode: "practice", status: "in_progress" },
      orderBy: { startedAt: "desc" },
      select: { id: true, skill: true, role: true },
    });
    if (pending) {
      return ok({
        resumed: true,
        sessionId: pending.id,
        mode: "practice" as const,
        skill: pending.skill,
        role: pending.role,
      });
    }

    // ── Resolve the role and validate the topic against the curriculum ──
    const targetRole = await resolveTargetRoleForUser(session.id, targetRoleParam ?? null);
    if (!targetRole) {
      return fail("Select a target role first. Go to your profile settings to set one.", 400);
    }
    const role = await getRoleRowByTitle(targetRole);
    if (!role) {
      return fail(`Role "${targetRole}" not found in the catalog. Choose a valid IT role.`, 404);
    }
    const curriculum = planTargetRoleCurriculum(role);
    const topicEntry = curriculum.topics.find((t) => t.key === normKey(topicParam));
    if (!topicEntry) {
      return fail(
        `"${topicParam}" is not a topic of the ${role.title} roadmap. Pick a topic from the Target Role curriculum.`,
        400,
      );
    }

    // Exactly 10 questions: 4 foundational (Easy), 3 intermediate (Medium),
    // 3 advanced (Hard) - same persisted-bank discipline as the official
    // tests: AI generation never runs on this path.
    const tiers: Array<{ db: "Easy" | "Medium" | "Hard"; count: number; label: string }> = [
      { db: "Easy", count: PRACTICE_QUESTION_FOUNDATIONAL_COUNT, label: "foundational" },
      { db: "Medium", count: PRACTICE_QUESTION_INTERMEDIATE_COUNT, label: "intermediate" },
      { db: "Hard", count: PRACTICE_QUESTION_ADVANCED_COUNT, label: "advanced" },
    ];

    const perTier: Record<string, number> = { foundational: 0, intermediate: 0, advanced: 0 };
    const tierInsuf: string[] = [];
    const seenIds = new Set<number>();
    const tierGroups: Array<Array<FetchedQuestion>> = [];
    const tiersDraw = await Promise.all(
      tiers.map((tier) => {
        const tierKey: QuestionBankTopicKey = { skillName: topicEntry.topic, topic: topicEntry.topic, difficulty: tier.db };
        return QuestionBank.fetchSkillQuestions(tierKey, tier.count, { ui: tier.db, db: tier.db });
      }),
    );
    tiersDraw.forEach((qs, i) => {
      const tier = tiers[i];
      const group: Array<FetchedQuestion> = [];
      for (const q of qs) {
        if (!seenIds.has(q.id) && perTier[tier.label] < tier.count) {
          seenIds.add(q.id);
          perTier[tier.label] += 1;
          group.push(q);
        }
      }
      if (group.length < tier.count) tierInsuf.push(`${tier.label} (${group.length}/${tier.count})`);
      tierGroups.push(group);
    });

    if (tierInsuf.length) {
      return fail(
        `The practice bank for "${topicEntry.topic}" is insufficient: ${tierInsuf.join(", ")}. Ask an administrator to replenish the bank via the admin question generator.`,
        409,
        { insufficientBank: true, skill: topicEntry.topic, tiers: tierInsuf },
      );
    }

    const merged = interleaveByTier(tierGroups);
    if (merged.length < PRACTICE_QUESTION_COUNT) {
      const missing = PRACTICE_QUESTION_COUNT - merged.length;
      return fail(
        `Only ${merged.length} of ${PRACTICE_QUESTION_COUNT} practice questions (${missing} short) are available for "${topicEntry.topic}" right now. Try again shortly.`,
        409,
        { questionBank: { perTier, insufficient: true } },
      );
    }

    const created = await prisma.skillTestSession.create({
      data: {
        userId: session.id,
        skill: topicEntry.topic,
        role: role.title,
        difficulty: "Practice",
        mode: "practice",
        questionIds: merged.map((q) => BigInt(q.id)),
        totalQuestions: merged.length,
        startedAt: new Date(),
        // Untimed: practice is a benchmark, not a speed test.
        deadline: null,
        answers: {
          practice: true,
          category: topicEntry.category,
          targetRole: role.title,
          savedAnswers: [],
        } as unknown as Prisma.InputJsonValue,
      },
    });

    // Durable test ID for the practice attempt record (report tracking).
    const testCode = `TST-${String(created.id).padStart(6, "0")}`;
    await prisma.skillTestSession
      .update({ where: { id: created.id }, data: { testCode } })
      .catch(() => null);

    return ok({
      sessionId: created.id,
      testId: testCode,
      attemptNo: created.attemptNo,
      mode: "practice" as const,
      skill: topicEntry.topic,
      category: topicEntry.category,
      config: {
        skill: topicEntry.topic,
        role: role.title,
        difficulty: "Practice" as const,
        totalQuestions: merged.length,
        practice: true,
        timeLimitSec: 0,
        paceSec: 0,
      },
      questions: merged.map((q, i) => ({
        id: q.id,
        index: i,
        question: q.question,
        options: q.options,
        difficulty: q.difficulty,
        topic: q.topic || q.skillName,
        skillName: q.skillName,
      })),
      questionBank: {
        source: "database" as const,
        totalValid: Math.min(...tiers.map((t) => perTier[t.label])),
        tiers: tiers.map((t) => ({ tier: t.label, requested: t.count, available: perTier[t.label] })),
      },
      distribution: {
        foundational: perTier.foundational,
        intermediate: perTier.intermediate,
        advanced: perTier.advanced,
      },
    });
  } catch (e) {
    return prismaError(e);
  }
}

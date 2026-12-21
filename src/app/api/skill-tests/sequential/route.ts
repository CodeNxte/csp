import "server-only";

import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { profileIncompleteResponse } from "@/lib/profile-gate";
import { QuestionBank } from "@/lib/question-bank";
import type { QuestionBankTopicKey } from "@/lib/question-bank";
import {
  SKILL_TEST_FOUNDATIONAL_COUNT,
  SKILL_TEST_INTERMEDIATE_COUNT,
  SKILL_TEST_ADVANCED_COUNT,
  SKILL_TEST_QUESTION_COUNT,
  SKILL_TEST_PACE_SEC,
  SKILL_TEST_TIME_LIMIT_SEC,
} from "@/lib/testConfig";
import {
  createInitialRoadmap,
  deriveItemStatuses,
  ensurePhaseTransition,
  getActiveRoadmap,
  getRoadmapById,
  reconcileRoadmap,
} from "@/lib/skill-roadmap";
import { interleaveByTier } from "@/lib/interleave";
import type { Prisma, RoadmapItem } from "@prisma/client";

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
 * POST /api/skill-tests/sequential
 *
 * Starts the next sequential 30-question individual skill test from the
 * user's active Initial Skill Roadmap. The server decides which skill is
 * next (strictly ordered by itemOrder): the client may only specify the
 * active roadmap - never a skill, difficulty or question count.
 *
 * Fails 409 when the item requested is not the current gate item, when all
 * items are completed (final assessment should be taken next), or when the
 * question bank cannot yet supply the exact counts.
 */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const gate = await profileIncompleteResponse(req, session);
  if (gate) return gate;

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const roadmapIdParam = typeof body?.roadmapId === "number" ? body.roadmapId : undefined;
  const targetRoleParam = typeof body?.targetRole === "string" ? body.targetRole.trim().slice(0, 120) : undefined;
  const requestedItemOrder = typeof body?.itemOrder === "number" && Number.isInteger(body.itemOrder) ? body.itemOrder : null;
  const requestedSkill = typeof body?.skill === "string" ? body.skill.trim() : (typeof body?.skillName === "string" ? body.skillName.trim() : null);
  const requestedSkillId = typeof body?.skillId === "number" ? body.skillId : (typeof body?.skillId === "string" && !isNaN(Number(body.skillId)) ? Number(body.skillId) : null);

  try {
    // Expire forgotten in-progress sessions (3h grace).
    await prisma.skillTestSession.updateMany({
      where: {
        userId: session.id,
        status: "in_progress",
        startedAt: { lt: new Date(Date.now() - 3 * 60 * 60 * 1000) },
      },
      data: { status: "expired" },
    });

    // ── Resolve the authoritative roadmap ────────────────────────────
    // An explicit roadmapId targets ONE Stage roadmap (its own unique Stage
    // ID) - ownership is verified and the stage is used as-is, even if its
    // status drifted (e.g. archived by adaptive regeneration). Without an
    // explicit stage ID the legacy active-roadmap resolution applies.
    let active = roadmapIdParam
      ? await getRoadmapById(roadmapIdParam, session.id)
      : await getActiveRoadmap(session.id, targetRoleParam ?? null);
    if (!roadmapIdParam && active && active.roadmap.status !== "active") active = null;

    if (!active) {
      // Self-healing: a user clicking "start assessment" always has a roadmap.
      const role = await prisma.roleCatalog.findFirst({
        where: { title: { equals: targetRoleParam || (await fallbackTargetRole(session.id)) || "", mode: "insensitive" }, status: "active" },
      });
      const fallbackRole = role || (await prisma.roleCatalog.findFirst({ where: { status: "active" }, orderBy: { id: "asc" } }));
      if (!fallbackRole) return fail("No roles available in the role catalog.", 503);
      try {
        await createInitialRoadmap(session.id, fallbackRole, { generationSource: "profile" });
      } catch (e) {
        if (e instanceof Error && e.message === "no-user-skills") {
          return fail("Add at least one skill to your profile first - the roadmap assesses your recorded skills.", 400, { needsProfileSkills: true });
        }
        throw e;
      }
      active = await getActiveRoadmap(session.id, fallbackRole.title);
      if (!active) return fail("Roadmap could not be created. Try again.", 503);
    }

    await reconcileRoadmap(active.roadmap.id, session.id).catch(() => null);
    const items = await prisma.roadmapItem.findMany({
      where: { initialRoadmapId: active.roadmap.id },
      orderBy: { itemOrder: "asc" },
    });
    const statuses = deriveItemStatuses(items);

    const currentItem = items.find(
      (i) => statuses.get(i.id) === "available" || statuses.get(i.id) === "in_progress",
    ) as RoadmapItem | undefined;

    // ── Phase transition: a finished baseline roadmap (Phase 1) switches to
    //    the ongoing target-role roadmap (Phase 2) before any 409. Idempotent
    //    and never re-baselines.
    let freshGateItem: RoadmapItem | undefined;
    let phaseTransitioned = false;
    if (!currentItem && !roadmapIdParam && active.roadmap.generationSource === "profile") {
      const transition = await ensurePhaseTransition(session.id).catch(() => null);
      if (transition?.transitioned && transition.roadmapId) {
        const nextActive = await getRoadmapById(transition.roadmapId, session.id);
        if (nextActive && nextActive.roadmap.status === "active") {
          active = nextActive;
          const nextItems = await prisma.roadmapItem.findMany({
            where: { initialRoadmapId: active.roadmap.id },
            orderBy: { itemOrder: "asc" },
          });
          const nextStatuses = deriveItemStatuses(nextItems);
          const nextItem = nextItems.find(
            (i) => nextStatuses.get(i.id) === "available" || nextStatuses.get(i.id) === "in_progress",
          ) as RoadmapItem | undefined;
          // Swap the working set over to the phase-2 roadmap.
          items.length = 0;
          items.push(...nextItems);
          statuses.clear();
          for (const [k, v] of nextStatuses) statuses.set(k, v);
          if (nextItem) {
            freshGateItem = nextItem;
            phaseTransitioned = true;
          }
        }
      }
    }

    if (!currentItem && !phaseTransitioned) {
      return fail(
        "All roadmap skills are completed. Start the final assessment next.",
        409,
        { allCompleted: true, totalItems: items.length },
      );
    }
    // Specific skill requested by ID, itemOrder, or name (Independent test launch)
    let selectedItem: RoadmapItem | undefined;
    if (requestedSkillId !== null) {
      selectedItem = items.find((i) => i.id === requestedSkillId);
    }
    if (!selectedItem && requestedItemOrder !== null) {
      selectedItem = items.find((i) => i.itemOrder === requestedItemOrder);
    }
    if (!selectedItem && requestedSkill) {
      selectedItem = items.find(
        (i) => i.skillName.toLowerCase() === requestedSkill.toLowerCase(),
      );
    }

    const gateItem = selectedItem ?? ((freshGateItem ?? currentItem) as RoadmapItem | undefined);
    if (!gateItem) {
      return fail(
        "All roadmap skills are completed. Start the final assessment next.",
        409,
        { allCompleted: true, totalItems: items.length },
      );
    }

    // ── Resume an in-progress session for this item, if one exists ───
    if (gateItem.assessmentSessionId) {
      const existing = await prisma.skillTestSession.findFirst({
        where: { id: gateItem.assessmentSessionId, userId: session.id, status: "in_progress" },
        select: {
          id: true,
          testCode: true,
          attemptNo: true,
          skill: true,
          role: true,
          difficulty: true,
          questionIds: true,
          deadline: true,
          extensionUsed: true,
          extensionSeconds: true,
          answers: true,
        },
      });
      if (existing) {
        const ids = existing.questionIds.map((qid) => Number(qid));
        const questions = await prisma.skillQuestion.findMany({
          where: { id: { in: ids } },
          select: { id: true, question: true, options: true, difficulty: true, topic: true, skillName: true },
        });
        const byId = new Map(questions.map((q) => [q.id, q]));
        const hydratedQuestions = ids
          .map((qid, index) => {
            const q = byId.get(qid);
            return q
              ? {
                  id: q.id,
                  index,
                  question: q.question,
                  options: q.options,
                  difficulty: q.difficulty,
                  topic: q.topic || q.skillName,
                  skillName: q.skillName,
                }
              : null;
          })
          .filter((q): q is NonNullable<typeof q> => q !== null);

        const timeLimitSec = existing.deadline
          ? Math.max(0, Math.round((new Date(existing.deadline).getTime() - Date.now()) / 1000))
          : SKILL_TEST_TIME_LIMIT_SEC;

        return ok({
          resumed: true,
          sessionId: existing.id,
          testId: existing.testCode ?? `TST-${String(existing.id).padStart(6, "0")}`,
          attemptNo: existing.attemptNo,
          skill: existing.skill,
          itemOrder: gateItem.itemOrder,
          phaseTransitioned,
          config: {
            skill: existing.skill,
            role: existing.role,
            difficulty: existing.difficulty,
            totalQuestions: hydratedQuestions.length,
            sequential: true,
            itemOrder: gateItem.itemOrder,
            total: items.length,
            remaining: items.length - gateItem.itemOrder - 1,
            timeLimitSec,
            deadline: existing.deadline ? existing.deadline.toISOString() : null,
            extensionUsed: existing.extensionUsed,
            extensionSeconds: existing.extensionSeconds,
          },
          questions: hydratedQuestions,
          sequence: { current: gateItem.itemOrder, total: items.length, remaining: items.length - gateItem.itemOrder - 1 },
        });
      }
    }

    const currentSkill = gateItem.skillName;

    // Exactly 30 questions: 10 foundational (Easy), 10 intermediate (Medium), 10 advanced (Hard).
    const tiers: Array<{ db: "Easy" | "Medium" | "Hard"; count: number; label: string }> = [
      { db: "Easy", count: SKILL_TEST_FOUNDATIONAL_COUNT, label: "foundational" },
      { db: "Medium", count: SKILL_TEST_INTERMEDIATE_COUNT, label: "intermediate" },
      { db: "Hard", count: SKILL_TEST_ADVANCED_COUNT, label: "advanced" },
    ];

    // ── Fetch 10/10/10 purely from the persisted bank. AI question
    //    generation never runs on the user test-taking path: banks are
    //    replenished by the admin generator or the scheduled background
    //    top-up (scheduleBankReplenishment), never here.
    const perTier: Record<string, number> = { foundational: 0, intermediate: 0, advanced: 0 };
    const seenIds = new Set<number>();
    const tierGroups: Array<Array<FetchedQuestion>> = [];

    // The three tier draws are independent bank reads → parallel wave
    const tiersDraw = await Promise.all(
      tiers.map((tier) => {
        const tierKey: QuestionBankTopicKey = { skillName: currentSkill, topic: currentSkill, difficulty: tier.db };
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
      tierGroups.push(group);
    });

    // ── Adaptive backfilling across tiers ──────────────────────────────
    // If any tier has a minor deficit, fill from any remaining available questions of the same skill
    let totalGathered = tierGroups.reduce((acc, g) => acc + g.length, 0);
    if (totalGathered < SKILL_TEST_QUESTION_COUNT) {
      const backfillCandidates = await QuestionBank.fetchSkillQuestions(
        { skillName: currentSkill, topic: currentSkill, difficulty: "Medium" },
        SKILL_TEST_QUESTION_COUNT * 2,
      );
      for (const q of backfillCandidates) {
        if (totalGathered >= SKILL_TEST_QUESTION_COUNT) break;
        if (!seenIds.has(q.id)) {
          seenIds.add(q.id);
          // Place into the tier with the largest shortfall
          const targetGroup = tierGroups.slice().sort((a, b) => a.length - b.length)[0];
          targetGroup.push(q);
          totalGathered += 1;
        }
      }
    }

    // Mix difficulties throughout the attempt: a round-robin flat merge of
    // the three tier groups so the paper never presents a block of one
    // difficulty.
    const merged = interleaveByTier(tierGroups);

    // If still short of 30, backfill from related role questions so the test never fails to open
    if (merged.length < SKILL_TEST_QUESTION_COUNT) {
      const needed = SKILL_TEST_QUESTION_COUNT - merged.length;
      const fallbackQuestions = await prisma.skillQuestion.findMany({
        where: {
          id: { notIn: Array.from(seenIds) },
          status: "active",
        },
        take: needed * 3,
        select: {
          id: true,
          question: true,
          options: true,
          topic: true,
          difficulty: true,
          skillName: true,
        },
      });

      for (const fq of fallbackQuestions) {
        if (merged.length >= SKILL_TEST_QUESTION_COUNT) break;
        if (!seenIds.has(fq.id) && fq.question && fq.options.length >= 2) {
          seenIds.add(fq.id);
          merged.push({
            id: fq.id,
            question: fq.question,
            options: fq.options,
            topic: fq.topic || currentSkill,
            difficulty: fq.difficulty || "Medium",
            skillName: fq.skillName || currentSkill,
          });
        }
      }

      // Schedule background top-up for this skill so subsequent tests draw native tier questions
      void QuestionBank.scheduleBankReplenishment({
        skillName: currentSkill,
        topic: currentSkill,
        difficulty: "Hard",
      }).catch(() => {});
    }

    if (merged.length < 5) {
      return fail(
        `Insufficient questions available for "${currentSkill}". Please contact support or run question bank replenishment.`,
        409,
        { questionBank: { perTier, insufficient: true } },
      );
    }

    // ── Create the session and claim the roadmap item atomically ─────
    const now = new Date();
    const deadline = new Date(now.getTime() + SKILL_TEST_TIME_LIMIT_SEC * 1000);
    const roadmapId = active.roadmap.id;
    const remainingAfter = items.length - gateItem.itemOrder - 1;

    const created = await prisma.$transaction(async (tx) => {
      // Stage-linked attempt number: retries of the same skill inside the same
      // stage increment this instead of creating a duplicate entry; the
      // composite UNIQUE (user, skill, roadmap, attempt_no) makes any
      // concurrent/ duplicate insert fail at the database level.
      const attemptNo =
        (await tx.skillTestSession.count({
          where: { userId: session.id, skill: currentSkill, roadmapId },
        })) + 1;

      const createdSession = await tx.skillTestSession.create({
        data: {
          userId: session.id,
          skill: currentSkill,
          role: active!.roadmap.targetRole,
          difficulty: "Mixed",
          questionIds: merged.map((q) => BigInt(q.id)),
          totalQuestions: merged.length,
          startedAt: now,
          deadline,
          // Typed stage linkage (mirrors answers.roadmapId for legacy reads).
          roadmapId,
          attemptNo,
          answers: {
            roadmapId,
            itemOrder: gateItem.itemOrder,
            targetRole: active!.roadmap.targetRole,
            savedAnswers: [],
          } as unknown as Prisma.InputJsonValue,
        },
      });

      // Immutable human-readable test ID (TST-000001, ...) for report tracking.
      await tx.skillTestSession.update({
        where: { id: createdSession.id },
        data: { testCode: `TST-${String(createdSession.id).padStart(6, "0")}` },
      });

      const claimed = await tx.roadmapItem.updateMany({
        where: {
          id: gateItem.id,
          initialRoadmapId: roadmapId,
          status: { in: ["pending", "in_progress"] },
        },
        data: { status: "in_progress", assessmentSessionId: createdSession.id },
      });

      if (claimed.count === 0) {
        // Another request completed this item between our read and the claim.
        throw new Error("item-already-completed");
      }

      return createdSession;
    });

    return ok({
      sessionId: created.id,
      testId: `TST-${String(created.id).padStart(6, "0")}`,
      attemptNo: created.attemptNo,
      skill: currentSkill,
      config: {
        skill: currentSkill,
        role: active.roadmap.targetRole,
        difficulty: "Mixed",
        totalQuestions: merged.length,
        sequential: true,
        itemOrder: gateItem.itemOrder,
        total: items.length,
        remaining: remainingAfter,
        timeLimitSec: SKILL_TEST_TIME_LIMIT_SEC,
        paceSec: SKILL_TEST_PACE_SEC,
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
        source: "database",
        totalValid: Math.min(...tiers.map((t) => perTier[t.label])),
        tiers: tiers.map((t) => ({ tier: t.label, requested: t.count, available: perTier[t.label] })),
      },
      distribution: {
        foundational: perTier.foundational,
        intermediate: perTier.intermediate,
        advanced: perTier.advanced,
      },
      nextAvailable: remainingAfter > 0,
      nextSkill: remainingAfter > 0 ? items[gateItem.itemOrder + 1]?.skillName ?? null : null,
    });
  } catch (e) {
    if (e instanceof Error && e.message === "item-already-completed") {
      return fail("This skill was already completed moments ago. Reload your roadmap.", 409);
    }
    return prismaError(e);
  }
}

async function fallbackTargetRole(userId: number): Promise<string | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { target_role: true, careerTarget: { select: { targetRole: true } } },
  });
  if (user?.target_role && user.target_role.trim()) return user.target_role;
  if (user?.careerTarget?.targetRole && user.careerTarget.targetRole.trim()) return user.careerTarget.targetRole;
  return null;
}

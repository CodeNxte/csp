import "server-only";

import { prisma } from "@/server/db";
import { getRoleRowByTitle } from "@/lib/roles.server";
import { normKey } from "@/lib/normalization";
import {
  CATEGORY_PRESENTATION,
  planTargetRoleCurriculum,
  type TargetRoleCurriculumCategory,
} from "@/lib/target-role-curriculum";
import { PRACTICE_PASS_SCORE } from "@/lib/testConfig";
import type {
  TargetRoleRoadmapSection,
  TargetRoleRoadmapTopic,
  TargetRoleRoadmapView,
  TargetRolePracticeProgress,
} from "@/types/role-catalog";

/**
 * Target Role Roadmap read surface (server-only).
 *
 * TWO SEPARATE PERSISTENCE DOMAINS (Skill Engine domain split):
 *  1. `targetRoleRoadmap` - the permanent, full start-to-end curriculum for
 *     the user's target role. Derived from the RoleCatalog blueprint, passed
 *     through the pure planner, and NEVER deleted, truncated or overwritten
 *     by any test result. Nothing here writes to user test state.
 *  2. `targetRoleTopicProgress` - the additive practice-benchmark ledger
 *     (50% gate) for roadmap topics, written ONLY by practice tests.
 *
 * Official Skill Score calculations remain exclusively in the Skill Test
 * Area (Skill Engine) and never touch these functions.
 */

/** Resolve the user's target role (profile hint first, then the stored
 *  selector). Returns null when the user has no target role. */
export async function resolveTargetRoleForUser(
  userId: number,
  hint?: string | null,
): Promise<string | null> {
  const trimmed = hint?.trim();
  if (trimmed) return trimmed.slice(0, 120);
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { target_role: true, careerTarget: { select: { targetRole: true } } },
  });
  let role = user?.target_role?.trim() || user?.careerTarget?.targetRole?.trim() || null;
  if (!role) {
    const firstRole = await prisma.roleCatalog.findFirst({
      where: { status: "active" },
      select: { title: true },
    });
    if (firstRole?.title) {
      role = firstRole.title;
      await prisma.user.update({
        where: { id: userId },
        data: { target_role: role },
      }).catch(() => null);
    }
  }
  return role ? role.trim().slice(0, 120) : null;
}

/** Build the read-only full target-role roadmap with per-topic practice state. */
export async function buildTargetRoleRoadmap(
  userId: number,
  roleTitle: string,
): Promise<TargetRoleRoadmapView | null> {
  const role = await getRoleRowByTitle(roleTitle);
  if (!role) return null;

  const curriculum = planTargetRoleCurriculum(role);

  // Additive practice ledger for THIS user + role only.
  const progressRows = await prisma.targetRoleTopicProgress.findMany({
    where: { userId, targetRole: role.title },
    select: { topic: true, category: true, bestScore: true, attempts: true, passed: true, passedAt: true, lastScore: true, lastAttemptAt: true },
  });
  const progressByKey = new Map<string, (typeof progressRows)[number]>();
  for (const row of progressRows) progressByKey.set(normKey(row.topic), row);

  const mapProgress = (dict: {
    bestScore?: number;
    attempts?: number;
    passed?: boolean;
    passedAt?: Date | null;
    lastScore?: number | null;
    lastAttemptAt?: Date;
  }): TargetRolePracticeProgress => ({
    bestScore: dict.bestScore ?? 0,
    attempts: dict.attempts ?? 0,
    passed: Boolean(dict.passed) || (dict.bestScore ?? 0) >= PRACTICE_PASS_SCORE,
    passedAt: dict.passedAt ? dict.passedAt.toISOString() : null,
    lastScore: dict.lastScore ?? null,
    lastAttemptAt: dict.lastAttemptAt ? dict.lastAttemptAt.toISOString() : null,
  });

  const NO_PROGRESS: TargetRolePracticeProgress = mapProgress({});

  const sections: TargetRoleRoadmapSection[] = curriculum.sections.map((section) => ({
    category: section.category,
    label: section.label,
    description: section.description,
    topics: section.topics.map((t): TargetRoleRoadmapTopic => {
      const row = progressByKey.get(t.key);
      return {
        key: t.key,
        topic: t.topic,
        category: t.category,
        order: t.order,
        practice: row ? mapProgress(row) : NO_PROGRESS,
      };
    }),
  }));

  const topics = sections.flatMap((s) => s.topics);
  const passedTopics = topics.filter((t) => t.practice.passed).length;
  const testedTopics = topics.filter((t) => t.practice.attempts > 0).length;

  // Look for the user's latest Role Roadmap Full Evaluation or 50-mark final test
  const latestEvaluation = await prisma.assessmentAttempt.findFirst({
    where: {
      userId,
      OR: [
        { type: "skill_final" },
        { name: { contains: "Roadmap Evaluation", mode: "insensitive" } },
        { name: { contains: "50-Mark Final Test", mode: "insensitive" } },
        { name: { contains: role.title, mode: "insensitive" } },
      ],
    },
    orderBy: { created_at: "desc" },
    select: {
      score: true,
      meta: true,
      created_at: true,
    },
  });

  const evalMeta = (latestEvaluation?.meta && typeof latestEvaluation.meta === "object" ? latestEvaluation.meta : {}) as Record<string, unknown>;
  const evalScore = latestEvaluation?.score ?? 0;
  const fullEvaluation = latestEvaluation
    ? {
        attempted: true,
        passed: evalScore >= 80,
        score: evalScore,
        marksObtained: (evalMeta["marksObtained"] as string) || `${Math.round(evalScore * 0.5)} / 50`,
        totalMarks: (evalMeta["totalMarks"] as number) || 50,
        completedAt: latestEvaluation.created_at.toISOString(),
      }
    : null;

  return {
    targetRole: role.title,
    topics,
    sections,
    totalTopics: curriculum.totalTopics,
    testedTopics,
    passedTopics,
    averageBestScore:
      testedTopics > 0
        ? Math.round(topics.reduce((acc, t) => acc + t.practice.bestScore, 0) / topics.length)
        : 0,
    fullEvaluation,
  };
}

/** Persist one practice-test result into the additive benchmark ledger. */
export async function applyPracticeProgress(params: {
  userId: number;
  targetRole: string;
  topic: string;
  score: number;
}): Promise<TargetRolePracticeProgress | null> {
  const { userId, targetRole, topic, score } = params;
  const role = await getRoleRowByTitle(targetRole);
  if (!role) return null;

  const curriculum = planTargetRoleCurriculum(role);
  const key = normKey(topic);
  const topicEntry = curriculum.topics.find((t) => t.key === key);
  if (!topicEntry) return null; // practice exists only for roadmap topics

  const best = Math.max(0, Math.min(100, score));
  const existing = await prisma.targetRoleTopicProgress.findUnique({
    where: { userId_targetRole_topic: { userId, targetRole: role.title, topic } },
    select: { bestScore: true, attempts: true, passedAt: true },
  });

  const nextBest = Math.max(existing?.bestScore ?? 0, best);
  const passedNow = nextBest >= PRACTICE_PASS_SCORE;
  const passedAt = passedNow ? existing?.passedAt ?? new Date() : existing?.passedAt ?? null;

  const row = await prisma.targetRoleTopicProgress.upsert({
    where: { userId_targetRole_topic: { userId, targetRole: role.title, topic } },
    create: {
      userId,
      targetRole: role.title,
      topic,
      category: topicEntry.category,
      bestScore: nextBest,
      attempts: 1,
      passed: passedNow,
      passedAt,
      lastScore: best,
      lastAttemptAt: new Date(),
    },
    update: {
      bestScore: nextBest,
      attempts: { increment: 1 },
      passed: passedNow,
      passedAt,
      lastScore: best,
      lastAttemptAt: new Date(),
    },
    select: { bestScore: true, attempts: true, passed: true, passedAt: true, lastScore: true, lastAttemptAt: true },
  });

  return mapPracticeRow(row);
}

function mapPracticeRow(dict: {
  bestScore: number;
  attempts: number;
  passed: boolean;
  passedAt: Date | null;
  lastScore: number | null;
  lastAttemptAt: Date;
}): TargetRolePracticeProgress {
  return {
    bestScore: dict.bestScore,
    attempts: dict.attempts,
    passed: dict.passed,
    passedAt: dict.passedAt ? dict.passedAt.toISOString() : null,
    lastScore: dict.lastScore,
    lastAttemptAt: dict.lastAttemptAt.toISOString(),
  };
}

export { CATEGORY_PRESENTATION };
export type { TargetRoleCurriculumCategory };

import "server-only";

import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { Prisma } from "@prisma/client";

export const runtime = "nodejs";

function levelFor(score: number): "strong" | "good" | "developing" | "weak" | "beginner" {
  if (score >= 85) return "strong";
  if (score >= 70) return "good";
  if (score >= 50) return "developing";
  if (score >= 25) return "weak";
  return "beginner";
}

function asRecord(v: unknown): Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

/**
 * Build stage progress data from user's roadmap stages.
 * Each stage score = 50% final exam score + 50% average of skill test scores in that stage.
 */
async function buildStageProgress(userId: number, targetRole: string | undefined): Promise<Array<{ stage: string; score: number; completed: boolean }>> {
  if (!targetRole) return [];

  // Get all stages for the user's target role
  const stages = await prisma.initialSkillRoadmap.findMany({
    where: {
      userId,
      targetRole: { equals: targetRole, mode: "insensitive" },
      status: { in: ["active", "archived"] },
    },
    orderBy: { stageNumber: "asc" },
    select: {
      id: true,
      stageCode: true,
      stageNumber: true,
      stageType: true,
      stageStatus: true,
      isFinalExamCompleted: true,
      isFinalExamUnlocked: true,
      selectedSkills: true,
      itemsList: {
        select: {
          id: true,
          skillName: true,
          status: true,
          currentScore: true,
          assessmentSessionId: true,
        },
      },
      sessions: {
        where: { status: "submitted" },
        select: {
          id: true,
          skill: true,
          score: true,
          // `isFinal` is not a schema column on SkillTestSession; the final-mark
          // exam is identified via answers metadata (same convention the
          // history and session detail routes use).
          answers: true,
        },
      },
    },
  });

  if (!stages.length) return [];

  const stageProgress = [];

  for (const stage of stages) {
    // Get final exam score for this stage (if completed). A session is the
    // stage's final exam when stored via skill === "final-assessment" or when
    // its submit-time metadata marked it final (isFinal/finalAssessment).
    const finalExam = stage.sessions.find((s) => {
      const meta = asRecord(s.answers);
      return s.skill === "final-assessment" || meta["isFinal"] === true || meta["finalAssessment"] === true;
    });
    const finalExamScore = finalExam?.score ?? 0;

    // Skill tests = submitted sessions that are not the final exam
    const skillTests = stage.sessions.filter((s) => s !== finalExam);
    const avgSkillScore = skillTests.length > 0
      ? Math.round(skillTests.reduce((sum, s) => sum + (s.score || 0), 0) / skillTests.length)
      : 0;

    // Stage score = 50% final exam + 50% avg skill tests
    const stageScore = Math.round(finalExamScore * 0.5 + avgSkillScore * 0.5);

    const completed = stage.stageStatus === "COMPLETED" && stage.isFinalExamCompleted;

    stageProgress.push({
      stage: `Stage ${stage.stageNumber}`,
      score: stageScore,
      completed,
    });
  }

  return stageProgress;
}

/**
 * Per-question review rows for a submitted session.
 *
 * `SkillTestSession.answers` is the metadata envelope written by the submit
 * route ({ testType, savedAnswers, review, mistakeAnalysis, ... }), NOT the
 * raw answer array. Iterating the envelope object directly throws
 * "is not iterable" and 500s the whole analytical dashboard. The review rows
 * live at `review` (official path) or `submitAnswers` (practice path); very
 * old rows may carry the plain array.
 */
function reviewRowsOf(s: { answers: Prisma.JsonValue | null }): Record<string, unknown>[] {
  const raw = s.answers;
  if (Array.isArray(raw)) return raw as Record<string, unknown>[];
  const meta = asRecord(raw);
  if (Array.isArray(meta["review"])) return meta["review"] as Record<string, unknown>[];
  if (Array.isArray(meta["submitAnswers"])) return meta["submitAnswers"] as Record<string, unknown>[];
  if (Array.isArray(meta["savedAnswers"])) return meta["savedAnswers"] as Record<string, unknown>[];
  return [];
}


export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const url = new URL(req.url);
  const limit = Math.min(Math.max(Number(url.searchParams.get("limit") ?? "20"), 1), 50);

  try {
    // Resolve `user` first so `target_role` is available before `buildStageProgress`
    // is invoked (it is an argument to Promise.all below and would otherwise hit a
    // temporal-dead-zone error referencing `user` before initialization).
    const user = await prisma.user.findUnique({
      where: { id: session.id },
      select: {
        target_role: true,
        careerTarget: { select: { targetRole: true } },
      },
    });
    // Neutralize null (careerTarget.targetRole is nullable) before the
    // `string | undefined` buildStageProgress parameter.
    const targetRoleParam = user?.target_role || user?.careerTarget?.targetRole || undefined;
    const [sessions, stageProgress] = await Promise.all([
      prisma.skillTestSession.findMany({
        // Include any submitted test session so completing at least 1 test (testCount >= 1)
        // immediately generates the analytical report, metrics, and visualizations.
        where: { userId: session.id, status: "submitted" },
        orderBy: { submittedAt: "desc" },
        take: limit,
      }),
      buildStageProgress(session.id, targetRoleParam),
    ]);

    const skillMap = new Map<string, { totalScore: number; totalQuestions: number; sessions: number }>();
    for (const s of sessions) {
      const review = reviewRowsOf(s);
      const skillGroups = new Map<string, { correct: number; total: number }>();
      for (const r of review) {
        const skill = (r.skillName as string) || "General";
        const isCorrect = r.isCorrect as boolean;
        if (!skillGroups.has(skill)) skillGroups.set(skill, { correct: 0, total: 0 });
        const g = skillGroups.get(skill)!;
        g.total += 1;
        if (isCorrect) g.correct += 1;
      }
      for (const [skill, data] of skillGroups) {
        const pct = data.total > 0 ? Math.round((data.correct / data.total) * 100) : 0;
        if (!skillMap.has(skill)) skillMap.set(skill, { totalScore: 0, totalQuestions: 0, sessions: 0 });
        const m = skillMap.get(skill)!;
        m.totalScore += pct * data.total;
        m.totalQuestions += data.total;
        m.sessions += 1;
      }
    }

    const skillAnalysis = Array.from(skillMap.entries()).map(([skill, data]) => {
      const score = data.totalQuestions > 0 ? Math.round(data.totalScore / data.totalQuestions) : 0;
      return { skill, score, totalQuestions: data.totalQuestions, sessions: data.sessions, level: levelFor(score) };
    }).sort((a, b) => b.score - a.score);

    const mistakeMap = new Map<string, Map<string, { count: number }>>();
    for (const s of sessions) {
      const review = reviewRowsOf(s);
      for (const r of review) {
        if (!(r.isCorrect as boolean)) {
          const skill = (r.skillName as string) || "General";
          const topic = (r.topic as string) || "General";
          if (!mistakeMap.has(skill)) mistakeMap.set(skill, new Map());
          if (!mistakeMap.get(skill)!.has(topic)) mistakeMap.get(skill)!.set(topic, { count: 0 });
          mistakeMap.get(skill)!.get(topic)!.count += 1;
        }
      }
    }
    const mistakeAnalysis = Array.from(mistakeMap.entries()).map(([skill, topics]) => ({
      skill,
      weakTopics: Array.from(topics.entries()).map(([topic, data]) => ({ topic, mistakes: data.count }))
        .sort((a, b) => b.mistakes - a.mistakes),
    })).sort((a, b) => b.weakTopics.reduce((s, t) => s + t.mistakes, 0) - a.weakTopics.reduce((s, t) => s + t.mistakes, 0));

    return ok({
      skillAnalysis,
      mistakeAnalysis,
      targetRole: targetRoleParam,
      totalSessions: sessions.length,
      bestScore: sessions.length > 0 ? Math.max(...sessions.map((s) => s.score || 0)) : 0,
      stageProgress,
    });
  } catch (e) {
    return prismaError(e);
  }
}

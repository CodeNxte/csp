import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { awardKeyedXp } from "@/lib/awards";
import { rateLimit } from "@/lib/rate-limit";

const FLAT_XP: Record<string, number> = {
  mock_interview: 75,
  interview: 75,
  general: 10,
  login: 5,
  vocabulary_practice: 25,
  resume_build: 100,
  roadmap_milestone: 50,
  referral: 200,
  profile_complete: 50,
  account_created: 10,
};

/**
 * Recompute the materialized performance snapshot.
 *
 * roadmapScore is derived from the user's roadmaps (completed steps / total
 * steps) - the retired course_progresses table was never written by the app.
 */
async function recalcPerformance(userId: number) {
  const [resumes, attempts, roadmaps, user] = await Promise.all([
    prisma.resume.findMany({ where: { userId }, select: { atsScore: true } }),
    prisma.assessmentAttempt.findMany({ where: { userId }, orderBy: { created_at: "desc" } }),
    prisma.roadmap.findMany({ where: { userId }, select: { steps: true } }),
    prisma.user.findUnique({ where: { id: userId }, select: { streak: true, xp: true } }),
  ]);
  const scores = resumes.map((r) => r.atsScore || 0).filter(Boolean);
  const resumeScore = scores.length > 0 ? Math.max(...scores) : resumes.length > 0 ? 60 : 0;
  const avgOf = (t: string) => {
    const f = attempts.filter((a) => a.type === t);
    return f.length === 0 ? 0 : Math.round(f.reduce((s, a) => s + a.score, 0) / f.length);
  };
  const skillScore = avgOf("skill");
  const aptitudeScore = avgOf("aptitude");
  const voiceScore = avgOf("voice");
  const grammarScore = avgOf("grammar") || voiceScore;
  const interviewScore = avgOf("interview");
  let roadmapStepTotal = 0;
  let roadmapStepDone = 0;
  for (const roadmap of roadmaps) {
    const steps = Array.isArray(roadmap.steps) ? (roadmap.steps as Array<Record<string, unknown>>) : [];
    roadmapStepTotal += steps.length;
    roadmapStepDone += steps.filter((s) => Boolean(s.completed)).length;
  }
  const roadmapScore = roadmapStepTotal > 0 ? Math.min(100, Math.round((roadmapStepDone / roadmapStepTotal) * 100)) : 0;
  const consistencyScore = Math.min(100, (user?.streak || 0) * 12 + (attempts.length > 0 ? 20 : 0));
  const components = [
    { score: resumeScore, weight: 0.2 },
    { score: skillScore, weight: 0.2 },
    { score: aptitudeScore, weight: 0.2 },
    { score: interviewScore, weight: 0.15 },
    { score: voiceScore, weight: 0.1 },
    { score: consistencyScore, weight: 0.1 },
  ];
  let wSum: number = 0;
  let wActive = 0;
  for (const c of components) {
    if (c.score > 0) {
      wSum += c.score * c.weight;
      wActive += c.weight;
    }
  }
  const overallScore: number = wActive > 0 ? Math.round(wSum / wActive) : 0;
  const breakdown = [
    { label: "Resume ATS", score: resumeScore },
    { label: "Skill Assessments", score: skillScore },
    { label: "Aptitude Reasoning", score: aptitudeScore },
    { label: "Voice & Pitch", score: voiceScore },
    { label: "Mock Interview", score: interviewScore },
  ];
  const weeklyHistory: number[] = Array.from({ length: 12 }, () => 0);
  const now = new Date();
  for (const att of attempts) {
    const diffWeeks = Math.floor((now.getTime() - new Date(att.created_at).getTime()) / (7 * 24 * 60 * 60 * 1000));
    if (diffWeeks >= 0 && diffWeeks < 12) {
      const idx = 11 - diffWeeks;
      weeklyHistory[idx] = Math.max(weeklyHistory[idx], att.score);
    }
  }
  const hasWeeklyHistory = weeklyHistory.some((value) => value !== 0);
  if (overallScore > 0 && !hasWeeklyHistory) {
    for (let i = 0; i < 12; i++) weeklyHistory[i] = Math.max(10, overallScore - (11 - i) * 3);
  }
  return prisma.userPerformance.upsert({
    where: { userId },
    create: {
      userId, overallScore, resumeScore, skillScore, aptitudeScore, grammarScore,
      interviewScore, voiceScore, roadmapScore, consistencyScore, weeklyHistory,
      strengths: breakdown.filter((b) => b.score >= 70), weaknesses: breakdown.filter((b) => b.score > 0 && b.score < 60),
    },
    update: {
      overallScore, resumeScore, skillScore, aptitudeScore, grammarScore,
      interviewScore, voiceScore, roadmapScore, consistencyScore, weeklyHistory,
      strengths: breakdown.filter((b) => b.score >= 70), weaknesses: breakdown.filter((b) => b.score > 0 && b.score < 60),
    },
  });
}

/** GET /api/user-activity/performance - user performance history. */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const url = new URL(req.url);
    const limit = Math.min(Math.max(1, parseInt(url.searchParams.get("limit") ?? "50", 10) || 50), 100);
    const data = await prisma.assessmentAttempt.findMany({
      where: { userId: session.id },
      orderBy: { created_at: "desc" },
      take: limit,
    });
    return ok(data);
  } catch (e) {
    return prismaError(e);
  }
}

/** POST /api/user-activity/performance - track performance (XP computed server-side). */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  try {
    const type = String(body.type ?? "aptitude");
    const score = Math.max(0, Math.min(100, Number(body.score) || 0));
    const questions = Number(body.questions ?? body.totalQuestions) || 0;
    const correct = Number(body.correct ?? body.correctAnswers) || 0;
    const attempt = await prisma.assessmentAttempt.create({
      data: {
        userId: session.id,
        type,
        name: String(body.name ?? `${String(body.topic ?? "Assessment")} Test`),
        topic: String(body.topic ?? "General"),
        difficulty: String(body.difficulty ?? "Medium"),
        score,
        accuracy: Number(body.accuracy) || score,
        questions,
        correct,
        wrong: Number(body.wrong) || Math.max(0, questions - correct),
        duration: Number(body.duration ?? body.timeSpent) || 0,
        status: String(body.status ?? "completed"),
      },
    });
    try {
      await prisma.userActivity.create({
        data: {
          userId: session.id,
          type: `${type}_attempt`,
          detail: `Completed ${String(body.topic ?? "assessment")} with score ${score}%`.slice(0, 500),
          module: type === "skill" ? "Skill Engine" : type === "voice" ? "Voice" : "Aptitude",
          score,
        },
      });
    } catch { /* best-effort */ }
    const flat = FLAT_XP[type];
    const serverXp = flat != null ? flat : type === "voice" ? Math.min(100, Math.round(score * 0.5)) : Math.round(score / 2);
    let xpAwarded = 0;
    let xpDuplicate = false;
    let progress: unknown = null;
    if (serverXp > 0) {
      const idempotencyKey = typeof body.idempotencyKey === "string" && body.idempotencyKey ? body.idempotencyKey : null;
      const res = await awardKeyedXp({
        userId: session.id,
        type,
        amount: serverXp,
        idempotencyKey,
        streak: type !== "login",
      });
      if (!("error" in res)) {
        xpAwarded = res.duplicate ? 0 : serverXp;
        xpDuplicate = res.duplicate;
        progress = res.progress;
      }
    }
    await recalcPerformance(session.id).catch(() => null);
    return ok({ ...attempt, xpAwarded, xpDuplicate, progress });
  } catch (e) {
    return prismaError(e);
  }
}

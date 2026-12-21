import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

const num = (v: unknown, fallback = 0): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

/** GET /api/performance/statistics - comprehensive dashboard/analytics statistics. */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const userId = session.id;
    const [perf, user, aptitudeProgress, attempts, skillSessions, mockInterviews, resumeInterviews, challengeAttempts, userSkills, careerTarget, badgeUnlocks, activities] = await Promise.all([
      prisma.userPerformance.findUnique({ where: { userId } }),
      prisma.user.findUnique({ where: { id: userId }, select: { xp: true, streak: true, created_at: true } }),
      prisma.aptitudeProgress.findMany({ where: { userId } }),
      prisma.assessmentAttempt.findMany({ where: { userId }, orderBy: { created_at: "desc" }, take: 100 }),
      prisma.skillTestSession.findMany({ where: { userId }, orderBy: { startedAt: "desc" }, take: 100 }),
      prisma.mockInterview.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 100 }),
      prisma.resumeInterview.findMany({ where: { userId }, orderBy: { created_at: "desc" }, take: 100 }),
      prisma.challengeAttempt.findMany({ where: { userId }, orderBy: { startedAt: "desc" }, take: 100 }),
      prisma.userSkill.findMany({ where: { userId }, orderBy: { skillName: "asc" } }),
      prisma.careerTarget.findUnique({ where: { userId } }),
      prisma.badgeUnlock.findMany({ where: { userId }, orderBy: { unlockedAt: "desc" } }),
      prisma.userActivity.findMany({ where: { userId }, orderBy: { created_at: "desc" }, take: 20 }),
    ]);

    const aptitudeAttempts = attempts.filter((a) => a.type === "aptitude");
    const completedAttempts = attempts.filter((a) => a.status === "completed");
    const aptitudeQuestions = aptitudeAttempts.reduce((s, a) => s + num(a.questions), 0);
    const correctAnswers = aptitudeAttempts.reduce((s, a) => s + num(a.correct), 0);
    const wrongAnswers = aptitudeAttempts.reduce((s, a) => s + num(a.wrong), 0);
    const attemptedQuestions = correctAnswers + wrongAnswers;
    const unansweredQuestions = Math.max(0, aptitudeQuestions - attemptedQuestions);
    const totalScore = aptitudeAttempts.reduce((s, a) => s + num(a.score), 0);
    const averageScore = aptitudeAttempts.length > 0 ? Math.round(totalScore / aptitudeAttempts.length) : 0;
    const accuracy = aptitudeQuestions > 0 ? Math.round((correctAnswers / aptitudeQuestions) * 100) : 0;

    const gradedSkillSessions = skillSessions.filter((s) => s.status === "submitted" || s.status === "completed");
    const completedChallenges = challengeAttempts.filter((c) => c.status === "completed");
    const weeklyHistory = Array.isArray(perf?.weeklyHistory) ? (perf?.weeklyHistory as number[]) : Array(12).fill(0);
    const bestStreak = num(perf?.bestStreak);
    const currentStreak = num(user?.streak);
    const totalXp = num(user?.xp);
    const profileCompleted = Boolean(careerTarget?.targetRole && userSkills.length > 0);

    return ok({
      performance: {
        overallScore: num(perf?.overallScore),
        resumeScore: num(perf?.resumeScore),
        skillScore: num(perf?.skillScore),
        aptitudeScore: num(perf?.aptitudeScore),
        grammarScore: num(perf?.grammarScore),
        interviewScore: num(perf?.interviewScore),
        voiceScore: num(perf?.voiceScore),
        roadmapScore: num(perf?.roadmapScore),
        consistencyScore: num(perf?.consistencyScore),
        weeklyHistory,
        strengths: Array.isArray(perf?.strengths) ? perf?.strengths : [],
        weaknesses: Array.isArray(perf?.weaknesses) ? perf?.weaknesses : [],
        // Derived counters (removed from the snapshot): completed attempts and challenges.
        testsCompleted: completedAttempts.length + gradedSkillSessions.length,
        challengesDone: completedChallenges.length,
        totalXp,
        bestStreak,
      },
      summary: {
        totalTests: attempts.length,
        completedTests: completedAttempts.length,
        averageScore,
        accuracy,
        correctAnswers,
        wrongAnswers,
        unansweredQuestions,
        totalXp,
        currentStreak,
        bestStreak,
        overallScore: num(perf?.overallScore),
        hasActivity: attempts.length > 0 || gradedSkillSessions.length > 0,
      },
      aptitude: {
        progress: aptitudeProgress.map((p) => ({
          topic: p.topic,
          category: p.category || "overall",
          questionsAttempted: num(p.questionsAttempted),
          questionsCorrect: num(p.questionsCorrect),
          bestScore: num(p.bestScore),
          lastAttempt: p.lastAttempt ?? null,
        })),
        totalTests: aptitudeAttempts.length,
        completedTests: aptitudeAttempts.filter((a) => a.status === "completed").length,
        totalQuestions: aptitudeQuestions,
        attemptedQuestions,
        correctAnswers,
        wrongAnswers,
        unansweredQuestions,
        totalScore,
        averageScore,
        accuracy,
        lastAttempt: aptitudeAttempts[0]?.created_at ?? null,
      },
      skills: {
        totalTests: skillSessions.length,
        completedTests: gradedSkillSessions.length,
        lastAttempt: gradedSkillSessions[0]?.submittedAt ?? skillSessions[0]?.startedAt ?? null,
        userSkills: userSkills.map((s) => ({ id: s.id, skillName: s.skillName, level: s.level ?? null, source: s.source || "manual", verified: Boolean(s.verified) })),
        careerTarget: careerTarget ?? null,
      },
      interviews: {
        totalMock: mockInterviews.length,
        completedMock: mockInterviews.filter((m) => m.status === "completed").length,
        totalResume: resumeInterviews.length,
        completedResume: resumeInterviews.filter((r) => r.status === "completed").length,
        lastMockAt: mockInterviews[0]?.createdAt ?? null,
        lastResumeAt: resumeInterviews[0]?.created_at ?? null,
      },
      challenges: {
        totalAttempts: challengeAttempts.length,
        completedChallenges: completedChallenges.length,
        averageScore: completedChallenges.length > 0 ? Math.round(completedChallenges.reduce((s, c) => s + num(c.score), 0) / completedChallenges.length) : 0,
        bestScore: completedChallenges.length > 0 ? Math.max(...completedChallenges.map((c) => num(c.score))) : 0,
        lastAttempt: challengeAttempts[0]?.startedAt ?? null,
        currentStreak,
        totalXp,
        badges: badgeUnlocks.map((b) => b.badgeId),
        badgeUnlocks: badgeUnlocks.map((b) => ({ badgeId: b.badgeId, unlockedAt: b.unlockedAt, source: b.source })),
      },
      progress: {
        weeklyHistory,
        roadmapScore: num(perf?.roadmapScore),
        skillScore: num(perf?.skillScore),
        testsCompleted: completedAttempts.length + gradedSkillSessions.length,
        challengesDone: completedChallenges.length,
        skillsTracked: userSkills.length,
        careerTargetSet: Boolean(careerTarget?.targetRole),
        onboarded: profileCompleted,
      },
      activity: {
        total: activities.length,
        lastActiveAt: activities[0]?.created_at ?? null,
        recent: activities.map((a) => ({ id: a.id, type: a.type, detail: a.detail, module: a.module ?? null, score: a.score, duration: a.duration ?? null, status: a.status, createdAt: a.created_at })),
      },
      user: {
        xp: totalXp,
        streak: currentStreak,
        bestStreak,
        badges: badgeUnlocks.map((b) => b.badgeId),
        onboarded: profileCompleted,
        joinedAt: user?.created_at ?? null,
      },
    });
  } catch (e) {
    return prismaError(e);
  }
}

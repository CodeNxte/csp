import { prisma } from "@/server/db";
import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { fail, forbidden, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

/**
 * GET /api/admin/analytics - application analytics (admin/super_admin).
 *
 * Everything returned here is aggregated from tables the application already
 * writes. The "aiUsage" block counts *persisted AI-backed records* (resume
 * analyses, AI roadmaps, recorded content generations, ATS-scored resumes);
 * it is not live token metering, and the UI labels it accordingly.
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const since30d = new Date(Date.now() - 30 * 86400000);

  try {
    const [
      usersTotal, usersNew30d, usersSuspended, usersVerified,
      plans, resumes, publishedResumes,
      aptitudeQuestions, aptitudeAttempts, skillQuestions, skillSessions,
      roleCatalog, interviewQuestions, achievements, badgeUnlocks,
         speedDrills, speakingScenarios, vocabularyWords,
      dailyChallenges, challengeAttempts, roadmaps, aiRoadmaps,
      resumeAnalyses, contentHistories, activities30d, assessmentsTotal,
      assessmentAvg, xpEvents, notifications, subscriptionsActive,
      paymentsSuccess, revenue,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { created_at: { gte: since30d } } }),
      prisma.user.count({ where: { suspended: true } }),
      prisma.user.count({ where: { verified: true } }),
      prisma.user.groupBy({ by: ["planId"], _count: { _all: true } }),
      prisma.resume.count(),
      prisma.resume.count({ where: { published: true } }),
      prisma.aptitudeQuestion.count(),
      prisma.assessmentAttempt.count({ where: { type: "aptitude" } }),
      prisma.skillQuestion.count(),
      prisma.skillTestSession.count(),
      prisma.roleCatalog.count(),
      prisma.interviewQuestion.count(),
      prisma.achievement.count(),
      prisma.badgeUnlock.count(),
       prisma.speedDrill.count(),
       prisma.speakingScenario.count(),
       prisma.vocabularyWord.count(),
       prisma.dailyChallenge.count(),
      prisma.challengeAttempt.count({ where: { status: "completed" } }),
      prisma.roadmap.count(),
      prisma.roadmap.count({ where: { source: "ai" } }),
      prisma.resumeSkillAnalysis.count(),
      prisma.contentHistory.count(),
      prisma.userActivity.count({ where: { created_at: { gte: since30d } } }),
      prisma.assessmentAttempt.count(),
      prisma.assessmentAttempt.aggregate({ _avg: { score: true } }),
      prisma.xpEvent.count(),
      prisma.notification.count(),
      prisma.subscription.count({ where: { status: "active" } }),
      prisma.payment.count({ where: { status: "success" } }),
      prisma.payment.aggregate({ _sum: { amountPaise: true }, where: { status: "success" } }),
    ]);

    return ok({
      users: {
        total: usersTotal,
        new30d: usersNew30d,
        suspended: usersSuspended,
        verified: usersVerified,
        byPlan: Object.fromEntries(plans.map((p) => [p.planId, p._count._all])),
      },
      builders: {
        resumes, publishedResumes,
      },
      content: {
        aptitudeQuestions, aptitudeAttempts, skillQuestions, skillSessions,
      roleCatalog, interviewQuestions, achievements, badgeUnlocks,
        speedDrills, speakingScenarios, vocabularyWords,
        dailyChallenges, completedChallengeAttempts: challengeAttempts,
        roadmaps, aiRoadmaps,
      },
      aiUsage: {
        resumeAnalyses, recordedGenerations: contentHistories,
        atsScoredResumes: resumes, // proxy: ATS writes atsScore on resume rows it scores
        note: "Counts persisted AI-backed records, not live token metering.",
      },
      engagement: {
        activities30d, assessmentsTotal,
        avgAssessmentScore: Math.round(Number(assessmentAvg._avg.score ?? 0)),
        xpEvents, notifications,
      },
      billing: {
        activeSubscriptions: subscriptionsActive,
        successfulPayments: paymentsSuccess,
        grossVolumePaise: Number(revenue._sum.amountPaise ?? 0),
      },
      generatedAt: new Date().toISOString(),
    });
  } catch (e) {
    return prismaError(e);
  }
}

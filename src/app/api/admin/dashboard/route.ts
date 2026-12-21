import { prisma } from "@/server/db";
import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { fail, forbidden, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

/** GET /api/admin/dashboard - live KPIs (admin/super_admin only). */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekAgo = new Date(todayStart.getTime() - 7 * 86400000);
    const monthAgo = new Date(todayStart.getTime() - 30 * 86400000);

    const [
      totalUsers,
      activeUsers,
      monthUsers,
      todayUsers,
      weekUsers,
      suspendedUsers,
      activeToday,
      testsToday,
      aptitudeAttempts,
      resumeUpdates,
      perfAgg,
      topPerformers,
      needsImprovement,
       vocabCount,
      aptitudeQCount,
      skillQCount,
      topicsCount,
      rolesCount,
      drillsCount,
      signupSeriesRaw,
      attemptSeriesRaw,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { verified: true } }),
      prisma.user.count({ where: { created_at: { gte: monthAgo } } }),
      prisma.user.count({ where: { created_at: { gte: todayStart } } }),
      prisma.user.count({ where: { created_at: { gte: weekAgo } } }),
      prisma.user.count({ where: { suspended: true } }),
      prisma.userActivity.count({ where: { created_at: { gte: todayStart } } }),
      prisma.assessmentAttempt.count({ where: { created_at: { gte: todayStart } } }),
      prisma.assessmentAttempt.count({ where: { type: "aptitude" } }),
      prisma.userActivity.count({ where: { type: "resume_update" } }),
      prisma.userPerformance.aggregate({ _avg: { aptitudeScore: true, skillScore: true } }),
      prisma.userPerformance.count({ where: { overallScore: { gte: 75 } } }),
      prisma.userPerformance.count({ where: { overallScore: { lt: 50 } } }),
      prisma.vocabularyWord.count(),
      prisma.aptitudeQuestion.count(),
      prisma.skillQuestion.count(),
      prisma.aptitudeTopic.count(),
      prisma.roleCatalog.count(),
      (prisma as unknown as { speedDrill: { count: () => Promise<number> } }).speedDrill.count(),
      prisma.$queryRaw`SELECT date_trunc('day', created_at)::date AS day, COUNT(*)::int AS count FROM users WHERE created_at >= ${monthAgo} GROUP BY 1 ORDER BY 1`,
      prisma.$queryRaw`SELECT date_trunc('day', created_at)::date AS day, COUNT(*)::int AS count, SUM(CASE WHEN type = 'aptitude' THEN 1 ELSE 0 END)::int AS aptitude, SUM(CASE WHEN type = 'skill' THEN 1 ELSE 0 END)::int AS skill FROM assessment_attempts WHERE created_at >= ${monthAgo} GROUP BY 1 ORDER BY 1`,
    ]);

    const signupMap = new Map<string, number>();
    for (const row of signupSeriesRaw as { day: string; count: number }[]) signupMap.set(row.day, row.count);
    const attemptMap = new Map<string, { count: number; aptitude: number; skill: number }>();
    for (const row of attemptSeriesRaw as { day: string; count: number; aptitude: number; skill: number }[]) attemptMap.set(row.day, { count: row.count, aptitude: row.aptitude, skill: row.skill });

    const days: string[] = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date(todayStart.getTime() - i * 86400000);
      days.push(d.toISOString().slice(0, 10));
    }
    const signups = days.map((day) => ({ day, signups: signupMap.get(day) || 0 }));
    const attempts = days.map((day) => {
      const entry = attemptMap.get(day) || { count: 0, aptitude: 0, skill: 0 };
      return { day, total: entry.count, aptitude: entry.aptitude, skill: entry.skill };
    });

    return ok({
      users: {
        total: totalUsers,
        active: activeUsers,
        month: monthUsers,
        inactive: Math.max(0, totalUsers - activeUsers - suspendedUsers),
        suspended: suspendedUsers,
        today: todayUsers,
        week: weekUsers,
      },
      activity: {
        activeToday,
        testsToday,
        aptitudeAttempts,
        resumeUpdates,
      },
      performance: {
        avgAptitude: Math.round(Number(perfAgg._avg.aptitudeScore) || 0),
        avgSkill: Math.round(Number(perfAgg._avg.skillScore) || 0),
        topUsers: topPerformers,
        needsImprovement: needsImprovement,
      },
      content: {
        vocabulary: vocabCount,
        aptitudeQuestions: aptitudeQCount,
        skillQuestions: skillQCount,
        topics: topicsCount,
        roles: rolesCount,
        speedDrills: drillsCount,
      },
      series: { signups, attempts },
    });
  } catch (e) {
    return prismaError(e);
  }
}

import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

async function computeStreak(userId: number): Promise<number> {
  const attempts = await prisma.challengeAttempt.findMany({
    where: { userId, status: "completed" },
    orderBy: { completedAt: "desc" },
    take: 100,
  });
  if (!attempts.length) return 0;
  const days = new Set<number>();
  for (const a of attempts) {
    if (!a.completedAt) continue;
    const d = new Date(a.completedAt);
    d.setHours(0, 0, 0, 0);
    days.add(d.getTime());
  }
  if (!days.size) return 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  let cursor = days.has(today.getTime()) ? today.getTime() : today.getTime() - 86400000;
  let streak = 0;
  while (days.has(cursor)) {
    streak += 1;
    cursor -= 86400000;
  }
  return streak;
}

/** GET /api/gamify/stats - challenge stats, streak, leaderboard. */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    // Paired leaderboard counter sources run in parallel with the per-user
    // reads (latency: 6 sequential roundtrips -> 1 concurrent batch).
    const [attempts, streak, leaderboard, userPerf] = await Promise.all([
      prisma.challengeAttempt.findMany({
        where: { userId: session.id },
        orderBy: { completedAt: "desc" },
        take: 100,
      }),
      computeStreak(session.id),
      prisma.userPerformance.findMany({
        orderBy: { overallScore: "desc" },
        take: 20,
        include: { user: { select: { id: true, name: true, username: true, profile_image: true, streak: true, xp: true } } },
      }),
      prisma.userPerformance.findUnique({ where: { userId: session.id } }),
    ]);
    const completedAttempts = attempts.filter((a) => a.status === "completed");
    const totalAttempts = attempts.length;
    const completedCount = completedAttempts.length;
    const avgScore = completedCount > 0 ? Math.round(completedAttempts.reduce((s, a) => s + a.score, 0) / completedCount) : 0;
    const totalXp = completedAttempts.reduce((s, a) => s + Math.min(a.score, 100), 0);

    // Counters + rank for the visible top-20 board only (bounded, no full-table scans).
    const topUserIds = leaderboard.map((item) => item.userId);
    const [attemptCounts, challengeCounts, betterThanMe] = await Promise.all([
      prisma.assessmentAttempt.groupBy({
        by: ["userId"],
        where: { status: "completed", userId: { in: topUserIds } },
        _count: { _all: true },
      }),
      prisma.challengeAttempt.groupBy({
        by: ["userId"],
        where: { status: "completed", userId: { in: topUserIds } },
        _count: { _all: true },
      }),
      userPerf
        ? prisma.userPerformance.count({
            where: { overallScore: { gt: userPerf.overallScore } },
          })
        : Promise.resolve(0),
    ]);
    const testsByUser = new Map(attemptCounts.map((g) => [g.userId, g._count._all]));
    const challengesByUser = new Map(challengeCounts.map((g) => [g.userId, g._count._all]));
    const formattedLeaderboard = leaderboard.map((item, index) => ({
      rank: index + 1,
      userId: item.userId,
      name: item.user.name,
      username: item.user.username,
      avatar: item.user.profile_image,
      overallScore: item.overallScore,
      aptitudeScore: item.aptitudeScore,
      skillScore: item.skillScore,
      testsCompleted: testsByUser.get(item.userId) ?? 0,
      challengesDone: challengesByUser.get(item.userId) ?? 0,
      totalXp: Number(item.user.xp ?? 0),
      bestStreak: item.bestStreak,
      streak: item.user.streak,
    }));
    const userRank: number | null = betterThanMe > 0 || userPerf ? betterThanMe + 1 : null;
    return ok({
      challengesDone: completedCount,
      totalAttempts,
      avgScore,
      totalXp,
      streak,
      userRank,
      userOverallScore: userPerf?.overallScore ?? 0,
      leaderboard: formattedLeaderboard,
    });
  } catch (e) {
    return prismaError(e);
  }
}

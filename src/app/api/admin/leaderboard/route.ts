import { prisma } from "@/server/db";
import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { fail, forbidden, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

/** GET /api/admin/leaderboard - dynamic user performance rankings (admin/super_admin). */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const leaderboard = await prisma.userPerformance.findMany({
      orderBy: { overallScore: "desc" },
      take: 25,
      include: { user: { select: { id: true, name: true, target_role: true, streak: true } } },
    });
    // testsCompleted is derived (not stored): completed assessment attempts per user.
    const userIds = leaderboard.map((item) => item.userId);
    const attemptCounts = userIds.length
      ? await prisma.assessmentAttempt.groupBy({
          by: ["userId"],
          where: { userId: { in: userIds }, status: "completed" },
          _count: { _all: true },
        })
      : [];
    const testsByUser = new Map(attemptCounts.map((g) => [g.userId, g._count._all]));
    return ok(
      leaderboard.map((item, index) => ({
        rank: index + 1,
        userId: item.userId,
        name: item.user.name,
        targetRole: item.user.target_role || "Full Stack Developer",
        aptitudeScore: item.aptitudeScore,
        skillScore: item.skillScore,
        overallScore: item.overallScore,
        testsCompleted: testsByUser.get(item.userId) ?? 0,
        streak: item.user.streak,
      })),
    );
  } catch (e) {
    return prismaError(e);
  }
}

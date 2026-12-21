import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

/** GET /api/user-activity/summary - performance summary aggregates. */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    // Aggregates + the user read are independent -> one concurrent roundtrip,
    // replacing the unbounded full-row fetch + in-JS reduce.
    const [agg, user] = await Promise.all([
      prisma.assessmentAttempt.aggregate({
        where: { userId: session.id },
        _count: { _all: true },
        _avg: { score: true },
        _max: { score: true },
        _sum: { duration: true },
      }),
      prisma.user.findUnique({ where: { id: session.id }, select: { xp: true, streak: true } }),
    ]);
    const totalQuizzes = agg._count._all;
    return ok({
      totalQuizzes,
      averageScore: totalQuizzes ? Math.round(agg._avg.score ?? 0) : 0,
      totalXpEarned: Number(user?.xp ?? 0),
      totalTimeSpent: agg._sum.duration ?? 0,
      bestScore: agg._max.score ?? 0,
      streak: user?.streak ?? 0,
    });
  } catch (e) {
    return prismaError(e);
  }
}

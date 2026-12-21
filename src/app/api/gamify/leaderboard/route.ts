import { getLevelFromXp } from "@/lib/progress";
import { CONSISTENCY_BASELINE } from "@/lib/consistency";
import { rateLimit } from "@/lib/rate-limit";
import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { getOrLoad, CACHE_TTL } from "@/lib/cache";

/**
 * GET /api/gamify/leaderboard - XP leaderboard (authenticated only: it exposes
 * name/username/xp). Deterministic ranking: XP desc, then streak desc, then
 * earliest account first. Includes the caller's exact rank so a new user sees
 * their position even when off page 1.
 *
 * Response: { leaderboard, total, page, pages, me } (original contract).
 * Each entry also includes `careerScore` (0–100 readiness) and `xpScore`
 * (alias of `xp`) so the client-side composite ranking engine can re-rank
 * by Career Score + XP % + Consistency. `consistency` + `highestConsistencyRate`
 * come from the deterministic engine's persisted state in `user_performances`.
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const url = new URL(req.url);
    const page = Math.max(1, parseInt(url.searchParams.get("page") ?? "1", 10) || 1);
    const limit = Math.min(50, parseInt(url.searchParams.get("limit") ?? "25", 10) || 25);
    const skip = (page - 1) * limit;

    // Page rows + total are user-independent → short process-local cache
    // (`rs:lb:*`, 5s TTL) protects the board against bursts while the caller's
    // own rank/consistency below stays computed live on every request.
    const { users, total } = await getOrLoad(`rs:lb:page:${page}:${limit}`, CACHE_TTL.leaderboard, async () => {
      const [users, total] = await Promise.all([
        prisma.user.findMany({
          where: {
            banned: false,
            suspended: false,
          },
          orderBy: [{ xp: "desc" }, { streak: "desc" }, { created_at: "asc" }],
          take: limit,
          skip,
          select: {
            id: true,
            name: true,
            username: true,
            xp: true,
            streak: true,
            profile_image: true,
            target_role: true,
            created_at: true,
            performances: {
              select: { overallScore: true, consistencyScore: true, highestConsistencyRate: true },
            },
          },
        }),
        prisma.user.count({
          where: {
            banned: false,
            suspended: false,
          },
        }),
      ]);
      return { users, total };
    });
    const self = await prisma.user.findUnique({
      where: { id: session.id },
      select: { id: true, xp: true, streak: true, created_at: true },
    });

    const leaderboard = users.map((u, i) => ({
      rank: skip + i + 1,
      userId: u.id,
      name: u.name,
      username: u.username,
      xp: Number(u.xp ?? 0),
      xpScore: Number(u.xp ?? 0),
      level: getLevelFromXp(u.xp).level,
      streak: u.streak ?? 0,
      consistency: u.performances?.consistencyScore ?? CONSISTENCY_BASELINE,
      highestConsistencyRate: u.performances?.highestConsistencyRate ?? CONSISTENCY_BASELINE,
      careerScore: u.performances?.overallScore ?? 0,
      careerScorePercentage: u.performances?.overallScore ?? 0,
      avatar: u.profile_image,
      targetRole: u.target_role,
    }));

    let me: { rank: number; xp: number; xpScore: number; level: string; streak: number; consistency: number; highestConsistencyRate: number; careerScore: number; total: number } | null = null;
    if (self) {
      // Both reads depend only on `self` (not on each other) → one wave.
      const [ahead, selfPerf] = await Promise.all([
        prisma.user.count({
          where: {
            banned: false,
            suspended: false,
            OR: [
              { xp: { gt: self.xp ?? BigInt(0) } },
              { xp: self.xp ?? BigInt(0), streak: { gt: self.streak ?? 0 } },
              {
                xp: self.xp ?? BigInt(0),
                streak: self.streak ?? 0,
                created_at: { lt: self.created_at },
              },
            ],
          },
        }),
        prisma.userPerformance.findUnique({
          where: { userId: session.id },
          select: { overallScore: true, consistencyScore: true, highestConsistencyRate: true },
        }),
      ]);
      me = {
        rank: ahead + 1,
        xp: Number(self.xp ?? 0),
        xpScore: Number(self.xp ?? 0),
        level: getLevelFromXp(self.xp).level,
        streak: self.streak ?? 0,
        consistency: selfPerf?.consistencyScore ?? CONSISTENCY_BASELINE,
        highestConsistencyRate: selfPerf?.highestConsistencyRate ?? CONSISTENCY_BASELINE,
        careerScore: selfPerf?.overallScore ?? 0,
        total,
      };
    }

    return ok({ leaderboard, total, page, pages: Math.ceil(total / limit), me });
  } catch (e) {
    return prismaError(e);
  }
}

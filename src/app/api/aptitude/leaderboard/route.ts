import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

/** GET /api/aptitude/leaderboard - top 20 users by XP. */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const users = await prisma.user.findMany({
      orderBy: { xp: "desc" },
      take: 20,
      where: { verified: true, suspended: false },
      select: { id: true, name: true, username: true, xp: true, profile_image: true },
    });
    return ok({
      leaderboard: users.map((u, i) => ({
        rank: i + 1,
        isCurrentUser: u.id === session.id,
        name: u.name,
        username: u.username,
        xp: Number(u.xp || 0),
        avatar: u.profile_image,
      })),
    });
  } catch (e) {
    return prismaError(e);
  }
}

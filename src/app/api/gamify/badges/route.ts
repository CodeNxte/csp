import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { BADGES } from "@/lib/game";
import { rateLimit } from "@/lib/rate-limit";

/**
 * GET /api/gamify/badges - catalog with earned flags.
 *
 * The `Achievement` table is the catalog (admin-managed, seeded from the static
 * BADGES list, which remains the fallback). Earned state comes from
 * `badge_unlocks`, the single unlock store.
 * Response: { badges, earned, total } (preserved from the original service).
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const [catalogRows, unlocks] = await Promise.all([
      prisma.achievement.findMany({ where: { status: "active" }, orderBy: { name: "asc" } }),
      prisma.badgeUnlock.findMany({
        where: { userId: session.id },
        select: { badgeId: true, unlockedAt: true },
        orderBy: { unlockedAt: "desc" },
      }),
    ]);
    const catalog = catalogRows.length
      ? catalogRows.map((a) => ({
          id: a.badgeId,
          title: a.name,
          description: a.description,
          category: a.category,
          icon: a.icon,
          xpReward: a.xpReward,
        }))
      : BADGES.map((b) => ({
          id: b.id,
          title: b.name,
          description: b.description,
          category: b.category,
          icon: b.icon,
          xpReward: 0,
        }));
    const unlockById = new Map(unlocks.map((u) => [u.badgeId, u.unlockedAt]));
    const badges = catalog.map((b) => ({
      ...b,
      earned: unlockById.has(b.id),
      earnedAt: unlockById.get(b.id)?.toISOString() ?? null,
    }));
    const earnedIds = badges.filter((b) => b.earned).map((b) => b.id);
    return ok({ badges, earned: earnedIds.length, total: catalog.length });
  } catch (e) {
    return prismaError(e);
  }
}

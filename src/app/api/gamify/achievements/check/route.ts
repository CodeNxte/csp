import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { checkAndUnlockAchievements } from "@/lib/achievements";

/**
 * POST /api/gamify/achievements/check - evaluate and unlock earned badges.
 *
 * All unlock conditions live in src/lib/achievements.ts. Unlocks land in
 * `badge_unlocks` (single badge store) and each fresh unlock also awards the
 * catalog XP reward once, guarded by the ledger key. The identical evaluation
 * also runs automatically server-side after every activity XP award, so this
 * explicit endpoint is a backstop for progress earned before that wiring
 * existed.
 */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const user = await prisma.user.findUnique({
      where: { id: session.id },
      select: { id: true },
    });
    if (!user) return fail("User not found", 404);
    const { unlocked, totalBadgeCount } = await checkAndUnlockAchievements(user.id);
    return ok({
      newBadges: unlocked,
      totalBadges: totalBadgeCount,
      message:
        unlocked.length > 0
          ? `You unlocked ${unlocked.length} new badge(s)!`
          : "No new badges at this time.",
    });
  } catch (e) {
    return prismaError(e);
  }
}

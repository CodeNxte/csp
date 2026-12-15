import "server-only";

import { prisma } from "./db";
import { unlockedBadgeIds } from "./badges";

/**
 * The single definition of "a public profile exists" for a username.
 *
 * GET /api/data/public-profile/:username (the endpoint the /u/[username]
 * client component loads) and the /u/[username] server component both resolve
 * a username through this lookup, so the route's 404 and the page's
 * `notFound()` can never disagree about which usernames are live.
 *
 * The `select` is deliberately the same field list the API route returns: the
 * page only needs to know the row exists, so keeping one query keeps the two
 * answers identical instead of leaving two hand-written `where` clauses that
 * can drift.
 *
 * Suspended and banned accounts are excluded so a deactivated user's profile
 * becomes unreachable on every public surface, matching the candidates
 * explorer and the session guard posture.
 */
export async function findPublicProfileUser(username: string) {
  try {
    return await prisma.user.findFirst({
      where: { username, suspended: false, banned: false },
      select: {
        id: true, name: true, username: true, bio: true, location: true,
        target_role: true, profile_image: true, xp: true, streak: true,
        created_at: true,
      },
    });
  } catch (error) {
    console.error("[public-profile] findPublicProfileUser fallback:", error);
    return null;
  }
}

/** Public-profile extras shared by the /u/[username] route and page. */
export async function getPublicProfileBadges(userId: number): Promise<string[]> {
  return unlockedBadgeIds(prisma, userId);
}
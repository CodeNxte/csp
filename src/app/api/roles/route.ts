import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { getSessionUser } from "@/server/auth/auth";
import { rateLimit } from "@/lib/rate-limit";
import { getRoleCatalogViews } from "@/lib/roles.server";

export const runtime = "nodejs";

/**
 * GET /api/roles - all IT roles (database-driven).
 *
 * Authenticated: the full role catalog is admin-curated content. Its consumers
 * are the aptitude practice picker (/aptitude) and the skill engine (/skills),
 * both behind the proxy, so requiring a session breaks nothing and closes the
 * anonymous enumeration of the whole catalog.
 *
 * Served from the process-local role-catalog cache (`rs:roles:all`): repeat
 * reads resolve in <2ms with no database round-trip; admin content writes
 * invalidate it eagerly and CACHE_TTL.roles bounds any staleness.
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();

  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const views = await getRoleCatalogViews();
    return ok(views);
  } catch (e) {
    return prismaError(e);
  }
}

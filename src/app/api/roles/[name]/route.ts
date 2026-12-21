import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { getSessionUser } from "@/server/auth/auth";
import { rateLimit } from "@/lib/rate-limit";
import { getRoleCatalogViews } from "@/lib/roles.server";

export const runtime = "nodejs";

/**
 * GET /api/roles/:name - a specific role by title (case-insensitive).
 *
 * Authenticated, matching GET /api/roles: same admin-curated catalog, same
 * authenticated consumers (/explorers).
 *
 * Previously this scanned the entire role_catalog table on every request just
 * to find one row; it now resolves from the cached mapped catalog (`rs:roles:*`)
 * with a plain JS find - <2ms on repeat, zero database round-trips.
 */
export async function GET(req: Request, ctx: { params: Promise<{ name: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();

  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const { name } = await ctx.params;
  try {
    const needle = decodeURIComponent(name).toLowerCase();
    const views = await getRoleCatalogViews();
    const found = views.find((r) => r.title.toLowerCase() === needle) ?? null;
    return ok(found);
  } catch (e) {
    return prismaError(e);
  }
}

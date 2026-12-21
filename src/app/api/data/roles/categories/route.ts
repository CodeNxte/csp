import { prisma } from "@/server/db";
import { fail, ok, unauthorized } from "@/lib/api-response";
import { getSessionUser } from "@/server/auth/auth";
import { rateLimit } from "@/lib/rate-limit";

/**
 * GET /api/data/roles/categories - distinct role categories.
 *
 * Authenticated, matching GET /api/roles/categories: the same admin-curated role
 * catalog. Its only reader is `dataService.getRoleCategories()`, which has no
 * importer outside `services/roles.service.ts` - nothing renders it on a
 * public page.
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();

  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    // RoleCatalog is the single role catalog; the retired role_category_models
    // fallback is gone.
    const rows = await prisma.roleCatalog.findMany({ where: { status: "active" }, select: { category: true } });
    const cats = [...new Set(rows.map((r) => r.category).filter(Boolean))];
    return ok(cats.sort());
  } catch {
    return ok([]);
  }
}

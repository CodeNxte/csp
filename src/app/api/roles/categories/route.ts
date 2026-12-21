import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

/**
 * GET /api/roles/categories - all role category names.
 *
 * Authenticated, matching GET /api/roles: the same admin-curated role catalog,
 * read through `dataService.getRoleCategories()`. Every consumer lives on
 * /explorers - a prefix `src/proxy.ts` already gates.
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();

  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const rows = await prisma.roleCatalog.findMany({
      where: { status: "active" },
      select: { category: true },
    });
    return ok([...new Set(rows.map((r) => r.category))]);
  } catch (e) {
    return prismaError(e);
  }
}

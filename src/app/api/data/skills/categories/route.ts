import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { getDerivedSkillCategories } from "@/lib/skills";

/**
 * GET /api/data/skills/categories - skill category names.
 *
 * Authenticated: skills are derived from RoleCatalog. Its readers are
 * `dataService.getSkillCategories()` and `skillEngineService.getSkillCategories()`.
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();

  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const categories = await getDerivedSkillCategories();
    return ok(categories);
  } catch {
    return ok([]);
  }
}

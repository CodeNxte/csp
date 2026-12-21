import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { getDerivedSkillCategories } from "@/lib/skills";

export const runtime = "nodejs";

/**
 * GET /api/skills/categories - all skill categories.
 *
 * Authenticated: skills are derived from RoleCatalog skill arrays (the retired
 * SkillCatalog table is gone). Its only reader is
 * `skillEngineService.getSkillCategories()`, which has no importer outside
 * `services/skillEngine.service.ts`.
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();

  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const categories = await getDerivedSkillCategories();
    return ok(categories);
  } catch (e) {
    return prismaError(e);
  }
}

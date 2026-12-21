import { getSessionUser } from "@/server/auth/auth";
import { rateLimit } from "@/lib/rate-limit";
import { fail, ok, unauthorized } from "@/lib/api-response";
import { getDerivedSkills } from "@/lib/skills";

/**
 * GET /api/content/skills - nested skill tree.
 *
 * Skills are derived from RoleCatalog skill arrays (the retired SkillCatalog
 * table is gone). Authenticated: admin-curated content with no public reader.
 * Its only reader is `contentService.getSkills()`, reached through
 * `services/content.service.ts`.
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();

  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const skills = await getDerivedSkills();
    const result: Record<string, { topics: Record<string, { levels: unknown }> }> = {};
    for (const row of skills) {
      if (!result[row.category]) result[row.category] = { topics: {} };
      result[row.category].topics[row.name] = { levels: row.levels || {} };
    }
    return ok(result);
  } catch {
    return ok({});
  }
}

import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { getDerivedSkills } from "@/lib/skills";

type Ctx = { params: Promise<{ name: string }> };

/**
 * GET /api/data/skills/category/:name - topics for one skill category.
 *
 * Authenticated: skills are derived from RoleCatalog.
 */
export async function GET(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();

  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const name = decodeURIComponent((await ctx.params).name);
  try {
    const skills = await getDerivedSkills();
    const topics: Record<string, unknown> = {};
    for (const s of skills) {
      if (s.category === name) {
        topics[s.name] = {
          description: s.description,
          levels: s.levels || {},
          prerequisites: s.prerequisites || [],
          resources: s.resources || null,
        };
      }
    }
    return ok(topics);
  } catch {
    return ok({});
  }
}

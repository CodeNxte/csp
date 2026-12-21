import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { getDerivedSkills } from "@/lib/skills";

type Ctx = { params: Promise<{ category: string; skill: string }> };

/**
 * GET /api/data/skills/detail/:category/:skill - one skill's detail payload.
 *
 * Authenticated: skills are derived from RoleCatalog.
 */
export async function GET(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();

  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const { category, skill } = await ctx.params;
  const categoryName = decodeURIComponent(category);
  const skillName = decodeURIComponent(skill);
  try {
    const skills = await getDerivedSkills();
    const match = skills.find((s) => s.category === categoryName && s.name.toLowerCase() === skillName.toLowerCase());
    if (match) {
      return ok({
        description: match.description || "",
        levels: match.levels || {},
        prerequisites: match.prerequisites || [],
        resources: match.resources || null,
      });
    }
    return ok({});
  } catch {
    return ok({});
  }
}

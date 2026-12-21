import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { getDerivedSkills } from "@/lib/skills";

/**
 * GET /api/data/skills - skill tree {category: {topics: {name: {...}}}}.
 *
 * Authenticated: skills are derived from RoleCatalog. Its consumers are
 * `features/admin/AdminDashboard/components/RolesPanel.tsx` (/admin) and
 * `dataService.getSkills()`, reached through `services/skills.service.ts`.
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();

  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const skills = await getDerivedSkills();
    const tree: Record<string, { topics: Record<string, unknown> }> = {};
    for (const s of skills) {
      if (!tree[s.category]) tree[s.category] = { topics: {} };
      tree[s.category].topics[s.name] = {
        description: s.description,
        levels: s.levels || {},
        prerequisites: s.prerequisites || [],
        resources: s.resources || null,
      };
    }
    return ok(tree);
  } catch {
    return ok({});
  }
}

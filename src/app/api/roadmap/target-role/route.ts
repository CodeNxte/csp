import { ok, fail, prismaError, unauthorized } from "@/lib/api-response";
import { getSessionUser } from "@/server/auth/auth";
import { rateLimit } from "@/lib/rate-limit";
import { profileIncompleteResponse } from "@/lib/profile-gate";
import { buildTargetRoleRoadmap, resolveTargetRoleForUser } from "@/lib/target-role-roadmap";

export const runtime = "nodejs";

/**
 * GET /api/roadmap/target-role - the Main Target Role Roadmap.
 *
 * Returns the permanent, FULL start-to-end Target Role curriculum for the
 * user's target role (strict mustHave / coreTopics / goodToHave scope),
 * enriched with the additive 50%-benchmark practice state. Read-only by
 * design: this view is never truncated by a user's fed skills and never
 * deleted, replaced or overwritten by a Skill Test result - official Skill
 * Score calculations live exclusively in the Skill Test Area.
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const gate = await profileIncompleteResponse(req, session);
  if (gate) return gate;

  const url = new URL(req.url);
  const roleParam = (url.searchParams.get("targetRole") || "").trim().slice(0, 120) || null;

  try {
    const targetRole = await resolveTargetRoleForUser(session.id, roleParam);
    if (!targetRole) {
      return fail("Select a target role first. Go to your profile settings to set one.", 400);
    }
    const view = await buildTargetRoleRoadmap(session.id, targetRole);
    if (!view) {
      return fail(`Role "${targetRole}" not found in the catalog. Choose a valid IT role.`, 404);
    }
    return ok(view);
  } catch (e) {
    return prismaError(e);
  }
}

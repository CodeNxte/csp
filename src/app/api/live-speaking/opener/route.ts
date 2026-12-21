import { getSessionUser } from "@/server/auth/auth";
import { ok, unauthorized } from "@/lib/api-response";

/**
 * GET /api/live-speaking/opener - Sphere's fixed opening line (port of routes.live.js opener).
 */
export const SPHERE_OPENER =
  "Hi! I'm Sphere, your AI speaking partner. What would you like to talk about today - work, a recent project, interview prep, or anything on your mind?";

export const NOVA_OPENER = SPHERE_OPENER;

export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  return ok({ opener: SPHERE_OPENER });
}

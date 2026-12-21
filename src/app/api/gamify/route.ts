import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, unauthorized } from "@/lib/api-response";
import { getProgressState } from "@/lib/progress";
import { rateLimit } from "@/lib/rate-limit";

/**
 * GET /api/gamify - progress single source of truth (xp/level/streak/badges).
 * Wire shape preserved from the original service so every UI surface that
 * reads `levelProgress.percent` / `.needed` / `.intoLevel` keeps working.
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const progress = await getProgressState(session.id);
    if (!progress) return unauthorized();
    return ok(progress);
  } catch (e) {
    console.error("[api/gamify]", e);
    return fail("Internal server error", 500);
  }
}

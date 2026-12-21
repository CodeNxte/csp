import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { getOrInitializePerformance } from "@/lib/career-score";

/** GET /api/performance - user performance (auth + rate-limit). */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const result = await getOrInitializePerformance(session.id);
    return ok(result);
  } catch (e) {
    return prismaError(e);
  }
}

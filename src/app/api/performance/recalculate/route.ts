import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { recalculateAndPersistCareerScore } from "@/lib/career-score";

/** POST /api/performance/recalculate - force recalculation of user performance scores. */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const result = await recalculateAndPersistCareerScore(session.id);
    return ok(result);
  } catch (e) {
    return prismaError(e);
  }
}

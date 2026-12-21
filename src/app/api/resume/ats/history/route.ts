import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { getAtsAnalysisHistory } from "@/lib/ats-service";

/**
 * GET /api/resume/ats/history - Paginated ATS analysis history.
 *
 * Query params:
 * - `type`: "general" | "role_based" | "all" (default: "all")
 * - `page`: integer page (default: 1)
 * - `limit`: integer limit (default: 10)
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();

  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  try {
    const url = new URL(req.url);
    const rawType = url.searchParams.get("type");
    const type = rawType === "general" || rawType === "role_based" ? rawType : "all";
    const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(url.searchParams.get("limit") || "10", 10) || 10));

    const result = await getAtsAnalysisHistory({
      userId: session.id,
      type,
      page,
      limit,
    });

    return ok(result);
  } catch (e) {
    return prismaError(e);
  }
}

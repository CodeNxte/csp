import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { fail, forbidden, ok, unauthorized } from "@/lib/api-response";
import { clearErrorLogs, getErrorLogs } from "@/lib/error-log";
import { rateLimit } from "@/lib/rate-limit";

/** GET/DELETE /api/admin/error-logs - bounded in-memory error log. */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const url = new URL(req.url);
  return ok(
    getErrorLogs({
      limit: Number(url.searchParams.get("limit")) || 50,
      offset: Number(url.searchParams.get("offset")) || 0,
      category: url.searchParams.get("category") || undefined,
    }),
  );
}

export async function DELETE(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  clearErrorLogs();
  return ok({ message: "Error logs cleared" });
}


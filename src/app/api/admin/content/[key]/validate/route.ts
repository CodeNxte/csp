import { getSessionUser, isAdminRole } from "@/server/auth/auth";
import { fail, forbidden, notFound, ok, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { isKey, validateRows, type AnyRec } from "@/lib/admin-content";

type Ctx = { params: Promise<{ key: string }> };

/** POST /api/admin/content/:key/validate - dry-run validation, no DB writes. */
export async function POST(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isAdminRole(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const key = (await ctx.params).key;
  if (!isKey(key)) return notFound("Unknown content collection");
  const body = ((await req.json().catch(() => ({}))) || {}) as { data?: AnyRec };
  try {
    const rows = Array.isArray(body.data) ? body.data : body;
    return ok(validateRows(key, rows));
  } catch (e) {
    const err = e as Error & { status?: number };
    return fail(err.message || "Validation failed", err.status || 400);
  }
}

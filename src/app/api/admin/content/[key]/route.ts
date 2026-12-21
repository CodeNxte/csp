import { prisma } from "@/server/db";
import { getSessionUser, isAdminRole } from "@/server/auth/auth";
import { created, fail, forbidden, notFound, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { createRow, isKey, listRows, type AnyRec } from "@/lib/admin-content";
import { invalidateContentCaches } from "@/lib/cache";

type Ctx = { params: Promise<{ key: string }> };

/** GET /api/admin/content/:key - paginated collection list (admin/content_admin). */
export async function GET(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isAdminRole(session.role)) return forbidden("Admin access required");
  const key = (await ctx.params).key;
  if (!isKey(key)) return notFound("Unknown content collection");
  const url = new URL(req.url);
  const page = Math.max(1, parseInt(url.searchParams.get("page") ?? "1", 10) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(url.searchParams.get("pageSize") ?? "50", 10) || 50));
  try {
    const result = await listRows(key, (url.searchParams.get("search") || "").trim(), (page - 1) * pageSize, pageSize, url.searchParams);
    return ok(result.rows, 200, {
      pagination: { page, pageSize, total: result.total, pages: Math.max(1, Math.ceil(result.total / pageSize)) },
    });
  } catch (e) {
    return prismaError(e);
  }
}

/** POST /api/admin/content/:key - create one row (audited). */
export async function POST(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isAdminRole(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const key = (await ctx.params).key;
  if (!isKey(key)) return notFound("Unknown content collection");
  const body = ((await req.json().catch(() => ({}))) || {}) as AnyRec;
  try {
    const row = await createRow(key, body);
    await prisma.auditLog
      .create({ data: { adminId: session.id, adminName: session.email, action: `Created ${key}`, target: `content/${key}`, severity: "info" } })
      .catch(() => {});
    // Derived student-facing caches (role catalog, bank metadata, aptitude
    // config, daily challenge) must never serve a just-written collection.
    invalidateContentCaches(key);
    return created(row);
  } catch (e) {
    const err = e as Error & { status?: number };
    return fail(err.message || "Create failed", err.status || 400);
  }
}

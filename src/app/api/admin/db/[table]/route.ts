import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { fail, forbidden, notFound, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { adminDelegate, adminIsReadOnly, adminModelAllowed, adminSanitize, adminSanitizeWrite } from "@/lib/admin-db";
import { writeAdminAudit } from "@/lib/admin-audit";

type Rec = Record<string, unknown>;

type Ctx = { params: Promise<{ table: string }> };

/** GET/POST /api/admin/db/:table - paginated explorer or create row. */
export async function GET(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const table = (await ctx.params).table;
  if (!adminModelAllowed(table)) return notFound(`Unknown table: ${table}`);
  const delegate = adminDelegate(table);
  if (!delegate) return fail("Table not available", 400);
  const url = new URL(req.url);
  const page = Math.max(1, Number(url.searchParams.get("page")) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get("pageSize")) || 20));
  const search = (url.searchParams.get("search") || "").trim();
  const where = search ? { OR: [{ name: { contains: search, mode: "insensitive" } }, { title: { contains: search, mode: "insensitive" } }, { email: { contains: search, mode: "insensitive" } }, { word: { contains: search, mode: "insensitive" } }, { question: { contains: search, mode: "insensitive" } }] } : {};
  try {
    const [total, rows] = await Promise.all([delegate.count({ where }), delegate.findMany({ where, skip: (page - 1) * pageSize, take: pageSize, orderBy: { id: "desc" } })]);
    return ok({ rows: rows.map((row) => adminSanitize(table, row)), pagination: { page, pageSize, total, pages: Math.max(1, Math.ceil(total / pageSize)) } });
  } catch (e) {
    return prismaError(e);
  }
}

export async function POST(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const table = (await ctx.params).table;
  if (!adminModelAllowed(table)) return notFound(`Unknown table: ${table}`);
  if (adminIsReadOnly(table)) return forbidden(`${table} is read-only in the admin explorer`);
  const delegate = adminDelegate(table);
  if (!delegate?.create) return fail("Table not available", 400);
  const body = (await req.json().catch(() => ({}))) as Rec;
  const { data, blocked, hint } = adminSanitizeWrite(table, body);
  if (blocked.length) return fail(`Field(s) not editable here: ${blocked.join(", ")}. ${hint ?? ""}`.trim(), 400);
  try {
    const row = await delegate.create({ data });
    await writeAdminAudit({
      actor: session,
      action: `Created row in ${table} (db explorer)`,
      target: "db-explorer",
      entity: table,
      entityId: (row as { id?: number | string })?.id ?? null,
      after: data,
      req,
      severity: "warning",
    });
    return ok(adminSanitize(table, row), 201);
  } catch (e) {
    return prismaError(e);
  }
}

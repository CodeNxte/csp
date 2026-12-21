import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { fail, forbidden, notFound, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { adminDelegate, adminIsReadOnly, adminModelAllowed, adminSanitize, adminSanitizeWrite } from "@/lib/admin-db";
import { writeAdminAudit } from "@/lib/admin-audit";

type Ctx = { params: Promise<{ table: string; id: string }> };

/** GET/PATCH/DELETE /api/admin/db/:table/:id - single-row explorer operations. */
export async function GET(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const { table, id: rawId } = await ctx.params;
  if (!adminModelAllowed(table)) return notFound(`Unknown table: ${table}`);
  const id = toIntId(rawId);
  if (id === null) return fail("Invalid ID format", 400);
  const delegate = adminDelegate(table);
  if (!delegate?.findUnique) return fail("Table not available", 400);
  try {
    const row = await delegate.findUnique({ where: { id } });
    if (!row) return notFound("Record not found");
    return ok(adminSanitize(table, row));
  } catch (e) {
    return prismaError(e);
  }
}

export async function PATCH(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const { table, id: rawId } = await ctx.params;
  if (!adminModelAllowed(table)) return notFound(`Unknown table: ${table}`);
  if (adminIsReadOnly(table)) return forbidden(`${table} is read-only in the admin explorer`);
  const id = toIntId(rawId);
  if (id === null) return fail("Invalid ID format", 400);
  const delegate = adminDelegate(table);
  if (!delegate?.update) return fail("Table not available", 400);
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const { data, blocked, hint } = adminSanitizeWrite(table, body);
  if (blocked.length) return fail(`Field(s) not editable here: ${blocked.join(", ")}. ${hint ?? ""}`.trim(), 400);
  if (!Object.keys(data).length) return fail("No editable fields provided", 400);
  try {
    const before = await delegate.findUnique?.({ where: { id } });
    const row = await delegate.update({ where: { id }, data });
    await writeAdminAudit({
      actor: session,
      action: `Updated row in ${table} (db explorer)`,
      target: "db-explorer",
      entity: table,
      entityId: id,
      before: before ?? null,
      after: data,
      req,
      severity: "warning",
    });
    return ok(adminSanitize(table, row));
  } catch (e) {
    return prismaError(e);
  }
}

export async function DELETE(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const { table, id: rawId } = await ctx.params;
  if (!adminModelAllowed(table)) return notFound(`Unknown table: ${table}`);
  if (adminIsReadOnly(table)) return forbidden(`${table} is read-only in the admin explorer`);
  if (["Payment", "Invoice", "Subscription", "BillingWebhookEvent"].includes(table)) return forbidden(`${table} is immutable. Use refund/void flows, not delete.`);
  const id = toIntId(rawId);
  if (id === null) return fail("Invalid ID format", 400);
  const delegate = adminDelegate(table);
  if (!delegate?.delete) return fail("Table not available", 400);
  try {
    const before = await delegate.findUnique?.({ where: { id } });
    await delegate.delete({ where: { id } });
    await writeAdminAudit({
      actor: session,
      action: `Deleted row in ${table} (db explorer)`,
      target: "db-explorer",
      entity: table,
      entityId: id,
      before: before ?? null,
      req,
      severity: "critical",
    });
    return ok({ message: "Record deleted" });
  } catch (e) {
    return prismaError(e);
  }
}

import { prisma } from "@/server/db";
import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { fail, forbidden, notFound, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { writeAdminAudit } from "@/lib/admin-audit";

const NOTIFICATION_TYPES = ["system", "ai", "info", "success", "warning", "challenge", "achievement", "roadmap"] as const;

type Ctx = { params: Promise<{ id: string }> };

function view(t: {
  id: number; key: string; name: string; type: string; title: string; message: string;
  description: string | null; status: string; updated_at: Date;
}) {
  return {
    id: t.id, key: t.key, name: t.name, type: t.type, title: t.title, message: t.message,
    description: t.description, status: t.status, updatedAt: t.updated_at,
  };
}

/** GET /api/admin/notification-templates/:id (admin/super_admin). */
export async function GET(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound("Template not found");
  try {
    const row = await prisma.notificationTemplate.findUnique({ where: { id } });
    if (!row) return notFound("Template not found");
    return ok(view(row));
  } catch (e) {
    return prismaError(e);
  }
}

/** PATCH /api/admin/notification-templates/:id (admin/super_admin). */
export async function PATCH(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound("Template not found");
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const data: Record<string, unknown> = {};
  if (body.name !== undefined) {
    if (typeof body.name !== "string" || !body.name.trim()) return fail("Name cannot be empty", 400);
    data.name = body.name.trim();
  }
  if (body.title !== undefined) {
    if (typeof body.title !== "string" || !body.title.trim()) return fail("Title cannot be empty", 400);
    data.title = body.title.trim();
  }
  if (body.message !== undefined) {
    if (typeof body.message !== "string" || !body.message.trim()) return fail("Message cannot be empty", 400);
    data.message = body.message;
  }
  if (body.type !== undefined) {
    if (!NOTIFICATION_TYPES.includes(body.type as (typeof NOTIFICATION_TYPES)[number])) {
      return fail(`Type must be one of: ${NOTIFICATION_TYPES.join(", ")}`, 400);
    }
    data.type = body.type;
  }
  if (body.description !== undefined) {
    data.description = typeof body.description === "string" ? body.description.slice(0, 500) : null;
  }
  if (body.status !== undefined) {
    if (body.status !== "active" && body.status !== "inactive") return fail("Status must be active or inactive", 400);
    data.status = body.status;
  }
  if (!Object.keys(data).length) return fail("No editable fields provided", 400);
  try {
    const before = await prisma.notificationTemplate.findUnique({ where: { id } });
    if (!before) return notFound("Template not found");
    const row = await prisma.notificationTemplate.update({ where: { id }, data });
    await writeAdminAudit({
      actor: session,
      action: "Updated notification template",
      target: "notification-templates",
      entity: "NotificationTemplate",
      entityId: id,
      before: { key: before.key, name: before.name, status: before.status },
      after: { key: row.key, name: row.name, status: row.status },
      req,
    });
    return ok(view(row));
  } catch (e) {
    return prismaError(e);
  }
}

/** DELETE /api/admin/notification-templates/:id (admin/super_admin). */
export async function DELETE(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound("Template not found");
  try {
    const before = await prisma.notificationTemplate.findUnique({ where: { id } });
    if (!before) return notFound("Template not found");
    await prisma.notificationTemplate.delete({ where: { id } });
    await writeAdminAudit({
      actor: session,
      action: "Deleted notification template",
      target: "notification-templates",
      entity: "NotificationTemplate",
      entityId: id,
      before: { key: before.key, name: before.name },
      req,
      severity: "warning",
    });
    return ok({ message: "Template deleted" });
  } catch (e) {
    return prismaError(e);
  }
}

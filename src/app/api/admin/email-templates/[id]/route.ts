import { prisma } from "@/server/db";
import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { fail, forbidden, notFound, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { writeAdminAudit } from "@/lib/admin-audit";

const MAX_BODY = 50000;

type Ctx = { params: Promise<{ id: string }> };

function view(t: {
  id: number; key: string; name: string; subject: string; bodyHtml: string; bodyText: string;
  description: string | null; variables: string[]; status: string; updated_at: Date;
}) {
  return {
    id: t.id, key: t.key, name: t.name, subject: t.subject,
    bodyHtml: t.bodyHtml, bodyText: t.bodyText,
    description: t.description, variables: t.variables,
    status: t.status, updatedAt: t.updated_at,
  };
}

/** GET /api/admin/email-templates/:id (admin/super_admin). */
export async function GET(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound("Template not found");
  try {
    const row = await prisma.emailTemplate.findUnique({ where: { id } });
    if (!row) return notFound("Template not found");
    return ok(view(row));
  } catch (e) {
    return prismaError(e);
  }
}

/** PATCH /api/admin/email-templates/:id (admin/super_admin). */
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
  if (body.subject !== undefined) {
    if (typeof body.subject !== "string" || !body.subject.trim()) return fail("Subject cannot be empty", 400);
    data.subject = body.subject.trim();
  }
  if (body.bodyHtml !== undefined) {
    if (typeof body.bodyHtml !== "string" || !body.bodyHtml.trim()) return fail("HTML body cannot be empty", 400);
    if (body.bodyHtml.length > MAX_BODY) return fail("HTML body is too long", 400);
    data.bodyHtml = body.bodyHtml;
  }
  if (body.bodyText !== undefined) {
    if (typeof body.bodyText !== "string") return fail("Text body must be a string", 400);
    data.bodyText = body.bodyText;
  }
  if (body.description !== undefined) {
    data.description = typeof body.description === "string" ? body.description.slice(0, 500) : null;
  }
  if (body.variables !== undefined) {
    data.variables = Array.isArray(body.variables)
      ? body.variables.filter((v): v is string => typeof v === "string").slice(0, 30)
      : [];
  }
  if (body.status !== undefined) {
    if (body.status !== "active" && body.status !== "inactive") return fail("Status must be active or inactive", 400);
    data.status = body.status;
  }
  if (!Object.keys(data).length) return fail("No editable fields provided", 400);
  try {
    const before = await prisma.emailTemplate.findUnique({ where: { id } });
    if (!before) return notFound("Template not found");
    const row = await prisma.emailTemplate.update({ where: { id }, data });
    await writeAdminAudit({
      actor: session,
      action: "Updated email template",
      target: "email-templates",
      entity: "EmailTemplate",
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

/** DELETE /api/admin/email-templates/:id (admin/super_admin). */
export async function DELETE(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound("Template not found");
  try {
    const before = await prisma.emailTemplate.findUnique({ where: { id } });
    if (!before) return notFound("Template not found");
    await prisma.emailTemplate.delete({ where: { id } });
    await writeAdminAudit({
      actor: session,
      action: "Deleted email template",
      target: "email-templates",
      entity: "EmailTemplate",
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

import { prisma } from "@/server/db";
import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { fail, forbidden, notFound, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { writeAdminAudit } from "@/lib/admin-audit";
import { normalizeEmail } from "@/server/auth/bans";

type Ctx = { params: Promise<{ id: string }> };

function view(t: {
  id: number;
  email: string;
  reason: string;
  adminNotes: string | null;
  bannedBy: number | null;
  bannedAt: Date;
  unbannedAt: Date | null;
  unbannedBy: number | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: t.id,
    email: t.email,
    reason: t.reason,
    adminNotes: t.adminNotes,
    bannedBy: t.bannedBy,
    bannedAt: t.bannedAt,
    unbannedAt: t.unbannedAt,
    unbannedBy: t.unbannedBy,
    isActive: t.isActive,
    createdAt: t.createdAt,
    updatedAt: t.updatedAt,
  };
}

/** GET /api/admin/banned-users/:id (admin/super_admin). */
export async function GET(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound("Ban record not found");
  try {
    const row = await prisma.bannedUser.findUnique({
      where: { id },
      include: {
        bannedByAdmin: { select: { id: true, email: true, name: true } },
        unbannedByAdmin: { select: { id: true, email: true, name: true } },
      },
    });
    if (!row) return notFound("Ban record not found");
    return ok(view(row));
  } catch (e) {
    return prismaError(e);
  }
}

/** PATCH /api/admin/banned-users/:id - update reason/notes, or unban (admin/super_admin). */
export async function PATCH(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound("Ban record not found");

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const data: Record<string, unknown> = {};

  if (body.reason !== undefined) {
    if (typeof body.reason !== "string" || !body.reason.trim()) return fail("Reason cannot be empty", 400);
    data.reason = body.reason.trim().slice(0, 500);
  }
  if (body.adminNotes !== undefined) {
    data.adminNotes = typeof body.adminNotes === "string" ? body.adminNotes.trim().slice(0, 2000) : null;
  }
  if (body.email !== undefined) {
    const newEmail = typeof body.email === "string" ? normalizeEmail(body.email) : "";
    if (!newEmail) return fail("Invalid email", 400);
    data.email = newEmail;
  }
  // `unban: true` lifts the ban (marks inactive, records who/when).
  if (body.unban === true) {
    data.isActive = false;
    data.unbannedAt = new Date();
    data.unbannedBy = session.id;
  }
  // `reban: true` re-activates an inactive ban.
  if (body.reban === true) {
    data.isActive = true;
    data.unbannedAt = null;
    data.unbannedBy = null;
  }

  if (!Object.keys(data).length) return fail("No editable fields provided", 400);

  try {
    const before = await prisma.bannedUser.findUnique({ where: { id } });
    if (!before) return notFound("Ban record not found");
    const row = await prisma.bannedUser.update({ where: { id }, data });

    await writeAdminAudit({
      actor: session,
      action: data.unban === false ? "Updated ban" : "Unbanned user",
      target: "banned-users",
      entity: "BannedUser",
      entityId: id,
      before: { email: before.email, reason: before.reason, isActive: before.isActive },
      after: { email: data.email ?? before.email, reason: data.reason ?? before.reason, isActive: data.isActive ?? before.isActive },
      req,
      severity: data.isActive === false ? "warning" : "info",
    });

    // If we unbanned and the email belongs to an existing user, clear the banned flag.
    if (data.isActive === false) {
      void prisma.user.updateMany({ where: { email: before.email }, data: { banned: false } }).catch(() => {});
    }

    return ok(view(row));
  } catch (e: unknown) {
    const err = e as { code?: string };
    if (err?.code === "P2002") {
      return fail("A ban already exists for this email", 409);
    }
    return prismaError(e);
  }
}

/** DELETE /api/admin/banned-users/:id - delete the ban record (admin/super_admin). */
export async function DELETE(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound("Ban record not found");
  try {
    const before = await prisma.bannedUser.findUnique({ where: { id } });
    if (!before) return notFound("Ban record not found");
    await prisma.bannedUser.delete({ where: { id } });
    await writeAdminAudit({
      actor: session,
      action: "Deleted ban record",
      target: "banned-users",
      entity: "BannedUser",
      entityId: id,
      before: { email: before.email, reason: before.reason, isActive: before.isActive },
      req,
      severity: "warning",
    });
    return ok({ message: "Ban record deleted" });
  } catch (e) {
    return prismaError(e);
  }
}

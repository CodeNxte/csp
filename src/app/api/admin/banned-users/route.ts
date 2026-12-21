import { prisma } from "@/server/db";
import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { created, fail, forbidden, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { writeAdminAudit } from "@/lib/admin-audit";
import { normalizeEmail } from "@/server/auth/bans";

const MAX_REASON = 500;
const MAX_NOTES = 2000;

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

/** GET /api/admin/banned-users - list banned emails (admin/super_admin, paginated + search). */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const url = new URL(req.url);
  const search = url.searchParams.get("search") ?? "";
  const page = Math.max(1, parseInt(url.searchParams.get("page") ?? "1", 10) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(url.searchParams.get("pageSize") ?? "20", 10) || 20));
  const active = url.searchParams.get("active");

   const where: Record<string, unknown> = {};
  if (search) {
    where.OR = [
      { email: { contains: search, mode: "insensitive" } },
      { reason: { contains: search, mode: "insensitive" } },
    ];
  }
  if (active === "true") where.isActive = true;
  else if (active === "false") where.isActive = false;

  try {
    const [rows, total, activeCount] = await Promise.all([
      prisma.bannedUser.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          bannedByAdmin: { select: { id: true, email: true, name: true } },
          unbannedByAdmin: { select: { id: true, email: true, name: true } },
        },
      }),
      prisma.bannedUser.count({ where }),
      prisma.bannedUser.count({ where: { ...where, isActive: true } }),
    ]);

    return ok(rows.map(view), 200, { pagination: { page, pageSize, total, active: activeCount } });
  } catch (e) {
    return prismaError(e);
  }
}

/** POST /api/admin/banned-users - create a new ban (admin/super_admin). */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const email = typeof body.email === "string" ? normalizeEmail(body.email) : "";
  if (!email) return fail("A valid email address is required", 400, { errorCode: "INVALID_EMAIL" });

  const reason = typeof body.reason === "string" ? body.reason.trim().slice(0, MAX_REASON) : "";
  if (!reason) return fail("A ban reason is required", 400);

  const adminNotes = typeof body.adminNotes === "string" ? body.adminNotes.trim().slice(0, MAX_NOTES) : null;

  try {
    // Check for an existing active ban on this email.
    const existing = await prisma.bannedUser.findUnique({
      where: { email },
      select: { id: true, isActive: true },
    });

    if (existing) {
      if (existing.isActive) {
        return fail("This email is already banned", 409, { errorCode: "BAN_ALREADY_ACTIVE" });
      }
      // Reactivate the existing ban record.
      const row = await prisma.bannedUser.update({
        where: { id: existing.id },
        data: {
          reason,
          adminNotes,
          bannedBy: session.id,
          bannedAt: new Date(),
          isActive: true,
          unbannedAt: null,
          unbannedBy: null,
        },
      });
      await writeAdminAudit({
        actor: session,
        action: "Reactivated ban",
        target: "banned-users",
        entity: "BannedUser",
        entityId: row.id,
        after: { email: row.email, reason, isActive: true },
        req,
        severity: "warning",
      });
      return created(view(row));
    }

    // New ban.
    const row = await prisma.bannedUser.create({
      data: {
        email,
        reason,
        adminNotes,
        bannedBy: session.id,
        isActive: true,
      },
    });

    await writeAdminAudit({
      actor: session,
      action: "Banned user",
      target: "banned-users",
      entity: "BannedUser",
      entityId: row.id,
      after: { email: row.email, reason, isActive: true },
      req,
      severity: "warning",
    });

    return created(view(row));
  } catch (e) {
    return prismaError(e);
  }
}

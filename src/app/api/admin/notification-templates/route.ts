import { prisma } from "@/server/db";
import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { created, fail, forbidden, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { writeAdminAudit } from "@/lib/admin-audit";

const NOTIFICATION_TYPES = ["system", "ai", "info", "success", "warning", "challenge", "achievement", "roadmap"] as const;

function view(t: {
  id: number; key: string; name: string; type: string; title: string; message: string;
  description: string | null; status: string; updated_at: Date;
}) {
  return {
    id: t.id, key: t.key, name: t.name, type: t.type, title: t.title, message: t.message,
    description: t.description, status: t.status, updatedAt: t.updated_at,
  };
}

/** GET /api/admin/notification-templates (admin/super_admin). */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const url = new URL(req.url);
  const status = url.searchParams.get("status");
  try {
    const rows = await prisma.notificationTemplate.findMany({
      where: status ? { status } : {},
      orderBy: { key: "asc" },
    });
    return ok(rows.map(view));
  } catch (e) {
    return prismaError(e);
  }
}

/** POST /api/admin/notification-templates (admin/super_admin). */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const key = typeof body.key === "string" ? body.key.trim() : "";
  if (!key || !/^[\w\-.]+$/.test(key) || key.length > 120) {
    return fail("Key is required (letters, numbers, _ - . only, max 120 chars)", 400);
  }
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const message = typeof body.message === "string" ? body.message : "";
  if (!name || !title || !message.trim()) return fail("Name, title and message are required", 400);
  const type = NOTIFICATION_TYPES.includes(body.type as (typeof NOTIFICATION_TYPES)[number])
    ? (body.type as string)
    : "system";
  try {
    const row = await prisma.notificationTemplate.create({
      data: {
        key, name, title, message, type,
        description: typeof body.description === "string" ? body.description.slice(0, 500) : null,
        status: body.status === "inactive" ? "inactive" : "active",
      },
    });
    await writeAdminAudit({
      actor: session,
      action: "Created notification template",
      target: "notification-templates",
      entity: "NotificationTemplate",
      entityId: row.id,
      after: { key: row.key },
      req,
    });
    return created(view(row));
  } catch (e) {
    return prismaError(e);
  }
}

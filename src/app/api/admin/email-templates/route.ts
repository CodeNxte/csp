import { prisma } from "@/server/db";
import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { created, fail, forbidden, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { writeAdminAudit } from "@/lib/admin-audit";

const MAX_KEY = 120;
const MAX_BODY = 50000;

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

/** GET /api/admin/email-templates - list email templates (admin/super_admin). */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const url = new URL(req.url);
  const status = url.searchParams.get("status");
  try {
    const rows = await prisma.emailTemplate.findMany({
      where: status ? { status } : {},
      orderBy: { key: "asc" },
    });
    return ok(rows.map(view));
  } catch (e) {
    return prismaError(e);
  }
}

/** POST /api/admin/email-templates - create a template (admin/super_admin). */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const body = (await req.json().catch(() => ({}))) as {
    key?: unknown; name?: unknown; subject?: unknown;
    bodyHtml?: unknown; bodyText?: unknown; description?: unknown; variables?: unknown; status?: unknown;
  };
  const key = typeof body.key === "string" ? body.key.trim() : "";
  if (!key || !/^[\w\-.]+$/.test(key) || key.length > MAX_KEY) {
    return fail("Key is required (letters, numbers, _ - . only, max 120 chars)", 400);
  }
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const subject = typeof body.subject === "string" ? body.subject.trim() : "";
  const bodyHtml = typeof body.bodyHtml === "string" ? body.bodyHtml : "";
  if (!name || !subject || !bodyHtml.trim()) {
    return fail("Name, subject and HTML body are required", 400);
  }
  if (bodyHtml.length > MAX_BODY) return fail("HTML body is too long", 400);
  const status = body.status === "inactive" ? "inactive" : "active";
  try {
    const row = await prisma.emailTemplate.create({
      data: {
        key, name, subject, bodyHtml, status,
        bodyText: typeof body.bodyText === "string" ? body.bodyText : "",
        description: typeof body.description === "string" ? body.description.slice(0, 500) : null,
        variables: Array.isArray(body.variables) ? body.variables.filter((v): v is string => typeof v === "string").slice(0, 30) : [],
      },
    });
    await writeAdminAudit({
      actor: session,
      action: "Created email template",
      target: "email-templates",
      entity: "EmailTemplate",
      entityId: row.id,
      after: { key: row.key },
      req,
    });
    return created(view(row));
  } catch (e) {
    return prismaError(e);
  }
}

import { prisma } from "@/server/db";
import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { created, fail, forbidden, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { writeAdminAudit } from "@/lib/admin-audit";
import { ensureBuiltinTemplates, sanitizeTemplateDefinition } from "@/lib/resume-templates";

function view(t: {
  id: number; templateId: string; name: string; description: string | null;
  category: string; atsLevel: string; status: string; sortOrder: number;
  definition: unknown; version: number; source: string; updated_at: Date;
}) {
  return {
    id: t.id, templateId: t.templateId, name: t.name, description: t.description,
    category: t.category, atsLevel: t.atsLevel, status: t.status, sortOrder: t.sortOrder,
    version: t.version, source: t.source, hasDefinition: !!t.definition,
    updatedAt: t.updated_at,
  };
}

const VALID_STATUS = new Set(["active", "inactive"]);

/** GET /api/admin/resume-templates - registry of resume templates (admin/super_admin). */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const url = new URL(req.url);
  const status = url.searchParams.get("status");
  try {
    // Register the 30 built-ins (insert-missing only) so the admin list always
    // shows the full catalog. Best effort: a failure here must never fail the
    // list, since definitions still resolve from the code array.
    try {
      await ensureBuiltinTemplates();
    } catch {
      /* best effort */
    }
    const rows = await prisma.resumeTemplateRegistry.findMany({
      where: status ? { status } : {},
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    });
    return ok(rows.map(view));
  } catch (e) {
    return prismaError(e);
  }
}

/**
 * POST /api/admin/resume-templates (admin/super_admin).
 *
 * Two modes, distinguished by whether `definition` is present:
 *   - availability override (no definition): the Phase 2 behavior, unchanged.
 *   - custom template (definition present): creates an UNPUBLISHED (`inactive`)
 *     `custom` row with its definition stored as version 1, so users can never
 *     see a draft. Publishing is a separate, explicit step.
 */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const templateId = typeof body.templateId === "string" ? body.templateId.trim() : "";
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!templateId || templateId.length > 60 || !/^[\w\-.]+$/.test(templateId)) {
    return fail("templateId is required (letters, numbers, _ - . only, max 60 chars)", 400);
  }
  if (!name || name.length > 200) return fail("Name is required (max 200 chars)", 400);
  const status = VALID_STATUS.has(String(body.status)) ? String(body.status) : "active";
  const description = typeof body.description === "string" ? body.description.slice(0, 500) : null;
  const category = typeof body.category === "string" && body.category.trim() ? body.category.trim().slice(0, 60) : "Professional";
  const atsLevel = typeof body.atsLevel === "string" && body.atsLevel.trim() ? body.atsLevel.trim().slice(0, 30) : "Medium";
  const sortOrder = Number.isFinite(Number(body.sortOrder)) ? Math.max(0, Math.min(9999, Number(body.sortOrder))) : 0;
  const hasDefinition = body.definition !== undefined && body.definition !== null;
  try {
    if (hasDefinition) {
      const taken = await prisma.resumeTemplateRegistry.findUnique({
        where: { templateId },
        select: { id: true },
      });
      if (taken) return fail("Template id already exists", 400);
      const definition = sanitizeTemplateDefinition(body.definition, templateId);
      const note = typeof body.note === "string" ? body.note.slice(0, 200) : null;
      const row = await prisma.resumeTemplateRegistry.create({
        data: {
          templateId,
          name,
          description,
          category,
          atsLevel,
          sortOrder,
          status: "inactive",
          source: "custom",
          version: 1,
          definition: definition as object,
        },
      });
      await prisma.resumeTemplateVersion.create({
        data: {
          templateId,
          version: 1,
          definition: definition as object,
          note,
          createdBy: session.email,
        },
      });
      await writeAdminAudit({
        actor: session,
        action: `Created custom resume template ${templateId}`,
        target: "resume-templates",
        entity: "ResumeTemplateRegistry",
        entityId: row.id,
        after: { templateId, name, status: row.status, source: row.source, version: row.version },
        req,
      });
      return created(view(row));
    }
    const row = await prisma.resumeTemplateRegistry.create({
      data: {
        templateId,
        name,
        status,
        description,
        category,
        atsLevel,
        sortOrder,
      },
    });
    await writeAdminAudit({
      actor: session,
      action: `Registered resume template ${templateId} (${status})`,
      target: "resume-templates",
      entity: "ResumeTemplateRegistry",
      entityId: row.id,
      after: { templateId, status },
      req,
    });
    return created(view(row));
  } catch (e) {
    return prismaError(e);
  }
}
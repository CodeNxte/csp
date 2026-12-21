import { prisma } from "@/server/db";
import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { created, fail, forbidden, notFound, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { writeAdminAudit } from "@/lib/admin-audit";
import { builtinDefinition, sanitizeTemplateDefinition } from "@/lib/resume-templates";

type Ctx = { params: Promise<{ id: string }> };

/** Transitions an admin may request on a template row. */
const ACTIONS = new Set(["unpublish", "archive", "restore", "rollback", "duplicate"]);

/** Generated ids use the same shape as hand-entered ones. */
const TEMPLATE_ID_RE = /^[\w\-.]+$/;

function view(t: {
  id: number; templateId: string; name: string; description: string | null;
  category: string; atsLevel: string; status: string; sortOrder: number;
  definition: unknown; version: number; source: string; parentId: number | null; updated_at: Date;
}) {
  return {
    id: t.id, templateId: t.templateId, name: t.name, description: t.description,
    category: t.category, atsLevel: t.atsLevel, status: t.status, sortOrder: t.sortOrder,
    definition: t.definition, version: t.version, source: t.source, parentId: t.parentId,
    updatedAt: t.updated_at,
  };
}

function freshTemplateId(): string {
  return `custom-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * POST /api/admin/resume-templates/:id/lifecycle (admin/super_admin).
 *
 * unpublish/archive/restore only change visibility - the definition and the
 * version history are preserved, so resumes keep rendering the version they
 * pinned. rollback republishes an older immutable snapshot. duplicate clones
 * the design into a new unpublished `custom` row so a shared design can never
 * be mutated through its copy.
 */
export async function POST(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound("Template not found");
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const action = typeof body.action === "string" ? body.action.trim() : "";
  if (!ACTIONS.has(action)) {
    return fail("action must be one of: unpublish, archive, restore, rollback, duplicate", 400);
  }
  try {
    const before = await prisma.resumeTemplateRegistry.findUnique({ where: { id } });
    if (!before) return notFound("Template not found");
    const beforeState = { templateId: before.templateId, status: before.status, version: before.version };

    if (action === "unpublish" || action === "archive" || action === "restore") {
      const status = action === "archive" ? "archived" : action === "unpublish" ? "inactive" : "active";
      const row = await prisma.resumeTemplateRegistry.update({ where: { id }, data: { status } });
      await writeAdminAudit({
        actor: session,
        action: action === "unpublish"
          ? `Unpublished resume template ${before.templateId}`
          : action === "archive"
            ? `Archived resume template ${before.templateId}`
            : `Restored resume template ${before.templateId}`,
        target: "resume-templates",
        entity: "ResumeTemplateRegistry",
        entityId: id,
        before: beforeState,
        after: { templateId: row.templateId, status: row.status, version: row.version },
        req,
      });
      return ok(view(row));
    }

    if (action === "rollback") {
      const version = Number(body.version);
      if (!Number.isSafeInteger(version) || version < 1) {
        return fail("version is required (a positive integer)", 400);
      }
      const target = await prisma.resumeTemplateVersion.findUnique({
        where: { templateId_version: { templateId: before.templateId, version } },
      });
      if (!target) return notFound("Version not found");
      // The historical row is immutable; republishing it copies its snapshot.
      const row = await prisma.resumeTemplateRegistry.update({
        where: { id },
        data: { version: target.version, definition: target.definition as object, status: "active" },
      });
      await writeAdminAudit({
        actor: session,
        action: `Rolled back resume template ${before.templateId} to v${target.version}`,
        target: "resume-templates",
        entity: "ResumeTemplateRegistry",
        entityId: id,
        before: beforeState,
        after: { templateId: row.templateId, status: row.status, version: row.version },
        req,
        severity: "warning",
      });
      return ok(view(row));
    }

    // duplicate - allocate a unique id first, the clone points `id` at it so
    // the stored definition never claims the source template's id.
    let templateId = "";
    for (let attempt = 0; attempt < 5 && !templateId; attempt++) {
      const candidate = freshTemplateId();
      if (!TEMPLATE_ID_RE.test(candidate) || candidate.length > 60) continue;
      const taken = await prisma.resumeTemplateRegistry.findUnique({
        where: { templateId: candidate },
        select: { id: true },
      });
      if (!taken) templateId = candidate;
    }
    if (!templateId) return fail("Could not allocate a unique template id", 409);
    const definition = sanitizeTemplateDefinition(
      { ...((before.definition ?? builtinDefinition(before.templateId)) as Record<string, unknown>), id: templateId },
      templateId,
    );
    const name = typeof body.name === "string" && body.name.trim()
      ? body.name.trim().slice(0, 200)
      : `${before.name} (Copy)`;
    const note = typeof body.note === "string" ? body.note.slice(0, 200) : null;
    const row = await prisma.resumeTemplateRegistry.create({
      data: {
        templateId,
        name,
        description: typeof body.description === "string" ? body.description.slice(0, 500) : before.description,
        category: before.category,
        atsLevel: before.atsLevel,
        sortOrder: before.sortOrder,
        status: "inactive",
        source: "custom",
        version: 1,
        definition: definition as object,
        parentId: before.id,
      },
    });
    await prisma.resumeTemplateVersion.create({
      data: { templateId, version: 1, definition: definition as object, note, createdBy: session.email },
    });
    await writeAdminAudit({
      actor: session,
      action: `Duplicated resume template ${before.templateId} as ${templateId}`,
      target: "resume-templates",
      entity: "ResumeTemplateRegistry",
      entityId: row.id,
      before: beforeState,
      after: { templateId, name, status: row.status, version: row.version, parentId: row.parentId },
      req,
      severity: "warning",
    });
    return created(view(row));
  } catch (e) {
    return prismaError(e);
  }
}
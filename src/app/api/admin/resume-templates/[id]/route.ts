import { prisma } from "@/server/db";
import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { fail, forbidden, notFound, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { writeAdminAudit } from "@/lib/admin-audit";
import { sanitizeTemplateDefinition } from "@/lib/resume-templates";

type Ctx = { params: Promise<{ id: string }> };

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

/** GET /api/admin/resume-templates/:id - definition + version history (admin/super_admin). */
export async function GET(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound("Template not found");
  try {
    const row = await prisma.resumeTemplateRegistry.findUnique({ where: { id } });
    if (!row) return notFound("Template not found");
    const versions = await prisma.resumeTemplateVersion.findMany({
      where: { templateId: row.templateId },
      orderBy: { version: "desc" },
    });
    const draft = versions.find((v) => v.version > row.version) ?? null;
    return ok({
      ...view(row),
      versions: versions.map((v) => ({
        version: v.version, note: v.note, createdBy: v.createdBy, createdAt: v.created_at,
        published: v.version === row.version,
      })),
      draft: draft ? { version: draft.version, definition: draft.definition } : null,
    });
  } catch (e) {
    return prismaError(e);
  }
}

/**
 * PATCH /api/admin/resume-templates/:id (admin/super_admin).
 *
 * Editing the definition stores a NEW DRAFT version row; the published
 * definition and version stay untouched until an explicit publish - this is
 * the rule that keeps saved resumes rendering the definition they pinned.
 */
export async function PATCH(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound("Template not found");
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  try {
    const before = await prisma.resumeTemplateRegistry.findUnique({ where: { id } });
    if (!before) return notFound("Template not found");

    const data: Record<string, unknown> = {};
    if (body.name !== undefined) {
      if (typeof body.name !== "string" || !body.name.trim()) return fail("Name cannot be empty", 400);
      data.name = body.name.trim().slice(0, 200);
    }
    if (body.description !== undefined) {
      data.description = typeof body.description === "string" ? body.description.slice(0, 500) : null;
    }
    if (body.category !== undefined) {
      if (typeof body.category !== "string" || !body.category.trim()) return fail("Category cannot be empty", 400);
      data.category = body.category.trim().slice(0, 60);
    }
    if (body.atsLevel !== undefined) data.atsLevel = String(body.atsLevel).slice(0, 30);
    if (body.color !== undefined) data.color = String(body.color).slice(0, 32);
    if (body.sortOrder !== undefined) {
      data.sortOrder = Number.isFinite(Number(body.sortOrder)) ? Math.max(0, Math.min(9999, Number(body.sortOrder))) : 0;
    }
    if (body.status !== undefined) {
      if (!["active", "inactive", "archived"].includes(String(body.status))) {
        return fail("Status must be active, inactive or archived", 400);
      }
      data.status = body.status;
    }

    let draftVersion: number | null = null;
    if (body.definition !== undefined) {
      const definition = sanitizeTemplateDefinition(body.definition, before.templateId);
      // The draft lives ONLY in the version row; registry.definition stays the
      // published snapshot until an explicit publish, so users never see a draft.
      const highest = await prisma.resumeTemplateVersion.findFirst({
        where: { templateId: before.templateId },
        orderBy: { version: "desc" },
        select: { id: true, version: true },
      });
      if (highest && highest.version > before.version) {
        // Replace the existing draft instead of piling versions up.
        await prisma.resumeTemplateVersion.update({
          where: { id: highest.id },
          data: {
            definition: definition as object,
            note: typeof body.note === "string" ? body.note.slice(0, 200) : null,
            createdBy: session.email,
          },
        });
        draftVersion = highest.version;
      } else {
        draftVersion = (highest?.version ?? before.version) + 1;
        await prisma.resumeTemplateVersion.create({
          data: {
            templateId: before.templateId,
            version: draftVersion,
            definition: definition as object,
            note: typeof body.note === "string" ? body.note.slice(0, 200) : null,
            createdBy: session.email,
          },
        });
      }
    }

    if (!Object.keys(data).length && draftVersion === null) return fail("No editable fields provided", 400);
    const row = await prisma.resumeTemplateRegistry.update({ where: { id }, data });

    await writeAdminAudit({
      actor: session,
      action: draftVersion !== null
        ? `Saved resume template draft v${draftVersion}`
        : "Updated resume template",
      target: "resume-templates",
      entity: "ResumeTemplateRegistry",
      entityId: id,
      before: { templateId: before.templateId, status: before.status, version: before.version },
      after: { templateId: row.templateId, status: row.status, version: row.version, draftVersion },
      req,
    });
    return ok(view(row));
  } catch (e) {
    return prismaError(e);
  }
}

/**
 * DELETE /api/admin/resume-templates/:id (admin/super_admin).
 * Published templates must be unpublished first - deleting an active template
 * would silently remove it from every user's gallery.
 */
export async function DELETE(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound("Template not found");
  try {
    const before = await prisma.resumeTemplateRegistry.findUnique({ where: { id } });
    if (!before) return notFound("Template not found");
    if (before.status === "active") {
      return fail("Unpublish the template before deleting it", 400);
    }
    if (before.source === "builtin" && before.definition) {
      return fail("Built-in templates cannot be deleted, only unpublished/archived", 400);
    }
    await prisma.resumeTemplateRegistry.delete({ where: { id } });
    await writeAdminAudit({
      actor: session,
      action: `Deleted resume template ${before.templateId}`,
      target: "resume-templates",
      entity: "ResumeTemplateRegistry",
      entityId: id,
      before: { templateId: before.templateId, source: before.source },
      req,
      severity: "warning",
    });
    return ok({ message: "Template deleted" });
  } catch (e) {
    return prismaError(e);
  }
}

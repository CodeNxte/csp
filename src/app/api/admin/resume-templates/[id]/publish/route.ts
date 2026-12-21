import { prisma } from "@/server/db";
import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { fail, forbidden, notFound, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { writeAdminAudit } from "@/lib/admin-audit";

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

/**
 * POST /api/admin/resume-templates/:id/publish (admin/super_admin).
 *
 * Promotes the newest draft (a version row above the registry's published
 * version) to live: `version` bumps and `definition` becomes that immutable
 * snapshot. With no draft only the status flips, so a published definition and
 * version are never changed implicitly. Version rows are history and are never
 * deleted here.
 */
export async function POST(req: Request, ctx: Ctx) {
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
    const draft = await prisma.resumeTemplateVersion.findFirst({
      where: { templateId: before.templateId, version: { gt: before.version } },
      orderBy: { version: "desc" },
    });
    const row = draft
      ? await prisma.resumeTemplateRegistry.update({
          where: { id },
          data: { version: draft.version, definition: draft.definition as object, status: "active" },
        })
      : await prisma.resumeTemplateRegistry.update({
          where: { id },
          data: { status: "active" },
        });
    await writeAdminAudit({
      actor: session,
      action: `Published resume template v${row.version}`,
      target: "resume-templates",
      entity: "ResumeTemplateRegistry",
      entityId: id,
      before: { templateId: before.templateId, status: before.status, version: before.version },
      after: { templateId: row.templateId, status: row.status, version: row.version },
      req,
    });
    return ok(view(row));
  } catch (e) {
    return prismaError(e);
  }
}
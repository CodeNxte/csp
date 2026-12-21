import { prisma } from "@/server/db";
import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { fail, forbidden, notFound, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

type Ctx = { params: Promise<{ id: string }> };

/**
 * GET /api/admin/resume-templates/:id/versions (admin/super_admin).
 *
 * The immutable history for the row's template id, newest first, with the
 * definition of each snapshot and which one is currently published.
 */
export async function GET(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound("Template not found");
  try {
    const row = await prisma.resumeTemplateRegistry.findUnique({
      where: { id },
      select: { templateId: true, version: true },
    });
    if (!row) return notFound("Template not found");
    const versions = await prisma.resumeTemplateVersion.findMany({
      where: { templateId: row.templateId },
      orderBy: { version: "desc" },
    });
    return ok(versions.map((v) => ({
      version: v.version,
      note: v.note,
      createdBy: v.createdBy,
      createdAt: v.created_at,
      definition: v.definition,
      published: v.version === row.version,
    })));
  } catch (e) {
    return prismaError(e);
  }
}
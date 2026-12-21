import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { ok, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

/**
 * GET /api/resume/templates - admin-managed template availability overlay.
 *
 * The builder's built-in catalog (`RESUME_TEMPLATES`) is the source of what
 * templates EXIST; this endpoint is the source of which ones admins have
 * switched off. Templates with no registry row are implicitly active, so an
 * empty table never hides anything.
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return ok({ overrides: {}, templates: [] }, 429);
  try {
    const rows = await prisma.resumeTemplateRegistry.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    });
    return ok({
      overrides: Object.fromEntries(rows.map((r) => [r.templateId, r.status])),
      templates: rows.map((r) => ({
        templateId: r.templateId,
        name: r.name,
        category: r.category,
        atsLevel: r.atsLevel,
        status: r.status,
        sortOrder: r.sortOrder,
      })),
    });
  } catch (e) {
    // Availability must never break the builder: fail open (treat all as active).
    console.error("[resume/templates] override lookup failed", (e as Error).message);
    return ok({ overrides: {}, templates: [] });
  }
}

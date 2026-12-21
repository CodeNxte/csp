import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, notFound, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { ensureBuiltinTemplates, resolveTemplate, type ResolvedTemplate } from "@/lib/resume-templates";

type Ctx = { params: Promise<{ id: string }> };

/**
 * GET /api/resume/:id/template - the definition this resume must render (owner).
 *
 * Resolution order (docs/architecture/resume-template-versioning.md):
 * pinned version row -> current registry definition -> built-in code definition.
 * The pin is what keeps a published admin edit from silently changing an
 * already saved resume; `updateAvailable` lets the builder offer that change
 * as an opt-in upgrade instead of applying it behind the user's back.
 */
export async function GET(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound();
  try {
    // Best-effort: keeps the admin registry in step with the shipped designs.
    try {
      await ensureBuiltinTemplates();
    } catch { /* built-ins still resolve from code if registration fails */ }

    const resume = await prisma.resume.findFirst({
      where: { id, userId: session.id },
      select: { template: true, templateVersion: true },
    });
    if (!resume) return notFound();

    const pinned = resume.templateVersion;
    let resolved: ResolvedTemplate;
    try {
      resolved = await resolveTemplate(resume.template, pinned);
    } catch {
      // An unreadable pin must never blank the preview: fall back to resolution
      // without it (registry/built-in) instead of failing the request.
      resolved = await resolveTemplate(resume.template, null);
    }

    return ok({
      templateId: resolved.templateId,
      definition: resolved.definition,
      version: resolved.version,
      source: resolved.source,
      latestVersion: resolved.latestVersion,
      updateAvailable: !!resolved.latestVersion && (pinned ?? 0) > 0 && resolved.latestVersion > (pinned ?? 0),
    });
  } catch (e) {
    return prismaError(e);
  }
}
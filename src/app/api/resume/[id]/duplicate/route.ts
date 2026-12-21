import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { created, fail, notFound, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

/** POST /api/resume/:id/duplicate - clone a resume for job-specific tailoring (owner). */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound();
  const body = (await req.json().catch(() => ({}))) as { title?: unknown; versionLabel?: unknown; jobDescription?: unknown };
  try {
    const resume = await prisma.resume.findFirst({ where: { id, userId: session.id } });
    if (!resume) return notFound("Resume not found");
    const count = await prisma.resume.count({ where: { userId: session.id } });
    if (count >= 25) return fail("Resume library is full (25). Delete one to create another.", 403);
    const clone = await prisma.resume.create({
      data: {
        userId: session.id,
        title: String(body.title || `${resume.title} (copy)`).slice(0, 160),
        template: resume.template,
        content: resume.content ?? {},
        jobDescription: body.jobDescription !== undefined ? String(body.jobDescription) : resume.jobDescription,
        parentId: resume.parentId || resume.id,
        versionLabel: body.versionLabel ? String(body.versionLabel).slice(0, 120) : null,
      },
    });
    return created(clone);
  } catch (e) {
    return prismaError(e);
  }
}

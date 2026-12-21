import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { notFound, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { safeFileName } from "@/lib/resume-files";

/** GET /api/resume/:id/export/json - download raw resume data (owner). */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound();
  try {
    const resume = await prisma.resume.findFirst({ where: { id, userId: session.id } });
    if (!resume) return notFound("Resume not found");
    const payload = {
      title: resume.title,
      template: resume.template,
      versionLabel: resume.versionLabel,
      jobDescription: resume.jobDescription,
      content: resume.content || {},
      exportedAt: new Date().toISOString(),
    };
    return new Response(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="${safeFileName(resume.title)}.json"`,
      },
    });
  } catch (e) {
    return prismaError(e);
  }
}

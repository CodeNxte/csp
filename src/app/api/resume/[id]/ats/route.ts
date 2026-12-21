import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { notFound, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { analyzeResumeContent } from "@/lib/ats";

/** GET /api/resume/:id/ats - grounded ATS analysis of a stored resume (owner). */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound();
  try {
    const resume = await prisma.resume.findFirst({ where: { id, userId: session.id } });
    if (!resume) return notFound("Resume not found");
    const content = resume.content && typeof resume.content === "object" ? resume.content : {};
    const analysis = await analyzeResumeContent(content, resume.jobDescription || "");
    await prisma.resume.updateMany({
      where: { id: resume.id, userId: session.id },
      data: { atsScore: analysis.score },
    }).catch(() => {});
    return ok({ ...analysis, resumeId: resume.id, resumeTitle: resume.title || "Resume" });
  } catch (e) {
    return prismaError(e);
  }
}

import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { notFound, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";

/** GET /api/resume/:id/versions - tailored child versions of a resume (owner). */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound();
  try {
    const resume = await prisma.resume.findFirst({ where: { id, userId: session.id }, select: { id: true } });
    if (!resume) return notFound("Resume not found");
    const versions = await prisma.resume.findMany({
      where: { userId: session.id, parentId: id },
      orderBy: { created_at: "desc" },
      select: {
        id: true, title: true, template: true, versionLabel: true,
        atsScore: true, jobDescription: true, created_at: true, updated_at: true,
      },
    });
    return ok({ versions });
  } catch (e) {
    return prismaError(e);
  }
}

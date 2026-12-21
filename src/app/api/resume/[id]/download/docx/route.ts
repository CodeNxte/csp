import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, notFound, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { buildDocx, contentToParagraphs, safeFileName } from "@/lib/resume-files";

/** GET /api/resume/:id/download/docx - real editable DOCX (owner). */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound();
  try {
    const resume = await prisma.resume.findFirst({ where: { id, userId: session.id } });
    if (!resume) return notFound("Resume not found");
    const content = resume.content && typeof resume.content === "object" ? resume.content : {};
    const title = typeof resume.title === "string" && resume.title.trim() ? resume.title.trim() : "Resume";
    try {
      const paras = contentToParagraphs(content, title);
      const buffer = buildDocx(paras.length ? paras : [{ style: "Normal", text: "Empty resume - add content in Resume Studio first." }]);
      return new Response(new Uint8Array(buffer), {
        status: 200,
        headers: {
          "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          "Content-Disposition": `attachment; filename="${safeFileName(title)}.docx"`,
        },
      });
    } catch {
      return fail("Could not generate the DOCX file. Try PDF export instead.", 500);
    }
  } catch (e) {
    return prismaError(e);
  }
}

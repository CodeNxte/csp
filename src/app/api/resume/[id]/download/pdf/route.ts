import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { notFound, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { safeFileName } from "@/lib/resume-files";
import { buildResumePdf } from "@/lib/resume-pdf";

/**
 * GET /api/resume/:id/download/pdf - generate a PDF from the stored resume
 * content using the built-in dependency-free PDF writer (no headless browser).
 * Owner-only access.
 */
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

    const pdfBuf = buildResumePdf(content, title);

    return new Response(new Uint8Array(pdfBuf), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${safeFileName(title)}.pdf"`,
        "Content-Length": String(pdfBuf.length),
      },
    });
  } catch (e) {
    return prismaError(e);
  }
}

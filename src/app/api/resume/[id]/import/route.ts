import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, notFound, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { env } from "@/lib/env";

type Ctx = { params: Promise<{ id: string }> };

const ALLOWED_MIMES = new Set([
  "application/pdf",
  "text/plain",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/msword",
]);

/** POST /api/resume/:id/import - parse an uploaded file into reviewable content. */
export async function POST(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound("Resume not found");
  const rl = rateLimit.ai(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const resume = await prisma.resume.findFirst({ where: { id, userId: session.id } });
  if (!resume) return notFound("Resume not found");
  const form = await req.formData().catch(() => null);
  const file = form?.get("resume");
  if (!(file instanceof File) || file.size === 0) return fail("No resume file uploaded", 400);
  if (file.size > env.upload.maxFileSize) return fail(`File too large (max ${Math.round(env.upload.maxFileSize / 1024 / 1024)}MB)`, 400);
  const lower = (file.name || "").toLowerCase();
  if (!ALLOWED_MIMES.has(file.type) && !/\.(pdf|txt|docx?|md)$/i.test(lower)) {
    return fail("Only PDF, DOCX or TXT files are supported", 400);
  }
  try {
    const { extractTextFromBuffer, extractProfileFields } = await import("@/lib/resume-files");
    const text = await extractTextFromBuffer(Buffer.from(await file.arrayBuffer()), file.name, file.type);
    if (!text || text.trim().length < 40) return fail("Resume appears empty or unreadable (scanned image PDFs are not supported).", 400);
    const extracted = await extractProfileFields(text);
    return ok({ fileName: file.name, characters: text.length, ...extracted, content: null });
  } catch (e) {
    return prismaError(e);
  }
}

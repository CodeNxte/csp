import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { extractDocumentText } from "@/lib/document-processing";
import { prisma } from "@/server/db";
import { flattenContent } from "@/lib/ats";

const MAX_BYTES = 10 * 1024 * 1024;
/** Bounded inline wait for the OCR fallback before handing back a jobId. */
const OCR_INLINE_WAIT_MS = 20_000;

/** Shared preview response envelope (stats computed from extracted text). */
function previewEnvelope(text: string, fileName: string) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines = text.split(/\r?\n/).filter(Boolean);
  return {
    fileName,
    characters: text.length,
    wordCount: words.length,
    lineCount: lines.length,
    text,
  };
}

/**
 * POST /api/resume/ats/preview
 * Extracts and returns the parsed plain text from an uploaded file or saved resume.
 * Enables users to verify what ATS parsers extract before running analysis.
 */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();

  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const contentType = req.headers.get("content-type") || "";

  if (contentType.includes("multipart/form-data")) {
    const form = await req.formData().catch(() => null);
    const file = form?.get("file");

    // Recommitted flow: OCR job's recovered text arrives as the resumeText field.
    const resumeTextField = typeof form?.get("resumeText") === "string" ? String(form?.get("resumeText")) : "";
    if (resumeTextField.trim()) {
      return ok(previewEnvelope(resumeTextField, "recovered-resume"));
    }

    if (!(file instanceof File) || file.size === 0) {
      return fail("No resume file uploaded", 400);
    }
    if (file.size > MAX_BYTES) {
      return fail("File exceeds 10MB limit", 400);
    }

    try {
      const buf = Buffer.from(await file.arrayBuffer());
      const doc = await extractDocumentText(buf, file.name, file.type, {
        ocrWaitMs: OCR_INLINE_WAIT_MS,
        ownerId: session.id,
        meta: { kind: "ats-preview", fileName: file.name },
      });

      if (doc.status === "processing" && doc.jobId) {
        return ok({
          status: "processing",
          jobId: doc.jobId,
          fileName: file.name,
          characters: doc.characters,
          wordCount: 0,
          lineCount: 0,
          text: "",
        });
      }
      if (doc.status !== "ok") {
        return fail(
          "The uploaded document appears to be empty. Scanned PDFs need the Poppler and Tesseract CLIs on the server for OCR recovery.",
          422,
        );
      }
      return ok(previewEnvelope(doc.text, file.name));
    } catch {
      return fail("Could not read document text. Ensure the file is a standard PDF, DOCX, or TXT file.", 422);
    }
  }

  // JSON request with resumeId
  const body = await req.json().catch(() => null);
  const resumeId = Number(body?.resumeId);
  if (!resumeId || Number.isNaN(resumeId)) {
    return fail("Valid resume ID or file is required", 400);
  }

  const resume = await prisma.resume.findFirst({
    where: { id: resumeId, userId: session.id },
  });

  if (!resume) {
    return fail("Resume not found", 404);
  }

  const content = (resume.content && typeof resume.content === "object" ? resume.content : {}) as Record<string, unknown>;
  const text = typeof content.text === "string" && content.text
    ? content.text
    : flattenContent(content);

  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines = text.split(/\r?\n/).filter(Boolean);

  return ok({
    fileName: resume.title,
    characters: text.length,
    wordCount: words.length,
    lineCount: lines.length,
    text,
  });
}

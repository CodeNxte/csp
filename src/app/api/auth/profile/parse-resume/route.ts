import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { getDocumentJob } from "@/lib/document-jobs";
import { extractDocumentText } from "@/lib/document-processing";
import { extractProfileFields } from "@/lib/resume-files";

const MAX_BYTES = 10 * 1024 * 1024;
/** Bounded inline wait for the OCR fallback before handing back a jobId. */
const OCR_INLINE_WAIT_MS = 20_000;

/**
 * POST /api/auth/profile/parse-resume - extract profile fields from an uploaded
 * resume for REVIEW. Nothing is saved; the client confirms via PATCH /profile.
 * Accepts multipart formData (file field "resume", optional text field "resumeText").
 *
 * Scanned PDFs are recovered through the background Poppler+Tesseract OCR job:
 * if extraction is still running after the bounded inline wait, the route
 * returns `{ status: "processing", jobId }` and the client polls
 * GET /api/auth/profile/parse-resume/[jobId], then (or directly) resubmits the
 * recovered text via the "resumeText" form field below.
 */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.ai(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const form = await req.formData().catch(() => null);
  let resumeText = "";
  let fileName: string | null = null;

  const textField = form?.get("resumeText");
  if (typeof textField === "string" && textField.trim()) resumeText = textField;

  if (!resumeText.trim()) {
    const file = form?.get("resume");
    if (file instanceof File && file.size > 0) {
      if (file.size > MAX_BYTES) return fail("File too large (max 10MB)", 400);
      try {
        const doc = await extractDocumentText(
          Buffer.from(await file.arrayBuffer()),
          file.name,
          file.type,
          {
            ocrWaitMs: OCR_INLINE_WAIT_MS,
            ownerId: session.id,
            meta: { kind: "profile-parse", fileName: file.name },
          },
        );
        if (doc.status === "processing" && doc.jobId) {
          return ok({ status: "processing", jobId: doc.jobId, fileName: file.name, characters: doc.characters });
        }
        if (doc.status !== "ok") {
          return fail(
            "Could not read the uploaded resume. If this is a scanned PDF, install the Poppler and Tesseract CLIs on the server to enable OCR recovery.",
            422,
          );
        }
        resumeText = doc.text;
      } catch (err) {
        const message = err instanceof Error ? err.message : "";
        if (message.includes("password protected")) return fail(message, 422);
        return fail("Could not read the uploaded resume. Supported: PDF, DOCX, TXT.", 422);
      }
      fileName = file.name;
    }
  }

  if (!resumeText || !resumeText.trim()) return fail("No resume file or text provided", 400);
  try {
    const result = await extractProfileFields(resumeText);
    return ok({ ...result, characters: resumeText.length, fileName });
  } catch (err) {
    const e = err as Error & { statusCode?: number };
    if (e.statusCode) return fail(e.message, e.statusCode);
    return fail("Could not extract profile information from this resume", 422);
  }
}

/**
 * GET /api/auth/profile/parse-resume?jobId=... - poll the OCR job and run the
 * profile-field extraction as soon as the recovered text is available.
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const jobId = new URL(req.url).searchParams.get("jobId");
  if (!jobId) return fail("Missing jobId", 400);

  const job = getDocumentJob(jobId, session.id);
  if (!job) return fail("Unknown or expired document job", 404);
  if (job.status === "error") return fail(job.error || "OCR processing failed", 500);
  if (job.status !== "done" || !job.result?.text) {
    return ok({ status: job.status, jobId });
  }
  try {
    const result = await extractProfileFields(job.result.text);
    return ok({ ...result, characters: job.result.characters, fileName: job.meta.fileName ?? null });
  } catch {
    return fail("Could not extract profile information from this resume", 422);
  }
}

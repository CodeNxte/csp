import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { analyzeResumeText } from "@/lib/ats";
import { extractDocumentText } from "@/lib/document-processing";

const MAX_BYTES = 10 * 1024 * 1024;
/** Bounded inline wait for the OCR fallback before handing back a jobId. */
const OCR_INLINE_WAIT_MS = 20_000;

/**
 * POST /api/resume/ats/upload
 * Grounded ATS analysis of an uploaded resume file.
 *
 * A PDF whose text layer is missing (scanned document) is recovered by a
 * background Poppler+Tesseract OCR job. Callers get either the analysis or a
 * `{ status: "processing", jobId }` snapshot to poll via
 * GET /api/documents/jobs/[jobId], then resubmit the recovered text in the
 * `resumeText` field — which is analysed synchronously below.
 */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.ai(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const form = await req.formData().catch(() => null);
  const jobDescription = typeof form?.get("jobDescription") === "string" ? String(form?.get("jobDescription")) : "";

  // 1. Recommitted flow: OCR job completed and the client re-posted the text.
  const resumeTextField = typeof form?.get("resumeText") === "string" ? String(form?.get("resumeText")) : "";
  if (resumeTextField.trim()) {
    const analysis = await analyzeResumeText(resumeTextField, jobDescription);
    return ok({ ...analysis, characters: resumeTextField.length });
  }

  // 2. Direct upload flow.
  const file = form?.get("resume");
  if (!(file instanceof File) || file.size === 0) return fail("No resume file uploaded", 400);
  if (file.size > MAX_BYTES) return fail("File too large (max 10MB)", 400);

  let doc;
  try {
    doc = await extractDocumentText(Buffer.from(await file.arrayBuffer()), file.name, file.type, {
      ocrWaitMs: OCR_INLINE_WAIT_MS,
      ownerId: session.id,
      meta: { kind: "ats-upload", fileName: file.name, jobDescription },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    if (message.includes("password protected")) return fail(message, 422);
    return fail("Could not read the resume file. Supported: PDF, DOCX, TXT.", 400);
  }

  if (doc.status === "processing" && doc.jobId) {
    return ok({ status: "processing", jobId: doc.jobId, fileName: file.name, characters: doc.characters });
  }
  if (doc.status !== "ok") {
    return fail(
      "Resume appears empty or unreadable. If this is a scanned PDF, install the Poppler and Tesseract CLIs on the server to enable OCR recovery.",
      400,
    );
  }

  const analysis = await analyzeResumeText(doc.text, jobDescription);
  return ok({ ...analysis, fileName: file.name, characters: doc.characters });
}

/**
 * GET /api/resume/ats/upload?jobId=... - poll the OCR job directly and run the
 * grounded analysis as soon as the recovered text is available.
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const jobId = new URL(req.url).searchParams.get("jobId");
  if (!jobId) return fail("Missing jobId", 400);

  const { getDocumentJob } = await import("@/lib/document-jobs");
  const job = getDocumentJob(jobId, session.id);
  if (!job) return fail("Unknown or expired document job", 404);

  if (job.status === "done" && job.result?.text) {
    const jd = typeof job.meta.jobDescription === "string" ? job.meta.jobDescription : "";
    const fn = typeof job.meta.fileName === "string" ? job.meta.fileName : "resume.pdf";
    const analysis = await analyzeResumeText(job.result.text, jd);
    return ok({ ...analysis, fileName: fn, characters: job.result.characters });
  }
  if (job.status === "error") return fail(job.error || "OCR processing failed", 500);
  return ok({ status: job.status, jobId });
}

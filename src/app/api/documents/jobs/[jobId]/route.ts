import { getSessionUser } from "@/server/auth/auth";
import { fail, notFound, ok, unauthorized } from "@/lib/api-response";
import { forgetDocumentJob, getDocumentJob } from "@/lib/document-jobs";
import { rateLimit } from "@/lib/rate-limit";

/**
 * GET /api/documents/jobs/[jobId]
 *
 * Polling endpoint for background document-processing jobs (OCR of scanned
 * PDFs). The originating upload routes return `{ status: "processing", jobId }`
 * when a scan needs recovery; clients poll here until `done`, then resubmit
 * the extracted text through the original route.
 *
 * Response shape:
 *   { status: "queued" | "processing" | "done" | "error",
 *     text?, characters?, pages?, source?, method?, error?, meta? }
 */
export async function GET(req: Request, ctx: { params: Promise<{ jobId: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const jobId = (await ctx.params).jobId;
  if (!jobId || typeof jobId !== "string") return fail("Missing job ID", 400);

  const job = getDocumentJob(jobId, session.id);
  if (!job) return notFound("Unknown or expired document job");

  const payload: Record<string, unknown> = {
    status: job.status,
    meta: job.meta,
  };
  if (job.error) payload.error = job.error;
  if (job.result) {
    payload.text = job.result.text;
    payload.characters = job.result.characters;
    payload.pages = job.result.pages;
    payload.source = job.result.source;
    payload.method = job.result.method;
  }

  // Once the caller has consumed the final text, the TTL sweep can be let go
  // early so long backfills don't retain buffers pointlessly. Done jobs are
  // forgotten on a *second* poll (first poll carries the text).
  if (job.status === "done" && job.firstPolled) {
    forgetDocumentJob(jobId, session.id);
  } else if (job.status === "done") {
    job.firstPolled = true;
  }

  return ok(payload);
}

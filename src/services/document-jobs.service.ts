"use client";

import api from "@/services/api";

/**
 * Client-side helper for background document-processing jobs (OCR recovery of
 * scanned PDFs). Upload routes reply `{ status: "processing", jobId }` when
 * extraction outlives the server's bounded inline wait; the caller polls
 * GET /api/documents/jobs/[jobId] until `done`, then resubmits the recovered
 * text to the original endpoint.
 */

export interface DocumentJobPoll {
  status: "queued" | "processing" | "done" | "error";
  text?: string;
  characters?: number;
  pages?: string[];
  source?: "ocr" | "text";
  method?: string;
  error?: string;
  meta?: Record<string, string>;
}

export interface PollOptions {
  /** Interval between polls (ms). */
  pollMs?: number;
  /** Give up after this long (ms); throws with a friendly message. */
  maxMs?: number;
}

const DEFAULT_POLL_MS = 1_500;
const DEFAULT_MAX_MS = 90_000;

/** GET /api/documents/jobs/:id once. */
export async function fetchDocumentJob(jobId: string): Promise<DocumentJobPoll> {
  const res = await api.get<DocumentJobPoll>(`/api/documents/jobs/${encodeURIComponent(jobId)}`);
  const body = (res?.data?.data ?? res?.data) as DocumentJobPoll | undefined;
  if (!body || typeof body.status !== "string") {
    throw new Error("Document job polling failed");
  }
  return body;
}

/** Poll until done/error/timeout using macrotask timers only. */
export async function pollDocumentJob(jobId: string, opts: PollOptions = {}): Promise<DocumentJobPoll> {
  const pollMs = opts.pollMs ?? DEFAULT_POLL_MS;
  const maxMs = opts.maxMs ?? DEFAULT_MAX_MS;
  const deadline = Date.now() + maxMs;

  for (;;) {
    const job = await fetchDocumentJob(jobId);
    if (job.status === "done") return job;
    if (job.status === "error") {
      throw new Error(
        job.error === "OCR binaries unavailable"
          ? "OCR recovery is unavailable on this server (Poppler/Tesseract missing)."
          : job.error || "Document processing failed",
      );
    }
    if (Date.now() >= deadline) {
      throw new Error("Document processing is taking longer than expected. Try again shortly.");
    }
    await new Promise((resolve) => setTimeout(resolve, pollMs));
  }
}

/**
 * Upload the same FormData again, appending the recovered `resumeText` and
 * dropping the original binary (the server analyses the text directly).
 */
export function resubmitWithText(form: FormData, jobId: string, text: string): FormData {
  const next = new FormData();
  for (const [key, value] of form.entries()) {
    if (key === "resume" || key === "file" || typeof value === "object") continue;
    next.append(key, value);
  }
  next.append("resumeText", text);
  return next;
}

/**
 * Generic wrapper: run `upload`, and if the server answers `processing`,
 * poll the job and re-submit the recovered text before resolving.
 * `post` receives the (possibly replaced) FormData; both must return the
 * final axios-like envelope so callers stay agnostic.
 */
export async function uploadWithOcrRecovery<T>(
  form: FormData,
  upload: (f: FormData) => Promise<{ data: { success: boolean; data: T } }>,
): Promise<{ data: { success: boolean; data: T } }> {
  const first = await upload(form);
  const body = ((first?.data?.data ?? first?.data) ?? {}) as { status?: string; jobId?: string };
  if (body?.status !== "processing" || !body?.jobId) return first;

  const job = await pollDocumentJob(body.jobId);
  if (!job.text || job.text.trim().length < 40) {
    throw new Error(
      job.error === "OCR binaries unavailable"
        ? "OCR recovery is unavailable on this server (Poppler/Tesseract missing)."
        : "OCR could not recover readable text from this scanned PDF.",
    );
  }
  return upload(resubmitWithText(form, body.jobId, job.text));
}

import "server-only";

import { randomUUID } from "node:crypto";

/**
 * In-process document processing job registry.
 *
 * Heavy work (Poppler rendering + Tesseract OCR) runs in detached child
 * processes through a single-concurrency FIFO queue, so Next.js request
 * handlers can kick off a job and either await its completion (bounded,
 * non-blocking) or return a 202-style `{ status: "processing", jobId }` payload
 * immediately and let the client poll.
 *
 * The registry lives on `globalThis` so it survives dev-time HMR module
 * reloads without orphaning running jobs. Results are retained for
 * `JOB_TTL_MS` and swept lazily, so repeated polling never leaks memory.
 */

export type DocumentJobStatus = "queued" | "processing" | "done" | "error";

export interface DocumentJobResult {
  text: string;
  characters: number;
  pages: string[];
  source: "text" | "ocr";
  method: string;
}

interface DocumentJob {
  jobId: string;
  /** Owning user id, or null when the caller had no session-bound owner. */
  ownerId: number | null;
  status: DocumentJobStatus;
  error?: string;
  result?: DocumentJobResult;
  /** Arbitrary caller context echoed back to pollers (e.g. fileName). */
  meta: Record<string, string>;
  /** Set once a poller has retrieved the final result (enables early eviction). */
  firstPolled?: boolean;
  createdAt: number;
  finishedAt?: number;
}

interface Registry {
  jobs: Map<string, DocumentJob>;
  queue: Array<{ jobId: string; run: () => Promise<void> }>;
  draining: boolean;
  sweepTimer?: NodeJS.Timeout;
}

const JOB_TTL_MS = 15 * 60 * 1_000;
/** Hard lifetime for queued/processing jobs that never reach a terminal state. */
const MAX_JOB_AGE_MS = 30 * 60 * 1_000;
const MAX_TRACKED_JOBS = 500;

function registry(): Registry {
  const g = globalThis as typeof globalThis & { __csaiDocJobs?: Registry };
  if (!g.__csaiDocJobs) {
    g.__csaiDocJobs = { jobs: new Map(), queue: [], draining: false };
  }
  return g.__csaiDocJobs;
}

function sweepIfNeeded(): void {
  const reg = registry();
  if (reg.sweepTimer) return;
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [id, job] of reg.jobs) {
      if (job.finishedAt && now - job.finishedAt > JOB_TTL_MS) {
        reg.jobs.delete(id);
      } else if (now - job.createdAt > MAX_JOB_AGE_MS) {
        // Stuck queued/processing job: evict so a wedged worker cannot retain
        // memory forever. A later completion just mutates its orphaned object.
        reg.jobs.delete(id);
      }
    }
    if (reg.jobs.size === 0) {
      clearInterval(reg.sweepTimer);
      reg.sweepTimer = undefined;
    }
  }, 60_000);
  timer.unref?.();
  reg.sweepTimer = timer;
}

function enforceJobCap(): void {
  const reg = registry();
  if (reg.jobs.size <= MAX_TRACKED_JOBS) return;
  // Evict oldest finished jobs first; only finished jobs are removed.
  const finished = [...reg.jobs.values()]
    .filter((j) => j.finishedAt)
    .sort((a, b) => a.finishedAt! - b.finishedAt!);
  while (reg.jobs.size > MAX_TRACKED_JOBS && finished.length > 0) {
    const oldest = finished.shift()!;
    reg.jobs.delete(oldest.jobId);
  }
}

/** Pump the FIFO queue one job at a time; never blocks the event loop. */
function drain(): void {
  const reg = registry();
  if (reg.draining) return;
  reg.draining = true;
  const next = () => {
    const entry = reg.queue.shift();
    if (!entry) {
      reg.draining = false;
      return;
    }
    entry
      .run()
      .catch(() => {})
      .finally(() => next());
  };
  next();
}

export interface EnqueueOptions {
  ownerId: number | null;
  meta?: Record<string, string>;
  run: () => Promise<DocumentJobResult>;
}

/** Enqueue work and return the jobId immediately. */
export function enqueueDocumentJob({ ownerId, meta = {}, run }: EnqueueOptions): string {
  const reg = registry();
  const jobId = randomUUID();
  reg.jobs.set(jobId, { jobId, ownerId, status: "queued", meta, createdAt: Date.now() });
  enforceJobCap();
  sweepIfNeeded();
  reg.queue.push({
    jobId,
    run: async () => {
      const job = reg.jobs.get(jobId);
      if (!job) return;
      job.status = "processing";
      try {
        job.result = await run();
        job.status = "done";
      } catch (err) {
        job.status = "error";
        job.error = err instanceof Error ? err.message : "Document processing failed";
      } finally {
        job.finishedAt = Date.now();
      }
    },
  });
  drain();
  return jobId;
}

/** Fetch (and owner-check) a job snapshot for polling. */
export function getDocumentJob(jobId: string, ownerId: number | null): DocumentJob | null {
  const job = registry().jobs.get(jobId);
  if (!job) return null;
  // Jobs with a known owner may only be polled by that user; ownerless jobs
  // are gated to any authenticated session at the route level.
  if (job.ownerId !== null && ownerId !== null && job.ownerId !== ownerId) return null;
  return job;
}

/**
 * Await a job's completion with a bounded timeout (polling via setTimer below
 * uses the macrotask queue, so nothing but the wait promise itself occupies
 * the handler; all heavy work stays off the event loop).
 */
export async function waitForDocumentJob(jobId: string, timeoutMs: number): Promise<DocumentJob | null> {
  const deadline = Date.now() + Math.max(0, timeoutMs);
  for (;;) {
    const job = registry().jobs.get(jobId) ?? null;
    if (job && (job.status === "done" || job.status === "error")) return job;
    if (Date.now() >= deadline) return job;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
}

/** Drop a tracked job ahead of its TTL (e.g. after its caller consumed it). */
export function forgetDocumentJob(jobId: string, ownerId: number | null): void {
  const job = getDocumentJob(jobId, ownerId);
  if (job) registry().jobs.delete(jobId);
}

export type { DocumentJob };

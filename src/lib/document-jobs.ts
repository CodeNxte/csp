import crypto from "crypto";

export interface DocumentJobRecord {
  id: string;
  userId: number;
  status: "queued" | "processing" | "done" | "error";
  meta: Record<string, unknown>;
  firstPolled?: boolean;
  error?: string;
  result?: {
    text: string;
    characters: number;
    pages: number;
    source: string;
    method: string;
  };
  createdAt: number;
}

const g = globalThis as unknown as { __csDocJobs?: Map<string, DocumentJobRecord> };
const JOBS = g.__csDocJobs ?? new Map<string, DocumentJobRecord>();
g.__csDocJobs = JOBS;

export function createDocumentJob(userId: number, meta: Record<string, unknown> = {}): DocumentJobRecord {
  const id = `doc_${crypto.randomBytes(6).toString("hex")}`;
  const rec: DocumentJobRecord = { id, userId, status: "queued", meta, firstPolled: false, createdAt: Date.now() };
  JOBS.set(id, rec);
  return rec;
}

export function getDocumentJob(jobId: string, userId?: number): DocumentJobRecord | null {
  const job = JOBS.get(jobId);
  if (!job) return null;
  if (userId !== undefined && job.userId !== userId) return null;
  return job;
}

export function forgetDocumentJob(jobId: string, userId?: number): boolean {
  const job = getDocumentJob(jobId, userId);
  if (!job) return false;
  return JOBS.delete(jobId);
}

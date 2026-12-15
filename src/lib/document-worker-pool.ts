import "server-only";

import { Worker } from "node:worker_threads";
import path from "node:path";
import os from "node:os";

export interface DocumentJobPayload {
  buffer: Buffer;
  maxPages?: number;
  dpi?: number;
}

export interface DocumentJobResult {
  pages: string[];
  text: string;
  characters: number;
  method: "pdf-ocr";
}

interface QueuedTask {
  id: string;
  type: string;
  payload: DocumentJobPayload;
  resolve: (res: DocumentJobResult) => void;
  reject: (err: Error) => void;
  onProgress?: (page: number, total: number) => void;
  timeoutTimer: NodeJS.Timeout;
}

class DocumentWorkerPool {
  private workers: Worker[] = [];
  private availableWorkers: Worker[] = [];
  private activeJobs = new Map<string, QueuedTask>();
  private taskQueue: QueuedTask[] = [];
  private maxWorkers: number;
  private maxQueueSize: number;
  private workerScript: string;
  private initialized = false;
  private isTerminated = false;

  constructor(maxWorkers = Math.min(4, Math.max(1, os.cpus().length - 1)), maxQueueSize = 50) {
    this.maxWorkers = maxWorkers;
    this.maxQueueSize = maxQueueSize;
    this.workerScript = path.join(process.cwd(), "src", "lib", "workers", "document-worker.cjs");
  }

  public init(): void {
    if (this.initialized || this.isTerminated) return;
    this.initialized = true;

    for (let i = 0; i < this.maxWorkers; i++) {
      this.spawnWorker();
    }
  }

  private spawnWorker(): Worker {
    const worker = new Worker(this.workerScript);

    worker.on("message", (msg: { id: string; type: string; result?: DocumentJobResult; error?: string; page?: number; total?: number }) => {
      const task = this.activeJobs.get(msg.id);
      if (!task) return;

      if (msg.type === "progress") {
        task.onProgress?.(msg.page ?? 1, msg.total ?? 1);
        return;
      }

      clearTimeout(task.timeoutTimer);
      this.activeJobs.delete(msg.id);
      this.releaseWorker(worker);

      if (msg.type === "success" && msg.result) {
        task.resolve(msg.result);
      } else {
        task.reject(new Error(msg.error || "Worker OCR task failed"));
      }
    });

    worker.on("error", (err) => {
      console.error("[document-worker-pool] Worker error:", err);
      this.removeAndReplaceWorker(worker);
    });

    worker.on("exit", (code) => {
      if (code !== 0 && !this.isTerminated) {
        console.warn(`[document-worker-pool] Worker exited with code ${code}, replacing...`);
        this.removeAndReplaceWorker(worker);
      }
    });

    this.workers.push(worker);
    worker.unref();
    this.availableWorkers.push(worker);
    this.dispatch();
    return worker;
  }

  private removeAndReplaceWorker(worker: Worker): void {
    // Fail any active job on this worker
    for (const [id, task] of this.activeJobs.entries()) {
      clearTimeout(task.timeoutTimer);
      task.reject(new Error("Worker terminated unexpectedly"));
      this.activeJobs.delete(id);
    }

    this.workers = this.workers.filter((w) => w !== worker);
    this.availableWorkers = this.availableWorkers.filter((w) => w !== worker);

    if (!this.isTerminated) {
      this.spawnWorker();
    }
  }

  private releaseWorker(worker: Worker): void {
    worker.unref();
    if (!this.availableWorkers.includes(worker)) {
      this.availableWorkers.push(worker);
    }
    this.dispatch();
  }

  private dispatch(): void {
    if (this.availableWorkers.length === 0 || this.taskQueue.length === 0) return;

    const worker = this.availableWorkers.pop()!;
    worker.ref();
    const task = this.taskQueue.shift()!;

    this.activeJobs.set(task.id, task);
    worker.postMessage({
      id: task.id,
      type: task.type,
      payload: {
        buffer: task.payload.buffer,
        maxPages: task.payload.maxPages,
        dpi: task.payload.dpi,
      },
    });
  }

  public runOcr(
    buffer: Buffer,
    opts: {
      maxPages?: number;
      dpi?: number;
      timeoutMs?: number;
      onProgress?: (page: number, total: number) => void;
    } = {},
  ): Promise<DocumentJobResult> {
    if (!this.initialized) this.init();

    if (this.taskQueue.length >= this.maxQueueSize) {
      return Promise.reject(new Error("Document worker pool is at capacity. Please try again shortly."));
    }

    const { timeoutMs = 120_000, maxPages = 8, dpi = 150, onProgress } = opts;
    const id = `job_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

    return new Promise((resolve, reject) => {
      const timeoutTimer = setTimeout(() => {
        this.activeJobs.delete(id);
        this.taskQueue = this.taskQueue.filter((t) => t.id !== id);
        reject(new Error(`Document processing timed out after ${timeoutMs}ms`));
      }, timeoutMs);

      const task: QueuedTask = {
        id,
        type: "ocr-pdf",
        payload: { buffer, maxPages, dpi },
        resolve,
        reject,
        onProgress,
        timeoutTimer,
      };

      this.taskQueue.push(task);
      this.dispatch();
    });
  }

  public async shutdown(): Promise<void> {
    this.isTerminated = true;
    for (const [_, task] of this.activeJobs.entries()) {
      clearTimeout(task.timeoutTimer);
      task.reject(new Error("Document worker pool is shutting down"));
    }
    this.activeJobs.clear();
    this.taskQueue = [];

    await Promise.all(this.workers.map((w) => w.terminate()));
    this.workers = [];
    this.availableWorkers = [];
  }
}

// Global singleton pool inside unified backend
const globalPool = new DocumentWorkerPool();

export function getDocumentWorkerPool(): DocumentWorkerPool {
  globalPool.init();
  return globalPool;
}

export function initDocumentWorkerPool(): void {
  globalPool.init();
}

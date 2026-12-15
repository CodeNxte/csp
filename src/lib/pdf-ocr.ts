import "server-only";

import { spawn } from "node:child_process";
import { getDocumentWorkerPool } from "@/lib/document-worker-pool";

/**
 * Server-side PDF OCR probe and invocation.
 * Expensive image-rendering and Tesseract OCR tasks are dispatched through
 * internal Node.js Worker Threads via the DocumentWorkerPool to guarantee
 * that the Next.js event loop is never blocked.
 */

const PDFTOPPM_BIN = process.env.OCR_PDFTOPPM_BIN || "pdftoppm";
const TESSERACT_BIN = process.env.OCR_TESSERACT_BIN || "tesseract";

function runCliProbe(bin: string, args: string[]): Promise<boolean> {
  return new Promise((resolve) => {
    try {
      const child = spawn(bin, args, { stdio: ["ignore", "ignore", "ignore"], windowsHide: true });
      const timer = setTimeout(() => {
        child.kill("SIGKILL");
        resolve(false);
      }, 4_000);

      child.on("error", () => {
        clearTimeout(timer);
        resolve(false);
      });
      child.on("close", (code) => {
        clearTimeout(timer);
        resolve(code === 0);
      });
    } catch {
      resolve(false);
    }
  });
}

let availabilityProbe: Promise<boolean> | null = null;

/** Probe Poppler + Tesseract availability once per process safely. */
export function isOcrAvailable(): Promise<boolean> {
  if (!availabilityProbe) {
    availabilityProbe = (async () => {
      try {
        const [popplerOk, tesseractOk] = await Promise.all([
          runCliProbe(PDFTOPPM_BIN, ["-v"]),
          runCliProbe(TESSERACT_BIN, ["--version"]),
        ]);
        return popplerOk && tesseractOk;
      } catch {
        return false;
      }
    })();
  }
  return availabilityProbe;
}

export interface OcrResult {
  pages: string[];
  text: string;
  characters: number;
  method: "pdf-ocr";
}

/**
 * Execute OCR on a PDF buffer using the worker thread pool.
 */
export async function ocrPdfBuffer(
  buf: Buffer,
  opts: {
    dpi?: number;
    maxPages?: number;
    timeoutMs?: number;
    onPage?: (page: number, total: number) => void;
  } = {},
): Promise<OcrResult> {
  const pool = getDocumentWorkerPool();
  return pool.runOcr(buf, {
    dpi: opts.dpi ?? 150,
    maxPages: opts.maxPages ?? 8,
    timeoutMs: opts.timeoutMs ?? 120_000,
    onProgress: opts.onPage,
  });
}

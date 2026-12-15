// src/lib/workers/document-worker.cjs
// Node.js Worker Thread for CPU-intensive document processing and OCR.
// Runs off the main Node.js event loop to prevent blocking API requests.

const { parentPort } = require("node:worker_threads");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const fsp = require("node:fs/promises");
const path = require("node:path");
const os = require("node:os");

if (!parentPort) {
  throw new Error("document-worker.cjs must be run inside a Worker Thread");
}

const PDFTOPPM_BIN = process.env.OCR_PDFTOPPM_BIN || "pdftoppm";
const TESSERACT_BIN = process.env.OCR_TESSERACT_BIN || "tesseract";
const OCR_LANG = (process.env.OCR_TESSERACT_LANG || "eng").trim();

function runCli(bin, args, timeoutMs) {
  return new Promise((resolve, reject) => {
    let settled = false;
    let stdout = "";
    let stderr = "";
    const child = spawn(bin, args, { stdio: ["ignore", "pipe", "pipe"], windowsHide: true });

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill("SIGKILL");
      reject(new Error(`${bin} timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    child.stdout?.on("data", (chunk) => {
      stdout += chunk.toString("utf8");
    });
    child.stderr?.on("data", (chunk) => {
      stderr += chunk.toString("utf8");
    });
    child.on("error", (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(err);
    });
    child.on("close", (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({ code, stdout, stderr });
    });
  });
}

function normalizeOcrText(raw) {
  return String(raw || "")
    .replace(/\r/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function pageNumberOf(fileName) {
  const match = /-(\d+)\.png$/.exec(fileName);
  if (match) return Number(match[1]);
  if (fileName.toLowerCase() === "page.png") return 1;
  return Number.MAX_SAFE_INTEGER;
}

async function handleOcrPdf(data) {
  const { buffer, maxPages = 8, dpi = 150 } = data;
  const buf = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
  if (!buf.length) {
    throw new Error("Empty buffer provided for OCR");
  }

  const dir = await fsp.mkdtemp(path.join(os.tmpdir(), "csai-ocr-worker-"));
  try {
    const pdfPath = path.join(dir, "input.pdf");
    const imgPrefix = path.join(dir, "page");
    await fsp.writeFile(pdfPath, buf);

    const render = await runCli(
      PDFTOPPM_BIN,
      ["-f", "1", "-l", String(maxPages), "-r", String(dpi), "-gray", "-png", pdfPath, imgPrefix],
      60000
    );

    if (render.code !== 0) {
      throw new Error(`Poppler pdftoppm failed with code ${render.code}: ${(render.stderr || "").slice(0, 300)}`);
    }

    const files = await fsp.readdir(dir);
    const images = files
      .filter((f) => f.toLowerCase().endsWith(".png"))
      .sort((a, b) => pageNumberOf(a) - pageNumberOf(b))
      .map((f) => path.join(dir, f));

    if (images.length === 0) {
      throw new Error("Poppler rendered no pages");
    }

    const pages = [];
    for (let i = 0; i < images.length; i++) {
      parentPort.postMessage({
        type: "progress",
        id: data.id,
        page: i + 1,
        total: images.length,
      });

      const res = await runCli(
        TESSERACT_BIN,
        [images[i], "stdout", "--psm", "3", "-l", OCR_LANG],
        90000
      );
      pages.push(normalizeOcrText(res.stdout));
    }

    const text = pages.filter(Boolean).join("\n\n");
    return {
      pages,
      text,
      characters: text.length,
      method: "pdf-ocr",
    };
  } finally {
    await fsp.rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}

parentPort.on("message", async (msg) => {
  const { id, type, payload } = msg;
  try {
    if (type === "ocr-pdf") {
      const result = await handleOcrPdf({ id, ...payload });
      parentPort.postMessage({ id, type: "success", result });
    } else {
      throw new Error(`Unknown worker message type: ${type}`);
    }
  } catch (err) {
    parentPort.postMessage({
      id,
      type: "error",
      error: err instanceof Error ? err.message : String(err),
    });
  }
});


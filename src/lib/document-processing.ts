import "server-only";

import { getDocumentWorkerPool } from "@/lib/document-worker-pool";
import { isOcrAvailable } from "@/lib/pdf-ocr";
import type { TextItem } from "pdfjs-dist/types/src/display/api";

/**
 * Unified Document Processing Service for CareerSphereAI.
 * 
 * Supports: PDF, DOCX, TXT.
 * Features:
 * - Multi-page extraction with preserved reading order (column-aware, Y-sorted).
 * - Scanned PDF & image-only page detection.
 * - Robust error handling (encrypted, corrupted, empty files).
 * - Text extraction quality validation (word counts, alphanumeric density, garbled font detection).
 * - Background OCR fallback via Node.js Worker Threads without blocking the main event loop.
 */

export interface ExtractedDocument {
  text: string;
  pages: string[];
  characters: number;
  wordCount: number;
  method: "plain" | "docx" | "pdf-text" | "pdf-ocr";
  status: "ok" | "processing" | "unusable";
  scannedPages?: number[];
  quality: {
    isScanned: boolean;
    confidence: number;
    hasGarbledText: boolean;
  };
  jobId?: string;
  error?: string;
}

export interface ExtractOptions {
  ocrWaitMs?: number;
  ownerId?: number | null;
  meta?: Record<string, string>;
  onPage?: (page: number, total: number) => void;
  maxOcrPages?: number;
}

const MIN_USABLE_CHARS = 40;
const MIN_WORDS = 8;

export interface RawTextItem {
  str: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Reconstructs lines from raw PDF text items while respecting visual reading order,
 * multi-column layouts, and vertical gaps.
 */
export function reconstructPageText(rawItems: RawTextItem[]): string {
  if (rawItems.length === 0) return "";

  // Filter out pure whitespace fragments
  const items = rawItems.filter((item) => item.str.trim().length > 0);
  if (items.length === 0) return "";

  // Determine page boundaries
  let minX = Infinity;
  let maxX = -Infinity;
  for (const item of items) {
    if (item.x < minX) minX = item.x;
    if (item.x + item.width > maxX) maxX = item.x + item.width;
  }
  // Detect 2-column resume layout: check if there's a clear vertical split
  // where a left sidebar exists (e.g. left column: 20-40% width, right column: remaining)
  const isTwoColumn = detectTwoColumnLayout(items, minX, maxX);

  if (isTwoColumn.hasColumns) {
    const leftCol = items.filter((it) => it.x < isTwoColumn.splitX);
    const rightCol = items.filter((it) => it.x >= isTwoColumn.splitX);
    const leftText = assembleColumnLines(leftCol);
    const rightText = assembleColumnLines(rightCol);
    return `${leftText}\n\n${rightText}`.trim();
  }

  return assembleColumnLines(items);
}

/**
 * Detects whether a page has two distinct columns by analyzing X-coordinate gaps.
 */
function detectTwoColumnLayout(
  items: RawTextItem[],
  minX: number,
  maxX: number,
): { hasColumns: boolean; splitX: number } {
  if (items.length < 15 || maxX - minX < 250) {
    return { hasColumns: false, splitX: 0 };
  }

  const midMin = minX + (maxX - minX) * 0.28;
  const midMax = minX + (maxX - minX) * 0.48;

  // Look for a vertical gutter between midMin and midMax where very few text items cross
  let bestSplitX = 0;
  let minOverlap = Infinity;

  const steps = 10;
  for (let i = 0; i <= steps; i++) {
    const candidateX = midMin + ((midMax - midMin) * i) / steps;
    const overlapping = items.filter((it) => it.x < candidateX && it.x + it.width > candidateX).length;
    if (overlapping < minOverlap) {
      minOverlap = overlapping;
      bestSplitX = candidateX;
    }
  }

  // If fewer than 5% of items overlap the boundary, it's a multi-column page
  const hasColumns = minOverlap <= Math.max(2, Math.floor(items.length * 0.04));
  return { hasColumns, splitX: bestSplitX };
}

/**
 * Clusters items into lines by Y position (within threshold) and sorts by X position.
 */
function assembleColumnLines(items: RawTextItem[]): string {
  if (items.length === 0) return "";

  // Sort items roughly by Y descending (top of page to bottom)
  const sorted = [...items].sort((a, b) => b.y - a.y || a.x - b.x);

  interface LineGroup {
    y: number;
    height: number;
    items: RawTextItem[];
  }

  const lines: LineGroup[] = [];

  for (const item of sorted) {
    // Find an existing line whose baseline is within item's height threshold
    const lineThreshold = Math.max(3, item.height * 0.5);
    const existing = lines.find((l) => Math.abs(l.y - item.y) <= lineThreshold);

    if (existing) {
      existing.items.push(item);
      // update running average Y
      existing.y = (existing.y * (existing.items.length - 1) + item.y) / existing.items.length;
    } else {
      lines.push({
        y: item.y,
        height: item.height,
        items: [item],
      });
    }
  }

  // Sort lines top to bottom (Y descending)
  lines.sort((a, b) => b.y - a.y);

  const resultParagraphs: string[] = [];
  let currentParagraph: string[] = [];
  let prevY: number | null = null;
  let prevHeight = 12;

  for (const line of lines) {
    // Sort items within this line from left to right (X ascending)
    line.items.sort((a, b) => a.x - b.x);

    // Merge items into line text with appropriate spacing
    let lineText = "";
    let prevItemEnd = -1;

    for (const item of line.items) {
      const trimmed = item.str.trim();
      if (!trimmed) continue;

      if (prevItemEnd >= 0) {
        const gap = item.x - prevItemEnd;
        // If there's a visible horizontal gap, add space
        if (gap > 2) {
          lineText += " ";
        }
      }
      lineText += trimmed;
      prevItemEnd = item.x + item.width;
    }

    if (!lineText) continue;

    // Check vertical gap to previous line for paragraph breaks
    if (prevY !== null) {
      const vGap = prevY - line.y;
      if (vGap > prevHeight * 1.8) {
        if (currentParagraph.length > 0) {
          resultParagraphs.push(currentParagraph.join("\n"));
          currentParagraph = [];
        }
      }
    }

    currentParagraph.push(lineText);
    prevY = line.y;
    prevHeight = Math.max(8, line.height);
  }

  if (currentParagraph.length > 0) {
    resultParagraphs.push(currentParagraph.join("\n"));
  }

  return resultParagraphs.join("\n\n").trim();
}

/**
 * Primary extraction using pdfjs-dist page-by-page.
 */
async function extractPdfTextLayers(buf: Buffer): Promise<{
  pages: string[];
  scannedPageIndices: number[];
  totalPages: number;
}> {
  // Validate basic PDF signature
  if (buf.length < 5 || !buf.subarray(0, 5).toString("ascii").startsWith("%PDF-")) {
    throw new Error("Invalid PDF: File does not start with standard %PDF- header");
  }

  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(buf),
    disableFontFace: true,
    verbosity: 0,
  });

  const doc = await loadingTask.promise;
  const numPages = doc.numPages;
  const pages: string[] = [];
  const scannedPageIndices: number[] = [];

  try {
    for (let pageNum = 1; pageNum <= numPages; pageNum++) {
      const page = await doc.getPage(pageNum);
      const textContent = await page.getTextContent();
      const rawItems: RawTextItem[] = [];

      for (const item of textContent.items) {
        if ("str" in item && typeof (item as TextItem).str === "string") {
          const tItem = item as TextItem;
          rawItems.push({
            str: tItem.str,
            x: tItem.transform[4],
            y: tItem.transform[5],
            width: tItem.width,
            height: tItem.height || Math.abs(tItem.transform[0]) || 10,
          });
        }
      }

      const pageText = reconstructPageText(rawItems);
      pages.push(pageText);

      // Inspect operator list to detect image-based / scanned pages
      if (pageText.length < 35) {
        try {
          const pageWithOps = page as unknown as { getOperatorList?: () => Promise<{ fnArray: number[] }> };
          const opsLib = pdfjs as unknown as { OPS?: Record<string, number> };
          if (typeof pageWithOps.getOperatorList === "function" && opsLib.OPS) {
            const ops = await pageWithOps.getOperatorList();
            const paintImage = opsLib.OPS.paintImageXObject;
            const paintInline = opsLib.OPS.paintInlineImageXObject;
            const paintMask = opsLib.OPS.paintImageMaskXObject;
            const hasImage = ops.fnArray.some(
              (fn: number) => fn === paintImage || fn === paintInline || fn === paintMask,
            );
            if (hasImage) {
              scannedPageIndices.push(pageNum);
            }
          } else {
            scannedPageIndices.push(pageNum);
          }
        } catch {
          // If operator lookup fails, classify as scanned based on length
          scannedPageIndices.push(pageNum);
        }
      }
    }
  } finally {
    try {
      await doc.destroy();
    } catch {
      /* noop */
    }
  }

  return { pages, scannedPageIndices, totalPages: numPages };
}

/**
 * Evaluates the linguistic and formatting quality of extracted text.
 */
export function validateExtractionQuality(text: string): {
  isValid: boolean;
  confidence: number;
  hasGarbledText: boolean;
  wordCount: number;
} {
  const clean = text.trim();
  if (clean.length < MIN_USABLE_CHARS) {
    return { isValid: false, confidence: 0, hasGarbledText: false, wordCount: 0 };
  }

  const words = clean.split(/\s+/).filter((w) => w.length > 1);
  const wordCount = words.length;
  if (wordCount < MIN_WORDS) {
    return { isValid: false, confidence: 15, hasGarbledText: false, wordCount };
  }

  // Count alphanumeric vs weird non-printable characters
  let alphaCount = 0;
  let unprintableCount = 0;

  for (let i = 0; i < clean.length; i++) {
    const code = clean.charCodeAt(i);
    if (
      (code >= 65 && code <= 90) ||
      (code >= 97 && code <= 122) ||
      (code >= 48 && code <= 57)
    ) {
      alphaCount++;
    } else if (code < 32 && code !== 9 && code !== 10 && code !== 13) {
      unprintableCount++;
    } else if (code === 65533) {
      // Unicode replacement character  (sign of unmapped font)
      unprintableCount += 3;
    }
  }

  const alphaRatio = alphaCount / clean.length;
  const hasGarbledText = alphaRatio < 0.45 || unprintableCount > clean.length * 0.08;

  // Check for common resume vocabulary tokens
  const resumeVocab = [
    "experience", "education", "skills", "projects", "work", "university",
    "college", "developer", "engineer", "management", "summary", "email",
    "technologies", "bachelor", "master", "responsibilities", "developed"
  ];
  const lower = clean.toLowerCase();
  const matchedTokens = resumeVocab.filter((v) => lower.includes(v)).length;

  let confidence = Math.min(100, Math.round(alphaRatio * 70 + matchedTokens * 5));
  if (hasGarbledText) confidence = Math.max(10, confidence - 40);

  const isValid = confidence >= 40 && !hasGarbledText;
  return { isValid, confidence, hasGarbledText, wordCount };
}

/**
 * Extracts plain text from DOCX using mammoth.
 */
async function extractDocxText(buf: Buffer): Promise<string> {
  const mammoth = await import("mammoth");
  const lib = mammoth.default ?? mammoth;
  const result = await lib.extractRawText({ buffer: buf });
  return (result?.value ?? "").trim();
}

/**
 * Unified document extractor handling PDF, DOCX, and TXT.
 */
export async function extractDocumentText(
  buf: Buffer,
  filename: string,
  mimetype: string,
  opts: ExtractOptions = {},
): Promise<ExtractedDocument> {
  if (!buf || buf.length === 0) {
    throw new Error("The uploaded document is empty (0 bytes).");
  }

  const lowerName = (filename || "").toLowerCase();
  const lowerMime = (mimetype || "").toLowerCase();

  // 1. Plain text / Markdown
  if (lowerMime === "text/plain" || lowerName.endsWith(".txt") || lowerName.endsWith(".md")) {
    const text = buf.toString("utf8").replace(/\r/g, "").trim();
    const quality = validateExtractionQuality(text);
    return {
      text,
      pages: [text],
      characters: text.length,
      wordCount: quality.wordCount,
      method: "plain",
      status: quality.isValid ? "ok" : "unusable",
      quality: {
        isScanned: false,
        confidence: quality.confidence,
        hasGarbledText: quality.hasGarbledText,
      },
    };
  }

  // 2. DOCX documents
  if (
    lowerName.endsWith(".docx") ||
    lowerMime.includes("wordprocessingml") ||
    lowerMime.includes("msword")
  ) {
    try {
      const text = await extractDocxText(buf);
      const quality = validateExtractionQuality(text);
      return {
        text,
        pages: [text],
        characters: text.length,
        wordCount: quality.wordCount,
        method: "docx",
        status: quality.isValid ? "ok" : "unusable",
        quality: {
          isScanned: false,
          confidence: quality.confidence,
          hasGarbledText: quality.hasGarbledText,
        },
      };
    } catch (err) {
      throw new Error(`Failed to extract DOCX document: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  // 3. PDF extraction via pdfjs-dist
  let pdfResult: { pages: string[]; scannedPageIndices: number[]; totalPages: number };
  try {
    pdfResult = await extractPdfTextLayers(buf);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/password|encrypt/i.test(msg)) {
      throw new Error("This PDF is password-protected and cannot be parsed.");
    }
    throw new Error(`Failed to parse PDF structure: ${msg}`);
  }

  const combinedText = pdfResult.pages.filter(Boolean).join("\n\n").trim();
  const quality = validateExtractionQuality(combinedText);
  const isScannedPdf =
    pdfResult.scannedPageIndices.length > 0 &&
    (pdfResult.scannedPageIndices.length >= pdfResult.totalPages * 0.5 || combinedText.length < MIN_USABLE_CHARS);

  // If extraction succeeded and quality is high, return immediately
  if (quality.isValid && !isScannedPdf) {
    return {
      text: combinedText,
      pages: pdfResult.pages,
      characters: combinedText.length,
      wordCount: quality.wordCount,
      method: "pdf-text",
      status: "ok",
      quality: {
        isScanned: false,
        confidence: quality.confidence,
        hasGarbledText: quality.hasGarbledText,
      },
    };
  }

  // 4. Scanned PDF fallback via Node.js Worker Thread OCR
  const ocrAvailable = await isOcrAvailable();
  if (isScannedPdf && ocrAvailable && opts.ocrWaitMs !== -1) {
    try {
      const pool = getDocumentWorkerPool();
      const ocrResult = await pool.runOcr(buf, {
        maxPages: opts.maxOcrPages || 8,
        onProgress: opts.onPage,
        timeoutMs: opts.ocrWaitMs || 60_000,
      });

      const ocrQuality = validateExtractionQuality(ocrResult.text);
      if (ocrQuality.isValid) {
        return {
          text: ocrResult.text,
          pages: ocrResult.pages,
          characters: ocrResult.characters,
          wordCount: ocrQuality.wordCount,
          method: "pdf-ocr",
          status: "ok",
          scannedPages: pdfResult.scannedPageIndices,
          quality: {
            isScanned: true,
            confidence: ocrQuality.confidence,
            hasGarbledText: ocrQuality.hasGarbledText,
          },
        };
      }
    } catch (err) {
      console.warn("[document-processing] Worker OCR fallback failed:", err);
    }
  }

  // If text is somewhat present despite scanned warnings
  if (combinedText.length >= MIN_USABLE_CHARS && !quality.hasGarbledText) {
    return {
      text: combinedText,
      pages: pdfResult.pages,
      characters: combinedText.length,
      wordCount: quality.wordCount,
      method: "pdf-text",
      status: "ok",
      scannedPages: pdfResult.scannedPageIndices,
      quality: {
        isScanned: isScannedPdf,
        confidence: Math.max(30, quality.confidence - 20),
        hasGarbledText: quality.hasGarbledText,
      },
    };
  }

  // Document cannot be extracted
  return {
    text: combinedText,
    pages: pdfResult.pages,
    characters: combinedText.length,
    wordCount: quality.wordCount,
    method: "pdf-text",
    status: "unusable",
    scannedPages: pdfResult.scannedPageIndices,
    quality: {
      isScanned: isScannedPdf,
      confidence: quality.confidence,
      hasGarbledText: quality.hasGarbledText,
    },
    error: isScannedPdf
      ? "Scanned or image-only PDF detected with insufficient text layer."
      : "PDF text layer contains insufficient or unreadable content.",
  };
}

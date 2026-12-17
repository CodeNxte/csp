import { extractTextFromBuffer } from "@/lib/resume-files";

export interface ExtractedDocumentResult {
  status: "ok" | "done" | "processing" | "error";
  text: string;
  characters: number;
  pages: number;
  source: string;
  method: string;
  jobId?: string;
}

export async function extractDocumentText(
  buffer: Buffer,
  fileName: string,
  mimeType?: string,
  _opts?: { ocrWaitMs?: number; ownerId?: number; meta?: Record<string, unknown> },
): Promise<ExtractedDocumentResult> {
  const text = await extractTextFromBuffer(buffer, fileName, mimeType);
  return {
    status: "ok",
    text,
    characters: text.length,
    pages: Math.max(1, Math.ceil(text.length / 2800)),
    source: fileName,
    method: fileName.toLowerCase().endsWith(".docx") ? "mammoth" : "text-layer",
  };
}

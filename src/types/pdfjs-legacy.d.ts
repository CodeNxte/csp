declare module "pdfjs-dist/legacy/build/pdf.mjs" {
  /** Minimal structural declaration for the pdfjs-dist legacy (Node-safe)
   * build. Only the text-extraction surface is declared; rendering APIs are
   * intentionally omitted (OCR rendering is done by the Poppler CLI). */
  export interface PdfTextItem {
    str: string;
    hasEOL?: boolean;
  }
  export interface PdfPageProxy {
    getTextContent(): Promise<{ items: PdfTextItem[] }>;
  }
  export interface PdfDocumentProxy {
    numPages: number;
    getPage(pageNumber: number): Promise<PdfPageProxy>;
    destroy(): Promise<void>;
  }
  export interface PdfDocumentLoadingTask {
    promise: Promise<PdfDocumentProxy>;
    destroy?: () => Promise<void>;
  }
  export interface PdfDocumentParams {
    data: Uint8Array;
    disableFontFace?: boolean;
    verbosity?: number;
  }
  export function getDocument(src: PdfDocumentParams): PdfDocumentLoadingTask;
}

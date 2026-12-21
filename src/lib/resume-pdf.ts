import "server-only";
import { deflateRawSync } from "zlib";
import { contentToParagraphs, DocxParagraph } from "./resume-files";

const PAGE_WIDTH = 612;
const PAGE_HEIGHT = 792;
const MARGIN = 72;
const CONTENT_WIDTH = PAGE_WIDTH - 2 * MARGIN;

const FONT_SIZES = { title: 22, heading: 14, body: 11 } as const;

const HELVETICA_WIDTHS: Record<number, number> = {
  32: 278, 33: 278, 34: 333, 35: 722, 36: 556, 37: 556, 38: 833, 39: 222,
  40: 333, 41: 333, 42: 500, 43: 556, 44: 278, 45: 333, 46: 278, 47: 278,
  48: 556, 49: 556, 50: 556, 51: 556, 52: 556, 53: 556, 54: 556, 55: 556,
  56: 556, 57: 556, 58: 278, 59: 278, 60: 556, 61: 556, 62: 556, 63: 333,
  65: 667, 66: 722, 67: 722, 68: 722, 69: 667, 70: 611, 71: 778, 72: 722,
  73: 278, 74: 500, 75: 722, 76: 611, 77: 833, 78: 722, 79: 778, 80: 667,
  81: 778, 82: 667, 83: 722, 84: 722, 85: 722, 86: 722, 87: 833, 88: 722,
  89: 667, 90: 611, 91: 278, 92: 278, 93: 278, 94: 444, 95: 278, 96: 278,
  97: 556, 98: 611, 99: 556, 100: 611, 101: 556, 102: 333, 103: 611,
  104: 611, 105: 278, 106: 278, 107: 556, 108: 278, 109: 833, 110: 611,
  111: 611, 112: 611, 113: 611, 114: 389, 115: 556, 116: 333, 117: 611,
  118: 556, 119: 722, 120: 556, 121: 556, 122: 500, 123: 333, 124: 278,
  125: 333, 126: 556, 160: 278, 173: 333, 182: 278,
};

function charWidth(ch: string): number {
  const code = ch.codePointAt(0) ?? 32;
  return HELVETICA_WIDTHS[code] ?? 556;
}

function textWidth(text: string, fontSize: number): number {
  let w = 0;
  for (const ch of text) w += charWidth(ch);
  return (w / 1000) * fontSize;
}

function splitText(text: string, maxWidth: number, fontSize: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [""];
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (textWidth(test, fontSize) <= maxWidth || !current) {
      current = test;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

interface DrawLine {
  text: string;
  fontSize: number;
  x: number;
  baseline: number;
}

interface Page {
  lines: DrawLine[];
}

function layoutParagraphs(paragraphs: DocxParagraph[]): Page[] {
  const pages: Page[] = [];
  let lines: DrawLine[] = [];
  let y = PAGE_HEIGHT - MARGIN;

  function newPage() {
    if (lines.length > 0) pages.push({ lines });
    lines = [];
    y = PAGE_HEIGHT - MARGIN;
  }

  function addLine(text: string, fontSize: number, x: number) {
    if (y < MARGIN + fontSize) newPage();
    lines.push({ text, fontSize, x, baseline: y });
    y -= fontSize * 1.4;
  }

  function addParagraph(p: DocxParagraph) {
    const isTitle = p.style === "Title";
    const isHeading = p.style === "Heading1";
    const isCenter = p.style === "Center";
    const isBullet = p.style === "Bullet";
    const fontSize = isTitle ? FONT_SIZES.title : isHeading ? FONT_SIZES.heading : FONT_SIZES.body;
    const indent = isBullet ? 24 : 0;
    const text = String(p.text || "");

    if (!text.length) {
      y -= 6;
      return;
    }

    const split = splitText(text, CONTENT_WIDTH - indent, fontSize);
    for (let i = 0; i < split.length; i++) {
      const lineText = isBullet ? (i === 0 ? `\u2022 ${split[i]}` : `     ${split[i]}`) : split[i];
      const x = isCenter ? (PAGE_WIDTH - textWidth(lineText, fontSize)) / 2 : MARGIN + indent;
      addLine(lineText, fontSize, x);
    }
    y -= 4;
  }

  for (const p of paragraphs) addParagraph(p);
  if (lines.length > 0) pages.push({ lines });
  if (pages.length === 0) pages.push({ lines: [{ text: "", fontSize: FONT_SIZES.body, x: MARGIN, baseline: PAGE_HEIGHT / 2 }] });
  return pages;
}

function pdfEscape(s: string): string {
  return s
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .replace(/\r/g, "\\r")
    .replace(/\n/g, "\\n")
    .replace(/\t/g, "\\t");
}

class PdfWriter {
  private objects: Buffer[] = [];

  add(text: string): number {
    this.objects.push(Buffer.from(text, "latin1"));
    return this.objects.length;
  }

  addBinary(buf: Buffer): number {
    this.objects.push(buf);
    return this.objects.length;
  }

  build(): Buffer {
    const header = Buffer.from("%PDF-1.4\n", "latin1");
    const parts: Buffer[] = [header];
    const offsets: number[] = [];
    let pos = header.length;

    for (let i = 0; i < this.objects.length; i++) {
      offsets.push(pos);
      const objNum = i + 1;
      const headerBuf = Buffer.from(`${objNum} 0 obj\n`, "latin1");
      parts.push(headerBuf);
      pos += headerBuf.length;
      const obj = this.objects[i];
      parts.push(obj);
      pos += obj.length;
      const footer = Buffer.from("\nendobj\n", "latin1");
      parts.push(footer);
      pos += footer.length;
    }

    const xrefPos = pos;
    const maxObj = this.objects.length;
    const xref: string[] = ["xref", `0 ${maxObj + 1}`, "0000000000 65535 f \r\n"];
    for (let i = 1; i <= maxObj; i++) {
      xref.push(`${String(offsets[i - 1]).padStart(10, "0")} 00000 n \r\n`);
    }

    const xrefStr = xref.join("");
    parts.push(Buffer.from(xrefStr, "latin1"));

    const trailer = `trailer\n<<\n/Size ${maxObj + 1}\n/Root 1 0 R\n>>\nstartxref\n${xrefPos}\n%%EOF\n`;
    parts.push(Buffer.from(trailer, "latin1"));

    return Buffer.concat(parts);
  }
}

export function buildResumePdf(content: unknown, title = "Resume"): Buffer {
  const paragraphs = contentToParagraphs(content, title);
  const pages = layoutParagraphs(paragraphs);
  const writer = new PdfWriter();

  // Object 1: Catalog
  writer.add(`<<<Type/Catalog/Pages 2 0 R>>`);

  // Object 2: Pages (count = N, Kids = page objects which come after resources)
  // We know: obj 1=catalog, 2=pages, 3=font, 4=fontdesc
  // Then for each page: content stream, resource -> 2 objects per page
  // So page objects start at 5 + 2*(numPages)
  const numPages = pages.length;
  const firstPageObj = 5 + 2 * numPages;
  const pageRefs = pages.map((_, i) => `${firstPageObj + i * 2} 0 R`).join(" ");
  writer.add(`<<<Type/Pages/Kids[${pageRefs}]/Count ${numPages}>>`);

  // Object 3: Font
  writer.add(`<<<Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>`);

  // Object 4: FontDescriptor
  writer.add(`<<<Type/FontDescriptor/FontName/Helvetica/Flags/32/FontBBox/[-166 -225 1000 931]/ItalicAngle/0/Ascent/714/Descent/-204/CapHeight/714>>`);

  // For each page: content stream (object 5+i*2), resource (object 6+i*2)
  for (const page of pages) {
    const ops: string[] = ["BT"];
    for (const line of page.lines) {
      ops.push(`/F1 ${line.fontSize} Tf`);
      const text = pdfEscape(line.text);
      ops.push(`1 0 0 1 ${Math.round(line.x)} ${Math.round(line.baseline)} Tm (${text}) Tj`);
    }
    ops.push("ET");

    const uncompressed = ops.join("\n");
    const compressed = deflateRawSync(Buffer.from(uncompressed, "latin1"));
    const stream = Buffer.concat([
      Buffer.from(`<<<Length ${compressed.length}>>\nstream\n`, "latin1"),
      compressed,
      Buffer.from("\nendstream\n", "latin1"),
    ]);
    writer.addBinary(stream); // content stream

    writer.add(`<<<Font<</F1 3 0 R>>>>`); // resource
  }

  // Page objects
  for (let i = 0; i < pages.length; i++) {
    const contentStreamObj = 5 + i * 2;
    const resourceObj = 6 + i * 2;
    const mediaBox = `[0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}]`;
    writer.add(`<<<Type/Page/Parent 2 0 R/MediaBox ${mediaBox}/Contents ${contentStreamObj} 0 R/Resources ${resourceObj} 0 R>>`);
  }

  return writer.build();
}

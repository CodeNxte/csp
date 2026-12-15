import "server-only";
import zlib from "zlib";
import { generateJson } from "./ai";
import { WHITELIST_MODELS } from "@/lib/puter-ai-router";
import { extractDocumentText } from "./document-processing";
import { sanitizePII } from "./privacySanitizer";

/**
 * Resume file helpers for Next.js Route Handlers.
 * Ports the original Express resumeFile.js + profile extraction
 * (profile.service.js) + render/docx services to dependency-light TS.
 * File parsing is delegated to the unified document-processing service
 * (pdfjs-dist text layer + Poppler/Tesseract OCR fallback for scans).
 */

/** Dynamic-row shape for admin ingestion - intentionally open: rows arrive
 * from CSV/JSON feeds whose per-field types are only known after validation. */
type AnyRec = Record<string, unknown>;

export type { ExtractedDocument } from "./document-processing";

/**
 * Extract plain text from an uploaded resume buffer (PDF / DOCX / TXT).
 * PDFs go through the unified service: pdfjs-dist page-by-page extraction,
 * with a bounded inline wait (20s) for the Poppler+Tesseract OCR fallback when
 * the PDF turns out to be a scan. Heavy OCR work never blocks the event loop;
 * if extraction outlives the wait, callers get "" and their existing
 * min-length guards produce the standard "unreadable" responses.
 */
export async function extractTextFromBuffer(buf: Buffer, filename: string, mimetype: string): Promise<string> {
  const doc = await extractDocumentText(buf, filename, mimetype, { ocrWaitMs: 20_000 });
  // Keep the legacy min-length contract: routes treat texts below ~40 chars
  // as "unreadable" themselves.
  return doc.text.trim().length >= 40 ? doc.text : "";
}

const SKILL_VOCAB = [
  "JavaScript", "TypeScript", "Python", "Java", "C++", "C#", "React", "Angular", "Vue.js",
  "HTML", "CSS", "Tailwind CSS", "Node.js", "Express", "Django", "Flask", "Spring Boot",
  "SQL", "MySQL", "PostgreSQL", "MongoDB", "Firebase", "GraphQL", "REST APIs", "Docker",
  "Kubernetes", "AWS", "Azure", "Git", "Linux", "Machine Learning", "Data Analysis",
  "Power BI", "Jest", "Selenium", "Agile", "Scrum",
];

function matchDegree(text: string): string | null {
  const patterns: Array<{ re: RegExp; value: string }> = [
    { re: /(b\.?\s?tech|bachelor of technology)/i, value: "B.Tech" },
    { re: /(b\.?\s?e\b|bachelor of engineering)/i, value: "B.E" },
    { re: /(b\.?\s?sc|bachelor of science)/i, value: "B.Sc" },
    { re: /(bca|bachelor of computer applications)/i, value: "BCA" },
    { re: /(m\.?\s?tech|master of technology)/i, value: "M.Tech" },
    { re: /(m\.?\s?sc|master of science)/i, value: "M.Sc" },
    { re: /(mca|master of computer applications)/i, value: "MCA" },
    { re: /(mba|master of business administration)/i, value: "MBA" },
    { re: /diploma/i, value: "Diploma" },
  ];
  for (const d of patterns) if (d.re.test(text)) return d.value;
  return null;
}

function matchGraduationYear(text: string): number | null {
  const years = [...new Set((text.match(/20[0-2]\d/g) || []).map(Number))].sort((a, b) => b - a);
  return years.find((y) => y >= 2015 && y <= 2035) ?? null;
}

function matchCollege(text: string): string | null {
  const line = text
    .split(/\n+/)
    .map((l) => l.trim())
    .find((l) => /(college|institute|university|school of|academy)/i.test(l) && l.length > 12 && l.length < 140);
  return line ? line.replace(/^[-•*\s]+/, "").trim() : null;
}

function matchEmail(text: string): string | null {
  const m = text.match(/[\w.+-]+@[\w-]+\.[\w.]+/);
  return m ? m[0] : null;
}

function matchPhone(text: string): string | null {
  const m = text.match(/(?:\+?\d[\d\s-]{8,14}\d)/);
  return m ? m[0].trim() : null;
}

function matchLocation(_text: string, lines: string[]): string | null {
  const headerLines = lines.slice(0, 10);
  for (const line of headerLines) {
    const cleaned = line.replace(/^[-•*|\s]+/, "").trim();
    // Ignore lines that are emails, URLs, or pure numbers
    if (/@|http|linkedin\.com|github\.com/i.test(cleaned)) continue;
    // Match common City, State/Country patterns or explicit location clues
    if (/(?:(?:[A-Z][a-zA-Z\s.-]+,\s*(?:[A-Z]{2}|[A-Za-z\s]+))|(?:India|USA|United States|UK|Canada|Germany|Remote))/i.test(cleaned)) {
      if (cleaned.length >= 3 && cleaned.length <= 60 && !/developer|engineer|summary|experience|skills|education/i.test(cleaned)) {
        return cleaned.split(/[|•]/)[0].trim();
      }
    }
  }
  return null;
}

function matchTargetRole(_text: string, lines: string[]): string | null {
  const headerLines = lines.slice(0, 8);
  for (const line of headerLines) {
    const cleaned = line.replace(/^[-•*|\s]+/, "").trim();
    if (/@|http|\.com|\d{5}/i.test(cleaned)) continue;
    if (/(?:software engineer|full\s*stack|frontend|front-end|backend|back-end|web developer|data analyst|data scientist|devops|cloud engineer|ui\/ux|product designer|system engineer|mobile developer|android developer|ios developer|qa engineer|sre)/i.test(cleaned)) {
      if (cleaned.length >= 4 && cleaned.length <= 60) {
        return cleaned;
      }
    }
  }
  return null;
}

function matchBio(text: string): string | null {
  const m = text.match(/(?:summary|professional summary|executive summary|about me|profile|objective)[\s:]*\n+([^\n]+(?:\n+[^\n]+){1,3})/i);
  if (m && m[1]) {
    const snippet = m[1].replace(/\n+/g, " ").trim();
    if (snippet.length > 25 && snippet.length < 500 && !/education|experience|skills/i.test(snippet)) {
      return snippet;
    }
  }
  return null;
}

function matchName(lines: string[], email: string | null): { name: string | null; fromEmail: boolean } {
  for (const l of lines.slice(0, 8)) {
    const t = l.replace(/^[-•*\s]+/, "").trim();
    if (/^[A-Za-z][A-Za-z .'-]{2,50}$/.test(t) && !/(@|resume|curriculum|http)/i.test(t)) return { name: t, fromEmail: false };
  }
  if (email) return { name: email.split("@")[0].replace(/[._\d]+/g, " ").trim() || null, fromEmail: true };
  return { name: null, fromEmail: false };
}

export interface ProfileExtract {
  source: string;
  extracted: {
    name: string | null;
    email: string | null;
    phone: string | null;
    location: string | null;
    target_role: string | null;
    bio: string | null;
    degree: string | null;
    college: string | null;
    graduation_year: number | null;
    skills: string[];
  };
  confidence: Record<string, number>;
}

/**
 * Extract profile fields from resume text for REVIEW only.
 * Nothing is saved; per-field confidence (0-100) tells the UI what to trust.
 */
export async function extractProfileFields(resumeText: string): Promise<ProfileExtract> {
  if (!resumeText || resumeText.trim().length < 40) {
    const err = new Error("Resume text is too short to extract profile information.") as Error & { statusCode?: number };
    err.statusCode = 400;
    throw err;
  }
  let skills: string[] = [];
  let aiName: string | null = null;
  let aiEmail: string | null = null;
  let aiPhone: string | null = null;
  let aiLocation: string | null = null;
  let aiTargetRole: string | null = null;
  let aiBio: string | null = null;
  let aiDegree: string | null = null;
  let aiCollege: string | null = null;
  let aiGradYear: number | null = null;
  let source = "heuristic";

  // Privacy-First: the AI never sees emails / phones / government IDs. PII is
  // redacted BEFORE the prompt; the profile's own email/phone fields are still
  // filled locally below via regex matching on the raw text (no AI round-trip).
  const aiSafeResumeText = sanitizePII(resumeText, { redactIds: true });

  const aiPrompt = `You are an expert HR and resume parser.
Extract structured profile details from the resume below.
Return ONLY a valid JSON object matching this schema:
{
  "name": string or null,
  "email": string or null,
  "phone": string or null,
  "location": string or null (e.g. "San Francisco, CA" or "Bengaluru, India"),
  "target_role": string or null (inferred or stated current/target role, e.g. "Full Stack Developer", "Frontend Engineer", "Data Analyst"),
  "bio": string or null (2-3 sentence executive professional summary of experience),
  "degree": string or null (e.g. "B.Tech", "B.S. Computer Science", "MCA"),
  "college": string or null (college or university name),
  "graduation_year": number or null (e.g. 2024),
  "skills": string[] (technical and professional skills explicitly present in resume)
}
Strict Rule: Do not fabricate. If a field cannot be identified from the text, set it strictly to null.
Privacy Rule: personal contact details (emails, phone numbers) have been removed from the text on purpose - never attempt to reconstruct them.

Resume Text:
"""
${aiSafeResumeText.slice(0, 6000)}
"""`;

  try {
    const parsed = await generateJson<AnyRec>([
      { text: aiPrompt },
    ], {
      model: WHITELIST_MODELS.GPT_5_4_NANO,
    });

    if (parsed) {
      if (Array.isArray(parsed.skills) && parsed.skills.length) {
        skills = parsed.skills.map(String);
      }
      if (typeof parsed.name === "string" && parsed.name.trim()) aiName = parsed.name.trim();
      if (typeof parsed.email === "string" && parsed.email.trim()) aiEmail = parsed.email.trim();
      if (typeof parsed.phone === "string" && parsed.phone.trim()) aiPhone = parsed.phone.trim();
      if (typeof parsed.location === "string" && parsed.location.trim()) aiLocation = parsed.location.trim();
      if (typeof parsed.target_role === "string" && parsed.target_role.trim()) aiTargetRole = parsed.target_role.trim();
      if (typeof parsed.bio === "string" && parsed.bio.trim()) aiBio = parsed.bio.trim();
      if (typeof parsed.degree === "string" && parsed.degree.trim()) aiDegree = parsed.degree.trim();
      if (typeof parsed.college === "string" && parsed.college.trim()) aiCollege = parsed.college.trim();
      if (typeof parsed.graduation_year === "number" && Number.isFinite(parsed.graduation_year)) aiGradYear = parsed.graduation_year;
      source = "ai";
    }
  } catch {
    /* heuristic fallback below */
  }
  if (!skills.length) {
    const lower = resumeText.toLowerCase();
    skills = SKILL_VOCAB.filter((s) => lower.includes(s.toLowerCase()));
  }

  // Anti-hallucination + Privacy-First: an AI-derived email/phone is accepted
  // only if it actually appears in the user's own raw resume text (it may never
  // be invented, and the sanitized prompt contained neither field anyway).
  if (aiEmail && !resumeText.includes(aiEmail)) aiEmail = null;
  if (aiPhone && !resumeText.includes(aiPhone)) aiPhone = null;

  const lines = resumeText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const email = aiEmail || matchEmail(resumeText);
  const matched = matchName(lines, email);
  const name = aiName || matched.name;
  const fromEmail = !aiName && matched.fromEmail;
  const phone = aiPhone || matchPhone(resumeText);
  const location = aiLocation || matchLocation(resumeText, lines);
  const targetRole = aiTargetRole || matchTargetRole(resumeText, lines);
  const bio = aiBio || matchBio(resumeText);
  const degree = aiDegree || matchDegree(resumeText);
  const college = aiCollege || matchCollege(resumeText);
  const graduationYear = aiGradYear || matchGraduationYear(resumeText);
  const normalizedSkills = [...new Set(skills.map((s) => s.trim()).filter(Boolean))].slice(0, 40);

  return {
    source,
    extracted: {
      name,
      email,
      phone,
      location,
      target_role: targetRole,
      bio,
      degree,
      college,
      graduation_year: graduationYear,
      skills: normalizedSkills,
    },
    confidence: {
      name: name ? (aiName ? 90 : fromEmail ? 40 : 80) : 0,
      email: email ? 95 : 0,
      phone: phone ? 85 : 0,
      location: location ? (aiLocation ? 85 : 70) : 0,
      target_role: targetRole ? (aiTargetRole ? 90 : 75) : 0,
      bio: bio ? (aiBio ? 85 : 65) : 0,
      degree: degree ? 85 : 0,
      college: college ? 75 : 0,
      graduation_year: graduationYear ? 90 : 0,
      skills: normalizedSkills.length ? (source === "ai" ? 85 : Math.min(90, 50 + normalizedSkills.length * 5)) : 0,
    },
  };
}

export function escHtml(v: unknown): string {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function safeFileName(title: unknown): string {
  return String(title || "Resume").replace(/[^\w.-]+/g, "_").slice(0, 80) || "Resume";
}

function contactLine(personal: AnyRec): string[] {
  return [personal.email, personal.phone, personal.location, personal.linkedin, personal.github, personal.website]
    .filter(Boolean)
    .map(String);
}

function sectionEntries(content: AnyRec, key: string): string[] {
  const list = content[key];
  if (!Array.isArray(list) || !list.length) return [];
  return list
    .map((item) => {
      if (typeof item === "string") return stripRich(item);
      if (item && typeof item === "object") {
        const o = item as AnyRec;
        const head = [o.title ?? o.name ?? o.degree, o.company ?? o.school ?? o.issuer].filter(Boolean).join(" - ");
        const bullets = Array.isArray(o.bullets) ? o.bullets.filter(Boolean).map(stripRich).join(" • ") : stripRich(String(o.description ?? o.text ?? ""));
        return [head, bullets].filter(Boolean).join(": ");
      }
      return "";
    })
    .filter(Boolean);
}

/** Strip editor rich-text HTML down to plain text (server has no DOM). */
export function stripRich(v: unknown): string {
  return String(v ?? "")
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<\/(li|p|br)>/gi, "\n")
    .replace(/<(br)[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .trim();
}

export interface ResumeRenderOpts {
  title?: string;
  accent?: string;
  template?: string;
  fontSize?: number;
  lineHeight?: number;
  align?: string;
  paragraphGap?: number;
  sectionGap?: number;
}

/** Printable HTML render honoring template accent + user doc formatting. */
export function renderResumeHTML(content: unknown, opts: ResumeRenderOpts = {}): string {
  const c = (content && typeof content === "object" ? content : {}) as AnyRec;
  const title = opts.title || "Resume";
  const accent = opts.accent || "#1e3a5f";
  const fontSize = Number.isFinite(Number(opts.fontSize)) ? Math.min(14, Math.max(8, Number(opts.fontSize))) : 13;
  const lineHeight = Number.isFinite(Number(opts.lineHeight)) ? Math.min(2, Math.max(1, Number(opts.lineHeight))) : 1.55;
  const align = opts.align === "center" || opts.align === "justify" ? opts.align : "left";
  const sectionGap = Number.isFinite(Number(opts.sectionGap)) ? Math.min(40, Math.max(4, Number(opts.sectionGap))) : 18;
  const personal = (c.personal && typeof c.personal === "object" ? c.personal : {}) as AnyRec;
  const sections: Array<{ heading: string; lines: string[] }> = [];
  if (c.summary && stripRich(c.summary)) sections.push({ heading: "Professional Summary", lines: [stripRich(c.summary)] });
  const skillsRaw = c.skills;
  const skillsText = Array.isArray(skillsRaw)
    ? skillsRaw.map((g) => (typeof g === "string" ? stripRich(g) : `${(g as AnyRec).group ? `${(g as AnyRec).group}: ` : ""}${Array.isArray((g as AnyRec).items) ? ((g as AnyRec).items as string[]).map(stripRich).join(", ") : stripRich(String((g as AnyRec).items ?? ""))}`)).filter(Boolean).join("  |  ")
    : stripRich(String(skillsRaw ?? ""));
  if (skillsText.trim()) sections.push({ heading: "Skills", lines: [skillsText] });
  for (const [key, heading] of [["experience", "Work Experience"], ["projects", "Projects"], ["education", "Education"], ["certifications", "Certifications"], ["achievements", "Achievements"], ["strengths", "Key Strengths"], ["awards", "Awards"], ["languages", "Languages"], ["interests", "Interests"]] as Array<[string, string]>) {
    if (key === "interests") {
      const arr = Array.isArray(c.interests) ? (c.interests as unknown[]).map(stripRich).filter(Boolean) : [];
      if (arr.length) sections.push({ heading, lines: [arr.join(", ")] });
      continue;
    }
    if (key === "languages") {
      const arr = Array.isArray(c.languages)
        ? (c.languages as AnyRec[]).map((l) => (typeof l === "string" ? stripRich(l) : [l.name, l.level].filter(Boolean).map(stripRich).join(" "))).filter(Boolean)
        : [];
      if (arr.length) sections.push({ heading, lines: [arr.join(", ")] });
      continue;
    }
    const lines = sectionEntries(c, key);
    if (lines.length) sections.push({ heading, lines });
  }
  const body = sections.map((s) => `<h2>${escHtml(s.heading)}</h2><ul>${s.lines.map((l) => `<li>${escHtml(l)}</li>`).join("")}</ul>`).join("");
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escHtml(title)}</title><style>` +
    `body{font-family:'Playpen Sans',Arial,Helvetica,sans-serif;line-height:${lineHeight};color:#1e293b;margin:0;padding:32px;font-size:${fontSize}px;text-align:${align};}` +
    `.page{max-width:800px;margin:0 auto;}h1{margin:0;font-size:26px;color:#0f172a;}h2{font-size:13px;text-transform:uppercase;letter-spacing:1px;color:${escHtml(accent)};margin:${sectionGap}px 0 6px;padding-bottom:3px;border-bottom:1px solid #cbd5e1;}` +
    `.contact{font-size:12px;color:#475569;margin:4px 0 8px;}ul{margin:4px 0 8px 20px;padding:0;}li{margin-bottom:2px;}` +
    `</style></head><body><div class="page"><h1>${escHtml(stripRich(personal.fullName) || title)}</h1>` +
    (contactLine(personal).length ? `<div class="contact">${contactLine(personal).map(escHtml).join(" &nbsp;|&nbsp; ")}</div>` : "") +
    `${body}</div><!-- template:${escHtml(opts.template || "s30-03")} --></body></html>`;
}

export interface DocxParagraph {
  style?: string;
  text?: string;
  bold?: boolean;
  italic?: boolean;
}

/** Flatten canonical resume content into a paragraph model for the DOCX builder. */
export function contentToParagraphs(content: unknown, title = "Resume"): DocxParagraph[] {
  const c = (content && typeof content === "object" ? content : {}) as AnyRec;
  const personal = (c.personal && typeof c.personal === "object" ? c.personal : {}) as AnyRec;
  const paras: DocxParagraph[] = [{ style: "Title", text: String(personal.fullName || title) }];
  const contacts = contactLine(personal);
  if (contacts.length) paras.push({ style: "Center", text: contacts.join(" | ") });
  if (c.summary && stripRich(c.summary)) {
    paras.push({ style: "Heading1", text: "Professional Summary" });
    paras.push({ style: "Normal", text: stripRich(c.summary) });
  }
  const skillsRaw = c.skills;
  const skillsText = Array.isArray(skillsRaw)
    ? skillsRaw.map((g) => (typeof g === "string" ? stripRich(g) : stripRich(String((g as AnyRec).items ?? "")))).filter(Boolean).join(", ")
    : stripRich(String(skillsRaw ?? ""));
  if (skillsText.trim()) {
    paras.push({ style: "Heading1", text: "Skills" });
    paras.push({ style: "Normal", text: skillsText });
  }
  for (const [key, heading] of [["experience", "Work Experience"], ["projects", "Projects"], ["education", "Education"], ["certifications", "Certifications"], ["achievements", "Achievements"], ["strengths", "Key Strengths"], ["awards", "Awards"]] as Array<[string, string]>) {
    const lines = sectionEntries(c, key);
    if (!lines.length) continue;
    paras.push({ style: "Heading1", text: heading });
    for (const l of lines) paras.push({ style: "Bullet", text: l });
  }
  if (Array.isArray(c.languages) && c.languages.length) {
    paras.push({ style: "Heading1", text: "Languages" });
    paras.push({ style: "Normal", text: (c.languages as AnyRec[]).map((l) => (typeof l === "string" ? stripRich(l) : [l.name, l.level].filter(Boolean).map(stripRich).join(" "))).filter(Boolean).join(", ") });
  }
  if (Array.isArray(c.interests) && c.interests.length) {
    paras.push({ style: "Heading1", text: "Interests" });
    paras.push({ style: "Normal", text: (c.interests as unknown[]).map(stripRich).filter(Boolean).join(", ") });
  }
  if (paras.length <= 2) paras.push({ style: "Normal", text: "Empty resume - add content in Resume Studio first." });
  return paras;
}

// ── Minimal dependency-free DOCX writer (zlib + manual ZIP) ──

const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

const DOS_TIME = (12 << 11) | (0 << 5) | 0;
const DOS_DATE = ((2024 - 1980) << 9) | (1 << 5) | 1;

function escXml(v: unknown): string {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function buildZip(entries: Array<{ name: string; data: string | Buffer; compress: boolean }>): Buffer {
  const chunks: Buffer[] = [];
  const central: Array<{ nameBuf: Buffer; crc: number; compLen: number; rawLen: number; method: number; offset: number }> = [];
  let offset = 0;
  for (const { name, data, compress } of entries) {
    const nameBuf = Buffer.from(name, "utf8");
    const raw = Buffer.isBuffer(data) ? data : Buffer.from(data, "utf8");
    const body = compress ? zlib.deflateRawSync(raw) : raw;
    const crc = crc32(raw);
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0);
    lh.writeUInt16LE(20, 4);
    lh.writeUInt16LE(0x0800, 6);
    lh.writeUInt16LE(compress ? 8 : 0, 8);
    lh.writeUInt16LE(DOS_TIME, 10);
    lh.writeUInt16LE(DOS_DATE, 12);
    lh.writeUInt32LE(crc, 14);
    lh.writeUInt32LE(body.length, 18);
    lh.writeUInt32LE(raw.length, 22);
    lh.writeUInt16LE(nameBuf.length, 26);
    lh.writeUInt16LE(0, 28);
    chunks.push(lh, nameBuf, body);
    central.push({ nameBuf, crc, compLen: body.length, rawLen: raw.length, method: compress ? 8 : 0, offset });
    offset += 30 + nameBuf.length + body.length;
  }
  const cdStart = offset;
  let cdSize = 0;
  for (const c of central) {
    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0);
    ch.writeUInt16LE(20, 4);
    ch.writeUInt16LE(20, 6);
    ch.writeUInt16LE(0x0800, 8);
    ch.writeUInt16LE(c.method, 10);
    ch.writeUInt16LE(DOS_TIME, 12);
    ch.writeUInt16LE(DOS_DATE, 14);
    ch.writeUInt32LE(c.crc, 16);
    ch.writeUInt32LE(c.compLen, 20);
    ch.writeUInt32LE(c.rawLen, 24);
    ch.writeUInt16LE(c.nameBuf.length, 28);
    ch.writeUInt16LE(0, 30);
    ch.writeUInt16LE(0, 32);
    ch.writeUInt16LE(0, 34);
    ch.writeUInt16LE(0, 36);
    ch.writeUInt32LE(0, 38);
    ch.writeUInt32LE(c.offset, 42);
    chunks.push(ch, c.nameBuf);
    cdSize += 46 + c.nameBuf.length;
  }
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(central.length, 8);
  end.writeUInt16LE(central.length, 10);
  end.writeUInt32LE(cdSize, 12);
  end.writeUInt32LE(cdStart, 16);
  end.writeUInt16LE(0, 20);
  chunks.push(end);
  return Buffer.concat(chunks);
}

const CONTENT_TYPES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxml-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/></Types>`;
const RELS = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`;
const DOC_RELS = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/></Relationships>`;
const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="en-US"/></w:rPr></w:rPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:style><w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="120"/><w:jc w:val="center"/></w:pPr><w:rPr><w:b/><w:sz w:val="44"/><w:szCs w:val="44"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:before="240" w:after="80"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:sz w:val="26"/><w:szCs w:val="26"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:before="160" w:after="60"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr><w:ind w:left="720" w:hanging="360"/></w:pPr></w:style></w:styles>`;
const NUMBERING = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:abstractNum w:abstractNumId="0"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`;

export function buildDocx(paragraphs: DocxParagraph[] = []): Buffer {
  const body = paragraphs
    .map((p) => {
      const style = p.style === "Bullet" ? "ListParagraph" : p.style || "Normal";
      const align = p.style === "Center" || p.style === "Title" ? '<w:jc w:val="center"/>' : "";
      const rpr = p.bold || p.italic ? `<w:rPr>${p.bold ? "<w:b/>" : ""}${p.italic ? "<w:i/>" : ""}</w:rPr>` : "";
      const runs = String(p.text || "")
        .split(/\r?\n/)
        .map((line) => `<w:r>${rpr}<w:t xml:space="preserve">${escXml(line)}</w:t></w:r>`)
        .join("<w:r><w:br/></w:r>");
      return `<w:p><w:pPr><w:pStyle w:val="${style}"/>${align}</w:pPr>${runs}</w:p>`;
    })
    .join("");
  const document = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="850" w:right="850" w:bottom="850" w:left="850" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  return buildZip([
    { name: "[Content_Types].xml", data: CONTENT_TYPES, compress: true },
    { name: "_rels/.rels", data: RELS, compress: true },
    { name: "word/_rels/document.xml.rels", data: DOC_RELS, compress: true },
    { name: "word/styles.xml", data: STYLES, compress: true },
    { name: "word/numbering.xml", data: NUMBERING, compress: true },
    { name: "word/document.xml", data: document, compress: true },
  ]);
}

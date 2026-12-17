import type { ResumeContent } from "@/features/builds/ResumeBuilder/contentModel";

export function safeFileName(name: string, ext = "pdf"): string {
  const base = name
    .replace(/[^a-z0-9._-]+/gi, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "resume";
  return `${base}.${ext.replace(/^\./, "")}`;
}

export async function extractTextFromBuffer(
  buf: Buffer,
  fileName: string,
  mimeType?: string,
): Promise<string> {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".txt") || mimeType?.includes("text/plain")) {
    return buf.toString("utf8").trim();
  }
  if (lower.endsWith(".docx") || mimeType?.includes("wordprocessingml")) {
    const mammoth = await import("mammoth");
    const res = await mammoth.extractRawText({ buffer: buf });
    return (res.value || "").trim();
  }
  if (lower.endsWith(".pdf") || mimeType?.includes("pdf")) {
    const rawText = buf.toString("latin1").replace(/[^\x20-\x7E\n\r]/g, " ").replace(/\s+/g, " ").trim();
    return rawText.slice(0, 20000);
  }
  return buf.toString("utf8").trim();
}

export function extractProfileFields(text: string) {
  const email = text.match(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i)?.[0] ?? "";
  const phone = text.match(/(\+?\d[\d\s()-]{8,16}\d)/)?.[0] ?? "";
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const name = lines[0] && lines[0].length <= 60 ? lines[0] : "";
  return { name, email, phone };
}

export interface DocxParagraph {
  style: "Heading1" | "Heading2" | "Normal";
  text: string;
}

export function contentToParagraphs(content: unknown, title = "Resume"): DocxParagraph[] {
  const c = (content && typeof content === "object" ? content : {}) as ResumeContent;
  const out: DocxParagraph[] = [];
  const fullName = c.personalInfo?.fullName || title;
  out.push({ style: "Heading1", text: fullName });

  const contact = [
    c.personalInfo?.email,
    c.personalInfo?.phone,
    c.personalInfo?.location,
    c.personalInfo?.linkedin,
    c.personalInfo?.github,
  ]
    .filter(Boolean)
    .join(" | ");
  if (contact) out.push({ style: "Normal", text: contact });

  if (c.summary) {
    out.push({ style: "Heading2", text: "Professional Summary" });
    out.push({ style: "Normal", text: c.summary });
  }
  if (Array.isArray(c.skills) && c.skills.length) {
    out.push({ style: "Heading2", text: "Technical Skills" });
    out.push({ style: "Normal", text: c.skills.join(", ") });
  }
  if (Array.isArray(c.experience) && c.experience.length) {
    out.push({ style: "Heading2", text: "Experience" });
    for (const exp of c.experience) {
      out.push({
        style: "Normal",
        text: `${exp.role} — ${exp.company} (${exp.startDate ?? ""} – ${exp.endDate ?? "Present"})`,
      });
      for (const b of exp.bullets ?? []) {
        out.push({ style: "Normal", text: `• ${b}` });
      }
    }
  }
  if (Array.isArray(c.projects) && c.projects.length) {
    out.push({ style: "Heading2", text: "Projects" });
    for (const p of c.projects) {
      out.push({ style: "Normal", text: `${p.name} (${(p.techStack ?? []).join(", ")})` });
      for (const b of p.bullets ?? []) {
        out.push({ style: "Normal", text: `• ${b}` });
      }
    }
  }
  if (Array.isArray(c.education) && c.education.length) {
    out.push({ style: "Heading2", text: "Education" });
    for (const e of c.education) {
      out.push({ style: "Normal", text: `${e.degree} — ${e.institution} ${e.year ?? ""}`.trim() });
    }
  }

  return out;
}

export function buildDocx(paragraphs: DocxParagraph[]): Buffer {
  const esc = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const body = paragraphs
    .map((p) => `<p>${p.style !== "Normal" ? `<strong>${esc(p.text)}</strong>` : esc(p.text)}</p>`)
    .join("");
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body>${body}</body></html>`;
  return Buffer.from(html, "utf8");
}

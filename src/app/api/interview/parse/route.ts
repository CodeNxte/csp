import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { env } from "@/lib/env";
import { extractDocumentText } from "@/lib/document-processing";

/**
 * POST /api/interview/parse - upload resume (PDF/DOCX/TXT),
 * extract plain text, strip PII (Privacy-First), and extract
 * permitted fields ONLY: Experience (including internships), Skills, and Projects.
 */

const ALLOWED_MIMES = new Set([
  "application/pdf",
  "text/plain",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/msword",
]);

const TECH_KEYWORDS = [
  "javascript", "typescript", "python", "java", "c++", "c#", "go", "rust", "php", "ruby", "kotlin", "swift",
  "react", "react native", "next.js", "angular", "vue", "svelte", "node.js", "express", "nestjs", "django",
  "flask", "fastapi", "spring boot", "laravel", ".net", "html", "css", "tailwind", "bootstrap", "sass",
  "sql", "mysql", "postgresql", "postgres", "mongodb", "redis", "firebase", "sqlite", "dynamodb", "prisma",
  "aws", "azure", "gcp", "docker", "kubernetes", "jenkins", "ci/cd", "git", "github", "gitlab", "linux",
  "rest api", "graphql", "grpc", "microservices", "kafka", "rabbitmq", "websocket",
  "pandas", "numpy", "scikit-learn", "tensorflow", "pytorch", "keras", "nlp", "machine learning", "deep learning",
  "tableau", "power bi", "excel", "figma", "jira", "selenium", "jest", "cypress", "webpack", "vite",
];

const PII_PATTERNS = [
  /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, // emails
  /(\+?\d{1,3}[-.\s]?)?(\(?\d{3}\)?[-.\s]?)?\d{3}[-.\s]?\d{4}/g, // phone numbers
  /https?:\/\/[^\s]+/g, // urls
  /\b\d{1,5}\s+[A-Za-z0-9 .,-]{2,35}\b(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Lane|Ln|Drive|Dr|Postal|Zip|Pin\s*code|P\.?O\.?\s*Box)\b/gi, // physical addresses (single line)
  /\b(DOB|Date\s*of\s*Birth|Passport|SSN|Aadhaar|National\s*ID)[:\s]+[^\n,]+/gi, // sensitive IDs & DOB
];

export function sanitizeAndExtractPrivacyFields(rawText: string): {
  sanitizedText: string;
  skills: string[];
  projects: string[];
  experience: string[];
} {
  let cleaned = rawText || "";
  // Strip all PII patterns
  for (const pattern of PII_PATTERNS) {
    cleaned = cleaned.replace(pattern, " [REDACTED] ");
  }

  const lines = cleaned
    .replace(/\r/g, "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const extractedSkills = TECH_KEYWORDS.filter((k) =>
    new RegExp(`\\b${esc(k)}\\b`, "i").test(cleaned),
  ).map((s) => s.replace(/\b\w/g, (c) => c.toUpperCase()));

  const experienceSection: string[] = [];
  const projectsSection: string[] = [];
  let currentSection = "other";

  for (const l of lines) {
    const s = l.toLowerCase();
    if (
      /^(?:(?:work\s+)?experience|employment|professional experience|internship(?:s)?)\b/i.test(s) &&
      l.length < 45
    ) {
      currentSection = "experience";
      continue;
    }
    if (/^(?:projects?|personal projects|academic projects|key projects)\b/i.test(s) && l.length < 40) {
      currentSection = "projects";
      continue;
    }
    if (
      /^(?:skills|technical skills|tools|technologies|core competencies)\b/i.test(s) &&
      l.length < 40
    ) {
      currentSection = "skills";
      continue;
    }
    if (
      /^(?:education|certifications|awards|interests|summary|objective|hobbies|profile)\b/i.test(s) &&
      l.length < 40
    ) {
      currentSection = "other";
      continue;
    }

    // Skip personal header lines (e.g. name, location, links)
    if (currentSection === "other") continue;

    // Collect permitted content (clean up any redaction markers in the line)
    const cleanLine = l.replace(/\[REDACTED\]/g, "").replace(/\s{2,}/g, " ").trim();
    if (currentSection === "experience" && cleanLine.length > 5) {
      experienceSection.push(cleanLine);
    } else if (currentSection === "projects" && cleanLine.length > 5) {
      projectsSection.push(cleanLine);
    }
  }

  // Deduplicate and prune
  const skills = Array.from(new Set(extractedSkills)).slice(0, 25);
  const projects = projectsSection.slice(0, 8);
  const experience = experienceSection.slice(0, 10);

  return {
    sanitizedText: cleaned.slice(0, 8000),
    skills,
    projects,
    experience,
  };
}

async function extractText(buffer: Buffer, fileName: string, mime: string): Promise<string> {
  // Unified service: TXT utf8, DOCX via mammoth, PDF via pdfjs-dist with the
  // Poppler+Tesseract OCR fallback for scans (bounded inline wait; heavy work
  // never blocks the event loop).
  const doc = await extractDocumentText(buffer, fileName, mime, { ocrWaitMs: 20_000 });
  return doc.text;
}

export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail("Invalid form data", 400);
  }
  const raw = form.get("resume") ?? form.get("file");
  if (!(raw instanceof File)) return fail("No resume file uploaded", 400);
  if (raw.size > env.upload.maxFileSize) return fail("File too large (max 10MB)", 400);

  const name = raw.name || "resume";
  const lower = name.toLowerCase();
  const mime = raw.type || "";
  const typeOk = ALLOWED_MIMES.has(mime) || /\.(pdf|txt|docx?|md)$/i.test(lower);
  if (!typeOk) return fail("Only PDF, DOCX or TXT files are supported", 400);

  const buffer = Buffer.from(await raw.arrayBuffer());
  if (buffer.length === 0) return fail("The uploaded file is empty", 400);

  let text = "";
  try {
    text = await extractText(buffer, lower, mime);
  } catch {
    return fail("Could not read the resume file. Supported: PDF, DOCX, TXT.", 400);
  }
  const trimmed = (text || "").trim();
  if (trimmed.length < 40) {
    return fail("Resume appears empty or unreadable. If this is a scanned PDF, document OCR recovery may still be processing - try again in a minute.", 400);
  }

  // Privacy-first sanitization & field extraction
  const { sanitizedText, skills, projects, experience } = sanitizeAndExtractPrivacyFields(trimmed);

  return ok({
    text: sanitizedText,
    characters: sanitizedText.length,
    fileName: name,
    skills,
    projects,
    experience,
  });
}

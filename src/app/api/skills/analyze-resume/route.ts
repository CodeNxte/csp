import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { created, fail, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { profileIncompleteResponse } from "@/lib/profile-gate";
import { extractDocumentText } from "@/lib/document-processing";
import type { RoleCatalog } from "@prisma/client";

export const runtime = "nodejs";

/** POST /api/skills/analyze-resume - upload resume (file) or send text + target, get analysis. */
const MAX_FILE_BYTES = 10 * 1024 * 1024;

function normName(v: unknown): string {
  return (typeof v === "string" ? v : "")
    .toLowerCase()
    .replace(/[^a-z0-9+#. ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function strList(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
}

const COMMON_SKILL_VOCABULARY = [
  "JavaScript", "TypeScript", "Python", "Java", "C++", "C#", "Go", "Rust", "PHP", "Ruby", "Kotlin", "Swift",
  "React", "Next.js", "Vue.js", "Angular", "Svelte", "HTML", "HTML5", "CSS", "CSS3", "Tailwind CSS",
  "Node.js", "Express", "Django", "Flask", "FastAPI", "Spring Boot", "ASP.NET", "Laravel",
  "SQL", "MySQL", "PostgreSQL", "MongoDB", "Redis", "Firebase", "GraphQL", "REST APIs", "WebSockets",
  "Docker", "Kubernetes", "AWS", "Azure", "GCP", "Google Cloud", "Terraform", "CI/CD", "Jenkins", "GitHub Actions",
  "Git", "Linux", "Nginx", "Apache Kafka", "RabbitMQ", "Microservices", "System Design",
  "Pandas", "NumPy", "scikit-learn", "TensorFlow", "PyTorch", "Machine Learning", "Deep Learning", "NLP",
  "Data Analysis", "Tableau", "Power BI", "Excel", "Jest", "Cypress", "Playwright", "Selenium", "Agile", "Scrum",
];

function heuristicExtract(resumeText: string) {
  const text = resumeText.toLowerCase();
  const skills = COMMON_SKILL_VOCABULARY.filter((s) => text.includes(s.toLowerCase()));
  const yearsMatch = resumeText.match(/(\d+)\+?\s*(?:years?|yrs?)/i);
  const experienceYears = yearsMatch ? parseInt(yearsMatch[1], 10) : 0;
  const education: string[] = [];
  const eduRe = /((?:b\.?tech|b\.?e|b\.?sc|m\.?tech|m\.?sc|mca|bca|mba|ph\.?d)[^,\n]{0,80})/gi;
  let m: RegExpExecArray | null;
  while ((m = eduRe.exec(resumeText)) && education.length < 5) education.push(m[1].trim());
  const projects: string[] = [];
  const projRe = /(?:^|\n)\s*(?:[-•*]?\s*)?((?:built|developed|created|designed)[^\n]{10,140})/gi;
  while ((m = projRe.exec(resumeText)) && projects.length < 8) projects.push(m[1].trim());
  return { skills, experienceYears, education, projects };
}

function extractKeywords(resumeText: string, limit = 20) {
  const stop = new Set([
    "the", "and", "for", "with", "from", "this", "that", "have", "has", "are", "was", "were",
    "will", "your", "you", "our", "their", "using", "used", "work", "team", "into", "such",
    "also", "than", "then", "over", "more", "very", "all", "any", "can", "not", "but", "its",
    "his", "her", "who", "whom", "been", "being",
  ]);
  const freq = new Map<string, number>();
  for (const word of resumeText.toLowerCase().match(/[a-z][a-z0-9+#.-]{2,}/g) || []) {
    if (stop.has(word) || /^\d+$/.test(word)) continue;
    freq.set(word, (freq.get(word) || 0) + 1);
  }
  return [...freq.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([word, count]) => ({ keyword: word, occurrences: count }));
}

async function extractResumeText(buffer: Buffer, fileName: string, mime: string): Promise<string> {
  // Unified service (TXT / DOCX / pdfjs-dist-with-OCR-fallback).
  const doc = await extractDocumentText(buffer, fileName, mime, { ocrWaitMs: 20_000 });
  return doc.text;
}

function isAllowedResume(name: string, mime: string): boolean {
  const allowedMime = [
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/msword",
    "text/plain",
  ].includes(mime);
  return allowedMime || /\.(pdf|docx?|txt)$/i.test(name);
}

export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const gate = await profileIncompleteResponse(req, session);
  if (gate) return gate;

  let resumeText = "";
  let fileName: string | null = null;
  let targetRole: string | undefined;

  try {
    const contentType = req.headers.get("content-type") ?? "";
    if (contentType.includes("multipart/")) {
      const form = await req.formData();
      const textEntry = form.get("resumeText");
      if (typeof textEntry === "string") resumeText = textEntry;
      const tr = form.get("targetRole");
      if (typeof tr === "string" && tr) targetRole = tr.slice(0, 120);
      const fileEntry = form.get("resume");
      if (fileEntry instanceof File && fileEntry.size > 0) {
        fileName = fileEntry.name || "resume";
        if (fileEntry.size > MAX_FILE_BYTES) {
          return fail("Resume file must be smaller than 10MB", 400);
        }
        if (!isAllowedResume(fileName, fileEntry.type)) {
          return fail("The uploaded file type or contents are invalid", 400);
        }
        const buffer = Buffer.from(await fileEntry.arrayBuffer());
        try {
          resumeText = await extractResumeText(buffer, fileName, fileEntry.type);
        } catch {
          return fail("Could not read the uploaded resume. Supported: PDF, DOCX, TXT.", 422);
        }
      }
    } else {
      const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
      if (typeof body?.["resumeText"] === "string") resumeText = body["resumeText"] as string;
      if (typeof body?.["targetRole"] === "string") targetRole = (body["targetRole"] as string).slice(0, 120);
    }
  } catch {
    return fail("Could not parse the request body", 400);
  }

  if (!resumeText || resumeText.trim().length === 0) {
    return fail("No resume file or text provided", 400);
  }
  if (resumeText.trim().length < 40) {
    return fail("Resume text is too short to analyze.", 400);
  }

  try {
    const extracted = heuristicExtract(resumeText);
    const skills = extracted.skills.filter((s) => typeof s === "string").slice(0, 60);
    const experienceYears = Number.isFinite(Number(extracted.experienceYears))
      ? Math.max(0, Math.min(50, Number(extracted.experienceYears)))
      : 0;
    const education = extracted.education.filter((s) => typeof s === "string").slice(0, 10);
    const projects = extracted.projects.filter((s) => typeof s === "string").slice(0, 12);
    const keywords = extractKeywords(resumeText);

    const role: RoleCatalog | null = targetRole
      ? await prisma.roleCatalog.findFirst({
          where: { title: { equals: targetRole, mode: "insensitive" }, status: "active" },
        })
      : null;

    let requirements: { name: string; shortName?: string; source: string }[] = [];
    if (role) {
      const sr = (role.skillRequirements && typeof role.skillRequirements === "object") ? (role.skillRequirements as Record<string, unknown>) : null;
      const mustHave = sr?.mustHave ? strList(sr.mustHave) : strList(role.essentialSkills);
      const goodToHave = sr?.goodToHave ? strList(sr.goodToHave) : strList(role.recommendedSkills);
      const coreTopics = strList(role.coreTopics);

      requirements = [
        ...mustHave.map((s) => ({ name: s, source: "essential" })),
        ...coreTopics.map((s) => ({ name: s, source: "essential" })),
        ...goodToHave.map((s) => ({ name: s, source: "goodToHave" })),
      ];
    }
    if (requirements.length === 0) {
      requirements = COMMON_SKILL_VOCABULARY.slice(0, 40).map((s) => ({ name: s, source: "essential" }));
    }

    const resumeSkillSet = new Set(skills.map(normName));
    const matchedSkills: { skill: string; source: string }[] = [];
    const missingSkills: { skill: string; reason: string }[] = [];
    const weakAreas: { skill: string; reason: string }[] = [];
    for (const req of requirements) {
      const key = normName(req.shortName || req.name);
      const baseKey = normName((req.name || "").split(":").pop());
      const present = resumeSkillSet.has(key) || resumeSkillSet.has(baseKey);
      if (present) {
        matchedSkills.push({ skill: req.shortName || req.name, source: req.source });
      } else if (req.source === "essential") {
        missingSkills.push({
          skill: req.shortName || req.name,
          reason: `Required for ${role?.title || targetRole || "the target role"}`,
        });
      } else if (req.source === "advanced") {
        weakAreas.push({
          skill: req.shortName || req.name,
          reason: "Not evidenced in your resume - expected at advanced level",
        });
      } else {
        missingSkills.push({ skill: req.shortName || req.name, reason: "Commonly expected tool" });
      }
    }
    if (experienceYears === 0 && role) {
      weakAreas.push({
        skill: "Professional experience",
        reason: "No measurable years of experience found in the resume",
      });
    }
    if (projects.length < 2) {
      weakAreas.push({
        skill: "Project evidence",
        reason: "Fewer than 2 concrete projects detected - add detailed project bullets",
      });
    }

    const roles = await prisma.roleCatalog.findMany({ where: { status: "active" } });
    const recommendedRoles = roles
      .map((r) => {
        const reqs = [
          ...strList(r.essentialSkills),
          ...strList(r.tools),
          ...strList(r.languages),
          ...strList(r.frameworks),
        ];
        const matched = reqs.filter((item) => resumeSkillSet.has(normName(item)));
        return {
          role: r.title,
          category: r.category,
          match: reqs.length ? Math.round((matched.length / reqs.length) * 100) : 0,
          matchedSkills: matched.slice(0, 6),
        };
      })
      .sort((a, b) => b.match - a.match)
      .slice(0, 5);

    const summary =
      `Your resume shows ${skills.length} skills, ~${experienceYears} year(s) of experience, ` +
      `${education.length} education entries and ${projects.length} projects. ` +
      (role
        ? `Against ${role.title}, ${matchedSkills.length} of ${requirements.length} requirements are evidenced; the top gaps are ${missingSkills.slice(0, 3).map((s) => s.skill).join(", ") || "none"}.`
        : "Select a target role for a requirement-based comparison.");

    const analysis = await prisma.resumeSkillAnalysis.create({
      data: {
        userId: session.id,
        fileName,
        targetRole: role?.title || targetRole || null,
        extracted: { skills, experienceYears, education, projects, keywords },
        source: "heuristic",
        matchedSkills,
        missingSkills,
        weakAreas,
        keywords,
        recommendedRoles,
        summary,
      },
    });

    await prisma.userActivity
      .create({
        data: {
          userId: session.id,
          type: "resume_analyzed",
          detail: `Analyzed resume${fileName ? ` "${fileName}"` : ""} - ${matchedSkills.length} matching skills, ${missingSkills.length} gaps`,
          module: "Skill Engine",
          status: "success",
        },
      })
      .catch(() => null);

    return created(analysis);
  } catch (e) {
    return prismaError(e);
  }
}

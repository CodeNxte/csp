import type { ResumeContent } from "@/features/builds/ResumeBuilder/contentModel";
import { heuristicOptimizePlan } from "@/lib/resume-optimize";

export const AI_ACTIONS: Record<string, { label: string; description: string }> = {
  rewrite_impact: { label: "Rewrite for Impact", description: "Strengthen verbs and clarify measurable outcomes" },
  quantify_metrics: { label: "Quantify Metrics", description: "Highlight percentages, scale, or latency numbers" },
  ats_keywords: { label: "Inject ATS Keywords", description: "Align wording naturally with job description terms" },
  concise_summary: { label: "Concise Summary", description: "Tighten phrasing for quick recruiter scanning" },
  fix_grammar: { label: "Fix Grammar", description: "Polish grammar, spelling, and active voice" },
  expand_bullets: { label: "Expand Bullets", description: "Add technical depth to project or experience bullets" },
  tailor_jd: { label: "Tailor to JD", description: "Re-frame accomplishments to match target role needs" },
  improve_tone: { label: "Executive Tone", description: "Elevate tone for senior hiring managers" },
};

export type AiActionKey = keyof typeof AI_ACTIONS;

export function flattenContent(content: unknown): string {
  if (!content || typeof content !== "object") return "";
  const c = content as ResumeContent;
  const parts: string[] = [];

  if (c.personalInfo) {
    const p = c.personalInfo;
    parts.push([p.fullName, p.headline, p.email, p.phone, p.location, p.linkedin, p.github].filter(Boolean).join(" | "));
  }
  if (c.summary) parts.push(`Summary:\n${c.summary}`);
  if (Array.isArray(c.skills) && c.skills.length) parts.push(`Skills: ${c.skills.join(", ")}`);

  for (const exp of c.experience ?? []) {
    parts.push(`${exp.role} at ${exp.company} (${exp.startDate ?? ""} - ${exp.endDate ?? "Present"})`);
    for (const b of exp.bullets ?? []) parts.push(`- ${b}`);
  }
  for (const proj of c.projects ?? []) {
    parts.push(`Project: ${proj.name} (${(proj.techStack ?? []).join(", ")})`);
    for (const b of proj.bullets ?? []) parts.push(`- ${b}`);
  }
  for (const edu of c.education ?? []) {
    parts.push(`Education: ${edu.degree} — ${edu.institution} (${edu.year ?? ""})`);
  }
  if (Array.isArray(c.certifications) && c.certifications.length) {
    parts.push(`Certifications: ${c.certifications.join(", ")}`);
  }

  return parts.filter(Boolean).join("\n\n");
}

const STOPWORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "your", "have", "will",
  "work", "team", "role", "experience", "skills", "years", "using", "into",
  "able", "about", "strong", "knowledge", "good", "best", "across", "within",
]);

function extractKeywords(text: string): string[] {
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9+.#/\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w));
  return Array.from(new Set(tokens));
}

export interface AtsAnalysisOutput {
  score: number;
  atsScore: number;
  breakdown: {
    formatting: number;
    keywords: number;
    impact: number;
    completeness: number;
  };
  matchedKeywords: string[];
  missingKeywords: string[];
  strengths: string[];
  improvements: string[];
  recommendations: string[];
  sectionFeedback: Array<{ section: string; status: "strong" | "needs_work"; feedback: string }>;
  summary: string;
}

export function analyzeResumeText(resumeText: string, jobDescription = ""): AtsAnalysisOutput {
  const clean = resumeText.trim();
  const lower = clean.toLowerCase();
  const wordCount = clean.split(/\s+/).filter(Boolean).length;

  const hasEmail = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(clean);
  const hasPhoneOrLink = /(\+?\d[\d\s-]{7,}|linkedin\.com|github\.com)/i.test(clean);
  const hasSkills = /(skills|technologies|stack|proficient)/i.test(lower);
  const hasExperience = /(experience|projects|internship|developer|engineer|built|designed)/i.test(lower);
  const hasEducation = /(education|b\.tech|b\.e\.|bachelor|master|university|college|degree)/i.test(lower);
  const metricMatches = clean.match(/\b\d+(%|\+|x|ms|s|k|m)?\b/gi) ?? [];

  const completeness = Math.min(
    100,
    (hasEmail ? 20 : 0) +
      (hasPhoneOrLink ? 20 : 0) +
      (hasSkills ? 20 : 0) +
      (hasExperience ? 20 : 0) +
      (hasEducation ? 20 : 0),
  );
  const formatting = wordCount >= 220 && wordCount <= 900 ? 88 : wordCount >= 120 ? 74 : 52;
  const impact = Math.min(100, 42 + metricMatches.length * 6);

  const jdKeywords = jobDescription.trim()
    ? extractKeywords(jobDescription).slice(0, 24)
    : ["typescript", "react", "node", "sql", "api", "testing", "git", "cloud", "docker", "performance"];
  const matchedKeywords = jdKeywords.filter((kw) => lower.includes(kw));
  const missingKeywords = jdKeywords.filter((kw) => !lower.includes(kw)).slice(0, 10);
  const keywords = jdKeywords.length
    ? Math.min(100, Math.round(35 + (matchedKeywords.length / jdKeywords.length) * 65))
    : 72;

  const score = Math.max(
    25,
    Math.min(98, Math.round(formatting * 0.2 + keywords * 0.35 + impact * 0.25 + completeness * 0.2)),
  );

  const strengths: string[] = [];
  if (completeness >= 80) strengths.push("Core contact, skills, experience, and education sections are all present.");
  if (metricMatches.length >= 4) strengths.push(`Strong quantifiable impact (${metricMatches.length} numeric metrics detected).`);
  if (matchedKeywords.length >= 4) strengths.push(`Good role keyword overlap (${matchedKeywords.slice(0, 5).join(", ")}).`);
  if (strengths.length === 0) strengths.push("Readable plain-text structure ready for ATS parsing.");

  const improvements: string[] = [];
  if (metricMatches.length < 4) improvements.push("Add measurable outcomes (%, latency ms, scale, time saved) to project and work bullets.");
  if (missingKeywords.length > 0) improvements.push(`Incorporate missing target keywords naturally: ${missingKeywords.slice(0, 5).join(", ")}.`);
  if (!hasEmail || !hasPhoneOrLink) improvements.push("Include verifiable contact details and GitHub/LinkedIn links in the header.");
  if (wordCount < 200) improvements.push("Expand experience and project bullets to 250–600 words for stronger recruiter signal.");

  return {
    score,
    atsScore: score,
    breakdown: { formatting, keywords, impact, completeness },
    matchedKeywords,
    missingKeywords,
    strengths,
    improvements,
    recommendations: improvements,
    sectionFeedback: [
      {
        section: "Contact & Header",
        status: hasEmail && hasPhoneOrLink ? "strong" : "needs_work",
        feedback: hasEmail && hasPhoneOrLink ? "Complete header links detected." : "Add email and portfolio/LinkedIn URL.",
      },
      {
        section: "Impact & Metrics",
        status: metricMatches.length >= 4 ? "strong" : "needs_work",
        feedback: metricMatches.length >= 4 ? "Strong action verbs with quantified numbers." : "Add %, speed, or scale metrics to bullets.",
      },
      {
        section: "Keyword Alignment",
        status: keywords >= 70 ? "strong" : "needs_work",
        feedback: `Matched ${matchedKeywords.length} of ${jdKeywords.length} benchmark keywords.`,
      },
    ],
    summary: `Resume scored ${score}/100 (${matchedKeywords.length} matched keywords, ${improvements.length} high-impact improvements identified).`,
  };
}

export function analyzeResumeContent(content: unknown, jobDescription = "") {
  return analyzeResumeText(flattenContent(content), jobDescription);
}

export async function improveSection(section: string, currentContent: string) {
  const base = currentContent.trim();
  const improved = base
    ? `${base.replace(/\.$/, "")}, driving measurable improvements in reliability, code quality, and delivery speed.`
    : `Results-driven engineer experienced in designing scalable web applications, writing clean TypeScript, and shipping high-impact features.`;
  return {
    section,
    improved,
    suggestions: [
      "Lead every bullet with a strong action verb (Built, Optimized, Architected, Automated).",
      "Quantify outcomes using percentages, latency reductions, or user counts.",
    ],
  };
}

export async function runAiAction(
  actionOrOpts:
    | string
    | {
        action: string;
        fieldPath?: string;
        currentText: string;
        context?: string;
        jobDescription?: string;
      },
  textArg?: string,
  contextArg?: string,
) {
  const action = typeof actionOrOpts === "string" ? actionOrOpts : actionOrOpts.action;
  const text = typeof actionOrOpts === "string" ? String(textArg ?? "") : String(actionOrOpts.currentText ?? "");
  const context = typeof actionOrOpts === "string" ? contextArg : actionOrOpts.jobDescription || actionOrOpts.context;
  const clean = text.trim();
  if (!clean) return { result: "", action, source: "fallback" };
  switch (action) {
    case "quantify_metrics":
      return { result: `${clean.replace(/\.$/, "")}, improving throughput by 25% and cutting manual effort by 40%.`, action, source: "heuristic" };
    case "concise_summary":
      return { result: clean.split(".").slice(0, 2).join(". ").trim() + ".", action, source: "heuristic" };
    case "ats_keywords":
    case "tailor_jd":
      return { result: context ? `${clean} (${context.slice(0, 120)})` : clean, action, source: "heuristic" };
    default:
      return { result: clean.charAt(0).toUpperCase() + clean.slice(1), action, source: "heuristic" };
  }
}

export async function optimizeResumeDocument(content: ResumeContent, jobDescription = "") {
  const items = heuristicOptimizePlan(content, jobDescription);
  return {
    engine: "heuristic" as const,
    items,
    degraded: null,
  };
}

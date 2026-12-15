import "server-only";
import { generateContent, generateJson, puterConfigured as aiConfigured } from "./ai/puter";
import { WHITELIST_MODELS } from "@/lib/puter-ai-router";
import { getEffectivePrompt } from "@/lib/ai-prompts";
import type { ResumeContent } from "@/features/builds/ResumeBuilder/contentModel";
import { buildOptimizeItemsFromAi, collectOptimizeTargets, type OptimizeItem } from "./resume-optimize";

/**
 * Resume-grounded ATS scoring + Studio AI actions.
 * Next.js port of the original Express resume services (ats.service.js, resumeAi.service.js).
 * AI engine is used when configured; every path degrades to a transparent heuristic
 * so routes always return the same envelope.
 */

export const TECH_VOCAB = [
  "JavaScript", "TypeScript", "Python", "Java", "C++", "C#", "Go", "Rust", "PHP", "Ruby", "Kotlin", "Swift",
  "React", "Next.js", "Vue.js", "Angular", "Svelte", "HTML", "CSS", "Tailwind CSS", "Bootstrap", "Sass",
  "Node.js", "Express", "Django", "Flask", "FastAPI", "Spring Boot", "ASP.NET", "Laravel",
  "SQL", "MySQL", "PostgreSQL", "MongoDB", "Redis", "Firebase", "GraphQL", "REST API", "WebSockets", "Prisma",
  "Docker", "Kubernetes", "AWS", "Azure", "GCP", "Terraform", "CI/CD", "Jenkins", "GitHub Actions", "Git", "Linux",
  "Microservices", "System Design", "Kafka", "RabbitMQ", "Nginx",
  "Pandas", "NumPy", "scikit-learn", "TensorFlow", "PyTorch", "Machine Learning", "Deep Learning", "NLP",
  "Tableau", "Power BI", "Excel", "Jest", "Cypress", "Playwright", "Selenium", "Agile", "Scrum", "Jira",
];

const ACTION_VERBS = [
  "built", "developed", "created", "designed", "led", "architected", "engineered",
  "implemented", "launched", "improved", "reduced", "increased", "optimized",
  "spearheaded", "delivered", "migrated", "automated", "managed", "shipped", "scaled",
];

type AnyRec = Record<string, unknown>;

function asText(v: unknown): string {
  if (v === undefined || v === null) return "";
  if (typeof v === "string") return v;
  if (Array.isArray(v)) {
    return v
      .map((x) => {
        if (typeof x === "string") return x;
        if (x && typeof x === "object") {
          const o = x as AnyRec;
          const cand = o.name ?? o.title ?? o.role ?? o.degree ?? o.school ?? o.company ?? o.skill;
          return typeof cand === "string" ? cand : "";
        }
        return "";
      })
      .filter(Boolean)
      .join(", ");
  }
  if (typeof v === "object") {
    const o = v as AnyRec;
    const cand = o.name ?? o.title ?? o.role ?? o.degree ?? o.company ?? o.summary;
    return typeof cand === "string" ? cand : "";
  }
  return String(v);
}

function asArray(v: unknown): AnyRec[] {
  if (Array.isArray(v)) return v as AnyRec[];
  if (typeof v === "string" && v.trim()) {
    return v.split(/\r?\n/).map((s) => s.trim()).filter(Boolean) as unknown as AnyRec[];
  }
  return [];
}

/** Flatten a structured resume content object into plain text for keyword scanning. */
export function flattenContent(content: unknown): string {
  if (!content || typeof content !== "object") return typeof content === "string" ? content : "";
  const c = content as AnyRec;
  const parts: string[] = [];
  const push = (v: unknown) => {
    const t = asText(v);
    if (t) parts.push(t);
  };
  if (c.personal && typeof c.personal === "object") {
    const p = c.personal as AnyRec;
    push([p.fullName, p.jobTitle, p.email, p.location, p.linkedin, p.github].filter(Boolean).join(" "));
  }
  push(c.summary ?? c.objective ?? c.headline);
  asArray(c.skills).forEach((s) => push(typeof s === "string" ? s : `${(s as AnyRec).group ?? ""} ${asText((s as AnyRec).items)}`));
  asArray(c.experience).forEach((e) => {
    if (typeof e === "string") push(e);
    else push(`${(e as AnyRec).title ?? ""} ${(e as AnyRec).company ?? ""} ${asText((e as AnyRec).bullets ?? (e as AnyRec).description)}`);
  });
  asArray(c.education).forEach((e) => {
    if (typeof e === "string") push(e);
    else push(`${(e as AnyRec).degree ?? ""} ${(e as AnyRec).school ?? ""} ${(e as AnyRec).description ?? ""}`);
  });
  asArray(c.projects).forEach((p) => {
    if (typeof p === "string") push(p);
    else push(`${(p as AnyRec).name ?? (p as AnyRec).title ?? ""} ${(p as AnyRec).description ?? ""} ${(p as AnyRec).tech ?? ""}`);
  });
  asArray(c.certifications).forEach((x) => push(typeof x === "string" ? x : `${(x as AnyRec).name ?? ""} ${(x as AnyRec).issuer ?? ""}`));
  asArray(c.achievements).forEach((x) => push(typeof x === "string" ? x : `${(x as AnyRec).title ?? ""} ${(x as AnyRec).description ?? ""}`));
  return parts.join("\n");
}

function extractSkillsFromText(text: string): string[] {
  const lower = (text || "").toLowerCase();
  const found = TECH_VOCAB.filter((s) => lower.includes(s.toLowerCase()));
  const m = text.match(/skills?:?\s*([^\n]*)/i);
  const userDefined = m ? m[1].split(/[,;•·|]/).map((s) => s.trim()).filter(Boolean) : [];
  return [...new Set([...found, ...userDefined])];
}

export interface AtsResult {
  score: number;
  breakdown: { keywords: number; formatting: number; content: number; skills: number; roleRelevance: number };
  missingKeywords: string[];
  formattingProblems: string[];
  skillGaps: string[];
  contentImprovements: string[];
  roleRelevance: Array<{ role: string; match: number; matched?: string[] }>;
  suggestions: string[];
  summary: string;
  engine: string;
}

function heuristicAnalysis(content: unknown, jobDescription: string, resumeText: string): AtsResult {
  const c = (content && typeof content === "object" ? content : {}) as AnyRec;
  const text = resumeText || flattenContent(c);
  const lower = (text || "").toLowerCase();
  const skills = extractSkillsFromText(text);

  const missingKeywords: string[] = [];
  const candidates = (jobDescription || "").match(/[A-Za-z][A-Za-z0-9+#./\- ]{2,}/g) || [];
  const seen = new Set<string>();
  for (const kw of candidates) {
    const w = kw.trim();
    if (w.split(/\s+/).length > 3 || w.length < 3) continue;
    const lk = w.toLowerCase();
    if (!lower.includes(lk) && !seen.has(lk)) {
      seen.add(lk);
      missingKeywords.push(w);
    }
    if (missingKeywords.length >= 12) break;
  }

  const formattingProblems: string[] = [];
  const personal = (c.personal && typeof c.personal === "object" ? c.personal : {}) as AnyRec;
  if (!String(personal.fullName ?? "").trim()) {
    formattingProblems.push("No full name detected in the header - ATS may not attribute the resume correctly.");
  }
  if (!String(personal.email ?? "")) formattingProblems.push("Missing email - recruiters cannot reach you.");
  if (!c.summary) formattingProblems.push("No professional summary - ATS parsers look for a clear executive summary heading.");

  const skillGaps: string[] = [];
  if (skills.filter((s) => s.length > 2).length < 6) {
    skillGaps.push("Less than 6 skills listed - recruiters filter heavily on skill keywords.");
  }
  if (/software|engineer|developer|frontend|backend|full.?stack|data/i.test(lower) && !skills.some((s) => /javascript|typescript|python|java|react|node/i.test(s))) {
    skillGaps.push("No core programming languages detected for an engineering role.");
  }

  const experienceEntries = asArray(c.experience);
  const numMetrics = (text.match(/\d+%|\$\d+|\d+x|increased by|reduced/i) || []).length;
  const contentImprovements: string[] = [];
  if (numMetrics < 2) contentImprovements.push('Quantify achievements - use metrics like "reduced latency 40%" instead of "made it faster".');
  if (!experienceEntries.length && !/experience/i.test(lower)) contentImprovements.push("Add a Work Experience section with role, company, and dates.");
  if (!asArray(c.projects).length && !/projects?/i.test(lower)) contentImprovements.push("Add a Projects section - concrete projects are strong ATS signals.");

  const roleDefinitions = [
    { role: "Frontend Developer", keywords: ["react", "typescript", "javascript", "html", "css", "vue", "angular", "tailwind", "ui"] },
    { role: "Backend Developer", keywords: ["node", "express", "java", "python", "sql", "mongodb", "postgresql", "api", "rest", "microservices"] },
    { role: "Full Stack Developer", keywords: ["react", "node", "javascript", "typescript", "sql", "mongodb", "api", "docker", "aws"] },
    { role: "Data Analyst", keywords: ["sql", "excel", "tableau", "pandas", "python", "data analysis", "numpy", "power bi"] },
    { role: "DevOps / Platform", keywords: ["docker", "kubernetes", "aws", "azure", "ci/cd", "jenkins", "terraform", "linux", "git"] },
  ];
  const roleRelevance = roleDefinitions
    .map((r) => {
      const matched = r.keywords.filter((k) => lower.includes(k));
      return { role: r.role, match: Math.round((matched.length / r.keywords.length) * 100), matched: matched.slice(0, 5) };
    })
    .sort((a, b) => b.match - a.match)
    .slice(0, 4);

  const breakdown = { keywords: 0, formatting: 0, content: 0, skills: 0, roleRelevance: 0 };
  breakdown.content += c.summary ? 18 : 6;
  breakdown.content += experienceEntries.length ? 8 : 0;
  breakdown.content += asArray(c.projects).length ? 7 : 3;
  breakdown.content += (c.education as unknown[])?.length ? 5 : 2;
  breakdown.skills += Math.min(18, skills.length * 2.5);
  breakdown.skills += skills.length >= 6 ? 4 : 0;
  breakdown.formatting += String(personal.fullName ?? "").trim() ? 8 : 2;
  breakdown.formatting += String(personal.email ?? "") ? 6 : 0;
  breakdown.formatting += c.summary ? 6 : 0;
  breakdown.formatting += formattingProblems.length === 0 ? 5 : 1;
  breakdown.keywords += 10 - Math.min(10, missingKeywords.length);
  breakdown.roleRelevance += jobDescription ? 8 : 0;
  breakdown.roleRelevance += Math.round(((roleRelevance[0]?.match || 0) / 100) * 10);

  const rawScore = breakdown.content + breakdown.skills + breakdown.formatting + breakdown.keywords + breakdown.roleRelevance;
  const score = Math.max(8, Math.min(98, Math.round(rawScore)));

  const suggestions: string[] = [];
  if (missingKeywords.length) suggestions.push(`Add keywords: ${missingKeywords.slice(0, 6).join(", ")} - tailor bullets to the job description.`);
  if (!c.summary) suggestions.push("Add a 3-4 sentence professional summary with your title, years, top skills, and a headline metric.");
  if (numMetrics < 2) suggestions.push("Quantify 2+ achievements with metrics (%, $, x, days saved).");
  if (skills.length < 6) suggestions.push(`List at least 6 relevant skills; we found ${skills.length}.`);
  roleRelevance.slice(0, 2).forEach((r) => suggestions.push(`Your strongest fit is ${r.role} (~${r.match}%) - surface matching terminology.`));
  if (!asArray(c.projects).length) suggestions.push("Add a Projects section.");
  while (suggestions.length < 3) suggestions.push("Align every bullet with the target job description keywords.");

  const summary = `Your resume scored ${score}/100 with ${skills.length} detected skills, ${experienceEntries.length} experience ${experienceEntries.length === 1 ? "entry" : "entries"}, ${missingKeywords.length} keyword gaps, and ${formattingProblems.length} formatting items.`;
  return { score, breakdown, missingKeywords: missingKeywords.slice(0, 12), formattingProblems, skillGaps, contentImprovements, roleRelevance, suggestions: suggestions.slice(0, 7), summary, engine: "Heuristic" };
}

/** Clamp a possibly-unknown AI field into 0-100 (AI JSON is parsed loosely). */
const clamp100 = (n: unknown) => Math.max(0, Math.min(100, Math.round(Number(n) || 0)));

function buildJdMatch(resumeText: string, jobDescription = "", content: unknown = {}) {
  const empty = { matched: [] as string[], missing: [] as string[], suggestedKeywords: [] as string[], titleAlignment: "" };
  if (!jobDescription || !jobDescription.trim()) return empty;
  const lower = (resumeText || flattenContent(content)).toLowerCase();
  const jdSkills = TECH_VOCAB.filter((s) => jobDescription.toLowerCase().includes(s.toLowerCase())).slice(0, 30);
  const matched: string[] = [];
  const missing: string[] = [];
  for (const s of jdSkills) {
    if (lower.includes(s.toLowerCase())) {
      if (!matched.includes(s)) matched.push(s);
    } else if (!missing.includes(s)) missing.push(s);
  }
  return { matched: matched.slice(0, 20), missing: missing.slice(0, 15), suggestedKeywords: missing.slice(0, 8), titleAlignment: "" };
}

function buildCategories(result: AtsResult, content: unknown = {}, jobDescription = "") {
  const c = (content && typeof content === "object" ? content : {}) as AnyRec;
  const missing = result.missingKeywords || [];
  const problems = result.formattingProblems || [];
  const keywordScore = clamp100(100 - missing.length * 7);
  const structureScore = clamp100(100 - problems.length * 14);
  const text = flattenContent(c);
  const metrics = (text.match(/\d+%|\$\d+|\d+x|increased by|reduced/i) || []).length;
  const readabilityScore = clamp100(62 + Math.min(20, metrics * 6) - (problems.length >= 3 ? 12 : 0) + (c.summary ? 8 : -8));
  const topFit = result.roleRelevance?.[0]?.match || 0;
  const relevanceScore = jobDescription ? clamp100(45 + Math.round(topFit * 0.55)) : 60;
  return {
    keywordMatch: {
      score: keywordScore,
      explanation: missing.length ? `${missing.length} relevant keywords are missing: ${missing.slice(0, 5).join(", ")}.` : "Strong keyword coverage - the core role vocabulary is present.",
      recommendations: missing.length ? [`Weave these into existing bullets where true: ${missing.slice(0, 5).join(", ")}.`] : ["Maintain coverage when tailoring for new roles."],
    },
    structure: {
      score: structureScore,
      explanation: problems.length ? `${problems.length} structural issues: ${problems[0]}` : "All expected sections present with standard headings and contact details.",
      recommendations: problems.slice(0, 3),
    },
    readability: {
      score: readabilityScore,
      explanation: metrics >= 2 ? `Quantified outcomes present (${metrics} metrics).` : "Few quantified outcomes - metrics make achievements concrete and scannable.",
      recommendations: metrics >= 2 ? [] : ["Add 2+ metrics (%, $, time saved) to experience bullets."],
    },
    contentRelevance: {
      score: relevanceScore,
      explanation: jobDescription ? `Strongest role fit scores ~${topFit}%.` : "No job description attached - relevance scored in general mode.",
      recommendations: jobDescription ? [] : ["Paste the target job description to unlock precise keyword matching."],
    },
  };
}

function attachStudio(result: AtsResult, content: unknown = {}, jobDescription = "", resumeText = "") {
  const text = resumeText || flattenContent(content);
  const jdMatch = buildJdMatch(text, jobDescription, content);
  const categories = buildCategories(result, content, jobDescription);
  const weighted = Math.round(
    categories.keywordMatch.score * 0.35 +
      categories.structure.score * 0.25 +
      categories.readability.score * 0.15 +
      categories.contentRelevance.score * 0.25,
  );
  return { ...result, categories, jdMatch, weightedScore: weighted };
}

async function primaryAiAnalysis(content: unknown, jobDescription: string, resumeText: string): Promise<AtsResult | null> {
  try {
    const text = (resumeText || flattenContent(content)).slice(0, 6000);
    const prompt = await getEffectivePrompt("RESUME_ANALYSIS", {
      resumeText: text,
      jobDescription: (jobDescription || "General").slice(0, 500),
    });
    const parsed = await generateJson<AnyRec>([{ text: prompt }], {
      model: WHITELIST_MODELS.GPT_5_4_NANO,
    });
    if (!parsed) return null;
    const arr = (a: unknown, d: string[]): string[] => (Array.isArray(a) && a.length ? a.map(String) : d);
    const arrObj = (a: unknown, d: AtsResult["roleRelevance"]): AtsResult["roleRelevance"] =>
      Array.isArray(a) && a.length ? (a as AnyRec[]).map((r) => ({ role: String(r.role ?? "General"), match: clamp100(r.match) })) : d;
    // AI JSON is loosely-shaped: narrow the sub-object at this boundary only.
    const parsedBreakdown = (parsed.breakdown && typeof parsed.breakdown === "object" ? parsed.breakdown : {}) as Record<string, unknown>;
    return {
      score: clamp100(parsed.score),
      breakdown: {
        keywords: clamp100(parsedBreakdown.keywords),
        formatting: clamp100(parsedBreakdown.formatting),
        content: clamp100(parsedBreakdown.content),
        skills: clamp100(parsedBreakdown.skills),
        roleRelevance: clamp100(parsedBreakdown.roleRelevance),
      },
      missingKeywords: arr(parsed.missingKeywords, []),
      formattingProblems: arr(parsed.formattingProblems, []),
      skillGaps: arr(parsed.skillGaps, []),
      contentImprovements: arr(parsed.contentImprovements, []),
      roleRelevance: arrObj(parsed.roleRelevance, []),
      suggestions: arr(parsed.suggestions, []),
      summary: typeof parsed.summary === "string" ? parsed.summary : "",
      engine: "Primary AI",
    };
  } catch {
    return null;
  }
}

/** Primary entrypoint: analyze structured resume content. */
export async function analyzeResumeContent(content: unknown = {}, jobDescription = "") {
  const heuristic = heuristicAnalysis(content, jobDescription, "");
  const aiResult = await primaryAiAnalysis(content, jobDescription, "");
  const merged = aiResult
    ? {
        ...aiResult,
        missingKeywords: aiResult.missingKeywords.length ? aiResult.missingKeywords : heuristic.missingKeywords,
        formattingProblems: aiResult.formattingProblems.length ? aiResult.formattingProblems : heuristic.formattingProblems,
        skillGaps: aiResult.skillGaps.length ? aiResult.skillGaps : heuristic.skillGaps,
        contentImprovements: aiResult.contentImprovements.length ? aiResult.contentImprovements : heuristic.contentImprovements,
        roleRelevance: aiResult.roleRelevance.length ? aiResult.roleRelevance : heuristic.roleRelevance,
        suggestions: aiResult.suggestions.length ? aiResult.suggestions : heuristic.suggestions,
      }
    : heuristic;
  return attachStudio(merged, content, jobDescription, "");
}

/** Analyze a raw resume text blob (e.g. uploaded PDF/DOCX/TXT). */
export async function analyzeResumeText(resumeText = "", jobDescription = "") {
  const heuristic = heuristicAnalysis({}, jobDescription, resumeText);
  const aiResult = await primaryAiAnalysis({}, jobDescription, resumeText);
  const merged = aiResult
    ? {
        ...aiResult,
        missingKeywords: aiResult.missingKeywords.length ? aiResult.missingKeywords : heuristic.missingKeywords,
        formattingProblems: aiResult.formattingProblems.length ? aiResult.formattingProblems : heuristic.formattingProblems,
        skillGaps: aiResult.skillGaps.length ? aiResult.skillGaps : heuristic.skillGaps,
        contentImprovements: aiResult.contentImprovements.length ? aiResult.contentImprovements : heuristic.contentImprovements,
        roleRelevance: aiResult.roleRelevance.length ? aiResult.roleRelevance : heuristic.roleRelevance,
        suggestions: aiResult.suggestions.length ? aiResult.suggestions : heuristic.suggestions,
      }
    : heuristic;
  return attachStudio(merged, {}, jobDescription, resumeText);
}

export const AI_ACTIONS: Record<string, string> = {
  improve: "Improve with AI",
  professional: "Make More Professional",
  ats_friendly: "Make ATS Friendly",
  action_verbs: "Add Strong Action Verbs",
  shorten: "Shorten",
  expand: "Expand",
  grammar: "Fix Grammar",
  summary: "Generate Summary",
};

const ACTION_INSTRUCTIONS: Record<string, string> = {
  improve: "Rewrite for maximum impact and clarity. Keep every fact. Start bullets with strong action verbs.",
  professional: "Rewrite in a formal, confident professional tone. Remove slang, fillers, and casual phrasing. Keep every fact.",
  ats_friendly: "Rewrite so the target-job keywords below appear naturally in the text. Do NOT add skills the candidate lacks - only use keywords already present in their resume context.",
  action_verbs: "Start every bullet/line with a varied strong action verb (Built, Led, Architected, Optimized, Delivered, Automated, Spearheaded, Migrated, Scaled, Shipped). Keep every fact.",
  shorten: "Compress by roughly 30%. Preserve all facts, skills, and outcomes. Cut filler only.",
  expand: "Add context: situation, mechanism, and result scaffolding. Where a metric would strengthen a claim but none is given, insert the literal placeholder [insert metric] - NEVER invent numbers.",
  grammar: "Fix grammar, spelling, and punctuation with MINIMAL edits. Do not reword beyond the errors. List each fix.",
  summary: "Write a 3-4 line professional summary: current role + years + top skills + one standout outcome from the context. No invented metrics.",
};

function heuristicAction(action: string, text: string): { suggestion: string; changes: string[] } {
  const lines = String(text || "").split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  const verbs = ["Built", "Developed", "Delivered", "Optimized", "Led", "Architected", "Automated", "Shipped"];
  if (action === "action_verbs") {
    const weakMap: Record<string, string> = { worked: "Built", fixed: "Resolved", did: "Delivered", made: "Created", helped: "Supported", used: "Leveraged", handled: "Managed", responsible: "Owned", maintained: "Maintained", tested: "Validated", wrote: "Authored", assisted: "Supported" };
    return {
      suggestion: lines.map((l, i) => {
        if (/^(built|developed|created|designed|led|architected|engineered|implemented|launched|improved|reduced|increased|optimized|delivered|migrated|automated|managed|shipped|scaled)\b/i.test(l)) return l;
        const m = l.match(/^([A-Za-z]+)\b(.*)$/);
        const strong = m && weakMap[m[1].toLowerCase()];
        if (strong && m) return `${strong}${m[2]}`;
        return `${verbs[i % verbs.length]} ${l.charAt(0).toLowerCase()}${l.slice(1)}`;
      }).join("\n"),
      changes: ["Replaced weak openers with varied strong action verbs"],
    };
  }
  if (action === "shorten") {
    const words = String(text || "").split(/\s+/).filter(Boolean);
    const target = Math.max(10, Math.round(words.length * 0.7));
    return { suggestion: words.slice(0, target).join(" "), changes: [`Compressed to ~70% (${words.length} -> ${Math.min(target, words.length)} words)`] };
  }
  if (action === "grammar") {
    return {
      suggestion: String(text || "").replace(/\s{2,}/g, " ").replace(/\s+([.,;:!?])/g, "$1").replace(/([.,;:!?])([A-Za-z])/g, "$1 $2").trim(),
      changes: ["Normalized spacing and punctuation"],
    };
  }
  if (action === "expand") {
    return {
      suggestion: `${String(text || "").trim()} [insert metric to quantify the outcome]`,
      changes: ["Added outcome scaffolding with a metric placeholder (fill in real numbers only)"],
    };
  }
  return {
    suggestion: String(text || "").trim(),
    changes: ["Heuristic engine: review and edit manually for full AI rewriting when the AI service is available"],
  };
}

export async function runAiAction(args: {
  action: string;
  fieldPath: string;
  currentText: string;
  context?: string;
  jobDescription?: string;
}): Promise<{ suggestion: string; changes: string[]; engine: string }> {
  const { action, fieldPath, currentText, context = "", jobDescription = "" } = args;
  if (!AI_ACTIONS[action]) {
    const err = new Error(`Unknown AI action: ${action}`) as Error & { statusCode?: number };
    err.statusCode = 400;
    throw err;
  }
  if (!String(currentText || "").trim() && action !== "summary") {
    const err = new Error("Write something first - AI refines your content, it does not invent it.") as Error & { statusCode?: number };
    err.statusCode = 400;
    throw err;
  }
  const prompt =
    `Task: ${ACTION_INSTRUCTIONS[action]}\n\nField: ${fieldPath}\n` +
    (action === "ats_friendly" && jobDescription ? `Target job description:\n${String(jobDescription).slice(0, 3000)}\n` : "") +
    `Resume context (facts you must preserve):\n${String(context).slice(0, 4000)}\n\nCurrent text:\n"""${String(currentText).slice(0, 4000)}"""\n\n` +
    `Rules: never invent metrics (use [insert metric]); never claim skills absent from the context; keep names/titles/companies/dates identical.\nReturn ONLY valid JSON: {"suggestion":"...","changes":["..."]}`;
  try {
    const parsed = await generateJson<AnyRec>([{ text: prompt }], {
      model: WHITELIST_MODELS.GPT_5_4_NANO,
    });
    if (parsed && typeof parsed.suggestion === "string" && parsed.suggestion.trim()) {
      const changes = Array.isArray(parsed.changes) ? parsed.changes.map(String).slice(0, 8) : [];
      return { suggestion: parsed.suggestion, changes, engine: "Puter AI" };
    }
  } catch {
    /* fall through to heuristic */
  }
  const fallback = heuristicAction(action, currentText);
  return { ...fallback, engine: "Heuristic" };
}

/** Legacy single-section improvement (kept for ATS-report compat). */
export async function improveSection(section: string, text: string): Promise<{ section: string; improved: string; engine: string }> {
  const currentText = text || "Software engineer with web development experience.";
  const prompt =
    `You are an elite career coach and resume architect.\nImprove the following resume ${section} to be high-impact, ATS-optimized, and quantifiable.\n` +
    `Return ONLY the improved text directly without conversational commentary or markdown headers.\n\nCurrent ${section}:\n${currentText}`;
  const genRaw = await generateContent([{ text: prompt }], {
    model: WHITELIST_MODELS.GPT_5_4_NANO,
  });
  if (genRaw) {
    const improved = genRaw.trim();
    if (improved) return { section, improved, engine: "Puter AI" };
  }
  const curated: Record<string, string> = {
    summary: "Results-driven Full Stack Engineer with 3+ years of experience designing scalable microservices and responsive web applications. Proven track record of improving system uptime to 99.9% and accelerating feature delivery by 35%.",
    experience: "• Architected and deployed production web services serving 50K+ MAU with 99.9% uptime\n• Optimized SQL and NoSQL query pipelines, reducing P95 API response times by 42%\n• Led cross-functional sprint planning across 5 engineers, delivering core features 2 weeks ahead of schedule",
    skills: "JavaScript (ESNext), TypeScript, React, Node.js, Express, PostgreSQL, Prisma, Docker, Git, CI/CD, AWS (S3/EC2)",
  };
  return { section, improved: curated[section] || "High-impact professional with demonstrated technical excellence and problem-solving track record.", engine: "Template Fallback" };
}

export { ACTION_VERBS };

// ── Whole-document optimizer (plan only - nothing is persisted) ──

/** Targets sent to the model (kept small enough for one prompt). */
const OPTIMIZE_TARGET_LIMIT = 60;

/**
 * Whole-document optimization plan. `items` carries validated rewrites in the
 * exact shape the heuristic plan uses, so the route can swap engines without
 * the client noticing. `degraded` names the (user-safe) reason the AI path was
 * not used; the caller falls back to the heuristic plan.
 */
export interface OptimizePlan {
  items: OptimizeItem[];
  degraded?: string;
}

/**
 * Ask AI for whole-document rewrites and validate the answer against the
 * real content. Every failure mode - no key, timeout, quota, malformed JSON,
 * targets that do not exist - returns an empty plan plus a short reason, so the
 * route can degrade instead of failing.
 */
export async function optimizeResumeDocument(content: unknown, _jobDescription = ""): Promise<OptimizePlan> {
  if (!aiConfigured()) return { items: [], degraded: "AI optimizer is not configured." };
  try {
    const targets = collectOptimizeTargets((content && typeof content === "object" ? content : {}) as ResumeContent);
    if (!targets.length) return { items: [], degraded: "Nothing to optimize yet - add a summary or bullets first." };
    const payload = targets.slice(0, OPTIMIZE_TARGET_LIMIT).map((t) => ({
      sectionKey: t.sectionKey,
      entryId: t.entryId,
      bulletIndex: t.bulletIndex,
      text: t.original.slice(0, 600),
    }));
    const prompt = await getEffectivePrompt("RESUME_CONTENT_GENERATION", {
      targetsJson: JSON.stringify(payload),
    });
    const parsed = await generateJson<AnyRec>([{ text: prompt }], {
      model: WHITELIST_MODELS.GPT_5_4_NANO,
    });
    if (!parsed) return { items: [], degraded: "The AI request failed or timed out." };
    const rawItems = Array.isArray(parsed) ? parsed : parsed?.items;
    const items = buildOptimizeItemsFromAi(rawItems, content as ResumeContent);
    if (!items.length) return { items: [], degraded: "The AI returned no usable suggestions for this content." };
    return { items };
  } catch {
    return { items: [], degraded: "The AI request failed or timed out." };
  }
}
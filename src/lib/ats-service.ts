import "server-only";

import { prisma } from "@/server/db";
import { generateJson } from "@/lib/ai/puter";
import { WHITELIST_MODELS } from "@/lib/puter-ai-router";
import { recalculateAndPersistCareerScore } from "@/lib/career-score";
import { TECH_VOCAB, flattenContent } from "@/lib/ats";
import { extractRoleEvaluatedScope, type EvaluatedRoleScope } from "@/lib/target-role-curriculum";
import type { Prisma } from "@prisma/client";

/**
 * Production-Ready AI ATS Resume Analyzer Engine
 *
 * Implements two strictly decoupled analysis modes:
 * 1. General ATS Test: Analyzes overall resume format, structure, completeness,
 *    and readability. Only the General ATS score feeds into Career Score & Dashboard.
 * 2. Role-Based ATS Test: Evaluates alignment against a specific job role, optional
 *    job description, and experience level. Role-based results NEVER overwrite
 *    General ATS scores or directly alter the Career Score.
 */

export interface AtsStructuredIssue {
  id?: string;
  title: string;
  category: "structure" | "keywords" | "formatting" | "content" | "skills" | "experience" | "grammar" | "summary";
  severity: "critical" | "high" | "medium" | "low";
  section: string;
  evidence: string;
  explanation: string;
  correction: string;
  replacementText?: string;
  expectedBenefit: string;
  priority: number;
  verificationRequired: boolean;
}

export interface BulletRewrite {
  original: string;
  suggested: string;
  reason: string;
  section?: string;
}

export interface ActionPlanItem {
  step: number;
  title: string;
  description: string;
  impact: "High" | "Medium" | "Low";
  section: string;
}

export interface GeneralAtsResult {
  id?: number;
  analysisType: "general";
  score: number;
  categoryScores: {
    structure: { score: number; label: string; weight: number; explanation: string };
    contactInfo: { score: number; label: string; weight: number; explanation: string };
    summary: { score: number; label: string; weight: number; explanation: string };
    skills: { score: number; label: string; weight: number; explanation: string };
    experience: { score: number; label: string; weight: number; explanation: string };
    formatting: { score: number; label: string; weight: number; explanation: string };
  };
  strengths: string[];
  criticalIssues: string[];
  formattingIssues: string[];
  recommendations: AtsStructuredIssue[];
  bulletRewrites: BulletRewrite[];
  missingSkills: string[];
  actionPlan: ActionPlanItem[];
  summary: string;
  engine: string;
  fileName?: string;
  resumeId?: number | null;
  createdAt?: string;
}

export interface RoleCategoryBreakdown {
  mustHave: { matched: string[]; missing: string[] };
  goodToHave: { matched: string[]; missing: string[] };
  coreTopics: { matched: string[]; missing: string[] };
}

export interface RoleBasedAtsResult {
  id?: number;
  analysisType: "role_based";
  score: number;
  targetRole: string;
  experienceLevel: string;
  targetCompany?: string;
  hasJobDescription: boolean;
  categoryScores: {
    skillAlignment: { score: number; label: string; weight: number; explanation: string };
    keywordCoverage: { score: number; label: string; weight: number; explanation: string };
    experienceRelevance: { score: number; label: string; weight: number; explanation: string };
    educationAlignment: { score: number; label: string; weight: number; explanation: string };
    clarityAndFormat: { score: number; label: string; weight: number; explanation: string };
  };
  matchedSkills: string[];
  missingSkills: string[];
  preferredSkillsMatched: string[];
  preferredSkillsMissing: string[];
  breakdown?: RoleCategoryBreakdown;
  recommendations: AtsStructuredIssue[];
  bulletRewrites: BulletRewrite[];
  actionPlan: ActionPlanItem[];
  summary: string;
  engine: string;
  fileName?: string;
  resumeId?: number | null;
  createdAt?: string;
}

const clamp = (val: number, min = 0, max = 100) => Math.max(min, Math.min(max, Math.round(Number(val) || 0)));

/** Extract distinct skills mentioned in text matching our canonical tech dictionary. */
function extractCanonicalSkills(text: string): string[] {
  const lower = (text || "").toLowerCase();
  const matched = TECH_VOCAB.filter((s) => lower.includes(s.toLowerCase()));
  const skillHeadingMatch = text.match(/skills?:?\s*([^\n]+)/i);
  const userDefined = skillHeadingMatch
    ? skillHeadingMatch[1].split(/[,;•·|/]/).map((s) => s.trim()).filter((s) => s.length > 1 && s.length < 35)
    : [];
  return [...new Set([...matched, ...userDefined])];
}

/** Detect formatting anomalies, table/column indicators, and special character artifacts. */
function detectFormattingRisks(text: string): string[] {
  const issues: string[] = [];
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length > 5 && lines.some((l) => /\|\s+.*\s+\|/.test(l))) {
    issues.push("Table formatting detected - multi-column tables frequently scramble text flow in older ATS parsers.");
  }
  if (text.includes("\t\t") || text.includes("   |   ")) {
    issues.push("Multi-column layout detected - single-column resumes ensure linear top-to-bottom parser reading.");
  }
  if (/[\uFFFD\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(text)) {
    issues.push("Non-standard encoding or icon glyphs found - these can appear as garbled characters to parsers.");
  }
  if (!/(email|@)/i.test(text)) {
    issues.push("No email address detected - recruiters and ATS automated sorters will reject uncontactable profiles.");
  }
  if (!/(\+?\d[\d\s\-().]{8,})/i.test(text)) {
    issues.push("No phone number detected in header.");
  }
  return issues;
}

/** Deterministic Heuristic Engine for General ATS Analysis. */
export function heuristicGeneralAts(text: string, fileName?: string): GeneralAtsResult {
  const lower = text.toLowerCase();
  const skills = extractCanonicalSkills(text);
  const formattingRisks = detectFormattingRisks(text);

  // 1. Structure (20%)
  const hasExperience = /experience|work history|employment|internship/i.test(lower);
  const hasEducation = /education|university|college|bachelor|degree|diploma/i.test(lower);
  const hasSkills = /skills|technical skills|competencies/i.test(lower);
  const hasProjects = /projects?/i.test(lower);
  const hasCertifications = /certifications?|licenses?|credentials?/i.test(lower);
  let structureScore = 40;
  if (hasExperience) structureScore += 20;
  if (hasEducation) structureScore += 15;
  if (hasSkills) structureScore += 15;
  if (hasProjects) structureScore += 10;
  if (hasCertifications) structureScore += 5;
  structureScore = clamp(structureScore);

  // 2. Contact Info (10%)
  const hasEmail = /[\w.+-]+@[\w-]+\.[\w.]+/.test(text);
  const hasPhone = /(\+?\d[\d\s\-().]{8,})/.test(text);
  const hasLinkedin = /linkedin\.com/i.test(text);
  const hasGithub = /github\.com/i.test(text);
  let contactScore = 30;
  if (hasEmail) contactScore += 35;
  if (hasPhone) contactScore += 20;
  if (hasLinkedin || hasGithub) contactScore += 15;
  contactScore = clamp(contactScore);

  // 3. Summary (15%)
  const hasSummary = /summary|profile|about me|objective/i.test(lower);
  const summaryMatch = text.match(/(?:summary|profile|about me|objective)[:\s]*\n*([^\n]+(?:\n+[^\n]+){1,4})/i);
  const summaryLength = summaryMatch ? summaryMatch[1].length : 0;
  let summaryScore = hasSummary ? (summaryLength > 80 ? 85 : 60) : 35;
  summaryScore = clamp(summaryScore);

  // 4. Skills (20%)
  let skillsScore = Math.min(95, 30 + skills.length * 6);
  if (skills.length < 5) skillsScore = 45;
  skillsScore = clamp(skillsScore);

  // 5. Experience & Measurable Achievements (20%)
  const metricMatches = text.match(/\b\d+%\b|\$\d+|\b\d+x\b|\bincreased by\b|\breduced by\b|\bsaved \d+|\bscaled to\b/gi) || [];
  const actionVerbMatches = text.match(/\b(built|developed|created|designed|led|architected|engineered|implemented|launched|optimized|automated|spearheaded|shipped)\b/gi) || [];
  let experienceScore = 50;
  if (hasExperience) experienceScore += 15;
  experienceScore += Math.min(20, metricMatches.length * 5);
  experienceScore += Math.min(15, actionVerbMatches.length * 2);
  experienceScore = clamp(experienceScore);

  // 6. Formatting & Readability (15%)
  let formattingScore = 90 - formattingRisks.length * 15;
  formattingScore = clamp(formattingScore, 30, 100);

  // Composite Weighted Score
  const totalScore = clamp(
    structureScore * 0.20 +
    contactScore * 0.10 +
    summaryScore * 0.15 +
    skillsScore * 0.20 +
    experienceScore * 0.20 +
    formattingScore * 0.15,
  );

  const strengths: string[] = [];
  if (hasEmail && hasPhone) strengths.push("Complete contact information detected in header.");
  if (skills.length >= 8) strengths.push(`Strong core skills inventory with ${skills.length} recognized technical competencies.`);
  if (metricMatches.length >= 2) strengths.push(`Quantified achievements present (${metricMatches.length} quantifiable metrics detected).`);
  if (hasProjects) strengths.push("Dedicated Projects section showcases practical application.");
  if (formattingRisks.length === 0) strengths.push("Clean single-column parsing layout without table bottlenecks.");

  const criticalIssues: string[] = [];
  if (!hasEmail) criticalIssues.push("Missing email address in resume header - fatal flaw for automated recruiter filters.");
  if (!hasExperience && !hasProjects) criticalIssues.push("No Work Experience or Projects section detected - ATS cannot rank candidate ability.");
  if (skills.length < 5) criticalIssues.push("Fewer than 5 distinct technical skills found - recruiters rely heavily on keyword indexing.");
  if (metricMatches.length === 0) criticalIssues.push("Zero quantified metrics (%, $, x multiplier) found across bullet points.");

  const recommendations: AtsStructuredIssue[] = [];
  if (metricMatches.length < 3) {
    recommendations.push({
      title: "Quantify Impact With Measurable Metrics",
      category: "experience",
      severity: "high",
      section: "Work Experience / Projects",
      evidence: "Bullet points describe duties rather than measurable outcomes.",
      explanation: "Recruiters and modern ATS models prioritize accomplishments with tangible business impact over generic job descriptions.",
      correction: "Transform duty statements into action + metric + outcome formats (e.g. 'Optimized query latency by 35%').",
      replacementText: "Spearheaded performance optimizations, reducing API response latency by 35% across 50,000 daily requests.",
      expectedBenefit: "+10-15% increase in ATS recruiter screening score.",
      priority: 1,
      verificationRequired: true,
    });
  }

  if (!hasSummary) {
    recommendations.push({
      title: "Add a 3-4 Line Professional Summary",
      category: "summary",
      severity: "medium",
      section: "Summary",
      evidence: "Resume starts immediately without an executive or professional summary.",
      explanation: "A top-level summary primes the parser with your primary title, years of experience, and strongest competencies.",
      correction: "Draft a concise 3-sentence summary highlighting your primary title, key technologies, and main career achievement.",
      replacementText: "Results-driven Software Engineer with proven expertise in building scalable web applications with React, TypeScript, and Node.js.",
      expectedBenefit: "Improves keyword density and provides immediate recruiter clarity.",
      priority: 2,
      verificationRequired: false,
    });
  }

  if (formattingRisks.length > 0) {
    recommendations.push({
      title: "Resolve ATS Parsing Layout Hazards",
      category: "formatting",
      severity: "critical",
      section: "Layout & Formatting",
      evidence: formattingRisks[0],
      explanation: "Older ATS systems parse text linearly; complex column tables or non-standard characters result in garbled text.",
      correction: "Switch to a clean, single-column chronological layout with standard bullet points.",
      expectedBenefit: "Ensures 100% text extraction accuracy across all legacy and modern ATS platforms.",
      priority: 1,
      verificationRequired: false,
    });
  }

  const bulletRewrites: BulletRewrite[] = [
    {
      original: "Responsible for writing code and fixing bugs in the application.",
      suggested: "Architected and delivered key application modules using TypeScript and React, resolving 40+ high-priority defects.",
      reason: "Replaces passive 'responsible for' with active verb 'Architected' and quantifies defect resolution.",
      section: "Work Experience",
    },
    {
      original: "Worked with team on database and backend APIs.",
      suggested: "Engineered scalable RESTful API endpoints and optimized PostgreSQL schemas, boosting query performance by 25%.",
      reason: "Specifies exact technologies (PostgreSQL, REST) and includes quantifiable latency improvements.",
      section: "Projects",
    },
  ];

  const actionPlan: ActionPlanItem[] = [
    { step: 1, title: "Resolve Critical Formatting Hazards", description: "Ensure single-column layout, plain text headers, and standard contact details.", impact: "High", section: "Formatting" },
    { step: 2, title: "Weave Quantifiable Metrics Into Experience", description: "Add percentages, dollar amounts, and time savings to at least 3 bullet points.", impact: "High", section: "Experience" },
    { step: 3, title: "Enrich Technical Skill Taxonomy", description: "Group skills into Languages, Frameworks, Databases, and Developer Tools.", impact: "Medium", section: "Skills" },
    { step: 4, title: "Refine Professional Summary", description: "Hook recruiters in the top 1/3 of the page with title and headline achievements.", impact: "Medium", section: "Summary" },
  ];

  return {
    analysisType: "general",
    score: totalScore,
    categoryScores: {
      structure: { score: structureScore, label: "Structure & Completeness", weight: 20, explanation: hasExperience && hasEducation ? "Standard section hierarchy detected." : "Missing one or more expected core sections." },
      contactInfo: { score: contactScore, label: "Contact Details", weight: 10, explanation: hasEmail && hasPhone ? "Valid email and phone number present." : "Contact details incomplete." },
      summary: { score: summaryScore, label: "Professional Summary", weight: 15, explanation: hasSummary ? "Executive summary detected." : "No professional summary found." },
      skills: { score: skillsScore, label: "Skills Inventory", weight: 20, explanation: `${skills.length} recognized skills indexed.` },
      experience: { score: experienceScore, label: "Experience & Impact", weight: 20, explanation: `${metricMatches.length} quantifiable metrics and ${actionVerbMatches.length} action verbs detected.` },
      formatting: { score: formattingScore, label: "ATS Parsing Compliance", weight: 15, explanation: formattingRisks.length === 0 ? "No structural parsing hazards found." : formattingRisks[0] },
    },
    strengths,
    criticalIssues,
    formattingIssues: formattingRisks,
    recommendations,
    bulletRewrites,
    missingSkills: skills.length < 6 ? ["TypeScript", "REST APIs", "Git", "Testing/Jest"] : [],
    actionPlan,
    summary: `Your resume achieved an overall General ATS compatibility score of ${totalScore}/100. ${strengths[0] || ""} ${criticalIssues[0] ? `Priority fix: ${criticalIssues[0]}` : "Your structure adheres well to standard applicant tracking conventions."}`,
    engine: "Heuristic (Verified)",
    fileName,
  };
}

/** Resolve or synthesize role requirements scope (mustHave, goodToHave, coreTopics). */
export function resolveRoleScope(targetRole: string, scope?: EvaluatedRoleScope | null): EvaluatedRoleScope {
  if (scope && (scope.mustHave.length > 0 || scope.coreTopics.length > 0 || scope.goodToHave.length > 0)) {
    return {
      mustHave: scope.mustHave || [],
      goodToHave: scope.goodToHave || [],
      coreTopics: scope.coreTopics || [],
    };
  }

  const roleLower = (targetRole || "").toLowerCase();
  if (/frontend|react|web|ui\b/i.test(roleLower)) {
    return {
      mustHave: ["JavaScript", "TypeScript", "React", "HTML", "CSS", "Tailwind CSS", "Git"],
      coreTopics: ["DOM & State Management", "Component Architecture", "REST APIs", "Responsive Layouts", "Web Performance"],
      goodToHave: ["Next.js", "Jest", "GraphQL", "Redux", "Webpack", "Accessibility (a11y)"],
    };
  }
  if (/backend|node|api|server|microservice/i.test(roleLower)) {
    return {
      mustHave: ["Node.js", "Express", "TypeScript", "SQL", "PostgreSQL", "REST APIs", "Git"],
      coreTopics: ["Database Architecture", "Authentication & JWT", "API Security", "Data Modeling", "Caching & Concurrency"],
      goodToHave: ["Docker", "Redis", "MongoDB", "GraphQL", "AWS", "CI/CD", "Kafka"],
    };
  }
  if (/full\s*stack/i.test(roleLower)) {
    return {
      mustHave: ["JavaScript", "TypeScript", "React", "Node.js", "SQL", "PostgreSQL", "Git"],
      coreTopics: ["End-to-End Architecture", "REST APIs", "State Management", "Database Optimization", "Cloud Deployment"],
      goodToHave: ["Docker", "Next.js", "Tailwind CSS", "Redis", "Jest", "CI/CD", "AWS"],
    };
  }
  if (/data\s*analyst|analytics|business\s*intelligence/i.test(roleLower)) {
    return {
      mustHave: ["Python", "SQL", "Excel", "Data Analysis", "Pandas", "Power BI"],
      coreTopics: ["Exploratory Data Analysis", "Data Cleaning", "Data Visualization", "Statistical Modeling", "Business Metrics"],
      goodToHave: ["Tableau", "NumPy", "R", "BigQuery", "Git", "Machine Learning"],
    };
  }
  if (/data\s*scientist|machine\s*learning|ai\b/i.test(roleLower)) {
    return {
      mustHave: ["Python", "Machine Learning", "SQL", "Pandas", "NumPy", "Scikit-Learn"],
      coreTopics: ["Feature Engineering", "Model Evaluation", "Deep Learning", "Data Pipelines", "Statistical Inference"],
      goodToHave: ["PyTorch", "TensorFlow", "Docker", "NLP", "MLOps", "AWS"],
    };
  }
  if (/devops|cloud|sre|platform/i.test(roleLower)) {
    return {
      mustHave: ["Linux", "Docker", "Kubernetes", "AWS", "CI/CD", "Git"],
      coreTopics: ["Infrastructure as Code", "Containerization", "Monitoring & Telemetry", "Cloud Networking", "Bash Scripting"],
      goodToHave: ["Terraform", "Python", "Ansible", "Prometheus", "Grafana", "Azure"],
    };
  }
  if (/qa|quality|test|sdet/i.test(roleLower)) {
    return {
      mustHave: ["Jest", "Selenium", "JavaScript", "Python", "Test Automation", "Git"],
      coreTopics: ["Test Strategy", "API Testing", "End-to-End Automation", "Regression Testing", "Bug Reporting"],
      goodToHave: ["Cypress", "Playwright", "Postman", "CI/CD", "Docker", "Jira"],
    };
  }
  return {
    mustHave: ["Problem Solving", "Git", "REST APIs", "Agile", "SQL"],
    coreTopics: ["System Design", "Code Review", "Data Structures", "Testing", "Documentation"],
    goodToHave: ["Docker", "Cloud Basics", "CI/CD", "Communication", "TypeScript"],
  };
}

/** Deterministic Heuristic Engine for Role-Based ATS Analysis. */
export function heuristicRoleBasedAts(
  text: string,
  targetRole: string,
  experienceLevel = "Experienced",
  jobDescription = "",
  targetCompany = "",
  fileName?: string,
  roleScope?: EvaluatedRoleScope | null,
): RoleBasedAtsResult {
  const lower = text.toLowerCase();
  const jdLower = (jobDescription || "").toLowerCase();
  const roleLower = targetRole.toLowerCase();

  const scope = resolveRoleScope(targetRole, roleScope);

  // If a bespoke JD was supplied with strong keywords, enrich mustHave
  if (jobDescription.trim().length > 30) {
    const jdKeywords = TECH_VOCAB.filter((s) => jdLower.includes(s.toLowerCase()));
    for (const kw of jdKeywords) {
      if (!scope.mustHave.some((m) => m.toLowerCase() === kw.toLowerCase()) && scope.mustHave.length < 10) {
        scope.mustHave.push(kw);
      }
    }
  }

  // 1. Must-Have evaluation
  const mustHaveMatched: string[] = [];
  const mustHaveMissing: string[] = [];
  for (const s of scope.mustHave) {
    if (lower.includes(s.toLowerCase())) mustHaveMatched.push(s);
    else mustHaveMissing.push(s);
  }

  // 2. Core Topics evaluation
  const coreTopicsMatched: string[] = [];
  const coreTopicsMissing: string[] = [];
  for (const s of scope.coreTopics) {
    if (lower.includes(s.toLowerCase())) coreTopicsMatched.push(s);
    else coreTopicsMissing.push(s);
  }

  // 3. Good-To-Have evaluation
  const goodToHaveMatched: string[] = [];
  const goodToHaveMissing: string[] = [];
  for (const s of scope.goodToHave) {
    if (lower.includes(s.toLowerCase())) goodToHaveMatched.push(s);
    else goodToHaveMissing.push(s);
  }

  const matchedSkills = [...new Set([...mustHaveMatched, ...coreTopicsMatched, ...goodToHaveMatched])];
  const missingSkills = [...new Set([...mustHaveMissing, ...coreTopicsMissing])];

  // 4. Metrics & Scoring
  const mustHaveRatio = scope.mustHave.length > 0 ? mustHaveMatched.length / scope.mustHave.length : 0.6;
  const coreTopicsRatio = scope.coreTopics.length > 0 ? coreTopicsMatched.length / scope.coreTopics.length : 0.6;
  const goodToHaveRatio = scope.goodToHave.length > 0 ? goodToHaveMatched.length / scope.goodToHave.length : 0.6;

  const skillAlignmentScore = clamp(Math.round(mustHaveRatio * 65 + coreTopicsRatio * 35));
  const hasRoleTitle = lower.includes(roleLower);
  const keywordScore = clamp(Math.round((hasRoleTitle ? 25 : 0) + mustHaveRatio * 45 + goodToHaveRatio * 30));
  const hasRoleProjects = mustHaveMatched.length > 0 || coreTopicsMatched.length > 0;
  const experienceScore = clamp(40 + (hasRoleProjects ? 35 : 10) + (experienceLevel === "Fresher" ? 15 : 10));
  const hasEducation = /bachelor|degree|b\.tech|b\.e|master|m\.tech|bca|mca|b\.sc|m\.sc/i.test(lower);
  const educationScore = hasEducation ? 85 : 55;
  const clarityScore = 80;

  // Composite Role Score
  const totalScore = clamp(
    Math.round(
      skillAlignmentScore * 0.40 +
      keywordScore * 0.25 +
      experienceScore * 0.20 +
      educationScore * 0.15,
    ),
  );

  const recommendations: AtsStructuredIssue[] = [];
  if (mustHaveMissing.length > 0) {
    recommendations.push({
      title: `Critical Missing Must-Have Skills: ${mustHaveMissing.slice(0, 3).join(", ")}`,
      category: "skills",
      severity: "critical",
      section: "Must-Have Skills",
      evidence: `Essential skills not found in resume: ${mustHaveMissing.slice(0, 4).join(", ")}.`,
      explanation: `The target role (${targetRole}) requires verified competence in these core tools. Absence of these keywords triggers automated ATS filtration.`,
      correction: `Incorporate project evidence or coursework utilizing ${mustHaveMissing.slice(0, 3).join(", ")}.`,
      replacementText: `Engineered production modules utilizing ${mustHaveMissing[0] || "core tools"}, enhancing throughput and reliability.`,
      expectedBenefit: `Directly raises your ATS qualification ranking for ${targetRole} positions by up to 30%.`,
      priority: 1,
      verificationRequired: true,
    });
  }

  if (coreTopicsMissing.length > 0) {
    recommendations.push({
      title: `Evidence Gaps in Core Topics: ${coreTopicsMissing.slice(0, 3).join(", ")}`,
      category: "content",
      severity: "high",
      section: "Core Role Concepts",
      evidence: `Core conceptual domains unevidenced: ${coreTopicsMissing.slice(0, 3).join(", ")}.`,
      explanation: `Hiring teams look for depth in foundational principles for ${targetRole}.`,
      correction: `Explicitly articulate accomplishments touching on ${coreTopicsMissing.slice(0, 2).join(" and ")} in your project summaries.`,
      expectedBenefit: "Improves technical relevance screening score.",
      priority: 2,
      verificationRequired: false,
    });
  }

  if (!hasRoleTitle) {
    recommendations.push({
      title: `Align Resume Headline with "${targetRole}"`,
      category: "content",
      severity: "high",
      section: "Header / Professional Summary",
      evidence: `Target role '${targetRole}' does not appear verbatim in the resume header or summary.`,
      explanation: "Title alignment is one of the highest weighted factors in ATS role matching algorithms.",
      correction: `Update your headline to target '${targetRole}' (e.g. 'Aspiring ${targetRole}' or '${targetRole} | Specialized in ${mustHaveMatched.slice(0, 2).join(", ") || "Modern Tools"}').`,
      expectedBenefit: "Ensures immediate relevance match when recruiters filter by target title.",
      priority: 1,
      verificationRequired: false,
    });
  }

  const bulletRewrites: BulletRewrite[] = mustHaveMissing.length > 0
    ? [
        {
          original: `Worked on software features relevant to ${targetRole}.`,
          suggested: `Architected scalable features utilizing ${mustHaveMatched[0] || "modern tools"} and ${mustHaveMissing[0] || "industry practices"}, delivering high reliability.`,
          reason: `Incorporates target role terminology and action-oriented framing.`,
          section: "Work Experience",
        },
      ]
    : [];

  const actionPlan: ActionPlanItem[] = [
    { step: 1, title: `Target Headline Alignment`, description: `Explicitly state "${targetRole}" in your header or summary.`, impact: "High", section: "Header" },
    { step: 2, title: `Showcase Evidence for ${mustHaveMissing.slice(0, 3).join(", ") || "Core Skills"}`, description: "Add project bullets demonstrating real-world hands-on usage.", impact: "High", section: "Projects" },
    { step: 3, title: `Incorporate Core Topics: ${coreTopicsMissing.slice(0, 2).join(", ") || "Domain Principles"}`, description: "Frame problem statements showing understanding of core architecture.", impact: "Medium", section: "Experience" },
    { step: 4, title: `Align Terminology with ${jobDescription ? "Job Description" : `${targetRole} Standards`}`, description: "Mirror industry vocabulary to maximize ATS keyword scoring.", impact: "Medium", section: "Keywords" },
  ];

  return {
    analysisType: "role_based",
    score: totalScore,
    targetRole,
    experienceLevel,
    targetCompany: targetCompany || undefined,
    hasJobDescription: Boolean(jobDescription && jobDescription.trim().length > 20),
    categoryScores: {
      skillAlignment: { score: skillAlignmentScore, label: "Must-Have Skill Alignment", weight: 40, explanation: `${mustHaveMatched.length} of ${scope.mustHave.length} essential role skills matched.` },
      keywordCoverage: { score: keywordScore, label: "Core Topics & Keywords", weight: 25, explanation: `${coreTopicsMatched.length} of ${scope.coreTopics.length} core topics evidenced.` },
      experienceRelevance: { score: experienceScore, label: "Project & Experience Evidence", weight: 20, explanation: `Evidence demonstrates baseline alignment with ${experienceLevel} expectations.` },
      educationAlignment: { score: educationScore, label: "Education & Credentials", weight: 15, explanation: hasEducation ? "Relevant educational background detected." : "General educational background." },
      clarityAndFormat: { score: clarityScore, label: "Role Clarity & Format", weight: 15, explanation: "Clean structure for role evaluation." },
    },
    matchedSkills,
    missingSkills,
    preferredSkillsMatched: goodToHaveMatched,
    preferredSkillsMissing: goodToHaveMissing,
    breakdown: {
      mustHave: { matched: mustHaveMatched, missing: mustHaveMissing },
      coreTopics: { matched: coreTopicsMatched, missing: coreTopicsMissing },
      goodToHave: { matched: goodToHaveMatched, missing: goodToHaveMissing },
    },
    recommendations,
    bulletRewrites,
    actionPlan,
    summary: `Your resume demonstrates a ${totalScore}% match with the target role of ${targetRole} (${experienceLevel}). Matched ${mustHaveMatched.length}/${scope.mustHave.length} Must-Have skills and ${coreTopicsMatched.length}/${scope.coreTopics.length} Core Topics. ${mustHaveMissing.length > 0 ? `Priority skill gaps: ${mustHaveMissing.slice(0, 3).join(", ")}.` : "All essential role competencies evidenced."}`,
    engine: "Heuristic (Role Grounded)",
    fileName,
  };
}

/**
 * Executes a General ATS Analysis:
 * 1. Generates comprehensive AI / heuristic general assessment.
 * 2. Persists the analysis into `ats_analyses` table with `analysisType: 'general'`.
 * 3. Updates `resume.atsScore` with the new general score.
 * 4. Triggers `recalculateAndPersistCareerScore(userId)` so Career Score updates immediately.
 * 5. Returns the persisted general analysis result.
 */
export async function runGeneralAtsAnalysis(params: {
  userId: number;
  resumeText: string;
  resumeId?: number | null;
  fileName?: string;
}): Promise<GeneralAtsResult> {
  const { userId, resumeText, fileName } = params;
  let resumeId = params.resumeId ?? null;

  // 1. Try AI-augmented analysis if available, otherwise heuristic
  let analysisResult = heuristicGeneralAts(resumeText, fileName);

  try {
    const aiPrompt = `You are a Principal Technical Recruiter and ATS Architecture Specialist.
Analyze the following resume for GENERAL ATS compatibility (structure, section completeness, contact info, summary quality, skills section, work experience, projects, formatting risks, measurable achievements, and grammar).

Resume Text:
"""
${resumeText.slice(0, 6000)}
"""

Respond ONLY with a valid JSON object matching this schema:
{
  "score": number (0-100),
  "categoryScores": {
    "structure": { "score": number, "explanation": string },
    "contactInfo": { "score": number, "explanation": string },
    "summary": { "score": number, "explanation": string },
    "skills": { "score": number, "explanation": string },
    "experience": { "score": number, "explanation": string },
    "formatting": { "score": number, "explanation": string }
  },
  "strengths": string[],
  "criticalIssues": string[],
  "formattingIssues": string[],
  "missingSkills": string[],
  "recommendations": [
    {
      "title": string,
      "category": "structure" | "keywords" | "formatting" | "content" | "skills" | "experience" | "grammar",
      "severity": "critical" | "high" | "medium" | "low",
      "section": string,
      "evidence": string,
      "explanation": string,
      "correction": string,
      "replacementText": string,
      "expectedBenefit": string,
      "priority": number,
      "verificationRequired": boolean
    }
  ],
  "bulletRewrites": [
    { "original": string, "suggested": string, "reason": string, "section": string }
  ],
  "actionPlan": [
    { "step": number, "title": string, "description": string, "impact": "High" | "Medium" | "Low", "section": string }
  ],
  "summary": string
}`;

    const aiResponse = await generateJson<Partial<GeneralAtsResult>>([{ text: aiPrompt }], {
      model: WHITELIST_MODELS.GPT_5_4_NANO,
      temperature: 0.2,
      maxOutputTokens: 2500,
      cacheKey: `gen_ats_${userId}_${resumeText.slice(0, 80).replace(/\W/g, "")}`,
    });

    if (aiResponse && typeof aiResponse.score === "number" && aiResponse.score > 0) {
      analysisResult = {
        ...analysisResult,
        score: clamp(aiResponse.score),
        categoryScores: {
          structure: { ...analysisResult.categoryScores.structure, score: clamp(aiResponse.categoryScores?.structure?.score ?? analysisResult.categoryScores.structure.score), explanation: aiResponse.categoryScores?.structure?.explanation || analysisResult.categoryScores.structure.explanation },
          contactInfo: { ...analysisResult.categoryScores.contactInfo, score: clamp(aiResponse.categoryScores?.contactInfo?.score ?? analysisResult.categoryScores.contactInfo.score), explanation: aiResponse.categoryScores?.contactInfo?.explanation || analysisResult.categoryScores.contactInfo.explanation },
          summary: { ...analysisResult.categoryScores.summary, score: clamp(aiResponse.categoryScores?.summary?.score ?? analysisResult.categoryScores.summary.score), explanation: aiResponse.categoryScores?.summary?.explanation || analysisResult.categoryScores.summary.explanation },
          skills: { ...analysisResult.categoryScores.skills, score: clamp(aiResponse.categoryScores?.skills?.score ?? analysisResult.categoryScores.skills.score), explanation: aiResponse.categoryScores?.skills?.explanation || analysisResult.categoryScores.skills.explanation },
          experience: { ...analysisResult.categoryScores.experience, score: clamp(aiResponse.categoryScores?.experience?.score ?? analysisResult.categoryScores.experience.score), explanation: aiResponse.categoryScores?.experience?.explanation || analysisResult.categoryScores.experience.explanation },
          formatting: { ...analysisResult.categoryScores.formatting, score: clamp(aiResponse.categoryScores?.formatting?.score ?? analysisResult.categoryScores.formatting.score), explanation: aiResponse.categoryScores?.formatting?.explanation || analysisResult.categoryScores.formatting.explanation },
        },
        strengths: Array.isArray(aiResponse.strengths) && aiResponse.strengths.length ? aiResponse.strengths : analysisResult.strengths,
        criticalIssues: Array.isArray(aiResponse.criticalIssues) ? aiResponse.criticalIssues : analysisResult.criticalIssues,
        formattingIssues: Array.isArray(aiResponse.formattingIssues) ? aiResponse.formattingIssues : analysisResult.formattingIssues,
        missingSkills: Array.isArray(aiResponse.missingSkills) && aiResponse.missingSkills.length ? aiResponse.missingSkills : analysisResult.missingSkills,
        recommendations: Array.isArray(aiResponse.recommendations) && aiResponse.recommendations.length ? aiResponse.recommendations : analysisResult.recommendations,
        bulletRewrites: Array.isArray(aiResponse.bulletRewrites) && aiResponse.bulletRewrites.length ? aiResponse.bulletRewrites : analysisResult.bulletRewrites,
        actionPlan: Array.isArray(aiResponse.actionPlan) && aiResponse.actionPlan.length ? aiResponse.actionPlan : analysisResult.actionPlan,
        summary: typeof aiResponse.summary === "string" && aiResponse.summary ? aiResponse.summary : analysisResult.summary,
        engine: "Puter AI (Verified)",
      };
    }
  } catch {
    // Graceful fallback to verified heuristic
  }

  // 2. Ensure resume record exists to attach authoritative atsScore
  if (!resumeId) {
    try {
      const existing = await prisma.resume.findFirst({
        where: { userId },
        orderBy: { updated_at: "desc" },
      });
      if (existing) {
        resumeId = existing.id;
      } else {
        const created = await prisma.resume.create({
          data: {
            userId,
            title: fileName || "Uploaded Resume",
            atsScore: analysisResult.score,
            content: { text: resumeText.slice(0, 5000), fileName: fileName || "resume.pdf" },
          },
        });
        resumeId = created.id;
      }
    } catch {
      // Continue if database is mock/stub
    }
  }

  // 3. Persist General ATS analysis attempt
  let persistedId: number | undefined;
  try {
    const record = await prisma.atsAnalysis.create({
      data: {
        userId,
        resumeId,
        fileName: fileName || null,
        analysisType: "general",
        score: analysisResult.score,
        categoryScores: analysisResult.categoryScores as unknown as Prisma.InputJsonValue,
        strengths: analysisResult.strengths,
        criticalIssues: analysisResult.criticalIssues,
        recommendations: analysisResult.recommendations as unknown as Prisma.InputJsonValue,
        missingSkills: analysisResult.missingSkills,
        formattingIssues: analysisResult.formattingIssues,
        bulletRewrites: analysisResult.bulletRewrites as unknown as Prisma.InputJsonValue,
        actionPlan: analysisResult.actionPlan as unknown as Prisma.InputJsonValue,
        summary: analysisResult.summary,
        status: "completed",
        engine: analysisResult.engine,
      },
    });
    persistedId = record.id;

    // 4. Update Resume atsScore with GENERAL score
    if (resumeId) {
      await prisma.resume.update({
        where: { id: resumeId },
        data: { atsScore: analysisResult.score },
      });
    }

    // 5. Trigger Career Score recalculation (General ATS updates Career Score)
    await recalculateAndPersistCareerScore(userId).catch(() => {});

    // 6. Record user activity for Dashboard Checklist
    await prisma.userActivity.create({
      data: {
        userId,
        type: "ats_check",
        detail: `General ATS Check (${analysisResult.score}/100)`,
        module: "ATS",
        score: analysisResult.score,
        status: "success",
      },
    }).catch(() => {});
  } catch {
    // Non-blocking for mock/stub environments
  }

  return {
    ...analysisResult,
    id: persistedId,
    resumeId,
    fileName,
    createdAt: new Date().toISOString(),
  };
}

/**
 * Executes a Role-Based ATS Analysis:
 * 1. Evaluates alignment against targetRole, optional jobDescription, and experienceLevel.
 * 2. Persists the analysis into `ats_analyses` table with `analysisType: 'role_based'`.
 * 3. NEVER updates `resume.atsScore` and NEVER recalculates Career Score.
 * 4. Returns the independent role-based analysis result.
 */
export async function runRoleBasedAtsAnalysis(params: {
  userId: number;
  resumeText: string;
  targetRole: string;
  experienceLevel?: string;
  jobDescription?: string;
  targetCompany?: string;
  resumeId?: number | null;
  fileName?: string;
}): Promise<RoleBasedAtsResult> {
  const { userId, resumeText, targetRole, experienceLevel = "Experienced", jobDescription = "", targetCompany = "", fileName } = params;
  const resumeId = params.resumeId ?? null;

  if (!targetRole || !targetRole.trim()) {
    throw new Error("Target job role is required for Role-Based ATS Check.");
  }

  let roleScope: EvaluatedRoleScope | null = null;
  try {
    const roleRecord = await prisma.roleCatalog.findFirst({
      where: {
        OR: [
          { title: { equals: targetRole.trim(), mode: "insensitive" } },
          { title: { contains: targetRole.trim(), mode: "insensitive" } },
        ],
        status: "active",
      },
    });
    if (roleRecord) {
      roleScope = extractRoleEvaluatedScope(roleRecord);
    }
  } catch {
    // Non-blocking fallback
  }

  const effectiveScope = resolveRoleScope(targetRole.trim(), roleScope);
  let analysisResult = heuristicRoleBasedAts(resumeText, targetRole.trim(), experienceLevel, jobDescription, targetCompany, fileName, effectiveScope);

  try {
    const aiPrompt = `You are a Principal Technical Recruiter and Hiring Manager.
Analyze the following resume specifically for the target role: "${targetRole}" (${experienceLevel}).
${jobDescription ? `Target Job Description:\n"""\n${jobDescription.slice(0, 2000)}\n"""\n` : ""}
${targetCompany ? `Target Company: ${targetCompany}\n` : ""}

Evaluated Scope Requirements for ${targetRole}:
- Must-Have Skills: ${effectiveScope.mustHave.join(", ")}
- Core Topics: ${effectiveScope.coreTopics.join(", ")}
- Good-To-Have Skills: ${effectiveScope.goodToHave.join(", ")}

Resume Text:
"""
${resumeText.slice(0, 6000)}
"""

Respond ONLY with a valid JSON object matching this schema:
{
  "score": number (0-100),
  "categoryScores": {
    "skillAlignment": { "score": number, "explanation": string },
    "keywordCoverage": { "score": number, "explanation": string },
    "experienceRelevance": { "score": number, "explanation": string },
    "educationAlignment": { "score": number, "explanation": string },
    "clarityAndFormat": { "score": number, "explanation": string }
  },
  "matchedSkills": string[],
  "missingSkills": string[],
  "preferredSkillsMatched": string[],
  "preferredSkillsMissing": string[],
  "recommendations": [
    {
      "title": string,
      "category": "structure" | "keywords" | "formatting" | "content" | "skills" | "experience" | "grammar",
      "severity": "critical" | "high" | "medium" | "low",
      "section": string,
      "evidence": string,
      "explanation": string,
      "correction": string,
      "replacementText": string,
      "expectedBenefit": string,
      "priority": number,
      "verificationRequired": boolean
    }
  ],
  "bulletRewrites": [
    { "original": string, "suggested": string, "reason": string, "section": string }
  ],
  "actionPlan": [
    { "step": number, "title": string, "description": string, "impact": "High" | "Medium" | "Low", "section": string }
  ],
  "summary": string
}`;

    const aiResponse = await generateJson<Partial<RoleBasedAtsResult>>([{ text: aiPrompt }], {
      model: WHITELIST_MODELS.GPT_5_4_NANO,
      temperature: 0.2,
      maxOutputTokens: 2500,
      cacheKey: `role_ats_${userId}_${targetRole}_${resumeText.slice(0, 80).replace(/\W/g, "")}`,
    });

    if (aiResponse && typeof aiResponse.score === "number" && aiResponse.score > 0) {
      analysisResult = {
        ...analysisResult,
        score: clamp(aiResponse.score),
        categoryScores: {
          skillAlignment: { ...analysisResult.categoryScores.skillAlignment, score: clamp(aiResponse.categoryScores?.skillAlignment?.score ?? analysisResult.categoryScores.skillAlignment.score), explanation: aiResponse.categoryScores?.skillAlignment?.explanation || analysisResult.categoryScores.skillAlignment.explanation },
          keywordCoverage: { ...analysisResult.categoryScores.keywordCoverage, score: clamp(aiResponse.categoryScores?.keywordCoverage?.score ?? analysisResult.categoryScores.keywordCoverage.score), explanation: aiResponse.categoryScores?.keywordCoverage?.explanation || analysisResult.categoryScores.keywordCoverage.explanation },
          experienceRelevance: { ...analysisResult.categoryScores.experienceRelevance, score: clamp(aiResponse.categoryScores?.experienceRelevance?.score ?? analysisResult.categoryScores.experienceRelevance.score), explanation: aiResponse.categoryScores?.experienceRelevance?.explanation || analysisResult.categoryScores.experienceRelevance.explanation },
          educationAlignment: { ...analysisResult.categoryScores.educationAlignment, score: clamp(aiResponse.categoryScores?.educationAlignment?.score ?? analysisResult.categoryScores.educationAlignment.score), explanation: aiResponse.categoryScores?.educationAlignment?.explanation || analysisResult.categoryScores.educationAlignment.explanation },
          clarityAndFormat: { ...analysisResult.categoryScores.clarityAndFormat, score: clamp(aiResponse.categoryScores?.clarityAndFormat?.score ?? analysisResult.categoryScores.clarityAndFormat.score), explanation: aiResponse.categoryScores?.clarityAndFormat?.explanation || analysisResult.categoryScores.clarityAndFormat.explanation },
        },
        matchedSkills: Array.isArray(aiResponse.matchedSkills) && aiResponse.matchedSkills.length ? aiResponse.matchedSkills : analysisResult.matchedSkills,
        missingSkills: Array.isArray(aiResponse.missingSkills) && aiResponse.missingSkills.length ? aiResponse.missingSkills : analysisResult.missingSkills,
        preferredSkillsMatched: Array.isArray(aiResponse.preferredSkillsMatched) ? aiResponse.preferredSkillsMatched : analysisResult.preferredSkillsMatched,
        preferredSkillsMissing: Array.isArray(aiResponse.preferredSkillsMissing) ? aiResponse.preferredSkillsMissing : analysisResult.preferredSkillsMissing,
        recommendations: Array.isArray(aiResponse.recommendations) && aiResponse.recommendations.length ? aiResponse.recommendations : analysisResult.recommendations,
        bulletRewrites: Array.isArray(aiResponse.bulletRewrites) && aiResponse.bulletRewrites.length ? aiResponse.bulletRewrites : analysisResult.bulletRewrites,
        actionPlan: Array.isArray(aiResponse.actionPlan) && aiResponse.actionPlan.length ? aiResponse.actionPlan : analysisResult.actionPlan,
        summary: typeof aiResponse.summary === "string" && aiResponse.summary ? aiResponse.summary : analysisResult.summary,
        engine: "Puter AI (Role Tailored)",
      };
    }
  } catch {
    // Graceful fallback to verified heuristic
  }

  // Persist Role-Based ATS analysis attempt (NEVER updates resume.atsScore, NEVER triggers CareerScore)
  let persistedId: number | undefined;
  try {
    const record = await prisma.atsAnalysis.create({
      data: {
        userId,
        resumeId,
        fileName: fileName || null,
        analysisType: "role_based",
        targetRole: targetRole.trim(),
        experienceLevel,
        targetCompany: targetCompany || null,
        jobDescription: jobDescription || null,
        score: analysisResult.score,
        categoryScores: {
          ...analysisResult.categoryScores,
          breakdown: analysisResult.breakdown,
        } as unknown as Prisma.InputJsonValue,
        matchedSkills: analysisResult.matchedSkills,
        missingSkills: analysisResult.missingSkills,
        recommendations: analysisResult.recommendations as unknown as Prisma.InputJsonValue,
        bulletRewrites: analysisResult.bulletRewrites as unknown as Prisma.InputJsonValue,
        actionPlan: analysisResult.actionPlan as unknown as Prisma.InputJsonValue,
        summary: analysisResult.summary,
        status: "completed",
        engine: analysisResult.engine,
      },
    });
    persistedId = record.id;

    // Track activity for dashboard feed without modifying Career Score
    await prisma.userActivity.create({
      data: {
        userId,
        type: "ats_check",
        detail: `Role-Based ATS Check for ${targetRole} (${analysisResult.score}/100)`,
        module: "ATS",
        score: analysisResult.score,
        status: "success",
      },
    }).catch(() => {});
  } catch {
    // Non-blocking for mock/stub
  }

  return {
    ...analysisResult,
    id: persistedId,
    resumeId,
    fileName,
    createdAt: new Date().toISOString(),
  };
}

/** Get paginated ATS analysis history for the authenticated user. */
export async function getAtsAnalysisHistory(params: {
  userId: number;
  type?: "general" | "role_based" | "all";
  page?: number;
  limit?: number;
}) {
  const { userId, type = "all", page = 1, limit = 10 } = params;
  const skip = (Math.max(1, page) - 1) * Math.min(50, Math.max(1, limit));
  const take = Math.min(50, Math.max(1, limit));

  const where: Prisma.AtsAnalysisWhereInput = { userId };
  if (type === "general" || type === "role_based") {
    where.analysisType = type;
  }

  const [items, total] = await Promise.all([
    prisma.atsAnalysis.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take,
      select: {
        id: true,
        analysisType: true,
        targetRole: true,
        experienceLevel: true,
        targetCompany: true,
        score: true,
        fileName: true,
        summary: true,
        status: true,
        engine: true,
        createdAt: true,
        resumeId: true,
      },
    }),
    prisma.atsAnalysis.count({ where }),
  ]);

  return {
    items,
    pagination: {
      total,
      page,
      limit: take,
      totalPages: Math.ceil(total / take),
    },
  };
}

/** Get a single ATS analysis record by ID, verifying user ownership. */
export async function getAtsAnalysisById(userId: number, id: number) {
  const record = await prisma.atsAnalysis.findFirst({
    where: { id, userId },
  });
  if (!record) return null;
  const cs = (record.categoryScores && typeof record.categoryScores === "object" ? record.categoryScores : {}) as Record<string, unknown>;
  const breakdown = cs.breakdown as RoleCategoryBreakdown | undefined;
  return {
    ...record,
    breakdown: breakdown || undefined,
  };
}

/** List user's saved resumes for the resume selector dropdown. */
export async function getUserResumesForSelection(userId: number) {
  const resumes = await prisma.resume.findMany({
    where: { userId },
    orderBy: { updated_at: "desc" },
    select: {
      id: true,
      title: true,
      atsScore: true,
      updated_at: true,
      versionLabel: true,
      content: true,
    },
  });

  return resumes.map((r) => {
    const content = (r.content && typeof r.content === "object" ? r.content : {}) as Record<string, unknown>;
    const textPreview = typeof content.text === "string" ? content.text.slice(0, 300) : flattenContent(content).slice(0, 300);
    return {
      id: r.id,
      title: r.title,
      atsScore: r.atsScore,
      updatedAt: r.updated_at,
      versionLabel: r.versionLabel,
      textPreview,
    };
  });
}

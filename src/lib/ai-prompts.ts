import { prisma } from "@/lib/db";

export const PROMPT_GRP = "ai_prompts";

export interface PromptDefinition {
  id: string;
  name: string;
  feature: string;
  category: string;
  description: string;
  caller: string;
  status: string;
  model: string;
  prompt: string;
  defaultPrompt: string;
  requiredVariables: string[];
  isEditable: boolean;
  isCustomized: boolean;
  updatedAt: string | null;
  notes?: string | null;
}

type PromptRegistryEntry = Omit<PromptDefinition, "isCustomized" | "updatedAt">;

const REGISTRY_ENTRIES: PromptRegistryEntry[] = [
  {
    id: "mentor_chat",
    name: "Sphere AI Career Mentor",
    feature: "AI Mentor",
    category: "Coaching",
    description: "Contextual mentor response grounded in user CareerScore and skill gaps.",
    caller: "/api/mentor/chat",
    status: "active",
    model: "gemini-2.5-flash",
    prompt: "Advise {{name}} targeting {{targetRole}} with CareerScore {{careerScore}} on: {{message}}",
    defaultPrompt: "Advise {{name}} targeting {{targetRole}} with CareerScore {{careerScore}} on: {{message}}",
    requiredVariables: ["name", "targetRole", "careerScore", "message"],
    isEditable: true,
  },
  {
    id: "ats_analyzer",
    name: "Resume ATS Diagnostic",
    feature: "ATS Analyzer",
    category: "Resume",
    description: "Evaluates resume text against target role and JD keywords.",
    caller: "/api/resume/ats/analyze",
    status: "active",
    model: "gemini-2.5-flash",
    prompt: "Analyze resume for {{targetRole}} compatibility: {{resumeText}}",
    defaultPrompt: "Analyze resume for {{targetRole}} compatibility: {{resumeText}}",
    requiredVariables: ["targetRole", "resumeText"],
    isEditable: true,
  },
  {
    id: "interview_turn",
    name: "Live Interview Turn Generator",
    feature: "Interview Studio",
    category: "Interview",
    description: "Generates adaptive follow-up questions during live mock & resume interviews.",
    caller: "/api/interview/[id]/turn",
    status: "active",
    model: "gemini-2.5-flash",
    prompt: "Ask next {{difficulty}} interview question for {{targetRole}} based on {{history}}",
    defaultPrompt: "Ask next {{difficulty}} interview question for {{targetRole}} based on {{history}}",
    requiredVariables: ["difficulty", "targetRole", "history"],
    isEditable: true,
  },
  {
    id: "interview_eval",
    name: "Answer Rubric Evaluator",
    feature: "Interview Studio",
    category: "Interview",
    description: "Scores technical accuracy, clarity, structure, and communication.",
    caller: "/api/interview/[id]/turn",
    status: "active",
    model: "gemini-2.5-flash",
    prompt: "Evaluate candidate answer {{answer}} to question {{question}}",
    defaultPrompt: "Evaluate candidate answer {{answer}} to question {{question}}",
    requiredVariables: ["question", "answer"],
    isEditable: true,
  },
  {
    id: "skill_roadmap",
    name: "Skill Engine Roadmap Planner",
    feature: "Skill Engine",
    category: "Skills",
    description: "Builds milestone stages for a user's target IT role.",
    caller: "/api/skill-roadmap/tracks",
    status: "active",
    model: "gemini-2.5-flash",
    prompt: "Build learning roadmap stages for {{targetRole}} given skills {{skills}}",
    defaultPrompt: "Build learning roadmap stages for {{targetRole}} given skills {{skills}}",
    requiredVariables: ["targetRole", "skills"],
    isEditable: true,
  },
  {
    id: "resume_improve",
    name: "Resume Section Enhancer",
    feature: "Resume Builder",
    category: "Resume",
    description: "Rewrites resume summary and experience bullets with impact metrics.",
    caller: "/api/resume/[id]/improve",
    status: "active",
    model: "gemini-2.5-flash",
    prompt: "Improve {{section}} section of resume: {{currentContent}}",
    defaultPrompt: "Improve {{section}} section of resume: {{currentContent}}",
    requiredVariables: ["section", "currentContent"],
    isEditable: true,
  },
  {
    id: "content_studio",
    name: "AI Content Studio Writer",
    feature: "Content Studio",
    category: "Productivity",
    description: "Generates cover letters, LinkedIn summaries, and recruiter outreach.",
    caller: "/api/content-studio/generate",
    status: "active",
    model: "gemini-2.5-flash",
    prompt: "Draft {{contentType}} for {{role}} highlighting {{highlights}}",
    defaultPrompt: "Draft {{contentType}} for {{role}} highlighting {{highlights}}",
    requiredVariables: ["contentType", "role", "highlights"],
    isEditable: true,
  },
  {
    id: "voice_reply",
    name: "Voice Practice Coach",
    feature: "Voice Practice",
    category: "Communication",
    description: "Generates conversational replies and grammar feedback for live speaking.",
    caller: "/api/live-speaking/reply",
    status: "active",
    model: "gemini-2.5-flash",
    prompt: "Respond naturally as speaking coach on topic {{topic}} to: {{utterance}}",
    defaultPrompt: "Respond naturally as speaking coach on topic {{topic}} to: {{utterance}}",
    requiredVariables: ["topic", "utterance"],
    isEditable: true,
  },
];

export const PROMPT_REGISTRY: Record<string, PromptRegistryEntry> = Object.fromEntries(
  REGISTRY_ENTRIES.map((p) => [p.id, p]),
);

export function validatePromptVariables(
  idOrPromptText: string,
  promptTextOrRequiredVariables: string | string[],
): { valid: boolean; missing: string[] } {
  let promptText: string;
  let requiredVariables: string[];

  if (Array.isArray(promptTextOrRequiredVariables)) {
    promptText = idOrPromptText;
    requiredVariables = promptTextOrRequiredVariables;
  } else {
    promptText = promptTextOrRequiredVariables;
    const def = PROMPT_REGISTRY[idOrPromptText];
    requiredVariables = def?.requiredVariables ?? [];
  }

  const missing = requiredVariables.filter((v) => !promptText.includes(`{{${v}}}`));
  return { valid: missing.length === 0, missing };
}

export async function listAllPrompts(): Promise<PromptDefinition[]> {
  const custom = await prisma.appConfig
    .findMany({
      where: { grp: PROMPT_GRP },
    })
    .catch(() => []);
  const customMap = new Map<string, { value: string; updatedAt: Date; label: string | null }>();
  for (const row of custom) {
    customMap.set(row.key.replace(/^prompt:/, ""), row);
  }

  return Object.values(PROMPT_REGISTRY).map((p) => {
    const ov = customMap.get(p.id);
    return {
      ...p,
      prompt: ov?.value || p.defaultPrompt,
      isCustomized: Boolean(ov),
      updatedAt: ov?.updatedAt ? ov.updatedAt.toISOString() : null,
      notes: ov?.label ?? null,
    };
  });
}

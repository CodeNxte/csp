import { prisma } from "@/server/db";

export interface PromptDefinition {
  id: string;
  name: string;
  feature: string;
  category: "Skills" | "Interview" | "Voice" | "Resume" | "Content" | "Mentor";
  description: string;
  caller: string;
  model: string;
  defaultPrompt: string;
  requiredVariables: string[];
  isEditable: boolean;
  status: "active" | "draft" | "source_controlled";
  notes?: string;
}

export const PROMPT_REGISTRY: Record<string, PromptDefinition> = {
  SKILL_TEST_FEEDBACK: {
    id: "SKILL_TEST_FEEDBACK",
    name: "Skill Test Assessment Feedback",
    feature: "Skill Engine / Assessment Scoring",
    category: "Skills",
    description: "Assessment feedback and mastery-cycle scoring are calculated deterministically by server-side evidence pipelines; no LLM prompt is executed at runtime to protect grading fidelity.",
    caller: "src/app/api/skill-tests/session/[id]/submit/route.ts",
    model: "Deterministic Pipeline (None)",
    requiredVariables: [],
    isEditable: false,
    status: "source_controlled",
    notes: "Deterministic scoring pipeline in src/lib/concept-eval.ts and evaluateMastery(). Not using an active LLM prompt.",
    defaultPrompt: `// NOTE: Skill test scoring in CareerSphereAI is deterministic and evidence-gated.
// Evaluated by evaluateMastery() and concept-bucket heuristics in src/lib/concept-eval.ts.
// No LLM prompt is invoked to prevent hallucinated scoring.`,
  },

  VOICE_GRAMMAR_ANALYSIS: {
    id: "VOICE_GRAMMAR_ANALYSIS",
    name: "Voice Grammar Analysis",
    feature: "Live Speaking / Grammar Correction",
    category: "Voice",
    description: "Analyzes spoken transcripts for authentic grammatical errors, category classifications, and professional improvements.",
    caller: "src/lib/ai/grammar-analysis.ts",
    model: "Primary AI Engine",
    requiredVariables: ["{{text}}"],
    isEditable: true,
    status: "active",
    defaultPrompt: `You are an expert English communication and grammar coach.
Analyze the following spoken sentence or paragraph for grammatical errors, unnatural phrasing, and professional improvements.

Input text:
"""{{text}}"""

Rules:
- Return ONLY valid JSON with no markdown wrapping or code fences.
- ONLY flag genuine grammatical errors or noticeably unnatural phrasing. Do NOT invent errors in correct sentences.
- Distinguish genuine grammatical errors from stylistic options or accent variations.
- If the text has no errors, "errors" must be an empty array [] and "correctedText" should match the original.
- "improvedVersion" should be a natural, polished professional version that preserves the user's exact original meaning.

Expected JSON format:
{
  "originalText": "exact original text",
  "correctedText": "corrected sentence",
  "errors": [
    {
      "original": "problematic phrase or word",
      "category": "tense | agreement | article | preposition | verb_form | singular_plural | structure | word_choice",
      "explanation": "clear, friendly explanation of the grammar rule",
      "correction": "corrected phrase",
      "naturalAlternative": "natural conversational alternative"
    }
  ],
  "improvedVersion": "polished version preserving intent",
  "communicationSuggestions": ["1-2 actionable tips for delivery and clarity"],
  "confidence": 0.95
}`,
  },

  LIVE_SPEAKING_ANALYSIS: {
    id: "LIVE_SPEAKING_ANALYSIS",
    name: "Live Speaking Transcript Evaluation",
    feature: "Speaking Mock / Spoken Analysis",
    category: "Voice",
    description: "Evaluates conversational transcripts for grammar, fluency, vocabulary, clarity, relevance, and coherence.",
    caller: "src/app/api/speaking-mock/complete/route.ts",
    model: "Primary AI Engine",
    requiredVariables: ["{{scenarioTitle}}", "{{transcript}}"],
    isEditable: true,
    status: "active",
    defaultPrompt: `You are an expert English communication coach. Analyze the candidate's SPOKEN transcript below against the speaking scenario. Base EVERY point on their actual words - never generic advice.

Scenario: {{scenarioTitle}}
Duration spoken: {{durationSeconds}}s

Transcript:
"""{{transcript}}"""

Return ONLY valid JSON with this exact shape:
{"summary":"2-3 sentence human-readable performance summary","scores":{"grammar":0-100,"fluency":0-100,"vocabulary":0-100,"clarity":0-100,"relevance":0-100},"strengths":["specific observation from transcript", "...max 5"],"improvements":["specific actionable point from transcript", "...max 5"],"betterVersion":"improved rewrite of their response preserving original meaning","grammarCorrections":[{"original":"exact quote","incorrectPhrase":"exact incorrect phrase","errorCategory":"grammar|tense|agreement|article|preposition|structure|clarity","explanation":"why","correctedSentence":"fix","naturalAlternative":"more natural version"}],"vocabularySuggestions":[{"used":"word they used","suggestion":"better alternative","reason":"why"}],"wordsToPractice":["words from their speech needing pronunciation practice, max 6"],"sentenceConstruction":[{"type":"incomplete|run-on|repetitive","sentence":"the sentence","issue":"what is wrong","suggestion":"how to fix"}],"clarityCoherence":{"understandable":true,"logicallyOrdered":true,"wellConnected":true,"explanation":"brief explanation"},"practicePlan":{"focusAreas":["grammar","fluency","vocabulary"],"exercises":[{"title":"Grammar drill","description":"...","targetError":"Grammar accuracy"}]}}`,
  },

  AI_INTERVIEW_FEEDBACK: {
    id: "AI_INTERVIEW_FEEDBACK",
    name: "AI Interview Feedback Evaluation",
    feature: "Mock Interview / Answer Evaluation",
    category: "Interview",
    description: "Produces a 6-step multi-dimensional evaluation of a candidate's answer against an interview question.",
    caller: "src/app/api/mock-interview/[id]/evaluate/route.ts",
    model: "Primary AI Engine",
    requiredVariables: ["{{question}}", "{{answer}}"],
    isEditable: true,
    status: "active",
    defaultPrompt: `You are an expert interview coach evaluating a candidate's answer.

Interview question: "{{question}}"
Interview type: {{interviewType}}
Target role: {{role}}
Difficulty: {{difficulty}}
Candidate's answer:
"""{{answer}}"""

Provide a complete 6-step evaluation with transparent multi-dimension scoring and return ONLY valid JSON:
{
  "scores": {
    "grammar": 0-100,
    "clarity": 0-100,
    "relevance": 0-100,
    "answerStructure": 0-100,
    "communication": 0-100,
    "roleKnowledge": 0-100,
    "overall": 0-100
  },
  "score": 0-100,
  "scoreCriteria": "transparent breakdown of how the overall score was calculated from individual dimension scores",
  "grammarIssues": [
    {
      "original": "exact sentence candidate spoke",
      "incorrectPhrase": "specific error",
      "errorCategory": "agreement|tense|article|preposition|word-choice|structure",
      "explanation": "why it is an error",
      "correctedSentence": "grammatically corrected sentence",
      "naturalAlternative": "natural, fluent professional alternative"
    }
  ],
  "improvedUserAnswer": "improved version elevating candidate's OWN answer, strictly preserving their actual facts and experience",
  "answerImprovementTips": ["actionable advice on structure, STAR method alignment, clarity, conciseness, relevance"],
  "suggestedSampleAnswer": "a realistic high-scoring benchmark model answer for this exact question and role",
  "communicationFeedback": {
    "fluency": 0-100,
    "organization": 0-100,
    "tone": "Professional|Conversational|Hesitant",
    "deliveryPace": "Fast|Normal|Slow",
    "explanation": "concise feedback on delivery and structure"
  }
}`,
  },

  RESUME_ANALYSIS: {
    id: "RESUME_ANALYSIS",
    name: "Resume ATS Analysis",
    feature: "Resume Builder / ATS Scanner",
    category: "Resume",
    description: "Evaluates resume text against job description keywords, formatting, structure, and ATS readiness.",
    caller: "src/lib/ats.ts",
    model: "Primary AI Engine",
    requiredVariables: ["{{resumeText}}"],
    isEditable: true,
    status: "active",
    defaultPrompt: `Analyse the ACTUAL resume below for ATS compatibility. Base every finding strictly on the resume content provided - never invent facts. Job description target: "{{jobDescription}}"

Resume text:
{{resumeText}}

Return ONLY valid JSON matching this exact schema:
{"score":0-100,"breakdown":{"keywords":0-100,"formatting":0-100,"content":0-100,"skills":0-100,"roleRelevance":0-100},"missingKeywords":["..."],"formattingProblems":["..."],"skillGaps":["..."],"contentImprovements":["..."],"roleRelevance":[{"role":"...","match":0-100}],"suggestions":["..."],"summary":"..."}`,
  },

  RESUME_CONTENT_GENERATION: {
    id: "RESUME_CONTENT_GENERATION",
    name: "Resume Content Generation & Optimizer",
    feature: "Resume Builder / AI Optimizer",
    category: "Resume",
    description: "Generates high-impact rewrites for specific resume sections or bullets without hallucinating metrics or experience.",
    caller: "src/lib/ats.ts",
    model: "Primary AI Engine",
    requiredVariables: ["{{targetsJson}}"],
    isEditable: true,
    status: "active",
    defaultPrompt: `You are a resume optimization engine. Rewrite ONLY the targets listed below, and return the complete replacement text for each one.

Targets (address each by its exact sectionKey / entryId / bulletIndex):
{{targetsJson}}

Rules: never invent metrics (use the literal placeholder [insert metric] only where the source implies one); never claim skills, employers, titles or dates absent from the targets; keep names/titles/companies/dates identical.
Return ONLY valid JSON: {"items":[{"sectionKey":"...","entryId":"...","bulletIndex":0,"suggested":"...","rationale":"one short sentence"}]}`,
  },

  AI_CONTENT_STUDIO: {
    id: "AI_CONTENT_STUDIO",
    name: "AI Content Studio Batch Generator",
    feature: "Content Studio / Batch Generation",
    category: "Content",
    description: "Generates educational content in batches for vocabulary, aptitude, and skill test question banks.",
    caller: "src/lib/creativity-ai.ts",
    model: "Primary AI Engine",
    requiredVariables: ["{{batchCount}}", "{{topic}}", "{{difficulty}}"],
    isEditable: true,
    status: "active",
    defaultPrompt: `You are a professional educational content creator for CareerSphereAI.
Generate exactly {{batchCount}} distinct {{contentType}} items for topic/category "{{topic}}" at "{{difficulty}}" difficulty.
{{instructions}}
Return ONLY a JSON array of objects with the required schema. No markdown fences.`,
  },

  AI_MENTOR_PROGRESS: {
    id: "AI_MENTOR_PROGRESS",
    name: "AI Mentor Daily Progress Guidance",
    feature: "AI Career Mentor / Daily Updates",
    category: "Mentor",
    description: "Generates personalized daily progress observations and encouraging next steps based on recorded user activities.",
    caller: "src/app/api/mentor/chat/route.ts & automated daily notifications",
    model: "Primary AI Engine",
    requiredVariables: ["{{name}}", "{{activitiesCompleted}}"],
    isEditable: true,
    status: "active",
    defaultPrompt: `You are a concise, supportive career mentor analyzing a student's daily progress.
Student Name: {{name}}
Date: {{date}}
Completed Activities: {{activitiesCompleted}}
Practice Duration: {{practiceDuration}}
XP Earned: {{xpEarned}}

Provide a warm, personalized progress observation and one realistic next action for tomorrow.
Keep the entire message under 3 sentences. Do not use generic filler.`,
  },
};

export const PROMPT_GRP = "ai_prompts";

/** Validate that all required variables are present in the prompt string. */
export function validatePromptVariables(
  id: string,
  promptText: string,
): { valid: boolean; missing: string[] } {
  const def = PROMPT_REGISTRY[id];
  if (!def || !def.requiredVariables.length) return { valid: true, missing: [] };
  const missing = def.requiredVariables.filter((v) => !promptText.includes(v));
  return { valid: missing.length === 0, missing };
}

/** Retrieve the active prompt text for a logical prompt ID, with database override and fallback. */
export async function getEffectivePrompt(
  id: string,
  variables?: Record<string, string | number>,
): Promise<string> {
  const def = PROMPT_REGISTRY[id];
  let promptText = def ? def.defaultPrompt : "";

  if (def && def.isEditable) {
    try {
      const config = await prisma.appConfig.findFirst({
        where: { key: id, grp: PROMPT_GRP },
      });
      if (config && config.value && config.value.trim().length > 0) {
        // Only use custom prompt if it satisfies variable contract
        const { valid } = validatePromptVariables(id, config.value);
        if (valid) {
          promptText = config.value;
        }
      }
    } catch {
      // Database read error fallback to default
    }
  }

  if (variables) {
    for (const [key, val] of Object.entries(variables)) {
      const placeholder = `{{${key}}}`;
      promptText = promptText.split(placeholder).join(String(val ?? ""));
    }
  }

  return promptText;
}

/** Retrieve all 10 canonical prompts merged with any admin customizations. */
export async function listAllPrompts(): Promise<
  Array<
    PromptDefinition & {
      prompt: string;
      isCustomized: boolean;
      updatedAt?: Date;
    }
  >
> {
  let customMap: Map<string, { value: string; updatedAt: Date }> = new Map();
  try {
    const configs = await prisma.appConfig.findMany({
      where: { grp: PROMPT_GRP },
    });
    customMap = new Map(configs.map((c) => [c.key, { value: c.value, updatedAt: c.updatedAt }]));
  } catch {
    // If table read fails, continue with defaults
  }

  return Object.values(PROMPT_REGISTRY).map((def) => {
    const custom = customMap.get(def.id);
    const hasCustom = Boolean(custom && custom.value.trim().length > 0);
    return {
      ...def,
      prompt: hasCustom ? custom!.value : def.defaultPrompt,
      isCustomized: hasCustom,
      updatedAt: custom?.updatedAt,
    };
  });
}

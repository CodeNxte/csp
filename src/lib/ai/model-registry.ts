/**
 * CareerSphereAI – Centralized AI Model Management System
 *
 * Enforces strict architectural separation into two completely independent registries:
 *
 * 1. VOICE ENGINE REGISTRY (GEMINI LIVE ONLY):
 *    - ALL voice features (live speaking, interviews, coaching calls, drills,
 *      vocabulary, pronunciation, scenario analysis, read-aloud) run on the
 *      unified Gemini Live WebSocket engine (BidiGenerateContent, locked
 *      v1beta protocol) — see src/lib/gemini-live/.
 *    - The browser connects to the same-origin relay (/api/voice/live-ws)
 *      which injects the server-only GEMINI_API_KEY; the key is NEVER shipped
 *      to the client.
 *    - Every session uses a [Primary, Fallback 1, Fallback 2] model chain with
 *      automatic failover. No other voice provider is permitted.
 *
 * 2. NON-VOICE MODEL REGISTRY (Flexible Model Fallback):
 *    - Text & document features (resume analysis, ATS optimization, PDF processing,
 *      skill question generation, text-based mentor, career recommendations, roadmaps,
 *      text interview evaluation).
 *    - Flexible primary models with multi-provider fallbacks.
 */

// ── 1. VOICE ENGINE REGISTRY (GEMINI LIVE ONLY) ─────────────────────────────

import { GEMINI_LIVE_MODELS, MODEL_ROUTING_CHAINS, GEMINI_LIVE_MODEL_IDS, type GeminiLiveTaskType } from "../gemini-live/models";

export { GEMINI_LIVE_MODELS, MODEL_ROUTING_CHAINS, GEMINI_LIVE_MODEL_IDS };
export type { GeminiLiveTaskType, GeminiLiveModelId } from "../gemini-live/models";

export const VOICE_ENGINES = {
  ENGINE: "gemini-live",
  PROTOCOL: "bidi-v1beta",
  TRANSPORT: "websocket-relay",
  RELAY_PATH: "/api/voice/live-ws",
  INPUT: "pcm-16k-realtimeInput",
  OUTPUT: "pcm-24k-audio",
  GUARDRAIL: "primary-plus-two-fallbacks",
} as const;

export type VoiceEngineId = (typeof VOICE_ENGINES)[keyof typeof VOICE_ENGINES];

export type VoiceFeatureKey =
  | "live_speaking"
  | "voice_interview"
  | "speed_drill"
  | "vocabulary_practice"
  | "pronunciation_assessment"
  | "scenario_analysis";

export interface VoiceEngineRoute {
  feature: VoiceFeatureKey;
  description: string;
  /** Gemini Live routing chain used by this feature. */
  taskType: GeminiLiveTaskType;
  /** Full-duplex conversational streaming. */
  streaming: boolean;
}

export const VOICE_ENGINE_ROUTES: Record<VoiceFeatureKey, VoiceEngineRoute> = {
  live_speaking: {
    feature: "live_speaking",
    description: "Real-time live speaking practice with streaming transcripts",
    taskType: "VOICE_PRACTICE",
    streaming: true,
  },
  voice_interview: {
    feature: "voice_interview",
    description: "Hands-free AI interview with incremental transcription",
    taskType: "INTERVIEW_SESSION",
    streaming: true,
  },
  speed_drill: {
    feature: "speed_drill",
    description: "Tongue-twister pronunciation assessment via local alignment",
    taskType: "HIGH_STABILITY",
    streaming: false,
  },
  vocabulary_practice: {
    feature: "vocabulary_practice",
    description: "Word-level pronunciation testing",
    taskType: "HIGH_STABILITY",
    streaming: false,
  },
  pronunciation_assessment: {
    feature: "pronunciation_assessment",
    description: "Gemini transcripts scored by the local phonetic evaluators",
    taskType: "HIGH_STABILITY",
    streaming: false,
  },
  scenario_analysis: {
    feature: "scenario_analysis",
    description: "Five-minute speaking session analysis (background jobs)",
    taskType: "HIGH_STABILITY",
    streaming: false,
  },
};

/**
 * Voice operations must never route through any provider other than Gemini
 * Live (per this registry). Kept as a guardrail used by tests and future wiring.
 */
const FORBIDDEN_VOICE_PROVIDER_HINTS = [
  "elevenlabs",
  "deepgram",
  "azure",
  "speech.platform.bing",
  "openai",
  "api.openai.com",
  "groq",
  "api.groq.com",
  "amazon polly",
  "assemblyai",
  "speechmatics",
  "whisper-api",
] as const;

export function isForbiddenVoiceProvider(text: string | null | undefined): boolean {
  if (!text) return false;
  const normalized = String(text).toLowerCase();
  return FORBIDDEN_VOICE_PROVIDER_HINTS.some((hint) => normalized.includes(hint));
}

/**
 * Hard architectural assertion: voice model ids must come from the curated
 * Gemini Live registry. Rejects anything else.
 */
export function assertAuthorizedVoiceModel(modelId: string): void {
  if (isForbiddenVoiceProvider(modelId)) {
    throw new Error(
      `[VoiceEngineRegistry] Security Violation: Voice features must use Gemini Live models only. Attempted to use: "${modelId}".`
    );
  }
  if (!(GEMINI_LIVE_MODEL_IDS as readonly string[]).includes(modelId)) {
    throw new Error(
      `[VoiceEngineRegistry] Unauthorized voice model: "${modelId}". Voice features must use models from GEMINI_LIVE_MODELS.`
    );
  }
}

/** Backward-compatible alias for the old local-engine guardrail name. */
export const assertLocalVoiceEngine = assertAuthorizedVoiceModel;

// ── 2. NON-VOICE MODEL REGISTRY (Flexible Model Fallback) ───────────────────

export const NON_VOICE_MODELS = {
  // Google Gemini (Server / Text)
  GEMINI_3_8_FLASH: "google/gemini-3.8-flash",
  GEMINI_3_5_FLASH_LITE: "gemini-3.5-flash-lite",
  GEMINI_2_5_FLASH: "gemini-2.5-flash",
  // OpenAI GPT (Puter.js / Text)
  GPT_5_4_NANO: "gpt-5.4-nano",
  GPT_5_6_LUNA: "gpt-5.6-luna",
  // Anthropic Claude (Text / Complex Reasoning)
  CLAUDE_SONNET_5: "claude-sonnet-5",
  CLAUDE_HAIKU_4_5: "claude-haiku-4-5",
} as const;

export type NonVoiceModelId = (typeof NON_VOICE_MODELS)[keyof typeof NON_VOICE_MODELS];

export const AUTHORIZED_NON_VOICE_MODELS: readonly string[] = Object.values(NON_VOICE_MODELS);

export type NonVoiceFeatureKey =
  | "resume_analysis"
  | "ats_optimization"
  | "pdf_processing"
  | "skill_question_generation"
  | "skill_engine_analysis"
  | "text_career_mentor"
  | "career_recommendations"
  | "learning_roadmaps"
  | "text_interview_evaluation"
  | "content_studio"
  | "grammar_analysis";

export interface NonVoiceModelRoute {
  feature: NonVoiceFeatureKey;
  description: string;
  primary: NonVoiceModelId;
  secondary?: NonVoiceModelId;
  fallbacks: readonly NonVoiceModelId[];
}

export const NON_VOICE_MODEL_ROUTES: Record<NonVoiceFeatureKey, NonVoiceModelRoute> = {
  resume_analysis: {
    feature: "resume_analysis",
    description: "Resume parsing, extraction, and career profile assessment",
    primary: NON_VOICE_MODELS.GPT_5_4_NANO,
    secondary: NON_VOICE_MODELS.CLAUDE_HAIKU_4_5,
    fallbacks: [NON_VOICE_MODELS.CLAUDE_HAIKU_4_5, NON_VOICE_MODELS.GEMINI_3_5_FLASH_LITE],
  },
  ats_optimization: {
    feature: "ats_optimization",
    description: "Applicant Tracking System keyword matching & bullet suggestions",
    primary: NON_VOICE_MODELS.GPT_5_4_NANO,
    secondary: NON_VOICE_MODELS.CLAUDE_SONNET_5,
    fallbacks: [NON_VOICE_MODELS.CLAUDE_SONNET_5, NON_VOICE_MODELS.GEMINI_3_8_FLASH],
  },
  pdf_processing: {
    feature: "pdf_processing",
    description: "PDF OCR quality validation and text reconstruction analysis",
    primary: NON_VOICE_MODELS.GPT_5_4_NANO,
    secondary: NON_VOICE_MODELS.GEMINI_3_5_FLASH_LITE,
    fallbacks: [NON_VOICE_MODELS.GEMINI_3_5_FLASH_LITE, NON_VOICE_MODELS.CLAUDE_HAIKU_4_5],
  },
  skill_question_generation: {
    feature: "skill_question_generation",
    description: "Technical assessment question generation & distractor synthesis",
    primary: NON_VOICE_MODELS.GEMINI_2_5_FLASH,
    secondary: NON_VOICE_MODELS.GEMINI_3_5_FLASH_LITE,
    fallbacks: [NON_VOICE_MODELS.GEMINI_3_5_FLASH_LITE, NON_VOICE_MODELS.GPT_5_4_NANO],
  },
  skill_engine_analysis: {
    feature: "skill_engine_analysis",
    description: "Skill gap analysis, competency mapping, and curriculum ordering",
    primary: NON_VOICE_MODELS.GPT_5_4_NANO,
    secondary: NON_VOICE_MODELS.GPT_5_6_LUNA,
    fallbacks: [NON_VOICE_MODELS.GPT_5_6_LUNA, NON_VOICE_MODELS.CLAUDE_SONNET_5],
  },
  text_career_mentor: {
    feature: "text_career_mentor",
    description: "AI Career Mentor chat and tactical advice",
    primary: NON_VOICE_MODELS.GEMINI_3_8_FLASH,
    secondary: NON_VOICE_MODELS.GPT_5_4_NANO,
    fallbacks: [NON_VOICE_MODELS.GPT_5_4_NANO, NON_VOICE_MODELS.CLAUDE_SONNET_5],
  },
  career_recommendations: {
    feature: "career_recommendations",
    description: "Career path matching and market demand projections",
    primary: NON_VOICE_MODELS.GEMINI_3_5_FLASH_LITE,
    secondary: NON_VOICE_MODELS.CLAUDE_HAIKU_4_5,
    fallbacks: [NON_VOICE_MODELS.CLAUDE_HAIKU_4_5, NON_VOICE_MODELS.GPT_5_4_NANO],
  },
  learning_roadmaps: {
    feature: "learning_roadmaps",
    description: "Adaptive milestone generation and course sequencing",
    primary: NON_VOICE_MODELS.GEMINI_3_5_FLASH_LITE,
    secondary: NON_VOICE_MODELS.CLAUDE_HAIKU_4_5,
    fallbacks: [NON_VOICE_MODELS.CLAUDE_HAIKU_4_5],
  },
  text_interview_evaluation: {
    feature: "text_interview_evaluation",
    description: "Written interview transcripts scoring and rubric grading",
    primary: NON_VOICE_MODELS.GEMINI_3_8_FLASH,
    secondary: NON_VOICE_MODELS.GPT_5_4_NANO,
    fallbacks: [NON_VOICE_MODELS.GPT_5_4_NANO, NON_VOICE_MODELS.CLAUDE_SONNET_5],
  },
  content_studio: {
    feature: "content_studio",
    description: "Technical article drafting, LinkedIn posts, and portfolio bios",
    primary: NON_VOICE_MODELS.GEMINI_3_8_FLASH,
    secondary: NON_VOICE_MODELS.GPT_5_4_NANO,
    fallbacks: [NON_VOICE_MODELS.GPT_5_4_NANO, NON_VOICE_MODELS.GEMINI_3_5_FLASH_LITE],
  },
  grammar_analysis: {
    feature: "grammar_analysis",
    description: "Deep linguistic grammar and syntax analysis for text feedback",
    primary: NON_VOICE_MODELS.GEMINI_3_8_FLASH,
    secondary: NON_VOICE_MODELS.GPT_5_4_NANO,
    fallbacks: [NON_VOICE_MODELS.GPT_5_4_NANO, NON_VOICE_MODELS.CLAUDE_HAIKU_4_5],
  },
};

/**
 * Validates whether a model belongs to the authorized non-voice collection.
 */
export function isNonVoiceModel(modelId: string | null | undefined): boolean {
  if (!modelId) return false;
  const normalized = modelId.trim().toLowerCase();
  return AUTHORIZED_NON_VOICE_MODELS.some(
    (m) => m.toLowerCase() === normalized || normalized.startsWith(m.toLowerCase() + ":"),
  );
}

/**
 * Resolves the primary or fallback model for a non-voice task.
 */
export function resolveNonVoiceModel(feature: NonVoiceFeatureKey, attempt = 0): NonVoiceModelId {
  const route = NON_VOICE_MODEL_ROUTES[feature] || NON_VOICE_MODEL_ROUTES.text_career_mentor;
  if (attempt === 0) return route.primary;
  if (attempt === 1 && route.secondary) return route.secondary;
  const fallbackIndex = Math.max(0, attempt - (route.secondary ? 2 : 1));
  return route.fallbacks[fallbackIndex] || route.fallbacks[0] || route.primary;
}

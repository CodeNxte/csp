/**
 * CareerSphereAI — Gemini Live (BidiGenerateContent) model registry.
 *
 * Single voice engine for the whole application: Gemini Live over WebSocket,
 * reached through the same-origin relay (/api/voice/live-ws) which injects the
 * server-only GEMINI_API_KEY. The browser never sees the key.
 *
 * Routing policy: every task gets a chain of exactly
 * [Primary, Fallback 1, Fallback 2]. Sessions always start at index 0 and walk
 * the chain automatically on failure (open error / timeout before
 * setupComplete / error close codes) — the user never has to reconnect.
 */

// ── Verified-alive Gemini Live / Audio-capable models ────────────────────────
// Every ID below was probed end-to-end against the v1beta BidiGenerateContent
// endpoint (setup → setupComplete) on 2026-11-15. Retired Google IDs
// (gemini-2.5-flash-live-001, gemini-2.0-flash-live-001, gemini-2.0-flash-exp,
// *native-audio-dialog, *thinking-dialog, gemini-2.5-flash-live-preview) close
// with 1008 "model not found / not supported for bidiGenerateContent" and were
// removed — an all-dead chain makes every voice session fail instantly.
export const GEMINI_LIVE_MODELS = {
  FLASH_3_1_LIVE: "gemini-3.1-flash-live-preview",
  FLASH_2_5_NATIVE_AUDIO_DEC: "gemini-2.5-flash-native-audio-preview-12-2025",
  FLASH_2_5_NATIVE_AUDIO_SEP: "gemini-2.5-flash-native-audio-preview-09-2025",
  FLASH_2_5_NATIVE_AUDIO_LATEST: "gemini-2.5-flash-native-audio-latest",
} as const;

export type GeminiLiveModelId = (typeof GEMINI_LIVE_MODELS)[keyof typeof GEMINI_LIVE_MODELS];

export const GEMINI_LIVE_MODEL_IDS: readonly GeminiLiveModelId[] = Object.values(
  GEMINI_LIVE_MODELS,
);

// ── Task-based routing chains: always [Primary, Fallback 1, Fallback 2] ─────
// Only verified-alive model IDs (see the registry note above).
export const MODEL_ROUTING_CHAINS = {
  // Voice Practice & general live call
  VOICE_PRACTICE: [
    GEMINI_LIVE_MODELS.FLASH_3_1_LIVE, // Primary
    GEMINI_LIVE_MODELS.FLASH_2_5_NATIVE_AUDIO_DEC, // Fallback 1
    GEMINI_LIVE_MODELS.FLASH_2_5_NATIVE_AUDIO_SEP, // Fallback 2
  ],
  // AI Mock Interviews & deep evaluation
  INTERVIEW_SESSION: [
    GEMINI_LIVE_MODELS.FLASH_2_5_NATIVE_AUDIO_DEC, // Primary
    GEMINI_LIVE_MODELS.FLASH_3_1_LIVE, // Fallback 1
    GEMINI_LIVE_MODELS.FLASH_2_5_NATIVE_AUDIO_LATEST, // Fallback 2
  ],
  // Analytical / Career Coaching live calls
  CAREER_COACHING: [
    GEMINI_LIVE_MODELS.FLASH_3_1_LIVE, // Primary
    GEMINI_LIVE_MODELS.FLASH_2_5_NATIVE_AUDIO_SEP, // Fallback 1
    GEMINI_LIVE_MODELS.FLASH_2_5_NATIVE_AUDIO_DEC, // Fallback 2
  ],
  // High-Stability backup chain (pronunciation drills & vocabulary)
  HIGH_STABILITY: [
    GEMINI_LIVE_MODELS.FLASH_2_5_NATIVE_AUDIO_DEC, // Primary
    GEMINI_LIVE_MODELS.FLASH_3_1_LIVE, // Fallback 1
    GEMINI_LIVE_MODELS.FLASH_2_5_NATIVE_AUDIO_SEP, // Fallback 2
  ],
} as const satisfies Record<string, readonly GeminiLiveModelId[]>;

export type GeminiLiveTaskType = keyof typeof MODEL_ROUTING_CHAINS;

export const GEMINI_LIVE_TASK_TYPES = Object.keys(MODEL_ROUTING_CHAINS) as GeminiLiveTaskType[];

/** Resolve the [Primary, Fallback 1, Fallback 2] chain for a task. */
export function resolveModelChain(
  taskType: GeminiLiveTaskType,
  preferredModel?: string | null,
): GeminiLiveModelId[] {
  const baseChain = MODEL_ROUTING_CHAINS[taskType] ?? MODEL_ROUTING_CHAINS.VOICE_PRACTICE;
  if (preferredModel && GEMINI_LIVE_MODEL_IDS.includes(preferredModel as GeminiLiveModelId)) {
    const fallbacks = baseChain.filter((m) => m !== preferredModel).slice(0, 2);
    return [preferredModel as GeminiLiveModelId, ...fallbacks];
  }
  return [...baseChain].slice(0, 3);
}

// ── Prebuilt voices (user-selectable in AI Voice Settings) ──────────────────
export type GeminiVoiceName = "Aoede" | "Kore" | "Puck" | "Charon" | "Fenrir" | "Leda" | "Orus" | "Zephyr";

export interface GeminiVoiceOption {
  name: GeminiVoiceName;
  label: string;
  description: string;
  isDefault?: boolean;
}

export const GEMINI_VOICES: readonly GeminiVoiceOption[] = [
  { name: "Aoede", label: "Aoede", description: "Warm & Natural", isDefault: true },
  { name: "Kore", label: "Kore", description: "Clear & Professional" },
  { name: "Puck", label: "Puck", description: "Energetic & Friendly" },
  { name: "Charon", label: "Charon", description: "Calm & Deep" },
  { name: "Fenrir", label: "Fenrir", description: "Strong & Confident" },
  { name: "Leda", label: "Leda", description: "Articulate & Smooth" },
  { name: "Orus", label: "Orus", description: "Balanced & Direct" },
  { name: "Zephyr", label: "Zephyr", description: "Bright & Conversational" },
];

export const GEMINI_VOICE_NAMES: readonly GeminiVoiceName[] = GEMINI_VOICES.map((v) => v.name);
export const DEFAULT_GEMINI_VOICE: GeminiVoiceName = "Aoede";

export function isGeminiVoiceName(value: string | null | undefined): value is GeminiVoiceName {
  return !!value && (GEMINI_VOICE_NAMES as readonly string[]).includes(value);
}

/** Wire format mandated by the locked v1beta protocol. */
export const REALTIME_AUDIO_MIME = "audio/pcm;rate=16000";
export const PLAYBACK_SAMPLE_RATE = 24000;

/**
 * Strict English-only session rule — the SpeechRecognition `lang='en-US'`
 * equivalent for Gemini Live. The v1beta BidiGenerateContent protocol exposes
 * no transcription language selector, so the locale is pinned by (a) this
 * system-instruction clause on every voice session (prepended automatically by
 * GeminiLiveVoiceEngine) and (b) sanitizing/gating every transcript through
 * lib/voice/transcript-validation.ts — which exists precisely because browser
 * SpeechRecognition ignored `lang = "en-US"` on some devices.
 */
export { ENGLISH_ONLY_INSTRUCTION } from "@/lib/english-only";

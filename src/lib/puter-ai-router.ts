/**
 * Centralized AI Router Service for Non-Voice Text & Document Modules
 *
 * Implements strict Multi-Provider Whitelist (Gemini, OpenAI GPT, Anthropic Claude)
 * with alternating fast primary models & resilient multi-provider fallbacks:
 *
 * - Skill Engine: 'gpt-5.4-nano' + 'gpt-5.6-luna' (fallback: 'claude-sonnet-5')
 * - Question Generation (Final Test, Skill Test, Aptitude): 'gemini-2.5-flash' / 'gemini-3.5-flash-lite' (fallback: 'gpt-5.4-nano')
 * - Roadmap ('gemini-3.5-flash-lite') & Resume/Score ('gpt-5.4-nano') (fallback: 'claude-haiku-4-5')
 * - Content Studio: 'gemini-3.5-flash-lite' (fallback: 'claude-sonnet-5', 'gpt-5.4-nano')
 *
 * NOTE: All voice-related features (speech-to-speech, voice practice, vocabulary,
 * live calls, interview avatar voice, voice mentor) are strictly handled by authorized
 * Gemini Live models in @/lib/ai/model-registry and the Gemini Live Bridge.
 */

import type { PuterInstance } from "@/types/puter";

export const WHITELIST_MODELS = {
  // Google Gemini (Ultra-Fast Models)
  GEMINI_3_8_FLASH: "google/gemini-3.8-flash",
  GEMINI_3_5_FLASH_LITE: "gemini-3.5-flash-lite",
  GEMINI_2_5_FLASH: "gemini-2.5-flash",
  // OpenAI GPT
  GPT_5_4_NANO: "gpt-5.4-nano",
  GPT_5_6_LUNA: "gpt-5.6-luna",
  // Anthropic Claude
  CLAUDE_SONNET_5: "claude-sonnet-5",
  CLAUDE_HAIKU_4_5: "claude-haiku-4-5",
} as const;

export type WhitelistModel = (typeof WHITELIST_MODELS)[keyof typeof WHITELIST_MODELS];

export const APPROVED_MODELS_LIST: readonly string[] = Object.values(WHITELIST_MODELS);

/** Strict guard verifying that a requested model belongs strictly to the approved 3-provider whitelist */
export function isWhitelistedModel(model: string | null | undefined): boolean {
  if (!model) return false;
  const normalized = model.trim().toLowerCase();
  if (normalized === "google/gemini-3.8-flash" || normalized === "gemini-3.8-flash") return true;
  return APPROVED_MODELS_LIST.some(
    (approved) => normalized === approved.toLowerCase() || normalized.startsWith(approved.toLowerCase() + ":"),
  );
}

export type RouterModuleKey =
  | "skill_engine"
  | "question_gen"
  | "roadmap"
  | "resume"
  | "content_studio";

export interface ModuleRoutingConfig {
  name: string;
  primary: WhitelistModel;
  secondaryPrimary?: WhitelistModel;
  fallback: WhitelistModel;
}

export const MODULE_ROUTING: Record<RouterModuleKey, ModuleRoutingConfig> = {
  skill_engine: {
    name: "Skill Engine (Gap Analysis & Skill-Test Roadmap)",
    primary: WHITELIST_MODELS.GPT_5_4_NANO,
    secondaryPrimary: WHITELIST_MODELS.GPT_5_6_LUNA,
    fallback: WHITELIST_MODELS.CLAUDE_SONNET_5,
  },
  question_gen: {
    name: "50-Mark Final Test, Skill Test & Aptitude Question Generation",
    primary: WHITELIST_MODELS.GEMINI_2_5_FLASH,
    secondaryPrimary: WHITELIST_MODELS.GEMINI_3_5_FLASH_LITE,
    fallback: WHITELIST_MODELS.GPT_5_4_NANO,
  },
  roadmap: {
    name: "Target Role Base Roadmap",
    primary: WHITELIST_MODELS.GEMINI_3_5_FLASH_LITE,
    fallback: WHITELIST_MODELS.CLAUDE_HAIKU_4_5,
  },
  resume: {
    name: "Resume & Profile Processing",
    primary: WHITELIST_MODELS.GPT_5_4_NANO,
    fallback: WHITELIST_MODELS.CLAUDE_HAIKU_4_5,
  },
  content_studio: {
    name: "Content Studio Generation",
    primary: WHITELIST_MODELS.GEMINI_3_5_FLASH_LITE,
    secondaryPrimary: WHITELIST_MODELS.GPT_5_4_NANO,
    fallback: WHITELIST_MODELS.CLAUDE_SONNET_5,
  },
};

/**
 * Strips all markdown symbols, code fences, headers, list bullets, and HTML
 * to produce clean, natural spoken English for TTS synthesis.
 */
export function cleanSpokenText(text: string | null | undefined): string {
  if (!text) return "";
  return text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^\)]+\)/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/[#*_~>]/g, "")
    .replace(/^(\s*[-+*•]|\d+[.)])\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^["'“”]+|["'“”]+$/g, "");
}

/** Ensure client environment is ready for native audio & server-side AI */
export async function ensurePuterLoaded(): Promise<PuterInstance | null> {
  // Pure server-side proxy architecture: client no longer injects external scripts.
  return null;
}

/**
 * Detects if an audio playback failure is caused by the browser's autoplay / user-gesture policy.
 */
export function isAutoplayBlockedError(err: unknown): boolean {
  if (!err) return false;
  if (typeof err === "object") {
    const errorObj = err as { name?: string; message?: string };
    if (errorObj.name === "NotAllowedError") return true;
    const msg = String(errorObj.message || "").toLowerCase();
    if (
      msg.includes("play() failed because the user didn't interact") ||
      msg.includes("user gesture") ||
      msg.includes("not allowed to play") ||
      msg.includes("autoplay")
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Unlocks browser audio playback and resumes any suspended AudioContext.
 * Call this on any user click / tap / gesture.
 */
export async function unlockAudioPlayback(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      if (ctx.state === "suspended") {
        await ctx.resume();
      }
    }
    return true;
  } catch {
    return false;
  }
}

export interface ChatRouterOptions {
  module: RouterModuleKey;
  temperature?: number;
  maxTokens?: number;
  preferSecondary?: boolean;
  timeoutMs?: number;
}

/**
 * Route a chat prompt through secure server-side proxy with automatic failover.
 * Calls /api/ai/chat directly from the client.
 */
export async function routePuterChat(
  prompt: string,
  options: ChatRouterOptions,
): Promise<string | null> {
  try {
    const res = await fetch("/api/ai/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt,
        module: options.module,
        temperature: options.temperature,
        maxTokens: options.maxTokens,
        preferSecondary: options.preferSecondary,
      }),
    });

    if (!res.ok) {
      return null;
    }

    const data = (await res.json().catch(() => null)) as { success?: boolean; text?: string } | null;
    if (data?.success && typeof data.text === "string" && data.text.trim()) {
      return data.text.trim();
    }
    return null;
  } catch {
    return null;
  }
}

export const puterAiRouter = {
  models: WHITELIST_MODELS,
  modules: MODULE_ROUTING,
  isWhitelistedModel,
  cleanSpokenText,
  ensurePuterLoaded,
  chat: routePuterChat,
};

export default puterAiRouter;


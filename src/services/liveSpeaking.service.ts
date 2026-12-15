"use client";
/**
 * Live Speaking API service - free-form voice conversation.
 * Reply + grammar run as independent parallel pipelines.
 * History lives exclusively in the unified /api/voice-sessions endpoint.
 */
import api from "@/services/api";
import type { VoiceTurn } from "@/types";

/**
 * Hard per-call timeouts.
 *
 * The server-side AI failover ladder can hold a request ~80s (2 models x
 * 2 attempts x 20s) before answering, and the old axios `{ timeout }`
 * arguments were silently dropped by the compat adapter. Without a client
 * cap, `thinking`/`wrapping` spin forever and each new live turn stacks
 * another hung request. These caps let the (already-present) fallback
 * replies take over quickly so the call keeps flowing.
 */
const OPENER_TIMEOUT_MS = 8_000;
const REPLY_TIMEOUT_MS = 8_000;
const GRAMMAR_TIMEOUT_MS = 12_000;
const COMPLETE_TIMEOUT_MS = 75_000;

/** One grammar flag returned per turn. */
export interface LiveGrammarFlag {
  original: string;
  corrected: string;
  errorType: string;
  explanation?: string;
  mistake?: string;
  naturalAlternative?: string;
}

export interface LiveReplyResult {
  reply: string;
  topic?: string | null;
  aiGenerated?: boolean;
  sessionKey?: string | null;
}

export interface LiveGrammarResult {
  turnId?: string;
  flags?: LiveGrammarFlag[];
  aiGenerated?: boolean;
  failed?: boolean;
}

export interface LiveCompleteResult {
  report: Record<string, unknown>;
  xpEarned?: number;
  completedAt?: string | null;
  progress?: unknown;
}

export interface LiveReplyPayload {
  turns: VoiceTurn[];
  sessionKey?: string;
}

export interface LiveGrammarPayload {
  turnId: string;
  text: string;
  priorFlags?: unknown[];
}

/** A correction submitted at wrap-up, mirrored by the server's LiveCorrection. */
export interface LiveCorrectionInput {
  original?: string;
  corrected?: string;
  errorType?: string;
  explanation?: string;
}

export interface LiveCompletePayload {
  turns: VoiceTurn[];
  corrections?: LiveCorrectionInput[];
  callSeconds?: number;
  topicHint?: string | null;
  sessionKey?: string | null;
  completionKey?: string | null;
  /** Live 0-100 Speaking Mark accumulated during the call (client-computed). */
  speakingMark?: number;
}

export const liveSpeakingService = {
  getOpener: async () => {
    const res = await api.get<{ opener: string }>("/api/live-speaking/opener", {
      signal: AbortSignal.timeout(OPENER_TIMEOUT_MS),
    });
    return res.data?.data?.opener;
  },

  /** Conversational reply from session context.
   *  Low-latency: only the system prompt (server-side) + the last 6 turns ride
   *  on each request instead of the entire session transcript. */
  reply: async ({ turns, sessionKey }: LiveReplyPayload) => {
    const recentTurns = (turns || []).slice(-2);
    const res = await api.post<LiveReplyResult>(
      "/api/live-speaking/reply",
      { turns: recentTurns, sessionKey },
      { signal: AbortSignal.timeout(REPLY_TIMEOUT_MS) },
    );
    return res.data?.data;
  },

  /** Per-turn grammar flags (never blocks the call) */
  grammar: async ({ turnId, text, priorFlags }: LiveGrammarPayload) => {
    const res = await api.post<LiveGrammarResult>(
      "/api/live-speaking/grammar",
      { turnId, text, priorFlags },
      { signal: AbortSignal.timeout(GRAMMAR_TIMEOUT_MS) },
    );
    return res.data?.data;
  },

  /** End-of-call report + persist to global History */
  complete: async ({
    turns,
    corrections,
    callSeconds,
    topicHint,
    sessionKey,
    completionKey,
    speakingMark,
  }: LiveCompletePayload) => {
    const res = await api.post<LiveCompleteResult>(
      "/api/live-speaking/complete",
      { turns, corrections, callSeconds, topicHint, sessionKey, completionKey, speakingMark },
      { signal: AbortSignal.timeout(COMPLETE_TIMEOUT_MS) },
    );
    return res.data?.data;
  },
};

export type LiveSpeakingService = typeof liveSpeakingService;
export default liveSpeakingService;

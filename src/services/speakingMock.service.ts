"use client";
/**
 * Speaking Mock API service.
 * Complete (analyze + save to global History) - history lives
 * exclusively in the unified /api/voice-sessions endpoint.
 */
import api from "@/services/api";
import type { VoiceTurn } from "@/types";
import type { SpeakingAnalysis } from "@/app/api/speaking-mock/complete/route";

export interface SpeakingScenarioContext {
  id?: string;
  title?: string;
  category?: string;
  difficulty?: string;
  estimatedDuration?: string | number;
  situation?: string;
  objective?: string;
  instructions?: string[];
  conversationGoal?: string;
}

export interface SpeakingMockCompletePayload {
  /**
   * Full scenario context - `/api/speaking-mock/complete` reads `scenario.id`
   * and rejects a bare id string with "Scenario context is required".
   */
  scenario: SpeakingScenarioContext;
  transcript: string | VoiceTurn[];
  durationSeconds?: number;
  completionKey?: string;
}

export interface SpeakingMockCompleteResult {
  attempt?: Record<string, unknown> & { completedAt?: string };
  /** The analysis object returned by the server is the shared speaking analysis. */
  analysis?: SpeakingAnalysis;
  xpEarned?: number;
  sessionId?: number | string;
  progress?: Record<string, unknown>;
}

export const speakingMockService = {
  /** Analyze transcript + save attempt; returns { attempt, analysis, xpEarned, sessionId, progress } */
  complete: async ({
    scenario,
    transcript,
    durationSeconds,
    completionKey,
  }: SpeakingMockCompletePayload) => {
    // The original passed an axios `{ timeout: 120000 }` third argument, which
    // the compat adapter ignores; dropped to keep behaviour identical.
    const res = await api.post<SpeakingMockCompleteResult>("/api/speaking-mock/complete", {
      scenario,
      transcript,
      durationSeconds,
      completionKey,
    });
    return res.data?.data;
  },
};

export type SpeakingMockService = typeof speakingMockService;
export default speakingMockService;

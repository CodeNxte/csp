"use client";
/**
 * Unified History API - the single read/write path for every voice session.
 */
import api from "@/services/api";
import type { VoiceSessionRecord } from "@/types";

export interface VoiceHistoryParams {
  type?: string;
  from?: string;
  to?: string;
  q?: string;
  [key: string]: string | number | boolean | null | undefined;
}

export const voiceSessionsService = {
  /** Global history with server-side type/date filters; q filters client-side too */
  history: async (params: VoiceHistoryParams = {}) => {
    const res = await api.get<{ attempts: VoiceSessionRecord[] }>("/api/voice-sessions/history", {
      params,
    });
    return res.data?.data?.attempts ?? [];
  },

  detail: async (id: number | string) => {
    const res = await api.get<{ session: VoiceSessionRecord }>(`/api/voice-sessions/history/${id}`);
    return res.data?.data?.session;
  },

  remove: async (id: number | string) => {
    const res = await api.delete<null>(`/api/voice-sessions/history/${id}`);
    return res.data?.data;
  },

  analytics: async () => {
    const res = await api.get<{
      totalSessions: number;
      totalPracticeTimeSeconds: number;
      speakingMockCount: number;
      liveSpeakingCount: number;
      vocabularyWordsStudied: number;
      speedDrillsCompleted: number;
      averageOverall: number | null;
      metricAverages: {
        fluency: number | null;
        grammar: number | null;
        vocabulary: number | null;
        clarity: number | null;
        confidence: number | null;
      };
      scoreTrends: {
        id: number;
        title: string;
        date: string;
        score: number;
        type: string;
      }[];
    }>("/api/voice-sessions/analytics");
    return res.data?.data;
  },
};

export type VoiceSessionsService = typeof voiceSessionsService;
export default voiceSessionsService;

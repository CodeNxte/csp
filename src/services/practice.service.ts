"use client";

import api, { type CompatError, type CompatResponse } from "@/services/api";

function unwrap<T>(res: CompatResponse<T>): T {
  return (res?.data?.data ?? (res as unknown)) as T;
}

export const practiceService = {
  getVocabularyProgress: async () =>
    unwrap(await api.get<Record<string, unknown>>("/api/practice/vocabulary")),

  markWordStudied: async (word: string) =>
    unwrap(await api.post<Record<string, unknown>>("/api/practice/vocabulary/studied", { word })),

  getVocabRoadmap: async (page = 1, pageSize = 10) =>
    unwrap(await api.get<Record<string, unknown>>(`/api/practice/vocabulary/roadmap?page=${page}&pageSize=${pageSize}`)),

  getVocabLevel: async (level: number | string) =>
    unwrap(await api.get<Record<string, unknown>>(`/api/practice/vocabulary/level/${level}`)),

  completeVocabLevel: async (level: number | string) =>
    unwrap(
      await api.post<Record<string, unknown>>("/api/practice/vocabulary/complete-level", {
        level: Number(level),
      }),
    ),

  // Backward-compatible aliases
  getVocabDay: async (day: number | string) =>
    unwrap(await api.get<Record<string, unknown>>(`/api/practice/vocabulary/level/${day}`)),

  completeVocabDay: async (day: number | string) =>
    unwrap(
      await api.post<Record<string, unknown>>("/api/practice/vocabulary/complete-level", {
        level: Number(day),
      }),
    ),

  // Speed Drill
  getSpeedDrillRoadmap: async (page = 1, pageSize = 10) =>
    unwrap(await api.get<Record<string, unknown>>(`/api/practice/speed-drill/roadmap?page=${page}&pageSize=${pageSize}`)),

  getSpeedDrillLevel: async (level: number | string) =>
    unwrap(await api.get<Record<string, unknown>>(`/api/practice/speed-drill/level/${level}`)),

  completeSpeedDrillPhase: async (payload: { level: number; phase: number; accuracy: number; phraseId?: number }) =>
    unwrap(
      await api.post<Record<string, unknown>>("/api/practice/speed-drill/complete-level", payload),
    ),
};

export type PracticeService = typeof practiceService;
export default practiceService;

export type { CompatError };
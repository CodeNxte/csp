"use client";

import api, { type CompatResponse } from "@/services/api";
import type {
  ActiveAptitudeTest,
  AptitudeCategory,
  AptitudeDifficulty,
  AptitudeLeaderboardEntry,
  AptitudeQuestionView,
  AptitudeResultSummary,
  AptitudeTestQuery,
  AptitudeTimeMode,
  StartPracticePayload,
} from "@/types";

/**
 * Unwrap the axios-shaped compat envelope.
 *
 * The `?? res.data` fallback is preserved verbatim from the pre-TypeScript
 * implementation: for endpoints that answer with a bare object (no envelope)
 * the raw body is returned. The declared return type reflects the normal,
 * enveloped case, which is what every endpoint below actually sends.
 */
function unwrap<T>(res: CompatResponse<T>): T {
  return (res?.data?.data ?? (res as unknown)) as T;
}

export const aptitudeService = {
  getCategories: () => api.get<AptitudeCategory[]>("/api/aptitude/categories").then(unwrap),

  /** Practice configuration metadata: 30 questions per test, pool sizes, time modes. */
  getPracticeMeta: () => api.get<Record<string, unknown>>("/api/aptitude/practice").then(unwrap),

  /**
   * Start a practice test. The server picks exactly 30 questions at random
   * from the pool matching `difficulty` and never returns the answer key.
   * There is no question-count parameter by design.
   */
  startPractice: (payload: StartPracticePayload) =>
    api
      .post<ActiveAptitudeTest>("/api/aptitude/practice", payload)
      .then(unwrap),

  getTest: (categorySlug: string, options: AptitudeTestQuery = {}) => {
    const params = new URLSearchParams();
    if (options.difficulty) params.append("difficulty", options.difficulty);
    if (options.limit) params.append("limit", String(options.limit));
    if (options.topic) params.append("topic", options.topic);
    return api
      .get<ActiveAptitudeTest>(`/api/aptitude/tests/${categorySlug}?${params.toString()}`)
      .then(unwrap);
  },

  submitTest: (attemptId: number, payload: Record<string, unknown>) =>
    api
      .post<AptitudeResultSummary>(`/api/aptitude/tests/${attemptId}/submit`, payload)
      .then(unwrap),

  getAttemptReview: (attemptId: number) =>
    api.get<Record<string, unknown>>(`/api/aptitude/attempts/${attemptId}`).then(unwrap),

  getHistory: (limit = 20) =>
    api.get<{ history: Record<string, unknown>[]; summary?: unknown }>(
      `/api/aptitude/history?limit=${limit}`,
    ),

  getAnalytics: () =>
    api.get<Record<string, unknown>>("/api/aptitude/analytics").then(unwrap),

  getLeaderboard: () => api.get<AptitudeLeaderboardEntry[]>("/api/aptitude/leaderboard"),

  getAptitudeTopics: () =>
    api.get<Record<string, unknown>>("/api/aptitude-topics").then(unwrap),

  getRoles: () => api.get<Record<string, unknown>[]>("/api/roles").then(unwrap),
};

export type AptitudeService = typeof aptitudeService;
export default aptitudeService;

// Re-exported so consumers can type their own narrow views without importing
// from two places.
export type { AptitudeDifficulty, AptitudeTimeMode, AptitudeQuestionView };

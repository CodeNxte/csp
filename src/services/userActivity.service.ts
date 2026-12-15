"use client";

import api from "@/services/api";
import type { UserActionType, UserActivityEntry } from "@/types";

/** User Activity Service - Track user actions and performance */
export const userActivityService = {
  // Track a user action
  trackAction: (actionType: UserActionType, metadata: Record<string, unknown> = {}) =>
    api.post<null>("/api/user-activity/action", { actionType, metadata }),

  // Track quiz/assessment performance
  trackPerformance: (data: Record<string, unknown>) =>
    api.post<null>("/api/user-activity/performance", data),

  // Get user activities
  getActivities: (limit = 50) =>
    api.get<UserActivityEntry[]>("/api/user-activity/activities", { params: { limit } }),

  // Get performance history
  getPerformance: (limit = 50) =>
    api.get<Record<string, unknown>[]>("/api/user-activity/performance", { params: { limit } }),

  // Get performance summary
  getSummary: () => api.get<Record<string, unknown>>("/api/user-activity/summary"),

  // Get learning progress
  getProgress: () => api.get<Record<string, unknown>>("/api/user-activity/progress"),

  // Get daily action checklist status from authoritative backend state
  getChecklist: () =>
    api.get<{
      goals: { id: number; title: string; category: string; xp: number; completed: boolean }[];
      completedCount: number;
      totalCount: number;
      progressPct: number;
    }>("/api/user-activity/checklist"),
};

export type UserActivityService = typeof userActivityService;
export default userActivityService;

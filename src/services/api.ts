import { apiFetch } from "@/lib/http";

export const performanceService = {
  getSummary: () => apiFetch<Record<string, unknown>>("/api/performance"),
  recalculate: () => apiFetch<Record<string, unknown>>("/api/performance/recalculate", { method: "POST" }),
  getStats: () => apiFetch<Record<string, unknown>>("/api/performance/statistics"),
};

export const gamifyService = {
  getProgress: () => apiFetch<Record<string, unknown>>("/api/gamify"),
  getLeaderboard: (page = 1, limit = 20) =>
    apiFetch<{ leaderboard: Array<Record<string, unknown>>; total: number; page: number; pages: number; me: Record<string, unknown> | null }>(
      `/api/gamify/leaderboard?page=${page}&limit=${limit}`,
    ),
  getReferrals: () => apiFetch<Record<string, unknown>>("/api/gamify/referrals"),
  claimReferral: (code: string) =>
    apiFetch<{ message: string; xpEarned: number }>("/api/gamify/referrals/claim", {
      method: "POST",
      body: JSON.stringify({ code }),
    }),
  getBadges: () => apiFetch<Record<string, unknown>>("/api/gamify/badges"),
  checkAchievements: () => apiFetch<Record<string, unknown>>("/api/gamify/achievements/check", { method: "POST" }),
};

export const activityService = {
  getHistory: (limit = 15) => apiFetch<Record<string, unknown>>(`/api/history?limit=${limit}`),
  getNotifications: () => apiFetch<Record<string, unknown>>("/api/notifications"),
  markNotificationRead: (id: number) => apiFetch(`/api/notifications/${id}/read`, { method: "POST" }),
  markAllNotificationsRead: () => apiFetch("/api/notifications/read-all", { method: "POST" }),
};

export const skillService = {
  getTracks: (role?: string) =>
    apiFetch<Record<string, unknown>>(`/api/skill-roadmap/tracks${role ? `?role=${encodeURIComponent(role)}` : ""}`),
  setTargetRole: (targetRole: string) =>
    apiFetch<{ targetRole: string }>("/api/roadmap/target-role", {
      method: "POST",
      body: JSON.stringify({ targetRole }),
    }),
  startTest: (payload: { skill: string; difficulty?: string; isFinalExam?: boolean; count?: number }) =>
    apiFetch<Record<string, unknown>>("/api/skill-tests/start", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  submitTest: (payload: { sessionId: number; answers: Record<string, string>; timeSpent?: number }) =>
    apiFetch<Record<string, unknown>>("/api/skill-tests/submit", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};

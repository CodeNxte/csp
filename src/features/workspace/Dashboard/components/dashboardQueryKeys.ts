"use client";

import performanceService from "@/services/performance.service";

// Shared React Query keys for performance overview data.
// DASHBOARD_PERFORMANCE_KEY is shared by DashboardOverview, WelcomeBanner,
// and SkillEngine with the identical queryFn and staleTime, so React Query
// dedupes them into a single /api/performance request per view.
export const DASHBOARD_PERFORMANCE_KEY = ["performance-overview"] as const;

export async function fetchPerformanceOverview() {
  const result = await performanceService.getPerformance();
  return ((result as Record<string, unknown>)?.data ?? result ?? {}) as Record<string, unknown>;
}

"use client";

import api, { type CompatError } from "@/services/api";

/** Thrown by getPerformance when the profile is not yet complete. */
export interface ProfileIncompleteError {
  code: "PROFILE_INCOMPLETE";
  message: string;
  redirectTo?: string;
}

function isProfileIncomplete(err: unknown): boolean {
  const e = err as CompatError | undefined;
  return e?.response?.status === 403 && e?.response?.data?.code === "PROFILE_INCOMPLETE";
}

/** Narrow the loosely-typed envelope field to a string. */
function redirectTarget(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

export const performanceService = {
  getPerformance: async () => {
    try {
      const response = await api.get<Record<string, unknown>>("/api/performance");
      return response.data;
    } catch (err) {
      if (isProfileIncomplete(err)) {
        const e = err as CompatError;
        throw {
          code: "PROFILE_INCOMPLETE",
          message: "Complete your profile to unlock this feature",
          redirectTo: redirectTarget(e.response?.data?.redirectTo),
        } satisfies ProfileIncompleteError;
      }
      throw err;
    }
  },

  recalculate: async () => {
    const response = await api.post<Record<string, unknown>>("/api/performance/recalculate");
    return response.data;
  },

  getStatistics: async () => {
    const response = await api.get<Record<string, unknown>>("/api/performance/statistics");
    return response.data;
  },
};

export type PerformanceService = typeof performanceService;
export default performanceService;

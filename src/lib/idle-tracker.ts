import "server-only";

import { prisma } from "@/server/db";

// Default idle threshold: 5 minutes of no active user test sessions or user activity
export const DEFAULT_IDLE_THRESHOLD_MINUTES = 5;

export interface SystemActivityStatus {
  isIdle: boolean;
  activeTestSessionsCount: number;
  recentActivityCount: number;
  thresholdMinutes: number;
  message: string;
}

/**
 * Checks whether the application is currently in an idle period.
 * Reliable activity signals:
 * 1. In-progress `SkillTestSession`s started or updated within the last 30 minutes.
 * 2. Recent user activities in `UserActivity` within `thresholdMinutes`.
 */
export async function checkSystemActivity(
  thresholdMinutes = DEFAULT_IDLE_THRESHOLD_MINUTES,
): Promise<SystemActivityStatus> {
  const windowStart = new Date(Date.now() - thresholdMinutes * 60 * 1000);
  const activeSessionWindow = new Date(Date.now() - 30 * 60 * 1000);

  try {
    const [activeSessions, recentActivities] = await Promise.all([
      // Priority 1 guard: Active skill test sessions
      prisma.skillTestSession.count({
        where: {
          status: "in_progress",
          startedAt: { gte: activeSessionWindow },
        },
      }),
      // Priority 2 guard: Recent user activities (assessments, interviews, practice)
      prisma.userActivity.count({
        where: {
          created_at: { gte: windowStart },
        },
      }),
    ]);

    const isBusy = activeSessions > 0 || recentActivities > 3;

    return {
      isIdle: !isBusy,
      activeTestSessionsCount: activeSessions,
      recentActivityCount: recentActivities,
      thresholdMinutes,
      message: isBusy
        ? `Application is busy (${activeSessions} active test session(s), ${recentActivities} recent user action(s) in last ${thresholdMinutes}m)`
        : `Application is idle (0 active tests, ${recentActivities} recent action(s) in last ${thresholdMinutes}m)`,
    };
  } catch (err) {
    // If DB check fails, default to conservative behavior
    console.warn("[idle-tracker] Failed to check activity, assuming busy:", err);
    return {
      isIdle: false,
      activeTestSessionsCount: 0,
      recentActivityCount: 0,
      thresholdMinutes,
      message: "Activity status unavailable; using conservative policy",
    };
  }
}

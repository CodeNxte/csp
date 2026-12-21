/**
 * Shared Daily Challenge schedule math (client-safe: no server-only imports).
 *
 * Official 30-day cohort cycle, anchored dynamically to the active December 1st:
 *   Day 1 = Dec 1, Day 2 = Dec 2, ..., Day 30 = Dec 30 (of the cycle year).
 * Outside the window the schedule reports "not-started" (pre-December 1st) or
 * "complete" (after December 30th); the API layer then serves a clean
 * pre-start practice mode so Day 1+ challenges remain verifiable without
 * crashing (see /api/daily-challenge/status).
 */
export const DAILY_CHALLENGE_TOTAL_DAYS = 30;
export const DAILY_CHALLENGE_MONTH_INDEX = 11; // December (0-based)
export const DAILY_CHALLENGE_MONTH_LABEL = "December";

export type DailyChallengeScheduleState = "not-started" | "active" | "complete";

export function getChallengeDayFromDate(date: Date): {
  day: number | null;
  state: DailyChallengeScheduleState;
} {
  const year = date.getFullYear();
  const cycleStart = new Date(year, DAILY_CHALLENGE_MONTH_INDEX, 1, 0, 0, 0, 0);
  const cycleEnd = new Date(
    year,
    DAILY_CHALLENGE_MONTH_INDEX,
    DAILY_CHALLENGE_TOTAL_DAYS,
    23,
    59,
    59,
    999,
  );

  if (date < cycleStart) return { day: null, state: "not-started" };
  if (date > cycleEnd) return { day: null, state: "complete" };
  return { day: Math.min(Math.max(1, date.getDate()), DAILY_CHALLENGE_TOTAL_DAYS), state: "active" };
}

export interface ChallengeScheduleInfo {
  state: "not-started" | "active" | "completed";
  day: number | null;
}

export function getChallengeDayFromDate(now: Date = new Date()): ChallengeScheduleInfo {
  const month = now.getUTCMonth(); // 11 = December
  const date = now.getUTCDate();
  if (month === 11 && date >= 1 && date <= 30) {
    return { state: "active", day: date };
  }
  return { state: "not-started", day: null };
}

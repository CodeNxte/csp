export const CONSISTENCY_BASELINE = 72;

export function updateConsistencyAfterActivity(
  perf: {
    consistencyScore?: number | null;
    consecutiveActiveDays?: number | null;
    highestConsistencyRate?: number | null;
    bestStreak?: number | null;
    lastActiveDate?: Date | string | null;
  } | null,
  now = new Date(),
) {
  const prevScore = Number(perf?.consistencyScore ?? CONSISTENCY_BASELINE);
  const prevDays = Number(perf?.consecutiveActiveDays ?? 0);
  const prevHighest = Number(perf?.highestConsistencyRate ?? CONSISTENCY_BASELINE);
  const prevBest = Number(perf?.bestStreak ?? 0);

  const last = perf?.lastActiveDate ? new Date(perf.lastActiveDate) : null;
  const sameDay = Boolean(last && last.toISOString().slice(0, 10) === now.toISOString().slice(0, 10));
  const consecutiveActiveDays = sameDay ? Math.max(1, prevDays) : prevDays + 1;
  const nextScore = sameDay ? prevScore : Math.min(100, prevScore + 2);

  return {
    consistencyScore: nextScore,
    consecutiveActiveDays,
    highestConsistencyRate: Math.max(prevHighest, nextScore),
    bestStreak: Math.max(prevBest, consecutiveActiveDays),
  };
}

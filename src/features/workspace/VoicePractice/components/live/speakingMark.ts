/**
 * Speaking Mark - the live 0-100 quality score shown while a voice-practice
 * call is running, and persisted with the call's final report.
 *
 * Deterministic and client-side (never blocks the call on an AI round-trip):
 *   participation (40) - how much the user actually spoke (target ~220 words)
 *   accuracy     (40) - penalized by confirmed grammar corrections
 *   engagement   (20) - at least a few completed turns of back-and-forth
 * The indicator trends up/down turn-by-turn so users see whether their
 * speaking quality is improving mid-call.
 */

export type MarkTrend = "up" | "down" | "steady";

export interface SpeakingMarkState {
  /** 0-100 mark. */
  value: number;
  /** Change vs the previous mark (>=0 means improvement). */
  delta: number;
  trend: MarkTrend;
  label: string;
}

/** Live mark label shown next to the value. */
export function markLabel(value: number): string {
  if (value >= 85) return "Excellent";
  if (value >= 70) return "Good";
  if (value >= 55) return "Developing";
  return "Keep Talking";
}

export interface SpeakMarkInput {
  /** Total words spoken across all turns so far. */
  words: number;
  /** Finalized user turns so far. */
  turns: number;
  /** Confirmed grammar corrections so far. */
  corrections: number;
}

/** Points-by-participation: ~220 spoken words saturates. */
export function participationPoints(words: number): number {
  return Math.min(1, Math.max(0, words) / 220) * 40;
}

/** Points-by-accuracy: corrections relative to words spoken (≈1 flagged issue per 40 words tolerable). */
export function accuracyPoints(words: number, corrections: number): number {
  const tolerance = Math.max(6, words / 40);
  const penalty = Math.min(1, Math.max(0, corrections) / tolerance);
  return (1 - penalty) * 40;
}

/** Engagement bonus: 4+ completed turns saturates. */
export function engagementPoints(turns: number): number {
  return Math.min(1, Math.max(0, turns) / 4) * 20;
}

/**
 * Compute the current Speaking Mark from call statistics.
 * `previous` is the last displayed mark, used only for delta/trend.
 */
export function speakingMarkOf(
  stats: SpeakMarkInput,
  previous = 0,
): SpeakingMarkState {
  const raw =
    participationPoints(stats.words) +
    accuracyPoints(stats.words, stats.corrections) +
    engagementPoints(stats.turns);
  const value = Math.round(Math.min(100, Math.max(0, raw)));
  const prev = Math.round(Math.min(100, Math.max(0, previous)));
  const delta = value - prev;
  const trend: MarkTrend = delta > 0 ? "up" : delta < 0 ? "down" : "steady";
  return { value, delta, trend, label: markLabel(value) };
}

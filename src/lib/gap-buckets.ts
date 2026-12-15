/**
 * CareerSphereAI - Deterministic gap-bucket classification.
 *
 * Leaf module (pure; only the test thresholds as a dependency): the strict
 * three-band scale every gap-analysis item is classified into, and which the
 * roadmap regenerator, retake prompts and UI chips consume. Kept separate
 * from `server-only` modules so node tests can lock the exact band bounds.
 */
import { MASTERY_THRESHOLD } from "./testConfig";

/** Lower score bound of the "moderate gap" bucket; anything below is critical. */
export const GAP_MODERATE_MIN_SCORE = 50;

/**
 * Deterministic performance bucket for one topic, on the strict three-band
 * scale: mastered (score >= 80), moderate_gap (50 <= score < 80) and
 * critical_gap (score < 50, or the topic was never assessed). Pure.
 */
export type GapBucket = "mastered" | "moderate_gap" | "critical_gap";

export function gapBucket(score: number, assessed: boolean): GapBucket {
  if (!assessed) return "critical_gap";
  if (score >= MASTERY_THRESHOLD) return "mastered";
  if (score >= GAP_MODERATE_MIN_SCORE) return "moderate_gap";
  return "critical_gap";
}

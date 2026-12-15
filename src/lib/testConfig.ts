/**
 * Shared test-configuration derivation for Aptitude Practice + Skill Tests.
 *
 * Question count is derived from difficulty (never user-picked).
 * Time is a per-question pace (Untimed | 30s | 1min); the total clock is
 * count × pace and is always displayed before starting.
 */

/** Difficulty keys the question-count and default-pace maps are keyed by. */
export type TestDifficulty =
  | "easy"
  | "medium"
  | "hard"
  | "advanced"
  | "expert"
  | "pro"
  | "adaptive"
  | "all";

/** A per-question pace: "untimed", or a whole number of seconds. */
export type TestPace = typeof PACE_UNTIMED | number;

// Question counts per difficulty. Expert is the full bank: 100.
export const DIFFICULTY_QUESTION_COUNTS: Record<TestDifficulty, number> = {
  easy: 10,
  medium: 20,
  hard: 30,
  advanced: 50,
  expert: 100,
  pro: 50,
  adaptive: 30,
  all: 20,
};

export const PACE_UNTIMED = "untimed";
export const PACE_30S = 30;
export const PACE_60S = 60;

export interface PaceOption {
  value: TestPace;
  label: string;
}

export const PACE_OPTIONS: PaceOption[] = [
  { value: PACE_UNTIMED, label: "Untimed" },
  { value: PACE_30S, label: "30 sec / question" },
  { value: PACE_60S, label: "1 min / question" },
];

// Default pace per difficulty: quick-fire Easy, a full minute otherwise.
export const DEFAULT_PACE_BY_DIFFICULTY: Record<TestDifficulty, TestPace> = {
  easy: PACE_30S,
  medium: PACE_60S,
  hard: PACE_60S,
  advanced: PACE_60S,
  expert: PACE_60S,
  pro: PACE_60S,
  adaptive: PACE_60S,
  all: PACE_60S,
};

/** Normalise an arbitrary difficulty string to a known key (defaults to medium). */
const norm = (d?: string | null): TestDifficulty => {
  const key = String(d || "medium").toLowerCase() as TestDifficulty;
  return key in DIFFICULTY_QUESTION_COUNTS ? key : "medium";
};

export function questionsForDifficulty(difficulty?: string | null): number {
  return DIFFICULTY_QUESTION_COUNTS[norm(difficulty)] ?? 20;
}

export function defaultPaceForDifficulty(difficulty?: string | null): TestPace {
  return DEFAULT_PACE_BY_DIFFICULTY[norm(difficulty)] ?? PACE_60S;
}

export function paceLabel(pace: TestPace): string {
  if (pace === PACE_UNTIMED) return "Untimed";
  if (Number(pace) === 30) return "30 sec / question";
  return "1 min / question";
}

/** Total clock in seconds for a test; 0 means untimed. */
export function totalSecondsFor(questionCount: number, pace: TestPace): number {
  if (pace === PACE_UNTIMED) return 0;
  const perQ = Number(pace) === 30 ? 30 : 60;
  return Math.max(0, Math.round(Number(questionCount) || 0) * perQ);
}

export function formatTotal(seconds: number): string {
  const s = Math.round(Number(seconds) || 0);
  if (s <= 0) return "Untimed";
  if (s < 60) return `${s} sec`;
  const m = Math.floor(s / 60);
  const rest = s % 60;
  return rest ? `${m} min ${rest} sec` : `${m} min`;
}

// ─── Skill Engine constants ────────────────────────────────────────────

/** Individual skill tests: 30 MCQs (10 foundational + 10 intermediate + 10 advanced). */
export const SKILL_TEST_QUESTION_COUNT = 30;
export const SKILL_TEST_FOUNDATIONAL_COUNT = 10;
export const SKILL_TEST_INTERMEDIATE_COUNT = 10;
export const SKILL_TEST_ADVANCED_COUNT = 10;

/** Final assessment: 50 MCQs. */
export const FINAL_ASSESSMENT_QUESTION_COUNT = 50;

/** Per-question pace in seconds (30s default). */
export const SKILL_TEST_PACE_SEC = 30;

/** Total time limits in seconds. */
export const SKILL_TEST_TIME_LIMIT_SEC = SKILL_TEST_QUESTION_COUNT * SKILL_TEST_PACE_SEC; // 900s = 15 min
export const FINAL_ASSESSMENT_TIME_LIMIT_SEC = FINAL_ASSESSMENT_QUESTION_COUNT * SKILL_TEST_PACE_SEC; // 1500s = 25 min

/** Mastery threshold (80%) - the 80%-Mastery-Loop cutoff for the 50-question
 *  final assessment and the per-skill "mastered" gap bucket. */
export const MASTERY_THRESHOLD = 80;

/** Minimum score (0-100) on an individual skill test that closes the Skill
 *  Engine's deterministic gap-band classification ("weak" < 80, "developing"
 *  < 75 …). It is a banding constant only - item completion is governed by
 *  SKILL_ENGINE_ITEM_MASTER_SCORE below. */
export const SKILL_TEST_PASS_THRESHOLD = 80;

/** Per-skill 100-score mastery loop (Skill Test Area): an individual skill
 *  test marks its roadmap item completes ONLY at this score. Below it the
 *  item stays pending, regenerates focus topics after every attempt, and the
 *  loop continues until the skill reaches exactly 100. */
export const SKILL_ENGINE_ITEM_MASTER_SCORE = 100;

/** Main Target Role Roadmap practice benchmark (50%): roadmap topics are
 *  progressed in dedicated practice tests at this score. Practice results
 *  are never official Skill Scores - those live exclusively in the Skill
 *  Test Area (Skill Engine). */
export const PRACTICE_PASS_SCORE = 50;

/** Roadmap practice tests: 10 untimed questions (4 foundational / 3
 *  intermediate / 3 advanced), drawn from the same persisted DB banks. */
export const PRACTICE_QUESTION_FOUNDATIONAL_COUNT = 4;
export const PRACTICE_QUESTION_INTERMEDIATE_COUNT = 3;
export const PRACTICE_QUESTION_ADVANCED_COUNT = 3;
export const PRACTICE_QUESTION_COUNT =
  PRACTICE_QUESTION_FOUNDATIONAL_COUNT +
  PRACTICE_QUESTION_INTERMEDIATE_COUNT +
  PRACTICE_QUESTION_ADVANCED_COUNT;

// ─── Concept-level evaluation thresholds (deterministic, evidence-gated) ──

/** A concept bucket with fewer answered questions than this is reported as
 *  "insufficient-evidence": no strong/weak conclusion is drawn from tiny
 *  samples (never mastery from one lucky answer). */
export const CONCEPT_MIN_EVIDENCE = 3;

/** Concept score >= this is "strong" (matches the 85+ proficiency band the
 *  per-skill level list already uses). */
export const CONCEPT_STRONG_SCORE = 85;

/** Concept score >= SKILL_TEST_PASS_THRESHOLD but below CONCEPT_STRONG_SCORE
 *  is "needs-practice"; anything lower is "weak". */
export const CONCEPT_NEEDS_PRACTICE_SCORE = SKILL_TEST_PASS_THRESHOLD;

/** Single time extension granted exactly once per session (seconds). */
export const SKILL_TEST_EXTENSION_SEC = 15 * 60; // +15 min for individual tests
export const FINAL_ASSESSMENT_EXTENSION_SEC = 25 * 60; // +25 min for final

const testConfig = {
  DIFFICULTY_QUESTION_COUNTS,
  PACE_OPTIONS,
  questionsForDifficulty,
  defaultPaceForDifficulty,
  paceLabel,
  totalSecondsFor,
  formatTotal,
  SKILL_TEST_QUESTION_COUNT,
  FINAL_ASSESSMENT_QUESTION_COUNT,
  SKILL_TEST_TIME_LIMIT_SEC,
  FINAL_ASSESSMENT_TIME_LIMIT_SEC,
  MASTERY_THRESHOLD,
  SKILL_ENGINE_ITEM_MASTER_SCORE,
  PRACTICE_PASS_SCORE,
  PRACTICE_QUESTION_COUNT,
};

export default testConfig;

/** Aptitude practice, testing, results and leaderboard types. */

import type { Nullable } from "./common";

export type AptitudeDifficulty = "easy" | "medium" | "hard" | "mixed" | "adaptive";

export type AptitudePracticeMode = "MIXED" | "INDIVIDUAL";

export interface AptitudeTopicTreeItem {
  id: number;
  name: string;
  subtopics: string[];
}

export interface AptitudeTopicTreeCategory {
  id: number;
  name: string;
  displayName: string;
  topics: AptitudeTopicTreeItem[];
}

/** Practice time budgets. 0 means untimed. */
export type AptitudeTimeMode = "s30" | "s60" | "untimed";

export type AptitudeView = "analytics" | "practice" | "topics" | "history" | "test" | "results";

export type AnalyticsTimeFilter = "all" | "7d" | "30d" | "3m";
export type AnalyticsCategoryFilter = "overall" | "quant" | "logical" | "verbal";

/** A question as served to the client during a test (no answer key). */
export interface AptitudeQuestionView {
  id: number;
  question: string;
  options: string[];
  topic: string;
  difficulty: string;
}

/** A practice category (quant / logical / verbal / …) as returned by the API. */
export interface AptitudeCategory {
  id: string;
  slug: string;
  name: string;
  description?: string;
  label?: string;
  icon?: string;
  topics?: string[];
  questionCount?: number;
  poolSize?: number;
  [key: string]: unknown;
}

/** The active test held in the aptitude store. */
export interface ActiveAptitudeTest {
  testId?: number;
  attemptId?: number;
  questions: AptitudeQuestionView[];
  /** Total wall-clock budget in seconds. 0 = untimed. */
  timeLimitSec: number;
  /** Budget this attempt was started with. */
  timeMode?: AptitudeTimeMode;
  [key: string]: unknown;
}

export interface AptitudeTestConfig {
  difficulty: AptitudeDifficulty;
  timeMode: AptitudeTimeMode;
  questionCount?: number;
  mode?: AptitudePracticeMode;
  category?: string | null;
  topic?: string | null;
  subtopics?: string[];
  /** Selected topic names for Individual Topic mode. */
  topics?: string[];
  /** Selected category for Individual Topic mode. */
  selectedCategory?: string | null;
}

/** Parameters for starting a practice test. */
export interface StartPracticePayload {
  difficulty: AptitudeDifficulty;
  timeMode: AptitudeTimeMode;
  questionCount?: number;
  mode?: AptitudePracticeMode;
  category?: string;
  topic?: string;
  subtopics?: string[];
  /** Selected topic names for Individual Topic mode. */
  topics?: string[];
  /** Selected category for Individual Topic mode. */
  selectedCategory?: string;
}

/** One aptitude category with its topics (for Individual mode topic listing). */
export interface AptitudePracticeCategory {
  id: string;
  name: string;
  topics: Array<{ id: number; name: string; subtopics: string[] }>;
}

/** Query filters accepted by GET /api/aptitude/tests/:slug. */
export interface AptitudeTestQuery {
  difficulty?: AptitudeDifficulty;
  limit?: number;
  topic?: string;
}

/** Score summary produced by submitting an attempt. */
export interface AptitudeResultSummary {
  score: number;
  correct: number;
  total: number;
  percentage: number;
  xpEarned?: number;
  streak?: number;
  [key: string]: unknown;
}

export interface AptitudeLeaderboardEntry {
  id?: number;
  name: string;
  username?: string;
  xp: number;
  avatar?: Nullable<string>;
}

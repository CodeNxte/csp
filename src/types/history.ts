/** Unified activity-history feed and the daily-challenge domain. */

import type { ISODateString, Nullable } from "./common";

// ─── History ─────────────────────────────────────────────────────────────────

export type HistoryCategory = "skill" | "aptitude" | "voice" | "interview" | "challenge" | "practice";

export type HistoryItemStatus = "completed" | "in_progress" | "abandoned";

/** One row in the unified activity-history feed. */
export interface HistoryItem {
  ref: string;
  category: HistoryCategory;
  title: string;
  status: HistoryItemStatus;
  lastActivityAt: ISODateString;
  score?: number | null;
  xpEarned?: number | null;
  [key: string]: unknown;
}

// ─── Daily challenge ─────────────────────────────────────────────────────────

export interface DailyChallenge {
  day: number;
  type: string;
  title: string;
  description: string;
  instructions?: string;
  taskText?: Nullable<string>;
  category?: Nullable<string>;
  difficulty: string;
  questionCount: number;
  xpReward: number;
}

export interface ChallengeAttempt {
  id: number;
  status: string;
  score: number;
  correct: number;
  total: number;
  completedAt: Nullable<ISODateString>;
}

export interface DailyChallengeStatus {
  day: number;
  currentDay: number;
  completedDays: number[];
  unlocked: boolean;
  locked: boolean;
  alreadyCompleted: boolean;
  challenge: DailyChallenge;
  attempt: Nullable<ChallengeAttempt>;
  nextDay: Nullable<number>;
}

/**
 * Vocabulary constants and types - client-safe (no database imports).
 *
 * Level-based learning: 10 activity items per level.
 * Each level has exactly ITEMS_PER_LEVEL items (or fewer for the last level
 * if the total catalog is not evenly divisible).
 */

export const VOCAB_LEVELS = 10;
/** Strictly 10 words per level (the level flow requires all 10 attempted). */
export const ITEMS_PER_LEVEL = 10;

export interface PlanWord {
  id: number;
  word: string;
  meaning: string | null;
  example: string | null;
  pronunciation: string | null;
  difficulty: string | null;
  category: string | null;
  tamilMeaning?: string | null;
}

export interface VocabularyItem {
  item: number;
  wordId: number;
  word: string;
  meaning: string | null;
  example: string | null;
  pronunciation: string | null;
  tamilMeaning?: string | null;
  difficulty: string | null;
  category: string | null;
  done: boolean;
}

export type LevelStatus = "completed" | "current" | "unlocked" | "locked";

export interface PhaseSummary {
  item: number;
  status: LevelStatus;
  accuracy: number | null;
  done: boolean;
}

export interface LevelSummary {
  level: number;
  total: number;
  done: number;
  status: LevelStatus;
  items: PhaseSummary[];
  overallScore: number | null;
}

/** Complete report for a vocabulary level. */
export interface VocabularyLevelReport {
  level: number;
  overallScore: number | null;
  itemReports: ItemReport[];
  completed: boolean;
}

/** Report for a single vocabulary item. */
export interface ItemReport {
  item: number;
  word: string;
  studiedAt: string;
}

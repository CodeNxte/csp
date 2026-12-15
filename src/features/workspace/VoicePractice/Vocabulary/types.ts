export type LevelStatus = "completed" | "current" | "unlocked" | "locked";

export interface LevelSummary {
  level: number;
  total: number;
  done: number;
  status: LevelStatus;
}

export interface VocabularyRoadmapData {
  levels?: LevelSummary[];
  completedLevels?: number;
  totalLevels?: number;
}

export interface PlanWord {
  id: number;
  word: string;
  meaning: string | null;
  example: string | null;
  pronunciation: string | null;
  tamilMeaning?: string | null;
  difficulty: string | null;
  category: string | null;
  done?: boolean;
}

export interface VocabularyLevelPayload {
  level: number;
  totalLevels: number;
  itemsPerLevel: number;
  status: string;
  doneCount: number;
  levelScore: number | null;
  nextLevel: number | null;
  currentLevel: number | null;
  words: PlanWord[];
  hasContent: boolean;
  message?: string;
}

// Backward-compatible aliases for existing imports
export type DayStatus = LevelStatus;
export type DaySummary = LevelSummary;
export interface VocabularyDayPayload extends VocabularyLevelPayload {
  phraseId?: number;
}
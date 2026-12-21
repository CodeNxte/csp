import "server-only";
import { prisma } from "@/server/db";
import {
  VOCAB_LEVELS,
  ITEMS_PER_LEVEL,
  type PlanWord,
  type VocabularyItem,
  type LevelStatus,
  type PhaseSummary,
  type LevelSummary,
  type ItemReport,
  type VocabularyLevelReport,
} from "@/lib/vocabulary-constants";

export {
  VOCAB_LEVELS,
  ITEMS_PER_LEVEL,
  type PlanWord,
  type VocabularyItem,
  type LevelStatus,
  type PhaseSummary,
  type LevelSummary,
  type ItemReport,
  type VocabularyLevelReport,
};

export async function loadPlanWords(): Promise<PlanWord[]> {
  return prisma.vocabularyWord.findMany({
    where: { status: "active" },
    orderBy: [{ id: "asc" }],
    select: {
      id: true,
      word: true,
      meaning: true,
      example: true,
      pronunciation: true,
      difficulty: true,
      category: true,
      tamilMeaning: true,
    },
  });
}

/** Total fixed levels. */
export function totalLevels(): number {
  return VOCAB_LEVELS;
}

/** Items per level (always 10, except possibly last level). */export function itemsPerLevelCount(): number {
  return ITEMS_PER_LEVEL;
}

/** Words assigned to a given 1-based level (10 per level). */export function levelWords(all: PlanWord[], level: number): PlanWord[] {
  if (level < 1 || level > VOCAB_LEVELS) return [];
  const start = (level - 1) * ITEMS_PER_LEVEL;
  return all.slice(start, start + ITEMS_PER_LEVEL);
}

/** 1-based level containing the word, or null when the word is not in the plan. */
export function levelOfWord(all: PlanWord[], wordText: string): number | null {
  const needle = wordText.trim().toLowerCase();
  const idx = all.findIndex((w) => w.word.toLowerCase() === needle);
  if (idx < 0) return null;
  const level = Math.floor(idx / ITEMS_PER_LEVEL) + 1;
  if (level > VOCAB_LEVELS) return null;
  return level;
}

/** Item position within a level (1-based). */
export function itemPositionInLevel(all: PlanWord[], wordText: string): number | null {
  const level = levelOfWord(all, wordText);
  if (level === null) return null;
  const levelWordList = levelWords(all, level);
  const needle = wordText.trim().toLowerCase();
  const idx = levelWordList.findIndex((w) => w.word.toLowerCase() === needle);
  if (idx < 0) return null;
  return idx + 1;
}

/** Lower-cased studied-word set for a user (case-drift tolerant). */
export async function loadStudiedSet(userId: number): Promise<Set<string>> {
  const rows = await prisma.vocabularyProgress.findMany({
    where: { userId },
    take: 5000,
    select: { word: true },
  });
  return new Set(rows.map((r) => r.word.toLowerCase()));
}

/** Count of studied words per level. */
export function countStudiedInLevel(words: PlanWord[], studied: Set<string>): number {
  let n = 0;
  for (const w of words) if (studied.has(w.word.toLowerCase())) n += 1;
  return n;
}

/** Whether a word has been studied by the user. */
export function isWordStudied(studied: Set<string>, word: string): boolean {
  return studied.has(word.toLowerCase());
}

/**
 * Build level summaries for the roadmap.
 * Sequential unlock: level 1 is always unlocked; level N requires level N-1 completed.
 */
export function buildRoadmap(all: PlanWord[], studied: Set<string>): {
  levels: LevelSummary[];
  currentLevel: number | null;
} {
  const levels: LevelSummary[] = [];
  let prevCompleted = true;
  let currentLevel: number | null = null;

  for (let level = 1; level <= VOCAB_LEVELS; level += 1) {
    const words = levelWords(all, level);
    const items: PhaseSummary[] = [];
    let prevItemCompleted = true;
    let levelCurrentItem = 1;

    for (let item = 1; item <= ITEMS_PER_LEVEL; item += 1) {
      const word = words[item - 1];
      if (!word) break;
      const done = isWordStudied(studied, word.word);
      const unlocked = prevItemCompleted || !words.length;

      let status: LevelStatus;
      if (done && unlocked) {
        status = "completed";
      } else if (done) {
        status = "locked";
      } else if (unlocked) {
        if (levelCurrentItem === 1) {
          status = "current";
          levelCurrentItem = item;
        } else {
          status = "unlocked";
        }
      } else {
        status = "locked";
      }

      items.push({ item, status, accuracy: null, done });
      prevItemCompleted = done;
    }

    const doneCount = countStudiedInLevel(words, studied);
    // 80% completion rule: >= 80% of items completed marks level completed and unlocks next level
    const minRequired = Math.ceil(words.length * 0.8);
    const isCompleted = words.length > 0 && doneCount >= minRequired;
    const unlocked = prevCompleted && words.length > 0;

    let status: LevelStatus;
    if (isCompleted && unlocked) status = "completed";
    else if (isCompleted) {
      status = "locked";
    } else if (unlocked) {
      if (currentLevel == null) {
        status = "current";
        currentLevel = level;
      } else {
        status = "unlocked";
      }
    } else {
      status = "locked";
    }

    const levelScore = words.length > 0 ? Math.round((doneCount / words.length) * 100) : null;

    levels.push({
      level,
      total: words.length,
      done: doneCount,
      status,
      items,
      overallScore: levelScore,
    });

    prevCompleted = isCompleted;
  }

  return { levels, currentLevel };
}

/** True when the level may be opened (completed levels stay revisitable; unlocked at >= 80% of prev level). */
export function isLevelUnlocked(all: PlanWord[], studied: Set<string>, level: number): boolean {
  if (level < 1 || level > VOCAB_LEVELS) return false;
  if (level === 1) return true;
  const prev = levelWords(all, level - 1);
  const minRequired = Math.ceil(prev.length * 0.8);
  return prev.length > 0 && countStudiedInLevel(prev, studied) >= minRequired;
}

/**
 * Load reserve unstudied words for dynamic skip replacement from the database pool.
 */
export async function loadReserveWords(
  _level: number,
  excludeWords: string[],
  userId?: number,
  limit = 15
): Promise<PlanWord[]> {
  const studied = userId ? await loadStudiedSet(userId) : new Set<string>();
  const excludeLower = new Set(excludeWords.map((w) => w.toLowerCase()));

  const rows = await prisma.vocabularyWord.findMany({
    where: {
      status: "active",
      word: {
        notIn: Array.from(excludeLower),
      },
    },
    take: 80,
    orderBy: { id: "asc" },
    select: {
      id: true,
      word: true,
      meaning: true,
      example: true,
      pronunciation: true,
      difficulty: true,
      category: true,
      tamilMeaning: true,
    },
  });

  return rows
    .filter((w) => !studied.has(w.word.toLowerCase()) && !excludeLower.has(w.word.toLowerCase()))
    .slice(0, limit);
}

/** Words per level (strictly 10). */
export function wordsPerLevel(_all: PlanWord[]): number {
  return ITEMS_PER_LEVEL;
}

/**
 * Load individual item states for a level.
 */
export function buildLevelItems(
  all: PlanWord[],
  studied: Set<string>,
  level: number,
  _userItemIdMap?: Map<number, { studiedAt: Date }>,
): VocabularyItem[] {
  const words = levelWords(all, level);
  return words.map((w, idx) => {
    const wordKey = w.word.toLowerCase();
    const done = studied.has(wordKey);

    return {
      item: idx + 1,
      wordId: w.id,
      word: w.word,
      meaning: w.meaning,
      example: w.example,
      pronunciation: w.pronunciation,
      tamilMeaning: w.tamilMeaning,
      difficulty: w.difficulty,
      category: w.category,
      done,
    };
  });
}

/**
 * Check if a level has valid content.
 */
export function hasLevelContent(all: PlanWord[], level: number): boolean {
  if (level < 1 || level > VOCAB_LEVELS) return false;
  const words = levelWords(all, level);
  return words.length > 0;
}

/**
 * Load completed items with their study times.
 */
export async function loadCompletedItems(userId: number, level: number): Promise<ItemReport[]> {
  const words = await loadPlanWords();
  const levelWordsList = levelWords(words, level);
  if (levelWordsList.length === 0) return [];

  const wordSet = levelWordsList.map((w) => w.word);
  const rows = await prisma.vocabularyProgress.findMany({
    where: { userId, word: { in: wordSet } },
    select: { word: true, studiedAt: true },
  });

  const completed: ItemReport[] = [];
  for (const row of rows) {
    const idx = levelWordsList.findIndex((w) => w.word === row.word);
    if (idx >= 0) {
      completed.push({
        item: idx + 1,
        word: row.word,
        studiedAt: row.studiedAt.toISOString(),
      });
    }
  }
  return completed;
}

import { prisma } from "@/lib/db";

const ITEMS_PER_LEVEL = 10;
const TOTAL_LEVELS = 10;

export interface PlanWord {
  id: number;
  word: string;
  meaning: string | null;
  example: string | null;
  pronunciation: string | null;
  tamilMeaning: string | null;
  difficulty: string | null;
  category: string | null;
}

export function totalLevels(): number {
  return TOTAL_LEVELS;
}

export function itemsPerLevelCount(): number {
  return ITEMS_PER_LEVEL;
}

export async function loadPlanWords(): Promise<PlanWord[]> {
  const rows = await prisma.vocabularyWord.findMany({
    where: { status: "active" },
    orderBy: { id: "asc" },
    take: TOTAL_LEVELS * ITEMS_PER_LEVEL,
  });
  return rows.map((r) => ({
    id: r.id,
    word: r.word,
    meaning: r.meaning ?? null,
    example: r.example ?? null,
    pronunciation: r.pronunciation ?? null,
    tamilMeaning: r.tamilMeaning ?? null,
    difficulty: r.difficulty ?? null,
    category: r.category ?? null,
  }));
}

export async function loadStudiedSet(userId: number): Promise<Set<string>> {
  const rows = await prisma.vocabularyProgress
    .findMany({ where: { userId }, select: { word: true } })
    .catch(() => []);
  return new Set(rows.map((r) => r.word.toLowerCase()));
}

export function levelWords(words: PlanWord[], level: number): PlanWord[] {
  const start = (level - 1) * ITEMS_PER_LEVEL;
  return words.slice(start, start + ITEMS_PER_LEVEL);
}

export function levelOfWord(words: PlanWord[], word: string): number {
  const idx = words.findIndex((w) => w.word.toLowerCase() === word.toLowerCase());
  if (idx === -1) return 1;
  return Math.floor(idx / ITEMS_PER_LEVEL) + 1;
}

export function isLevelUnlocked(words: PlanWord[], studied: Set<string>, level: number): boolean {
  if (level <= 1) return true;
  const prev = levelWords(words, level - 1);
  if (prev.length === 0) return true;
  const doneCount = prev.filter((w) => studied.has(w.word.toLowerCase())).length;
  return doneCount >= Math.ceil(prev.length * 0.8);
}

export function buildRoadmap(words: PlanWord[], studied: Set<string>) {
  const levels = [];
  let currentLevel = 1;

  for (let lvl = 1; lvl <= TOTAL_LEVELS; lvl++) {
    const list = levelWords(words, lvl);
    const done = list.filter((w) => studied.has(w.word.toLowerCase())).length;
    const minRequired = Math.ceil(list.length * 0.8);
    const completed = list.length > 0 && done >= minRequired;
    const unlocked = isLevelUnlocked(words, studied, lvl);
    const status = completed ? "completed" : unlocked ? "current" : "locked";
    if (status === "current") currentLevel = lvl;
    levels.push({
      level: lvl,
      title: `Level ${lvl}`,
      totalItems: list.length,
      completedCount: done,
      minRequired,
      percent: list.length ? Math.round((done / list.length) * 100) : 0,
      unlocked,
      completed,
      status,
    });
  }

  return { levels, currentLevel };
}

export async function loadReserveWords(
  _level: number,
  excludeWords: string[],
  userId: number,
  limit = 15,
): Promise<PlanWord[]> {
  const studied = await loadStudiedSet(userId);
  const excl = new Set(excludeWords.map((w) => w.toLowerCase()));
  const rows = await prisma.vocabularyWord.findMany({
    where: { status: "active" },
    orderBy: { id: "desc" },
    take: 80,
  });
  return rows
    .filter((r) => !excl.has(r.word.toLowerCase()) && !studied.has(r.word.toLowerCase()))
    .slice(0, limit)
    .map((r) => ({
      id: r.id,
      word: r.word,
      meaning: r.meaning ?? null,
      example: r.example ?? null,
      pronunciation: r.pronunciation ?? null,
      tamilMeaning: r.tamilMeaning ?? null,
      difficulty: r.difficulty ?? null,
      category: r.category ?? null,
    }));
}

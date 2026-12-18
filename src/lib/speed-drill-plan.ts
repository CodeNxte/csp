import { prisma } from "@/lib/db";

export const PASS_ACCURACY = 70;
const PHASES_PER_LEVEL = 5;
const TOTAL_LEVELS = 10;

export interface PlanPhrase {
  id: number;
  phrase: string;
  category: string | null;
  difficulty: string | null;
  tip: string | null;
}

export interface CompletedPhaseEntry {
  level: number;
  phase: number;
  accuracy: number;
}

export type CompletedPhasesMap = CompletedPhaseEntry[];

export function totalLevels(): number {
  return TOTAL_LEVELS;
}

export function phasesPerLevelCount(): number {
  return PHASES_PER_LEVEL;
}

export async function loadSpeedDrillPhrases(): Promise<PlanPhrase[]> {
  const rows = await prisma.speedDrill.findMany({
    where: { status: "active" },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    take: TOTAL_LEVELS * PHASES_PER_LEVEL,
  });
  return rows.map((r) => ({
    id: r.id,
    phrase: r.phrase,
    category: r.category ?? null,
    difficulty: r.difficulty ?? null,
    tip: r.tip ?? null,
  }));
}

export async function loadCompletedPhases(userId: number): Promise<CompletedPhasesMap> {
  const [sessions, activities] = await Promise.all([
    prisma.voiceSession
      .findMany({ where: { userId, type: "speed_drill" }, select: { details: true, analysis: true } })
      .catch(() => []),
    prisma.userActivity
      .findMany({ where: { userId, type: "speed_drill_phase_complete" }, select: { detail: true, score: true } })
      .catch(() => []),
  ]);

  const byKey = new Map<string, CompletedPhaseEntry>();
  for (const s of sessions) {
    const det = (s.details ?? {}) as Record<string, unknown>;
    const lvl = Number(det.level);
    const phase = Number(det.phase);
    const acc = Number(det.accuracy ?? (s.analysis as Record<string, unknown> | null)?.accuracy ?? 0);
    if (Number.isFinite(lvl) && Number.isFinite(phase)) {
      const k = `${lvl}:${phase}`;
      const prev = byKey.get(k);
      if (!prev || acc > prev.accuracy) {
        byKey.set(k, { level: lvl, phase, accuracy: acc });
      }
    }
  }

  for (const a of activities) {
    try {
      const det = JSON.parse(a.detail || "{}") as Record<string, unknown>;
      const lvl = Number(det.level);
      const phase = Number(det.phase);
      const acc = Number(det.accuracy ?? a.score ?? 0);
      if (Number.isFinite(lvl) && Number.isFinite(phase)) {
        const k = `${lvl}:${phase}`;
        const prev = byKey.get(k);
        if (!prev || acc > prev.accuracy) {
          byKey.set(k, { level: lvl, phase, accuracy: acc });
        }
      }
    } catch {
      /* ignore malformed detail JSON */
    }
  }
  return Array.from(byKey.values());
}

export function levelPhrases(phrases: PlanPhrase[], level: number): PlanPhrase[] {
  const start = (level - 1) * PHASES_PER_LEVEL;
  return phrases.slice(start, start + PHASES_PER_LEVEL);
}

export function phaseAccuracy(completed: CompletedPhasesMap, level: number, phase: number): number | null {
  const entry = completed.find((p) => p.level === level && p.phase === phase);
  return entry ? entry.accuracy : null;
}

export function isPhaseAlreadyCompleted(completed: CompletedPhasesMap, level: number, phase: number): boolean {
  const acc = phaseAccuracy(completed, level, phase);
  return acc !== null && acc >= PASS_ACCURACY;
}

export function isPhaseUnlocked(
  phrasesOrCompleted: PlanPhrase[] | CompletedPhasesMap,
  completedOrLevel: CompletedPhasesMap | number,
  levelOrPhase: number,
  maybePhase?: number,
): boolean {
  const completed = maybePhase !== undefined ? (completedOrLevel as CompletedPhasesMap) : (phrasesOrCompleted as CompletedPhasesMap);
  const level = maybePhase !== undefined ? levelOrPhase : (completedOrLevel as number);
  const phase = maybePhase !== undefined ? maybePhase : levelOrPhase;
  if (phase <= 1) return true;
  return isPhaseAlreadyCompleted(completed, level, phase - 1);
}

export function isLevelUnlocked(phrases: PlanPhrase[], completed: CompletedPhasesMap, level: number): boolean {
  if (level <= 1) return true;
  const prev = levelPhrases(phrases, level - 1);
  if (prev.length === 0) return true;
  let passed = 0;
  for (let i = 1; i <= prev.length; i++) {
    if (isPhaseAlreadyCompleted(completed, level - 1, i)) passed += 1;
  }
  return passed >= Math.ceil(prev.length * 0.8);
}

export function buildRoadmap(phrases: PlanPhrase[], completed: CompletedPhasesMap) {
  const levels = [];
  let currentLevel = 1;

  for (let lvl = 1; lvl <= TOTAL_LEVELS; lvl++) {
    const list = levelPhrases(phrases, lvl);
    let done = 0;
    for (let i = 1; i <= list.length; i++) {
      if (isPhaseAlreadyCompleted(completed, lvl, i)) done += 1;
    }
    const minRequired = Math.ceil(list.length * 0.8);
    const isComp = list.length > 0 && done >= minRequired;
    const unlocked = isLevelUnlocked(phrases, completed, lvl);
    const status = isComp ? "completed" : unlocked ? "current" : "locked";
    if (status === "current") currentLevel = lvl;
    levels.push({
      level: lvl,
      title: `Level ${lvl}`,
      totalPhases: list.length,
      completedCount: done,
      minRequired,
      percent: list.length ? Math.round((done / list.length) * 100) : 0,
      unlocked,
      completed: isComp,
      status,
    });
  }

  return { levels, currentLevel };
}

export function reservedPhrasesForLevel(
  phrases: PlanPhrase[],
  _completed: CompletedPhasesMap,
  level: number,
): { ids: number[]; texts: string[] } {
  const lvl = levelPhrases(phrases, level);
  return {
    ids: lvl.map((p) => p.id),
    texts: lvl.map((p) => p.phrase),
  };
}

export async function loadReservePhrases(
  _level: number,
  excludeIds: number[],
  limit = 15,
  excludeTexts: string[] = [],
): Promise<PlanPhrase[]> {
  const idSet = new Set(excludeIds);
  const textSet = new Set(excludeTexts.map((t) => t.toLowerCase()));
  const rows = await prisma.speedDrill.findMany({
    where: { status: "active" },
    orderBy: { id: "desc" },
    take: 80,
  });
  return rows
    .filter((r) => !idSet.has(r.id) && !textSet.has(r.phrase.toLowerCase()))
    .slice(0, limit)
    .map((r) => ({
      id: r.id,
      phrase: r.phrase,
      category: r.category ?? null,
      difficulty: r.difficulty ?? null,
      tip: r.tip ?? null,
    }));
}

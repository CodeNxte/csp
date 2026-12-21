import "server-only";
import { prisma } from "@/server/db";
import { SPEED_DRILL_LEVELS, PHASES_PER_LEVEL, PASS_ACCURACY } from "@/lib/speed-drill-constants";

export { SPEED_DRILL_LEVELS, PHASES_PER_LEVEL, PASS_ACCURACY };

/**
 * Speed Drill plan - server-side source of truth.
 * 
 * Consolidated feature: Speed Drill and Speed Drill Roadmap are the same
 * learning module. Each level contains exactly 5 phases.
 * Progress is tracked per user per phase via user_activity entries with
 * type "speed_drill_phase_complete" - no new tables, no migration.
 *
 * Completion criteria:
 *   - A phase is complete when the user achieves >= PASS_ACCURACY on that phrase.
 *   - A level is complete when all 5 phases are complete.
 *   - Level score = average of the 5 phase scores.
 *   - Phases must be completed sequentially: phase N requires phase N-1 complete.
 */

export interface SpeedDrillPhrase {
  id: number;
  phrase: string;
  category?: string | null;
  difficulty?: string | null;
  focusSounds?: string[];
  tip?: string | null;
  timeLimitSec?: number;
}

/** Phrases needed to fill every level at PHASES_PER_LEVEL. */
const PLAN_SIZE = SPEED_DRILL_LEVELS * PHASES_PER_LEVEL;

/** Case/space-insensitive key used to reject duplicate phrases. */
function phraseKey(text: string): string {
  return String(text ?? "").trim().toLowerCase().replace(/\s+/g, " ");
}

interface SpeedDrillRow {
  id: number;
  phrase: string;
  category: string | null;
  difficulty: string | null;
  focusSounds: string[];
  tip: string | null;
  timeLimitSec: number;
}

const SPEED_DRILL_SELECT = {
  id: true,
  phrase: true,
  category: true,
  difficulty: true,
  focusSounds: true,
  tip: true,
  timeLimitSec: true,
} as const;

function toSpeedDrillPhrase(r: SpeedDrillRow): SpeedDrillPhrase {
  return {
    id: r.id,
    phrase: r.phrase,
    category: r.category ?? null,
    difficulty: r.difficulty ?? null,
    focusSounds: r.focusSounds ?? [],
    tip: r.tip ?? null,
    timeLimitSec: r.timeLimitSec,
  };
}

/**
 * Keep the first row per phrase. Legacy re-seeds created duplicate rows
 * (the phrase column is not unique), and a level must never repeat a phrase.
 */
function dedupeRows(rows: SpeedDrillRow[], limit: number, excludedKeys?: Set<string>): SpeedDrillPhrase[] {
  const seen = new Set<string>();
  const out: SpeedDrillPhrase[] = [];
  for (const row of rows) {
    const key = phraseKey(row.phrase);
    if (!key || seen.has(key) || excludedKeys?.has(key)) continue;
    seen.add(key);
    out.push(toSpeedDrillPhrase(row));
    if (out.length >= limit) break;
  }
  return out;
}

export async function loadSpeedDrillPhrases(): Promise<SpeedDrillPhrase[]> {
  const rows = await prisma.speedDrill.findMany({
    where: { status: "active" },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    select: SPEED_DRILL_SELECT,
    // Buffer for legacy duplicate rows: we dedupe by phrase and keep exactly
    // the PLAN_SIZE distinct phrases that fill every level's 5 slots.
    take: PLAN_SIZE * 6,
  });
  return dedupeRows(rows as SpeedDrillRow[], PLAN_SIZE);
}

/** Total fixed levels (SPEED_DRILL_LEVELS, currently 10). */
export function totalLevels(): number {
  return SPEED_DRILL_LEVELS;
}

/** Phases per level (always 5). */
export function phasesPerLevelCount(): number {
  return PHASES_PER_LEVEL;
}

/** Phrases assigned to a given 1-based level (always exactly PHASES_PER_LEVEL). */
export function levelPhrases(all: SpeedDrillPhrase[], level: number): SpeedDrillPhrase[] {
  if (level < 1 || level > SPEED_DRILL_LEVELS) return [];
  const start = (level - 1) * PHASES_PER_LEVEL;
  return all.slice(start, start + PHASES_PER_LEVEL);
}

/** 1-based level containing the phrase, or null when not in the plan. */
export function levelOfPhrase(all: SpeedDrillPhrase[], phraseText: string): number | null {
  const needle = phraseText.trim().toLowerCase();
  const idx = all.findIndex((p) => p.phrase.toLowerCase() === needle);
  if (idx < 0 || idx >= SPEED_DRILL_LEVELS * PHASES_PER_LEVEL) return null;
  return Math.floor(idx / PHASES_PER_LEVEL) + 1;
}

/** Phase (1-based within level) containing the phrase, or null. */
export function phaseOfPhrase(all: SpeedDrillPhrase[], phraseText: string): number | null {
  const level = levelOfPhrase(all, phraseText);
  if (level === null) return null;
  const phrases = levelPhrases(all, level);
  const needle = phraseText.trim().toLowerCase();
  const idx = phrases.findIndex((p) => p.phrase.toLowerCase() === needle);
  if (idx < 0) return null;
  return idx + 1;
}

/** Completed phase records for a user, derived from user_activity records. */
export interface CompletedPhase {
  level: number;
  phase: number;
  accuracy: number;
  /** Actual phrase used (a skipped card may have been replaced by a reserve). */
  phraseId?: number | null;
  /** Phrase text, stored so duplicate reserve rows can be excluded by content. */
  phrase?: string | null;
}

/** Historical report for a completed phase. */
export interface PhaseReport {
  level: number;
  phase: number;
  accuracy: number;
  completedAt: string; // ISO timestamp string
}

/** Set of completed level numbers (all phases complete). */
export async function loadCompletedPhases(userId: number): Promise<CompletedPhase[]> {
  const rows = await prisma.userActivity.findMany({
    where: {
      userId,
      type: "speed_drill_phase_complete",
      module: "SpeedDrill",
      status: "success",
    },
    take: 500,
    select: { detail: true },
  });
  const set: CompletedPhase[] = [];
  for (const r of rows) {
    try {
      const detail = JSON.parse(r.detail) as { level?: number; phase?: number; accuracy?: number; phraseId?: number; phrase?: string };
      if (detail?.level != null && detail?.phase != null && detail?.accuracy != null) {
        set.push({
          level: detail.level,
          phase: detail.phase,
          accuracy: detail.accuracy,
          phraseId: detail.phraseId ?? null,
          phrase: detail.phrase ?? null,
        });
      }
    } catch {
      // Ignore rows whose detail is not valid JSON.
    }
  }
  return set;
}

/** Set of completed level numbers (all phases complete). */
export async function loadCompletedLevels(userId: number): Promise<Set<number>> {
  const phases = await loadCompletedPhases(userId);
  const byLevel = new Map<number, Set<number>>();
  for (const p of phases) {
    if (!byLevel.has(p.level)) byLevel.set(p.level, new Set());
    byLevel.get(p.level)!.add(p.phase);
  }
  const completed = new Set<number>();
  for (const [level, phaseSet] of byLevel) {
    // 80% completion rule: >= 80% of phases completed marks level completed
    if (phaseSet.size >= Math.ceil(PHASES_PER_LEVEL * 0.8)) completed.add(level);
  }
  return completed;
}

/** Check whether a specific phase has already been recorded as completed. */
export function isPhaseAlreadyCompleted(completedPhases: CompletedPhase[], level: number, phase: number): boolean {
  return completedPhases.some((p) => p.level === level && p.phase === phase);
}

/** Level status for roadmap display. */
export type LevelStatus = "completed" | "current" | "unlocked" | "locked";

/** Summary of a single phase within a level. */
export interface PhaseSummary {
  phase: number;
  status: LevelStatus;
  accuracy: number | null;
  done: boolean;
}

/** Summary of a level with all its phases. */
export interface LevelSummary {
  level: number;
  total: number;
  done: number;
  status: LevelStatus;
  phases: PhaseSummary[];
  overallScore: number | null;
}

/** Complete report for a level, including all phase reports. */
export interface LevelReport {
  level: number;
  overallScore: number | null;
  phaseReports: PhaseReport[];
  completed: boolean;
}

/** 1-based level containing the phrase, or null when the word is not in the plan. */
export function buildRoadmap(all: SpeedDrillPhrase[], completedPhases: CompletedPhase[]): {
  levels: LevelSummary[];
  currentLevel: number | null;
} {
  const levels: LevelSummary[] = [];
  let prevLevelCompleted = true;
  let currentLevel: number | null = null;

  for (let level = 1; level <= SPEED_DRILL_LEVELS; level += 1) {
    const phrases = levelPhrases(all, level);
    const phases: PhaseSummary[] = [];
    let prevPhaseCompleted = true;
    let levelCurrentPhase = 1;

    for (let phase = 1; phase <= PHASES_PER_LEVEL; phase += 1) {
      // Check if this phase was already completed
      const existingPhase = completedPhases.find((p) => p.level === level && p.phase === phase);
      const acc = existingPhase ? existingPhase.accuracy : null;
      const done = existingPhase != null;

      // Phase unlocking: phase 1 always unlocked; phase N requires phase N-1 complete
      const unlocked = prevPhaseCompleted || existingPhase != null; // existing means it was already completed from before

      let status: LevelStatus;
      if (done && unlocked) {
        status = "completed";
      } else if (done) {
        // Phase passed but prerequisites not met - should not happen with sequential logic, but handle gracefully
        status = "locked";
      } else if (unlocked) {
        if (levelCurrentPhase === 1) {
          status = "current";
          levelCurrentPhase = phase;
        } else status = "unlocked";
      } else status = "locked";

      phases.push({ phase, status, accuracy: acc, done });
      prevPhaseCompleted = done;
    }

    // Count actually done phases from completed records
    const doneCount = phases.filter((p) => p.done).length;
    // 80% completion rule: >= 80% phases completed marks level completed and unlocks next level
    const minRequired = Math.ceil(PHASES_PER_LEVEL * 0.8);
    const completed = doneCount >= minRequired;
    const unlocked = prevLevelCompleted;

    let status: LevelStatus;
    if (completed && unlocked) status = "completed";
    else if (completed) {
      status = "locked";
    } else if (unlocked) {
      if (currentLevel == null) {
        status = "current";
        currentLevel = level;
      } else status = "unlocked";
    } else status = "locked";

    // Overall level score = average of all phase accuracies that have been recorded
    const phaseScores = phases.filter((p) => p.accuracy != null).map((p) => p.accuracy!);
    const overallScore = phaseScores.length > 0
      ? Math.round(phaseScores.reduce((a, b) => a + b, 0) / phaseScores.length)
      : null;

    levels.push({
      level,
      total: phrases.length,
      done: doneCount,
      status,
      phases,
      overallScore,
    });

    prevLevelCompleted = completed;
  }

  return { levels, currentLevel };
}

/** True when the level may be opened (completed levels stay revisitable; unlocked at >= 80% of prev level). */
export function isLevelUnlocked(all: SpeedDrillPhrase[], completedPhases: CompletedPhase[], level: number): boolean {
  if (level < 1 || level > SPEED_DRILL_LEVELS) return false;
  if (level === 1) return true;
  const prev = levelPhrases(all, level - 1);
  const prevDone = countPhasesDone(prev, completedPhases, level - 1);
  const minRequired = Math.ceil(PHASES_PER_LEVEL * 0.8);
  return prev.length > 0 && prevDone >= minRequired;
}

/**
 * Phrase IDs and phrase keys that must never be handed out as a skip
 * replacement for a level: every phrase assigned to any level (so levels never
 * duplicate each other) plus any reserve phrase already passed in this level
 * (so a refresh cannot serve the same replacement twice). Phrase text is
 * included because legacy re-seeds created duplicate rows for the same phrase.
 */
export interface ReservedPhrases {
  ids: number[];
  texts: string[];
}

export function reservedPhrasesForLevel(
  all: SpeedDrillPhrase[],
  completedPhases: CompletedPhase[],
  level: number,
): ReservedPhrases {
  const ids = new Set(all.map((p) => p.id));
  const texts = new Set(all.map((p) => phraseKey(p.phrase)));
  for (const p of completedPhases) {
    if (p.level !== level) continue;
    if (p.phraseId != null) ids.add(p.phraseId);
    if (p.phrase) texts.add(phraseKey(p.phrase));
  }
  return { ids: [...ids], texts: [...texts] };
}

/**
 * Load distinct reserve sentences for dynamic skip replacement from the
 * database pool. Never returns a phrase assigned to a level or one already
 * used as a replacement in this level.
 */
export async function loadReservePhrases(
  _level: number,
  excludePhraseIds: number[],
  limit = 15,
  excludePhraseTexts: string[] = [],
): Promise<SpeedDrillPhrase[]> {
  const excludedKeys = new Set(excludePhraseTexts.map(phraseKey));
  const rows = await prisma.speedDrill.findMany({
    where: {
      status: "active",
      id: {
        notIn: excludePhraseIds,
      },
    },
    // Buffer above the requested limit so duplicate rows cannot starve the
    // pool; dedupeRows keeps the first occurrence of every phrase.
    take: Math.max(240, limit * 12),
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    select: SPEED_DRILL_SELECT,
  });

  return dedupeRows(rows as SpeedDrillRow[], limit, excludedKeys);
}

/** True when the phase may be practiced. */
export function isPhaseUnlocked(
  all: SpeedDrillPhrase[],
  completedPhases: CompletedPhase[],
  level: number,
  phase: number,
): boolean {
  if (level < 1 || level > SPEED_DRILL_LEVELS) return false;
  if (phase < 1 || phase > PHASES_PER_LEVEL) return false;
  if (!isLevelUnlocked(all, completedPhases, level)) return false;
  if (phase === 1) return true;
  const prevAcc = phaseAccuracy(completedPhases, level, phase - 1);
  return prevAcc != null && prevAcc >= PASS_ACCURACY;
}

/** Count how many phases are done for a given level. */
function countPhasesDone(_phrases: SpeedDrillPhrase[], completedPhases: CompletedPhase[], level: number): number {
  const phaseSet = new Set(completedPhases.filter((p) => p.level === level).map((p) => p.phase));
  return phaseSet.size;
}

/** Phase accuracy from completed phases records. */
export function phaseAccuracy(completedPhases: CompletedPhase[], level: number, phase: number): number | null {
  const found = completedPhases.find((p) => p.level === level && p.phase === phase);
  return found ? found.accuracy : null;
}

/** Get phase report (historical record) for a completed phase. */
export async function loadPhaseReport(userId: number, level: number, phase: number): Promise<PhaseReport | null> {
  const completed = await loadCompletedPhases(userId);
  const found = completed.find((p) => p.level === level && p.phase === phase);
  if (!found) return null;

  // Get the activity record for the timestamp
  const rows = await prisma.userActivity.findMany({
    where: {
      userId,
      type: "speed_drill_phase_complete",
      module: "SpeedDrill",
      status: "success",
    },
    take: 500,
    select: { detail: true, created_at: true },
  });

  const matching = rows.find((r) => {
    try {
      const detail = JSON.parse(r.detail) as { level?: number; phase?: number; accuracy?: number };
      return detail?.level === level && detail?.phase === phase;
    } catch {
      return false;
    }
  });

  if (!matching) return null;

  const detail = JSON.parse(matching.detail) as { level?: number; phase?: number; accuracy?: number };
  if (detail.level == null || detail.phase == null || detail.accuracy == null) return null;
  return {
    level: detail.level,
    phase: detail.phase,
    accuracy: detail.accuracy,
    completedAt: (matching.created_at || new Date()).toISOString(),
  };
}

/** Get all phase reports for a level. */
export async function loadLevelReports(userId: number, level: number): Promise<PhaseReport[]> {
  const completed = await loadCompletedPhases(userId);
  const levelPhases = completed.filter((p) => p.level === level);
  const rows = await prisma.userActivity.findMany({
    where: {
      userId,
      type: "speed_drill_phase_complete",
      module: "SpeedDrill",
      status: "success",
    },
    take: 500,
    select: { detail: true, created_at: true },
  });

  const reports: PhaseReport[] = [];
  for (const p of levelPhases) {
    const matching = rows.find((r) => {
      try {
        const detail = JSON.parse(r.detail) as { level?: number; phase?: number; accuracy?: number };
        return detail?.level === level && detail?.phase === p.phase;
      } catch {
        return false;
      }
    });

    if (matching) {
      const detail = JSON.parse(matching.detail) as { level?: number; phase?: number; accuracy?: number };
      if (detail.level != null && detail.phase != null && detail.accuracy != null) {
        reports.push({
          level: detail.level,
          phase: detail.phase,
          accuracy: detail.accuracy,
          completedAt: (matching.created_at || new Date()).toISOString(),
        });
      }
    }
  }
  return reports;
}

/** Phrases per level (fixed by the level plan, never derived from pool size). */
export function phrasesPerLevel(_all: SpeedDrillPhrase[]): number {
  return PHASES_PER_LEVEL;
}
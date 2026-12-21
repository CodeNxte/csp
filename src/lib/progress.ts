import "server-only";
import { prisma } from "@/server/db";
import { unlockedBadgeIds } from "./badges";
import { CONSISTENCY_BASELINE } from "./consistency";
import { XP_LEVELS, levelFor } from "./game";

/**
 * Centralized XP / Level / Streak / Consistency service.
 *
 * Single source for the progress snapshot consumed by every XP/level/streak
 * surface (sidebar, topbar, dashboard, profile, analytics, career score).
 * The wire shape is preserved exactly from the original service so existing UI
 * components keep working:
 *   { xp, level, levelColor, nextLevel, levelProgress: {current,next,intoLevel,needed,percent},
 *     streak, longestStreak, consistencyRate, badges, totalXp }
 */

export interface LevelProgress {
  current: number;
  next: number | null;
  intoLevel: number;
  needed: number;
  percent: number;
}

export interface NextLevel {
  level: string;
  minXp: number;
  xpNeeded: number;
}

export interface ProgressState {
  xp: number;
  level: string;
  levelColor: string;
  nextLevel: NextLevel | null;
  levelProgress: LevelProgress;
  streak: number;
  longestStreak: number;
  /** Deterministic consistency % from src/lib/consistency.ts (baseline 100). */
  consistencyRate: number;
  /** Maximum consistency % the user has ever reached (engine-tracked). */
  highestConsistencyRate: number;
  /** Consecutive active days (the consistency engine's streak counter). */
  consecutiveActiveDays: number;
  badges: string[];
  totalXp: number;
  dailyWorkingTime: number;
  dailyCompleted: boolean;
  lastActiveDate: Date | null;
}

/** XP amounts are server-side only - the client can never submit a value. */
export const XP_RULES: Record<string, { xp?: number; formula?: string }> = {
  general: { xp: 10 },
  login: { xp: 5 },
  aptitude_test: { formula: "correctCount * 10" },
  skill_test: { formula: "correctCount * 10" },
  voice_practice: { formula: "min(100, round(overall * 0.5))" },
  voice: { formula: "min(100, round(overall * 0.5))" },
  speaking: { formula: "min(100, round(overall * 0.5))" },
  speaking_mock: { xp: 50 },
  scenario_conversation: { xp: 50 },
  live_speaking: { formula: "duration >= 300 ? 100 : 50" },
  vocabulary: { xp: 50 },
  vocabulary_practice: { xp: 50 },
  speed_drill: { xp: 50 },
  speed_drill_phase: { xp: 50 },
  speed_drill_level: { xp: 50 },
  daily_challenge: { formula: "min(xpReward, round(score * 0.5))" },
  mock_interview: { xp: 500 },
  resume_interview: { xp: 500 },
  interview_studio: { xp: 500 },
  interview: { xp: 500 },
  skill_final_test: { xp: 500 },
  resume_build: { xp: 100 },
  roadmap_milestone: { xp: 50 },
  referral: { xp: 200 },
  profile_complete: { xp: 50 },
  account_created: { xp: 10 },
  skills_update: { xp: 25 },
};

/**
 * Activity types that count as MEANINGFUL daily activity for consistency.
 * Login alone never touches the streak.
 */
const NON_MEANINGFUL_TYPES = new Set(["login"]);

export function isMeaningfulActivity(type: string | null | undefined): boolean {
  return Boolean(type) && !NON_MEANINGFUL_TYPES.has(type as string);
}

type Level = (typeof XP_LEVELS)[number] & {
  levelNumber: number;
  progressPct: number;
};

export function getLevelFromXp(rawXp: number | bigint | null | undefined): Level {
  // users.xp is BIGINT (Prisma BigInt) - coerce before comparing to thresholds.
  const xp = Math.max(0, Number(rawXp ?? 0));
  let current = XP_LEVELS[0];
  for (const lvl of XP_LEVELS) {
    if (xp >= lvl.minXp) current = lvl;
    else break;
  }
  const lp = levelFor(xp);
  return {
    ...current,
    levelNumber: lp.level,
    progressPct: lp.percent,
  };
}

export function computeProgressState(
  xpInput: number | bigint | null | undefined,
  streakInput?: number | null,
  badges: string[] = [],
  userId = 0,
) {
  const info = getLevelFromXp(xpInput);
  const lp = levelFor(Number(xpInput ?? 0));
  return {
    userId,
    xp: lp.xp,
    levelNumber: info.levelNumber,
    level: info.level,
    streak: Math.max(0, Number(streakInput ?? 0)),
    badges,
    levelProgress: {
      level: lp.level,
      xp: lp.xp,
      intoLevel: lp.intoLevel,
      needed: lp.needed,
      percent: lp.percent,
      nextLevelXp: lp.nextLevelXp,
    },
  };
}

export function getNextLevel(rawXp: number | bigint | null | undefined): NextLevel | null {
  const xp = Number(rawXp ?? 0);
  for (const lvl of XP_LEVELS) {
    if (xp < lvl.minXp) {
      return { level: lvl.level, minXp: lvl.minXp, xpNeeded: lvl.minXp - xp };
    }
  }
  return null; // max level
}

/**
 * Calendar-day key in Asia/Kolkata lives in the dependency-free leaf module
 * `./day-key`; re-exported so all progress consumers keep one import hub.
 */
export { istDayKey } from "./day-key";

/** Prisma schema-drift detection (column not yet migrated in production). */
function isMissingColumnError(err: unknown): boolean {
  if (!err) return false;
  const e = err as { code?: string; message?: string };
  if (e.code === "P2022" || e.code === "P2010") return true;
  return /unknown argument|unknown field|does not exist|no such column|unknown column|idempotencyKey|lastStreakAt/i.test(
    e.message || "",
  );
}

async function fetchUserRow(userId: number) {
  try {
    return await prisma.user.findUnique({
      where: { id: userId },
      select: { xp: true, streak: true, lastStreakAt: true },
    });
  } catch (err) {
    if (!isMissingColumnError(err)) throw err;
    // Degrade to the core columns instead of 500ing on a partial read.
    return await prisma.user.findUnique({
      where: { id: userId },
      select: { xp: true, streak: true },
    });
  }
}

async function fetchPerfRow(userId: number) {
  try {
    return await prisma.userPerformance.findUnique({
      where: { userId },
      select: {
        dailyWorkingTime: true,
        dailyCompleted: true,
        lastActiveDate: true,
        bestStreak: true,
        consistencyScore: true,
        highestConsistencyRate: true,
        consecutiveActiveDays: true,
      },
    });
  } catch {
    return null;
  }
}

/**
 * Daily Consistency Rate is engine-owned (src/lib/consistency.ts) - the
 * activity-window scan that used to live here was the old approximation and is
 * gone; `user_performances` is the single persisted source, written only by
 * the award chokepoints.
 */

/** Full progress snapshot for one user. Queries run in parallel for lowest latency. */
export async function getProgressState(userId: number): Promise<ProgressState | null> {
  const [user, perf, badges] = await Promise.all([
    fetchUserRow(userId),
    fetchPerfRow(userId),
    unlockedBadgeIds(prisma, userId).catch(() => [] as string[]),
  ]);

  if (!user) return null;

  const xp = Number(user.xp ?? 0);
  const level = getLevelFromXp(xp);
  const next = getNextLevel(xp);
  const range = next ? next.minXp - level.minXp : 1;

  const levelProgress: LevelProgress = {
    current: level.minXp,
    next: next ? next.minXp : null,
    intoLevel: Math.max(0, xp - level.minXp),
    needed: next ? next.minXp - xp : 0,
    percent: next ? Math.min(100, Math.round(((xp - level.minXp) / range) * 100)) : 100,
  };

  const longestStreak = Math.max(user.streak ?? 0, perf?.bestStreak ?? 0);

  return {
    xp,
    level: level.level,
    levelColor: level.color,
    nextLevel: next ? { level: next.level, minXp: next.minXp, xpNeeded: next.xpNeeded } : null,
    levelProgress,
    streak: user.streak || 0,
    longestStreak,
    // Engine-owned deterministic consistency (missing row = never stamped = baseline).
    consistencyRate: perf?.consistencyScore ?? CONSISTENCY_BASELINE,
    highestConsistencyRate: perf?.highestConsistencyRate ?? CONSISTENCY_BASELINE,
    consecutiveActiveDays: perf?.consecutiveActiveDays ?? 0,
    badges,
    totalXp: xp,
    dailyWorkingTime: Number(perf?.dailyWorkingTime ?? 0),
    dailyCompleted: perf?.dailyCompleted ?? false,
    lastActiveDate: perf?.lastActiveDate ?? null,
  };
}

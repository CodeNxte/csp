import { istDayKey } from "./day-key";

/**
 * CareerSphereAI - Deterministic Consistency Engine.
 *
 * The single definition of "Consistency %" for the platform. Pure rule core
 * (`evolveConsistency`) plus the transactional persistence helper the award
 * chokepoints call. This module (and only this module, through its tx helper)
 * writes `user_performances.consistency_score`, `consecutive_active_days`,
 * `highest_consistency_rate`, `last_active_date` and `best_streak`.
 *
 * No `server-only` guard here (same testability convention as
 * `src/lib/career-score.ts`): the module is pure logic with zero server
 * globals, so `tests/consistency.test.ts` can exercise the exact rules.
 *
 * Exact mathematical rules:
 *   1. Baseline       - every user starts at 100 (clamped to [0, 100]).
 *   2. Daily decay    - C' = max(0, C - missedDays * 5), where missedDays is the
 *                       count of whole calendar days between the user's last
 *                       active day and the current day (1 missed day → 95%,
 *                       10 → 50%, 20 → 0%). A missed day resets the
 *                       consecutive-active-day counter to 1 (today counts).
 *   3. Weekly recovery- every completed 7-day consecutive streak
 *                       (consecutiveActiveDays > 0 && % 7 === 0) recovers
 *                       C' = min(100, C + 1).
 *
 * Day arithmetic uses the Asia/Kolkata calendar-day keys from
 * `istDayKey` (the same boundary already used by the streak guard, provided by
 * the leaf `src/lib/day-key.ts` module), so the engine, streaks and dashboards
 * agree on what "today" is for Indian users.
 */

/** Every user's coverage begins at the full 100%. */
export const CONSISTENCY_BASELINE = 100;
/** Points lost per missed calendar day. */
export const CONSISTENCY_MISSED_DAY_PENALTY = 5;
/** Points recovered per completed 7-consecutive-day streak. */
export const CONSISTENCY_WEEKLY_RECOVERY_BONUS = 1;
/** A "week" of consecutive active days that triggers the recovery bonus. */
export const CONSISTENCY_WEEK_LENGTH = 7;

export function clampConsistency(value: number): number {
  return Math.max(0, Math.min(CONSISTENCY_BASELINE, Math.round(value)));
}

export interface ConsistencyEvolutionInput {
  /** Consistency before this activity (0–100). */
  oldConsistency: number;
  /** Consecutive active days before this activity. */
  consecutiveActiveDays: number;
  /** IST day key (`YYYY-MM-DD`) of the last activity, or null when never active. */
  lastActiveDayKey: string | null;
  /** IST day key of the incoming activity. */
  todayDayKey: string;
}

export interface ConsistencyEvolution {
  /** Consistency after applying the rules. */
  consistency: number;
  /** Consecutive active days after this activity. */
  consecutiveActiveDays: number;
  /** Whole calendar days missed between the two activity days (0 when none). */
  missedDays: number;
  /** Whole points lost to decay (missedDays × penalty). */
  decay: number;
  /** True when this activity completed a 7-day streak and earned the bonus. */
  weeklyBonus: boolean;
  /**
   * False when the incoming activity lands on the same calendar day as the
   * last one - the engine is day-granular, so same-day activity never
   * re-decays, never re-increments the streak and never re-awards the bonus.
   */
  advanced: boolean;
}

/** Whole days between two IST day keys (b - a), independent of DST/timezones. */
function dayKeyDiff(a: string, b: string): number {
  const [ay, am, ad] = a.split("-").map(Number);
  const [by, bm, bd] = b.split("-").map(Number);
  if (!ay || !am || !ad || !by || !bm || !bd) return 0;
  const utcA = Date.UTC(ay, am - 1, ad);
  const utcB = Date.UTC(by, bm - 1, bd);
  return Math.round((utcB - utcA) / 86_400_000);
}

/**
 * Pure rule application - no I/O, fully deterministic, unit-testable.
 * The baseline defaults cover every entry point: null lastActiveDayKey means
 * the user has never been stamped (day one, no decay), and the clamp keeps
 * every returned value inside [0, 100].
 */
export function evolveConsistency(input: ConsistencyEvolutionInput): ConsistencyEvolution {
  const oldConsistency = clampConsistency(input.oldConsistency);
  const { consecutiveActiveDays, lastActiveDayKey, todayDayKey } = input;

  // Same calendar day: nothing evolves.
  if (lastActiveDayKey && lastActiveDayKey === todayDayKey) {
    return {
      consistency: oldConsistency,
      consecutiveActiveDays,
      missedDays: 0,
      decay: 0,
      weeklyBonus: false,
      advanced: false,
    };
  }

  const diff = lastActiveDayKey ? Math.max(0, dayKeyDiff(lastActiveDayKey, todayDayKey)) : 0;
  const missedDays = lastActiveDayKey ? Math.max(0, diff - 1) : 0;
  const decay = missedDays * CONSISTENCY_MISSED_DAY_PENALTY;

  // After a missed gap the consecutive counter restarts at today (day 1); a
  // first-ever activity also starts the counter at 1.
  const nextConsecutiveActiveDays = missedDays > 0 ? 1 : consecutiveActiveDays + 1;
  const afterDecay = Math.max(0, oldConsistency - decay);

  // Weekly recovery: every completed 7-day run claws back one point, capped
  // at the baseline.
  const weeklyBonus = nextConsecutiveActiveDays > 0 && nextConsecutiveActiveDays % CONSISTENCY_WEEK_LENGTH === 0;
  const consistency = weeklyBonus
    ? Math.min(CONSISTENCY_BASELINE, afterDecay + CONSISTENCY_WEEKLY_RECOVERY_BONUS)
    : afterDecay;

  return {
    consistency,
    consecutiveActiveDays: nextConsecutiveActiveDays,
    missedDays,
    decay,
    weeklyBonus,
    advanced: true,
  };
}

/**
 * Minimal structural transaction type - mirrors the awards module's Tx so
 * both a `PrismaClient` and a `$transaction` client satisfy it without
 * importing the generated types twice.
 */
export interface ConsistencyStatsTx {
  userPerformance: {
    findUnique: (args: {
      where: { userId: number };
      select: {
        consistencyScore: true;
        consecutiveActiveDays: true;
        highestConsistencyRate: true;
        bestStreak: true;
        lastActiveDate: true;
      };
    }) => Promise<{
      consistencyScore: number;
      consecutiveActiveDays: number;
      highestConsistencyRate: number;
      bestStreak: number;
      lastActiveDate: Date;
    } | null>;
    create: (args: {
      data: {
        userId: number;
        consecutiveActiveDays: number;
        bestStreak: number;
        lastActiveDate?: Date;
      };
    }) => Promise<unknown>;
    update: (args: {
      where: { userId: number };
      data: {
        consistencyScore: number;
        consecutiveActiveDays: number;
        highestConsistencyRate: number;
        bestStreak: number;
        lastActiveDate?: Date;
      };
    }) => Promise<unknown>;
  };
}

export interface DailyActivityResult {
  oldConsistency: number;
  newConsistency: number;
  consecutiveActiveDays: number;
  highestConsistencyRate: number;
  /** False when the activity did not cross into a new calendar day. */
  advanced: boolean;
}

/**
 * Evolve and persist one user's consistency inside the caller's transaction.
 *
 * Reads the performance row, applies `evolveConsistency`, and writes the
 * engine-owned columns back. The` best_streak` aggregate is maintained here -
 * it is the same "consecutive active days" fact - so callers no longer need a
 * separate bestStreak block.
 *
 * A first-ever stamp creates the performance row at the baseline.
 * Same-day activity is a no-op (nothing is written, `advanced: false`).
 */
export async function applyDailyActivityInTx(
  tx: ConsistencyStatsTx,
  userId: number,
  now: Date = new Date(),
): Promise<DailyActivityResult> {
  const todayDayKey = istDayKey(now);
  const perf = await tx.userPerformance.findUnique({
    where: { userId },
    select: {
      consistencyScore: true,
      consecutiveActiveDays: true,
      highestConsistencyRate: true,
      bestStreak: true,
      lastActiveDate: true,
    },
  });

  if (!perf) {
    await tx.userPerformance.create({
      data: {
        userId,
        consecutiveActiveDays: 1,
        bestStreak: 1,
        lastActiveDate: now,
      },
    });
    return {
      oldConsistency: CONSISTENCY_BASELINE,
      newConsistency: CONSISTENCY_BASELINE,
      consecutiveActiveDays: 1,
      highestConsistencyRate: CONSISTENCY_BASELINE,
      advanced: true,
    };
  }

  const evolution = evolveConsistency({
    oldConsistency: perf.consistencyScore,
    consecutiveActiveDays: perf.consecutiveActiveDays,
    lastActiveDayKey: perf.lastActiveDate ? istDayKey(perf.lastActiveDate) : null,
    todayDayKey,
  });

  if (!evolution.advanced) {
    return {
      oldConsistency: perf.consistencyScore,
      newConsistency: perf.consistencyScore,
      consecutiveActiveDays: perf.consecutiveActiveDays,
      highestConsistencyRate: perf.highestConsistencyRate,
      advanced: false,
    };
  }

  const highestConsistencyRate = Math.max(
    perf.highestConsistencyRate ?? CONSISTENCY_BASELINE,
    evolution.consistency,
  );

  await tx.userPerformance.update({
    where: { userId },
    data: {
      consistencyScore: evolution.consistency,
      consecutiveActiveDays: evolution.consecutiveActiveDays,
      highestConsistencyRate,
      bestStreak: Math.max(perf.bestStreak ?? 0, evolution.consecutiveActiveDays),
      lastActiveDate: now,
    },
  });

  return {
    oldConsistency: perf.consistencyScore,
    newConsistency: evolution.consistency,
    consecutiveActiveDays: evolution.consecutiveActiveDays,
    highestConsistencyRate,
    advanced: true,
  };
}

import { prisma } from "@/server/db";
import {
  XP_RULES,
  getLevelFromXp,
  getNextLevel,
  istDayKey,
  type ProgressState,
} from "@/lib/progress";
import {
  applyDailyActivityInTx,
  CONSISTENCY_BASELINE,
  type ConsistencyStatsTx,
} from "@/lib/consistency";
import { logApplicationError } from "@/lib/error-log";
import { unlockedBadgeIds, type BadgeUnlockDelegate } from "@/lib/badges";

type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

/**
 * Thrown when an idempotently-keyed XP award collided with an existing row.
 * Used as a control-flow signal inside `awardKeyedXpInTx`: the transaction
 * is dead at that point (Postgres aborts on unique violation), so we cannot
 * read `progress` from it. `awardKeyedXp` catches this sentinel and fetches
 * progress from a fresh read transaction.
 */
export class DuplicateXpAward extends Error {
  constructor(public userId: number) {
    super(`Duplicate xp_event for user ${userId}`);
    this.name = "DuplicateXpAward";
  }
}

/**
 * Central XP award plumbing.
 *
 * Extracted from POST /api/gamify/xp so completion endpoints (vocabulary
 * days, challenges, …) award through the same transaction instead of
 * duplicating scoring logic. Amounts stay server-side; callers pass the event
 * type plus an idempotency key.
 *
 * Storage contract (single source per fact):
 *   - `xp_events` is the append-only ledger and the source of truth.
 *   - `users.xp` is the cached balance.
 *   - `user_performances.total_xp` was removed as a mirror that drifted.
 * Badges live only in `badge_unlocks` (the `users.badges` array is gone).
 */
export async function progressSnapshot(tx: Tx, userId: number): Promise<ProgressState> {
  const [u, perf] = await Promise.all([
    tx.user.findUnique({
      where: { id: userId },
      select: { xp: true, streak: true },
    }),
    tx.userPerformance.findUnique({
      where: { userId },
      select: { consistencyScore: true, highestConsistencyRate: true, consecutiveActiveDays: true },
    }),
  ]);
  const xp = Number(u?.xp ?? 0);
  const level = getLevelFromXp(xp);
  const next = getNextLevel(xp);
  const range = next ? next.minXp - level.minXp : 1;
  return {
    xp,
    level: level.level,
    levelColor: level.color,
    nextLevel: next ? { level: next.level, minXp: next.minXp, xpNeeded: next.xpNeeded } : null,
    levelProgress: {
      current: level.minXp,
      next: next ? next.minXp : null,
      intoLevel: Math.max(0, xp - level.minXp),
      needed: next ? next.minXp - xp : 0,
      percent: next ? Math.min(100, Math.round(((xp - level.minXp) / range) * 100)) : 100,
    },
    streak: u?.streak ?? 0,
    longestStreak: u?.streak ?? 0,
    // Engine-owned consistency (100% baseline until the user misses days).
    consistencyRate: perf?.consistencyScore ?? CONSISTENCY_BASELINE,
    highestConsistencyRate: perf?.highestConsistencyRate ?? CONSISTENCY_BASELINE,
    consecutiveActiveDays: perf?.consecutiveActiveDays ?? 0,
    badges: await unlockedBadgeIds(tx as unknown as BadgeUnlockDelegate, userId),
    totalXp: xp,
    dailyWorkingTime: 0,
    dailyCompleted: false,
    lastActiveDate: null,
  };
}

/**
 * Record one stats-history ledger row and evolve consistency, atomically.
 *
 * Runs inside the caller's award transaction so the ledger can never disagree
 * with the XP balance or the engine-owned consistency columns:
 *
 *   - `evolve` advances the deterministic consistency engine (meaningful
 *     activity only - the same flag that drives the streak day-guard).
 *     It also maintains `best_streak`, which is the same consecutive-days fact.
 *   - Non-evolving awards (login XP) checkpoint the current persisted
 *     consistency unchanged, so every XP change still produces a ledger row.
 *   - Ledger rows are appended only when something actually changed, keeping
 *     the append-only history meaningful and bounded.
 *
 * Throws on failure so callers decide the failure mode (chokepoints treat it
 * as best-effort with an error-log record - never silent).
 */
async function recordStatsHistoryInTx(
  tx: Tx,
  userId: number,
  xpDelta: number,
  evolve: boolean,
): Promise<void> {
  let oldConsistency: number;
  let newConsistency: number;
  let highestConsistencyRate: number;

  if (evolve) {
    const result = await applyDailyActivityInTx(tx as unknown as ConsistencyStatsTx, userId);
    oldConsistency = result.oldConsistency;
    newConsistency = result.newConsistency;
    highestConsistencyRate = result.highestConsistencyRate;
  } else {
    const perf = await tx.userPerformance.findUnique({
      where: { userId },
      select: { consistencyScore: true, highestConsistencyRate: true },
    });
    oldConsistency = perf?.consistencyScore ?? CONSISTENCY_BASELINE;
    newConsistency = oldConsistency;
    highestConsistencyRate = perf?.highestConsistencyRate ?? CONSISTENCY_BASELINE;
  }

  // No XP moved and no consistency change → nothing to audit.
  if (xpDelta <= 0 && oldConsistency === newConsistency) return;

  const u = await tx.user.findUnique({ where: { id: userId }, select: { xp: true } });
  const newXp = Number(u?.xp ?? 0);
  await tx.userStatsHistory.create({
    data: {
      userId,
      oldConsistency,
      newConsistency,
      oldXp: BigInt(Math.max(0, newXp - Math.max(0, xpDelta))),
      newXp: BigInt(Math.max(0, newXp)),
      highestConsistencyRate,
    },
  });
}

export interface AwardResult {
  awarded: number;
  duplicate: boolean;
  progress: ProgressState;
}

export interface KeyedAwardInput {
  userId: number;
  /** Ledger type string, e.g. "aptitude_test". */
  type: string;
  /** Server-computed amount. Callers never trust a client-supplied value. */
  amount: number;
  /**
   * The uniqueness guard. `null` means the award may legitimately repeat, so no
   * guard is applied - matching the behaviour of routes that need it.
   */
  idempotencyKey: string | null;
  /**
   * Whether this event advances the daily streak. Login XP must not, nor must
   * anything else a user can trigger repeatedly without doing work.
   */
  streak?: boolean;
}

/**
 * The daily-streak day-guard, in one place.
 *
 * Advances the streak only when the user last stamped a day earlier than
 * today: a consecutive day extends it, a gap resets it to 1. Returns the
 * resulting streak so a caller that echoes it in a response can report the
 * value just written, or the unchanged current one when nothing advanced.
 *
 * Errors propagate: each call site keeps its own failure handling, because
 * awardKeyedXpInTx treats the streak as best-effort while routes with a wider
 * transaction body rely on a throw aborting that transaction.
 *
 * dayKey is injectable only for callers that already committed to a different
 * calendar boundary; new callers use the default Asia/Kolkata day.
 */
export async function advanceStreakInTx(
  tx: Tx,
  userId: number,
  dayKey: (d: Date) => string = istDayKey,
): Promise<number> {
  const u = await tx.user.findUnique({
    where: { id: userId },
    select: { streak: true, lastStreakAt: true },
  });
  if (!u) return 0;
  const today = dayKey(new Date());
  const last = u.lastStreakAt ? dayKey(new Date(u.lastStreakAt)) : null;
  if (last === today) return u.streak || 0;
  const yesterday = dayKey(new Date(Date.now() - 86400000));
  const next = last === yesterday ? (u.streak || 0) + 1 : 1;
  await tx.user.update({
    where: { id: userId },
    data: { streak: next, lastStreakAt: new Date() },
  });
  return next;
}

/**
 * The reserve-first award core, operating on a transaction the caller owns.
 *
 * Use this when the award must be atomic with other writes in the same
 * transaction (for example a profile update that decides whether the profile
 * just became complete). Use `awardKeyedXp` when the award stands alone.
 *
 * The two invariants enforced here are easy to get wrong when each route writes
 * the ledger and the balance itself:
 *
 *   1. **Reserve before mutate.** The `xp_events` row is inserted before
 *      `users.xp` is incremented, so a losing race is rejected by the UNIQUE
 *      index on `idempotency_key` before any balance mutation happens. The
 *      reverse order relies entirely on the transaction rolling back to undo
 *      the increment, which is exactly the order that produced the live
 *      duplicate-award bug in login/register.
 *   2. **The guard is the DB, not a read.** A `findFirst` / `findUnique`
 *      pre-check is advisory only; the uniqueness that actually protects the
 *      balance is the key plus its unique index. Without a key the index has
 *      nothing to collide on, because NULLs are distinct in Postgres.
 */
export async function awardKeyedXpInTx(
  tx: Tx,
  { userId, type, amount, idempotencyKey, streak = true }: KeyedAwardInput,
): Promise<AwardResult> {
  // 1. Reserve the ledger row before touching the balance. Use a pre-check to
  //    avoid PostgreSQL aborting the transaction on a unique violation (once
  //    a statement errors in Postgres the whole tx is dead and no further
  //    queries succeed). The unique index is still the authoritative guard -
  //    the pre-check is an optimistic fast-path and the catch handles any race.
  if (idempotencyKey) {
    const existing = await tx.xpEvent.findUnique({
      where: { idempotencyKey },
      select: { id: true },
    });
    if (existing) {
      return { awarded: 0, duplicate: true, progress: await progressSnapshot(tx, userId) };
    }
    try {
      await tx.xpEvent.create({
        data: { userId, type, amount, idempotencyKey },
      });
    } catch (e) {
      const err = e as { code?: string; message?: string };
      if (err?.code === "P2002" || /unique/i.test(err?.message ?? "")) {
        throw new DuplicateXpAward(userId);
      }
      throw e;
    }
  } else {
    await tx.xpEvent.create({ data: { userId, type, amount } });
  }

  // 2. Then move the balance.
  if (amount > 0) {
    await tx.user.update({ where: { id: userId }, data: { xp: { increment: amount } } });
  }

  // Streak.
  try {
    if (streak) await advanceStreakInTx(tx, userId);
  } catch {
    /* streak best-effort */
  }

  // 4. Consistency evolution, engine-owned aggregates (best_streak is the same
  //    consecutive-days fact) and the stats-history ledger. Best-effort so a
  //    ledger hiccup never blocks an earned award - recorded on the admin
  //    error-log surface, never silent.
  try {
    await recordStatsHistoryInTx(tx, userId, amount, streak !== false);
  } catch (e) {
    logApplicationError({
      errorCode: "CONSISTENCY_UPDATE_FAILED",
      route: "lib/awards.ts awardKeyedXpInTx",
      method: "POST",
      error: e,
      category: "gamification",
    });
  }

  return { awarded: amount, duplicate: false, progress: await progressSnapshot(tx, userId) };
}

/**
 * Award an XP event that stands on its own: an arbitrary (often
 * server-computed) amount, guarded by a key, in its own transaction.
 */
export async function awardKeyedXp(input: KeyedAwardInput): Promise<AwardResult> {
  try {
    const result = await prisma.$transaction((tx) => awardKeyedXpInTx(tx, input));
    if (input.type !== "badge_unlock") void evaluateAchievementsBestEffort(input.userId);
    // XP balance changed → the leaderboard ordering may have changed with it.
    // Fire-and-forget: the trigger carries its own #1-claim guard.
    if (result.awarded > 0) void notifyLeaderboardRankBestEffort(input.userId);
    return result;
  } catch (e) {
    if (e instanceof DuplicateXpAward) {
      // Reward collision, not failure: the activity still happened, so the
      // badge evaluation is still worthwhile on this path too.
      if (input.type !== "badge_unlock") void evaluateAchievementsBestEffort(input.userId);
      return {
        awarded: 0,
        duplicate: true,
        progress: await prisma.$transaction((tx) => progressSnapshot(tx, e.userId)),
      };
    }
    throw e;
  }
}

/**
 * Best-effort Leaderboard #1 email check after an XP award commits.
 * Dynamic import keeps the awards module free of the mailer dependency graph.
 */
function notifyLeaderboardRankBestEffort(userId: number): void {
  void import("@/lib/notification-triggers")
    .then(({ triggerLeaderboardRank1Email }) => triggerLeaderboardRank1Email(userId))
    .catch((e) => console.error("[awards] leaderboard rank email check failed:", e));
}

/**
 * Best-effort achievement evaluation after an XP award commits.
 *
 * Every activity that awards XP through this module (aptitude and skill
 * tests, interviews, daily challenges, vocabulary/speed drills, resumes,
 * roadmap milestones…) automatically evaluates the badge catalog right after
 * its award, so achievements unlock the moment a task completes without any
 * client polling.
 *
 * The dynamic import breaks the module cycle: src/lib/achievements.ts calls
 * back into this module for the exactly-once badge XP rewards.
 */
async function evaluateAchievementsBestEffort(userId: number): Promise<void> {
  try {
    const { checkAndUnlockAchievements } = await import("@/lib/achievements");
    await checkAndUnlockAchievements(userId);
  } catch (e) {
    console.error("[achievements] post-award evaluation failed:", e);
  }
}

/**
 * Award a flat-amount XP event. Returns `{ error: "invalid-type" }` for
 * unknown or formula-based types (those award through their own completion
 * endpoints). Replays with the same idempotency key return `duplicate: true`
 * with zero additional XP.
 */
export async function awardFlatXp(
  userId: number,
  type: string,
  idempotencyKey: string | null,
): Promise<AwardResult | { error: "invalid-type" }> {
  const rule = XP_RULES[type];
  if (!rule || rule.xp == null) return { error: "invalid-type" };

  return awardKeyedXp({
    userId,
    type,
    amount: rule.xp,
    idempotencyKey,
    streak: type !== "login",
  });
}

// ── Centralized Backend-Authoritative Activity XP Service ──────────────

export type CompletedActivityType =
  | "mock_interview"
  | "resume_interview"
  | "interview_studio"
  | "vocabulary"
  | "speed_drill"
  | "live_speaking"
  | "scenario_conversation"
  | "skill_final_test"
  | "skill_test_complete";

export interface CompletedActivityInput {
  userId: number;
  activityType: CompletedActivityType;
  /** Primary attempt identifier (e.g. session id, level number, attempt id) */
  attemptId: string | number;
  /** Validated speaking duration in seconds (for Live Speaking: >= 300s -> 100 XP, < 300s -> 50 XP) */
  durationSeconds?: number;
  /** Optional score (0-100) */
  score?: number;
  /** Optional pre-calculated XP amount when caller computed server-side */
  amount?: number;
  /** Shared underlying interview session reference to prevent cross-feature duplicate rewards */
  underlyingSessionId?: string | number | null;
  /** Additional activity metadata */
  metadata?: Record<string, unknown>;
  /** Whether activity advances the daily streak (default true) */
  streak?: boolean;
}

export interface CompletedActivityRewardResult {
  awarded: number;
  duplicate: boolean;
  activityType: CompletedActivityType;
  attemptId: string;
  expectedAmount: number;
  idempotencyKey: string;
  progress: ProgressState;
}

/**
 * Authoritative, server-side XP calculation for completed activities.
 * Never trust XP amounts from the client.
 *
 * Rules:
 * - Mock Interview: 500 XP
 * - Resume-Based Interview: 500 XP
 * - Interview Studio interview: 500 XP
 * - Vocabulary: 50 XP
 * - Speed Drill: 50 XP
 * - Live Speaking >= 5 min (300s): 100 XP, < 5 min: 50 XP
 * - Scenario-Based Conversation: 50 XP
 * - Skill Engine Final Test: 500 XP
 */
export function calculateAuthoritativeXp(activityType: CompletedActivityType, durationSeconds?: number): number {
  switch (activityType) {
    case "mock_interview":
      return 500;
    case "resume_interview":
      return 500;
    case "interview_studio":
      return 500;
    case "vocabulary":
      return 50;
    case "speed_drill":
      return 50;
    case "live_speaking": {
      const sec = Math.max(0, Math.round(Number(durationSeconds) || 0));
      return sec >= 300 ? 100 : 50;
    }
    case "scenario_conversation":
      return 50;
    case "skill_final_test":
      return 500;
    case "skill_test_complete":
      return 75;
    default:
      return 0;
  }
}

/**
 * Builds the canonical unique idempotency key and any known aliases for an activity attempt.
 */
export function resolveActivityIdempotencyKeys(input: CompletedActivityInput): {
  primaryKey: string;
  aliases: string[];
} {
  const { activityType, userId, attemptId, underlyingSessionId } = input;
  const strId = String(attemptId);

  switch (activityType) {
    case "mock_interview":
    case "resume_interview":
    case "interview_studio": {
      // Rule 1: Do not award multiple interview rewards for the same underlying session.
      const sessionRef = underlyingSessionId ? String(underlyingSessionId) : `${activityType}_${strId}`;
      const primaryKey = `interview_session:${sessionRef}`;
      const aliases = [
        `interview_session:${strId}`,
        `mock_interview:${strId}`,
        `resume_interview:${strId}`,
        `interview_studio:${strId}`,
        `interview:${strId}`,
        `interview:${userId}:${strId}`,
        `mock:${strId}`,
        `mock:${userId}:${strId}`,
      ];
      if (underlyingSessionId) {
        aliases.push(`interview_session:${underlyingSessionId}`);
      }
      return { primaryKey, aliases };
    }
    case "vocabulary": {
      const primaryKey = `vocabulary:${userId}:${strId}`;
      const aliases = [`vocab-level:${userId}:${strId}`];
      return { primaryKey, aliases };
    }
    case "speed_drill": {
      const primaryKey = `speed_drill:${userId}:${strId}`;
      const aliases = [
        `speed-drill-phase:${userId}:${strId}`,
        `speed-drill-level:${userId}:${strId}`,
      ];
      return { primaryKey, aliases };
    }
    case "live_speaking": {
      const primaryKey = `live_speaking:${userId}:${strId}`;
      const aliases = [
        `live:${userId}:${strId}`,
        `voice_session:${strId}`,
      ];
      return { primaryKey, aliases };
    }
    case "scenario_conversation": {
      const primaryKey = `scenario:${userId}:${strId}`;
      const aliases = [
        `speaking_mock:${strId}`,
        `voice_session:${strId}`,
      ];
      return { primaryKey, aliases };
    }
    case "skill_final_test": {
      const primaryKey = `skill_final_test:${userId}:${strId}`;
      const aliases = [
        `skill_final:${userId}:${strId}`,
        `skill:${strId}`,
      ];
      return { primaryKey, aliases };
    }
    case "skill_test_complete": {
      const primaryKey = `skill_test:${userId}:${strId}`;
      const aliases = [`skill:${strId}`];
      return { primaryKey, aliases };
    }
  }
}

/**
 * Centralized, backend-authoritative XP reward service for completed activities.
 *
 * Enforces:
 * 1. Server-side authoritative XP calculation.
 * 2. Idempotency via unique idempotencyKey and alias checking in xp_events.
 * 3. Reserve-before-mutate transaction pattern.
 * 4. User total XP update, streak progression, bestStreak tracking.
 * 5. Returns progress snapshot reflecting persisted state.
 */
export async function awardXpForCompletedActivity(
  input: CompletedActivityInput,
): Promise<CompletedActivityRewardResult> {
  const { userId, activityType, attemptId, durationSeconds, streak = true } = input;
  const expectedAmount =
    typeof input.amount === "number" && Number.isFinite(input.amount) && input.amount >= 0
      ? Math.round(input.amount)
      : calculateAuthoritativeXp(activityType, durationSeconds);
  const { primaryKey, aliases } = resolveActivityIdempotencyKeys(input);

  const result = await prisma.$transaction(async (tx) => {
    // 1. Check if an award for this attempt or its underlying session already exists
    const allKeysToCheck = Array.from(new Set([primaryKey, ...aliases]));
    const existing = await tx.xpEvent.findFirst({
      where: {
        userId,
        idempotencyKey: { in: allKeysToCheck },
      },
      select: { id: true, amount: true, idempotencyKey: true },
    });

    if (existing) {
      return {
        awarded: 0,
        duplicate: true,
        activityType,
        attemptId: String(attemptId),
        expectedAmount,
        idempotencyKey: existing.idempotencyKey || primaryKey,
        progress: await progressSnapshot(tx, userId),
      };
    }

    // 2. Reserve the ledger row with the authoritative primary idempotencyKey
    try {
      await tx.xpEvent.create({
        data: {
          userId,
          type: activityType,
          amount: expectedAmount,
          idempotencyKey: primaryKey,
        },
      });
    } catch (e) {
      const err = e as { code?: string; message?: string };
      if (err?.code === "P2002" || /unique/i.test(err?.message ?? "")) {
        return {
          awarded: 0,
          duplicate: true,
          activityType,
          attemptId: String(attemptId),
          expectedAmount,
          idempotencyKey: primaryKey,
          progress: await progressSnapshot(tx, userId),
        };
      }
      throw e;
    }

    // 3. Mutate user balance
    if (expectedAmount > 0) {
      await tx.user.update({
        where: { id: userId },
        data: { xp: { increment: expectedAmount } },
      });
    }

    // 4. Advance daily streak (if meaningful activity)
    try {
      if (streak) await advanceStreakInTx(tx, userId);
    } catch {
      /* streak best-effort */
    }

    // 5. Consistency evolution + engine-owned aggregates + stats ledger
    //    (same best-effort + error-log posture as the keyed award core).
    try {
      await recordStatsHistoryInTx(tx, userId, expectedAmount, streak !== false);
    } catch (e) {
      logApplicationError({
        errorCode: "CONSISTENCY_UPDATE_FAILED",
        route: "lib/awards.ts awardXpForCompletedActivity",
        method: "POST",
        error: e,
        category: "gamification",
      });
    }

    return {
      awarded: expectedAmount,
      duplicate: false,
      activityType,
      attemptId: String(attemptId),
      expectedAmount,
      idempotencyKey: primaryKey,
      progress: await progressSnapshot(tx, userId),
    };
  });

  // This activity's XP just committed - evaluate the badge catalog now so
  // achievements tied to task completion (first attempts, perfect scores,
  // streaks, totals…) unlock immediately.
  void evaluateAchievementsBestEffort(userId);

  // XP balance changed → check the Leaderboard #1 claim (guarded, best-effort).
  if (result.awarded > 0) notifyLeaderboardRankBestEffort(userId);

  return result;
}

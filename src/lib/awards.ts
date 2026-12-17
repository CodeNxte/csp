import { prisma } from "@/lib/db";
import { getProgressState, type ProgressState } from "@/lib/progress";
import { updateConsistencyAfterActivity } from "@/lib/consistency";

const FLAT_XP_BY_EVENT: Record<string, number> = {
  login: 5,
  daily_login: 25,
  profile_complete: 50,
  resume_update: 30,
  ats_scan: 40,
  vocabulary_study: 20,
  speed_drill: 35,
  daily_challenge: 60,
  aptitude_complete: 50,
  skill_test_complete: 75,
  mock_interview_complete: 100,
  resume_interview_complete: 100,
  live_speaking_complete: 60,
  speaking_mock_complete: 60,
};

type PrismaTx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

export async function awardKeyedXpInTx(
  tx: PrismaTx,
  input: { userId: number; type: string; amount: number; idempotencyKey?: string | null },
): Promise<{ awarded: number; duplicate: boolean }> {
  const amount = Math.max(0, Math.round(input.amount));
  if (input.idempotencyKey) {
    const existing = await tx.xpEvent.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
      select: { id: true },
    });
    if (existing) {
      return { awarded: 0, duplicate: true };
    }
  }

  const user = await tx.user.findUnique({
    where: { id: input.userId },
    select: { xp: true },
  });
  const oldXp = BigInt(user?.xp ?? 0);
  const newXp = oldXp + BigInt(amount);

  await tx.xpEvent.create({
    data: {
      userId: input.userId,
      type: input.type,
      amount,
      idempotencyKey: input.idempotencyKey ?? null,
    },
  });

  await tx.user.update({
    where: { id: input.userId },
    data: { xp: newXp },
  });

  return { awarded: amount, duplicate: false };
}

export async function advanceStreakInTx(
  tx: PrismaTx,
  userId: number,
  bonusXp = 0,
  idempotencyKey?: string | null,
): Promise<number> {
  const user = await tx.user.findUnique({
    where: { id: userId },
    select: { id: true, xp: true, streak: true },
  });
  if (!user) return 0;

  const perf = await tx.userPerformance.findUnique({
    where: { userId },
    select: {
      consistencyScore: true,
      consecutiveActiveDays: true,
      highestConsistencyRate: true,
      lastActiveDate: true,
      bestStreak: true,
    },
  });

  const now = new Date();
  const last = perf?.lastActiveDate ? new Date(perf.lastActiveDate) : null;
  const sameDay = last && last.toISOString().slice(0, 10) === now.toISOString().slice(0, 10);

  const nextStreak = sameDay ? Math.max(1, user.streak || 1) : (user.streak || 0) + 1;
  const cons = updateConsistencyAfterActivity(perf, now);

  await tx.user.update({
    where: { id: userId },
    data: { streak: nextStreak },
  });

  await tx.userPerformance.upsert({
    where: { userId },
    create: {
      userId,
      consistencyScore: cons.consistencyScore,
      consecutiveActiveDays: cons.consecutiveActiveDays,
      highestConsistencyRate: cons.highestConsistencyRate,
      bestStreak: Math.max(nextStreak, cons.bestStreak),
      lastActiveDate: now,
    },
    update: {
      consistencyScore: cons.consistencyScore,
      consecutiveActiveDays: cons.consecutiveActiveDays,
      highestConsistencyRate: cons.highestConsistencyRate,
      bestStreak: Math.max(nextStreak, cons.bestStreak),
      lastActiveDate: now,
    },
  });

  if (bonusXp > 0) {
    await awardKeyedXpInTx(tx, {
      userId,
      type: "streak_activity",
      amount: bonusXp,
      idempotencyKey,
    });
  }

  return nextStreak;
}

export async function awardKeyedXp(input: {
  userId: number;
  type: string;
  amount: number;
  idempotencyKey?: string | null;
  detail?: string;
  module?: string;
}): Promise<{ awarded: number; duplicate: boolean; progress: ProgressState }> {
  const result = await prisma.$transaction(async (tx) => {
    const awarded = await awardKeyedXpInTx(tx, input);
    if (!awarded.duplicate) {
      await advanceStreakInTx(tx, input.userId);
      if (input.detail) {
        await tx.userActivity.create({
          data: {
            userId: input.userId,
            type: input.type,
            detail: input.detail,
            module: input.module ?? "progress",
            status: "success",
          },
        });
      }
    }
    return awarded;
  });

  try {
    const { checkAndUnlockAchievements } = await import("@/lib/achievements");
    await checkAndUnlockAchievements(input.userId);
  } catch {
    /* best-effort */
  }

  const progress = (await getProgressState(input.userId))!;
  return { ...result, progress };
}

export async function awardFlatXp(
  userId: number,
  type: string,
  idempotencyKey: string | null = null,
): Promise<{ awarded: number; duplicate: boolean; progress: ProgressState } | { error: string }> {
  const amount = FLAT_XP_BY_EVENT[type];
  if (!amount) {
    return { error: "Invalid event type" };
  }
  return awardKeyedXp({ userId, type, amount, idempotencyKey });
}

export interface ActivityAwardObject {
  userId: number;
  activityType: string;
  attemptId?: number | string | null;
  score?: number;
  amount?: number;
  idempotencyKey?: string | null;
  metadata?: Record<string, unknown>;
}

export async function awardXpForCompletedActivity(
  userIdOrOpts: number | ActivityAwardObject,
  maybeOpts?: {
    type?: string;
    activityType?: string;
    amount?: number;
    idempotencyKey?: string | null;
    detail?: string;
    module?: string;
    score?: number;
  },
) {
  if (typeof userIdOrOpts === "object") {
    const o = userIdOrOpts;
    const score = Math.max(0, Math.min(100, Number(o.score ?? 70)));
    const amount = o.amount ?? Math.max(25, Math.round(30 + score * 0.7));
    return awardKeyedXp({
      userId: o.userId,
      type: o.activityType,
      amount,
      idempotencyKey:
        o.idempotencyKey ??
        (o.attemptId != null ? `${o.activityType}:${o.userId}:${o.attemptId}` : null),
      detail: `Completed ${o.activityType.replace(/_/g, " ")} (${score}%)`,
      module: o.activityType,
    });
  }

  const opts = maybeOpts ?? {};
  const type = opts.type || opts.activityType || "activity";
  const amount = opts.amount ?? Math.max(25, Math.round(30 + (opts.score ?? 50) * 0.5));
  return awardKeyedXp({
    userId: userIdOrOpts,
    type,
    amount,
    idempotencyKey: opts.idempotencyKey ?? null,
    detail: opts.detail ?? `Completed ${type.replace(/_/g, " ")}`,
    module: opts.module ?? type,
  });
}

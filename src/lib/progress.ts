import { prisma } from "@/lib/db";
import { levelFor } from "@/lib/game";

export interface LevelInfo {
  levelNumber: number;
  level: string;
  xp: number;
  minXp: number;
  nextLevelXp: number;
  progressPct: number;
}

export interface ProgressState {
  userId: number;
  xp: number;
  levelNumber: number;
  level: string;
  streak: number;
  badges: string[];
  levelProgress: {
    level: number;
    xp: number;
    intoLevel: number;
    needed: number;
    percent: number;
    nextLevelXp: number;
  };
}

const TIERS = [
  { min: 0, title: "Explorer" },
  { min: 300, title: "Apprentice" },
  { min: 800, title: "Builder" },
  { min: 1500, title: "Specialist" },
  { min: 2500, title: "Architect" },
  { min: 4000, title: "Strategist" },
  { min: 6000, title: "Master" },
] as const;

export function getLevelFromXp(xpInput: number | bigint | null | undefined): LevelInfo {
  const xp = Math.max(0, Number(xpInput ?? 0));
  let idx = 0;
  for (let i = 0; i < TIERS.length; i++) {
    if (xp >= TIERS[i].min) idx = i;
  }
  const current = TIERS[idx];
  const next = TIERS[idx + 1] ?? { min: current.min + 2500, title: "Grandmaster" };
  const span = Math.max(1, next.min - current.min);
  const progressPct = Math.min(100, Math.max(0, Math.round(((xp - current.min) / span) * 100)));

  return {
    levelNumber: idx + 1,
    level: `Lv.${idx + 1} ${current.title}`,
    xp,
    minXp: current.min,
    nextLevelXp: next.min,
    progressPct,
  };
}

export function computeProgressState(
  xpInput: number | bigint | null | undefined,
  streakInput?: number | null,
  badges: string[] = [],
  userId = 0,
): ProgressState {
  const info = getLevelFromXp(xpInput);
  const lp = levelFor(info.xp);
  return {
    userId,
    xp: info.xp,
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

export async function getProgressState(userId: number): Promise<ProgressState | null> {
  const [user, unlocks] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, xp: true, streak: true },
    }),
    prisma.badgeUnlock
      .findMany({ where: { userId }, select: { badgeId: true } })
      .catch(() => []),
  ]);
  if (!user) return null;
  return computeProgressState(
    user.xp,
    user.streak,
    unlocks.map((u) => u.badgeId),
    user.id,
  );
}

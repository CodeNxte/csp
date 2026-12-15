"use client";

import { http } from "@/lib/http";
import type { AuthUser } from "./auth.service";

/** Mirrors the server's `levelProgress` object (percent is 0-100). */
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

export interface GamifyProgress {
  xp: number;
  level: string;
  levelColor: string;
  nextLevel: NextLevel | null;
  levelProgress: LevelProgress;
  streak: number;
  longestStreak: number;
  consistencyRate: number;
  badges: string[];
  totalXp: number;
  dailyWorkingTime: number;
  dailyCompleted: boolean;
  lastActiveDate: Date | null;
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  xpReward: number;
  earned: boolean;
  earnedAt: string | null;
}

export interface BadgesPayload {
  badges: Badge[];
  earned: number;
  total: number;
}

export interface LeaderboardEntry {
  rank: number;
  userId: number;
  name: string;
  username: string;
  /** Raw XP points (aliased server-side as xpScore for the ranking engine). */
  xp: number;
  /** Alias for `xp` - raw XP score consumed by the composite ranking engine. */
  xpScore?: number;
  level: string;
  streak: number;
  /** Daily consistency rate: 0-100 integer - percent of the last 30 IST days with
   * at least one recorded activity. A rate, NOT a streak length (that is streak). */
  consistency: number;
  /** 0–100 Career Score (overallScore from userPerformance). */
  careerScore?: number;
  /** Normalized 0–100 Career Score percentage (same as careerScore when it is already 0–100). */
  careerScorePercentage?: number;
  avatar: string | null;
  targetRole: string | null;
}

export interface LeaderboardPayload {
  leaderboard: LeaderboardEntry[];
  total: number;
  page: number;
  pages: number;
  me: {
    rank: number;
    xp: number;
    /** Alias for `xp` - raw XP score consumed by the composite ranking engine. */
    xpScore?: number;
    level: string;
    streak: number;
    /** Daily consistency rate: 0-100 integer, same semantics as LeaderboardEntry.consistency. */
    consistency: number;
    /** Highest consistency rate ever achieved by the user. */
    highestConsistencyRate?: number;
    /** 0–100 Career Score for the logged-in user. */
    careerScore: number;
    /** Career Score as a percentage (same as careerScore when it's already 0-100). */
    careerScorePercentage?: number;
    total: number;
  } | null;
}

export interface XpAwardResponse {
  xp: number;
  level: string;
  earned: number;
  event: string;
  duplicate: boolean;
  progress: GamifyProgress;
}

export const gamifyService = {
  getProgress: () => http.get<GamifyProgress>("/api/gamify"),
  addXp: (type: string, idempotencyKey: string) =>
    http.post<XpAwardResponse>("/api/gamify/xp", { type, idempotencyKey }),
  getBadges: () => http.get<BadgesPayload>("/api/gamify/badges"),
  getLeaderboard: (page = 1) =>
    http.get<LeaderboardPayload>("/api/gamify/leaderboard", { params: { page } }),
  getReferralInfo: () => http.get<unknown>("/api/gamify/referrals"),
  claimReferral: (code: string) => http.post<unknown>("/api/gamify/referrals/claim", { code }),
  checkAchievements: () => http.post<unknown>("/api/gamify/achievements/check"),
};

export type { AuthUser };
export default gamifyService;

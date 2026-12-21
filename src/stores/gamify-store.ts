"use client";

import { create } from "zustand";
import {
  gamifyService,
  type GamifyProgress,
  type LeaderboardEntry,
  type LeaderboardPayload,
  type LevelProgress,
  type NextLevel,
} from "@/services/gamify.service";

/**
 * Global progress state - THE single source for every XP / level / streak /
 * consistency UI surface (sidebar, topbar, dashboard, profile, analytics,
 * career score). All values come from `GET /api/gamify` or from `progress`
 * payloads returned by activity-completion endpoints. The client never
 * computes XP itself.
 */

let pollingInterval: ReturnType<typeof setInterval> | null = null;
/**
 * One token per `startPolling()` call. A component receives the matching
 * unsubscribe function, so a cleanup can never decrement somebody else's
 * subscription (the old integer counter leaked the interval when two callers
 * paired their start/stop calls incorrectly).
 */
const pollingSubscriptions = new Set<number>();
let nextPollingSubscriptionId = 1;

function startPollingTimer(intervalMs = 30000) {
  if (pollingInterval) return;
  pollingInterval = setInterval(() => {
    void useGamifyStore.getState().refreshProgress();
  }, intervalMs);
}

function stopPollingTimer() {
  if (pollingInterval) {
    clearInterval(pollingInterval);
    pollingInterval = null;
  }
}

/** Subscribe to background polling; the returned function releases this subscription. */
function subscribeToPolling(intervalMs = 30000): () => void {
  const subscriptionId = nextPollingSubscriptionId++;
  pollingSubscriptions.add(subscriptionId);
  startPollingTimer(intervalMs);

  let active = true;
  return () => {
    if (!active) return;
    active = false;
    pollingSubscriptions.delete(subscriptionId);
    if (pollingSubscriptions.size === 0) stopPollingTimer();
  };
}

export function newCompletionKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

let cachedGamify: GamifyProgress | null = null;
let gamifyCacheTimestamp = 0;
let inFlightGamify: Promise<GamifyProgress | null> | null = null;
const GAMIFY_CACHE_TTL_MS = 10_000;

export interface GamifyState {
  xp: number;
  level: string;
  levelColor: string | null;
  nextLevel: NextLevel | null;
  levelProgress: LevelProgress | null;
  streak: number;
  longestStreak: number;
  consistencyRate: number;
  badges: string[];
  totalXp: number;
  lastSyncedAt: string | null;
  leaderboard: LeaderboardEntry[];
  leaderboardPage: number;
  leaderboardTotal: number;
  leaderboardError: boolean;
  me: LeaderboardPayload["me"];
  isLoading: boolean;
  progress: GamifyProgress | null;

  applyProgress: (progress: Partial<GamifyProgress> | null | undefined) => void;
  refreshProgress: (force?: boolean) => Promise<GamifyProgress | null>;
  fetchGamifyData: () => Promise<GamifyProgress | null>;
  addXp: (type?: string) => Promise<unknown>;
  fetchLeaderboard: (page?: number) => Promise<void>;
  setStreak: (streak: number) => void;
  setBadges: (badges: string[]) => void;
  setLeaderboard: (rows: LeaderboardEntry[]) => void;
  /** Returns this subscription's cleanup function. */
  startPolling: (intervalMs?: number) => () => void;
}

export const useGamifyStore = create<GamifyState>((set, get) => ({
  xp: 0,
  level: "Beginner",
  levelColor: null,
  nextLevel: null,
  levelProgress: null,
  streak: 0,
  longestStreak: 0,
  consistencyRate: 0,
  badges: [],
  totalXp: 0,
  lastSyncedAt: null,
  leaderboard: [],
  leaderboardPage: 1,
  leaderboardTotal: 0,
  leaderboardError: false,
  me: null,
  isLoading: false,
  progress: null,

  /** Apply a server progress snapshot to the store. */
  applyProgress: (progress) => {
    if (!progress || typeof progress !== "object") return;
    const current = get();
    if (cachedGamify) {
      cachedGamify = { ...cachedGamify, ...progress } as GamifyProgress;
      gamifyCacheTimestamp = Date.now();
    }
    set({
      xp: progress.xp ?? current.xp,
      level: progress.level ?? current.level,
      levelColor: progress.levelColor ?? current.levelColor,
      nextLevel: progress.nextLevel ?? current.nextLevel,
      levelProgress: progress.levelProgress ?? current.levelProgress,
      streak: progress.streak ?? current.streak,
      longestStreak: progress.longestStreak ?? current.longestStreak,
      consistencyRate: progress.consistencyRate ?? current.consistencyRate,
      badges: progress.badges ?? current.badges,
      totalXp: progress.totalXp ?? current.totalXp,
      lastSyncedAt: new Date().toISOString(),
    });
  },

  /** Pull the authoritative progress state from the backend with deduplication and 10s caching. */
  refreshProgress: async (force = false) => {
    const now = Date.now();
    if (!force && cachedGamify && now - gamifyCacheTimestamp < GAMIFY_CACHE_TTL_MS) {
      get().applyProgress(cachedGamify);
      return cachedGamify;
    }

    if (inFlightGamify) {
      return inFlightGamify;
    }

    inFlightGamify = (async () => {
      try {
        const data = await gamifyService.getProgress();
        cachedGamify = data;
        gamifyCacheTimestamp = Date.now();
        get().applyProgress(data);
        set({ isLoading: false });
        return data;
      } catch {
        // Never leave callers hanging silently - log the cause in dev.
        if (process.env.NODE_ENV === "development") {
          console.warn("[gamify] refreshProgress failed");
        }
        set({ isLoading: false });
        return null;
      } finally {
        inFlightGamify = null;
      }
    })();

    return inFlightGamify;
  },

  fetchGamifyData: async () => {
    set({ isLoading: true });
    return get().refreshProgress(false);
  },

  addXp: async (type = "general") => {
    const previousXp = get().xp;
    try {
      const data = await gamifyService.addXp(type, newCompletionKey());
      if (data?.progress) get().applyProgress(data.progress);
      else await get().refreshProgress();
      return data;
    } catch {
      set({ xp: previousXp });
      return null;
    }
  },

  fetchLeaderboard: async (page = 1) => {
    try {
      const data = await gamifyService.getLeaderboard(page);
      set({
        leaderboard: data?.leaderboard ?? [],
        leaderboardPage: data?.page ?? page,
        leaderboardTotal: data?.total ?? 0,
        leaderboardError: false,
        me: data?.me ?? null,
      });
    } catch {
      // Keep any previous rows on screen, but let the UI render a retry state.
      set({ leaderboardError: true });
    }
  },

  setStreak: (streak) => set({ streak }),
  setBadges: (badges) => set({ badges }),
  setLeaderboard: (leaderboard) => set({ leaderboard }),

  /** Start background polling for real-time XP/streak updates. */
  startPolling: (intervalMs = 30000) => subscribeToPolling(intervalMs),
}));

/**
 * Subscribe to gamify polling. Always use the returned cleanup in the same
 * effect that started it:
 *   useEffect(() => startPolling(15000), []);
 */
export const startPolling = (intervalMs = 30000) =>
  useGamifyStore.getState().startPolling(intervalMs);
export default useGamifyStore;

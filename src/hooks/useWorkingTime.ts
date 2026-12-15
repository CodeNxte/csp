"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { http } from "@/lib/http";
import { useAuthStore } from "@/stores/auth-store";
import { useGamifyStore } from "@/stores/gamify-store";

/** Sync interval: Send accumulated time to the backend every 5 minutes. */
const SYNC_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes (300,000 ms)

/**
 * Working Time Tracking Hook
 *
 * Tracks actual active usage time for the application.
 * - Only counts time when the tab is focused AND user is actively interacting.
 * - Pauses when tab is inactive, window is blurred, or no activity for > 2 mins.
 * - Accumulates elapsed seconds in a ref and periodically syncs to POST /api/working-time.
 * - Stable hook lifecycle: state updates NEVER trigger effect teardowns or network loops.
 * - Exponential/linear backoff: if rate-limited (429), suspends network syncs for 60s
 *   while safely retaining uncommitted seconds locally.
 */
export function useWorkingTime() {
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  // Derived tracking state (pure, no cascading setState in effect)
  const isTracking = Boolean(isAuthenticated && user);

  // UI state
  const [localElapsed, setLocalElapsed] = useState(0); // Cumulative active seconds today
  const [envPaused, setEnvPaused] = useState(() => (typeof document !== "undefined" ? document.hidden : false));
  const [requirementSeconds, setRequirementSeconds] = useState(1800); // 30 minutes default
  const [initialLoadError, setInitialLoadError] = useState(false);

  // Paused when the environment (hidden tab) says so, or when tracking is not
  // active (auth lost) - derived, so no cascading setState inside effects.
  const isPaused = envPaused || !isTracking;

  // Stable refs for timer management and networking (prevents effect thrashing)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const uncommittedSecondsRef = useRef<number>(0);
  const isSendingRef = useRef<boolean>(false);
  const backoffUntilRef = useRef<number>(0);
  const lastActivityRef = useRef<number>(0);
  const sendRef = useRef<() => Promise<void>>(async () => {});
  const syncIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const initializedRef = useRef<boolean>(false);

  // Send uncommitted accumulated time to backend
  const sendAccumulatedTime = useCallback(async () => {
    const now = Date.now();
    if (now < backoffUntilRef.current) return;
    if (isSendingRef.current) return;

    const secondsToSend = uncommittedSecondsRef.current;
    if (secondsToSend <= 0) return;

    isSendingRef.current = true;
    try {
      const data = await http.post<{
        dailyWorkingTime?: number;
        requirementSeconds?: number;
        streak?: number;
      }>("/api/working-time", {
        elapsedSeconds: secondsToSend,
      });

      // Deduct only the seconds that were confirmed by the server
      uncommittedSecondsRef.current = Math.max(0, uncommittedSecondsRef.current - secondsToSend);
      backoffUntilRef.current = 0; // Reset any previous backoff

      if (typeof data?.dailyWorkingTime === "number") {
        setLocalElapsed(data.dailyWorkingTime + uncommittedSecondsRef.current);
      }
      if (typeof data?.requirementSeconds === "number") {
        setRequirementSeconds(data.requirementSeconds);
      }
      if (typeof data?.streak === "number") {
        useGamifyStore.getState().setStreak(data.streak);
      }
    } catch (e: unknown) {
      const status = (e as { status?: number })?.status;
      if (status === 429) {
        // Back off for 60 seconds before attempting to sync again
        backoffUntilRef.current = Date.now() + 60_000;
      }
      if (process.env.NODE_ENV === "development") {
        console.warn("[workingTime] sync failed, retaining uncommitted time", e);
      }
    } finally {
      isSendingRef.current = false;
    }
  }, []);

  // Keep sendRef current for stable lifecycle invocation
  useEffect(() => {
    sendRef.current = sendAccumulatedTime;
  }, [sendAccumulatedTime]);

  // Main tracking lifecycle - combines initialization, activity listeners, and timer
  useEffect(() => {
    if (!isAuthenticated || !user) {
      // Cleanup on auth loss
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      if (syncIntervalRef.current) {
        clearInterval(syncIntervalRef.current);
        syncIntervalRef.current = null;
      }
      initializedRef.current = false;
      return;
    }

    // Initialize from backend on first mount or auth change
    if (!initializedRef.current) {
      initializedRef.current = true;
      void http
        .get<{ dailyWorkingTime?: number; requirementSeconds?: number; streak?: number }>("/api/working-time")
        .then((data) => {
          setInitialLoadError(false);
          if (!data) return;
          if (typeof data.dailyWorkingTime === "number") {
            setLocalElapsed(data.dailyWorkingTime + uncommittedSecondsRef.current);
          }
          if (typeof data.requirementSeconds === "number") {
            setRequirementSeconds(data.requirementSeconds);
          }
          if (typeof data.streak === "number") {
            useGamifyStore.getState().setStreak(data.streak);
          }
        })
        .catch(() => {
          // Keep tracking locally, but surface the degraded state to the UI.
          setInitialLoadError(true);
        });
    }

    lastActivityRef.current = Date.now();

    function startTimer() {
      if (timerRef.current) return;
      setEnvPaused(false);
      timerRef.current = setInterval(() => {
        // Inactivity guard: pause if no user interaction for > 2 minutes
        if (Date.now() - lastActivityRef.current > 120_000) {
          pauseTimer();
          return;
        }
        uncommittedSecondsRef.current += 1;
        setLocalElapsed((prev) => prev + 1);
      }, 1000);
    }

    function pauseTimer() {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setEnvPaused(true);
    }

    function resumeTimer() {
      pauseTimer();
      startTimer();
    }

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        lastActivityRef.current = Date.now();
        resumeTimer();
      } else {
        pauseTimer();
      }
    };

    const handleInteraction = () => {
      lastActivityRef.current = Date.now();
      setEnvPaused((paused) => {
        if (paused && !document.hidden) {
          resumeTimer();
        }
        return paused;
      });
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    document.addEventListener("mousemove", handleInteraction, { passive: true });
    document.addEventListener("keydown", handleInteraction, { passive: true });
    document.addEventListener("click", handleInteraction, { passive: true });
    document.addEventListener("touchstart", handleInteraction, { passive: true });

    if (!document.hidden) {
      startTimer();
    }

    // Periodic heartbeat sync every 5 minutes when actively tracking
    if (syncIntervalRef.current) {
      clearInterval(syncIntervalRef.current);
    }
    syncIntervalRef.current = setInterval(() => {
      if (isTracking && !isPaused) {
        void sendRef.current();
      }
    }, SYNC_INTERVAL_MS);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      if (syncIntervalRef.current) {
        clearInterval(syncIntervalRef.current);
        syncIntervalRef.current = null;
      }
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      document.removeEventListener("mousemove", handleInteraction);
      document.removeEventListener("keydown", handleInteraction);
      document.removeEventListener("click", handleInteraction);
      document.removeEventListener("touchstart", handleInteraction);

      // On unmount: flush uncommitted seconds to backend
      void sendRef.current();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional: isPaused/isTracking are derived from user/isAuthenticated; stable refs prevent effect thrashing
    }, [user, isAuthenticated]);

  // Flush on page unload / refresh
  useEffect(() => {
    const handleBeforeUnload = () => {
      void sendRef.current();
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, []);

  return {
    isTracking,
    localElapsed,
    isPaused,
    /** True when the initial server fetch failed and local tracking is the fallback. */
    initialLoadError,
    requirementSeconds,
    progressPercent: Math.min(100, Math.round((localElapsed / requirementSeconds) * 100)),
    refreshStatus: sendAccumulatedTime,
  };
}

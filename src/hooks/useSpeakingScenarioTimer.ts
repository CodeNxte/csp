"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export const SPEAKING_MIN_SECONDS = 120; // 2 minutes minimum
export const SPEAKING_MAX_SECONDS = 300; // 5 minutes maximum

export interface UseSpeakingScenarioTimerOptions {
  /** Minimum speaking duration before manual submission unlocks. Default 120 (2 minutes). */
  minDurationSeconds?: number;
  /** Maximum speaking duration before auto-submitting. Default 300 (5 minutes). */
  maxDurationSeconds?: number;
  /** Initial elapsed time in seconds (for resumed drafts). Default 0. */
  initialElapsed?: number;
  /** Callback fired automatically when elapsed time reaches maxDurationSeconds. */
  onAutoSubmit?: () => void;
  /** Callback fired when minimum duration threshold is reached. */
  onMinDurationReached?: () => void;
}

export interface UseSpeakingScenarioTimerResult {
  /** Current elapsed time in seconds. */
  elapsed: number;
  /** Remaining seconds until the 5-minute maximum limit (auto-submit). */
  remaining: number;
  /** Remaining seconds until the 2-minute minimum unlock (0 when unlocked). */
  minRemaining: number;
  /** Whether the user has met the 2-minute minimum requirement and can manually submit. */
  canManualStop: boolean;
  /** Whether the 5-minute maximum time limit has been reached. */
  isMaxReached: boolean;
  /** Percentage progress (0-100) toward the 5-minute maximum. */
  progressPercent: number;
  /** Formatted elapsed time "MM:SS". */
  formattedElapsed: string;
  /** Formatted countdown remaining until 5-minute cutoff "MM:SS". */
  formattedRemaining: string;
  /** Formatted time left until 2-minute unlock "MM:SS". */
  formattedMinRemaining: string;
  /** Timer running state. */
  isRunning: boolean;
  /** Start or resume counting. */
  startTimer: () => void;
  /** Pause the timer. */
  pauseTimer: () => void;
  /** Reset the timer to an optional elapsed seconds value. */
  resetTimer: (newElapsed?: number) => void;
}

/** Format seconds into "MM:SS" */
export function formatTimerMMSS(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/**
 * useSpeakingScenarioTimer
 *
 * Enforces session timer rules for speaking mock scenarios:
 * - 2-minute minimum: manual stop/submit remains locked until 120s have elapsed.
 * - 5-minute maximum: auto-submits automatically at 300s, closing the session.
 * - Real-time countdown clock and progress tracking.
 */
export function useSpeakingScenarioTimer({
  minDurationSeconds = SPEAKING_MIN_SECONDS,
  maxDurationSeconds = SPEAKING_MAX_SECONDS,
  initialElapsed = 0,
  onAutoSubmit,
  onMinDurationReached,
}: UseSpeakingScenarioTimerOptions = {}): UseSpeakingScenarioTimerResult {
  const [elapsed, setElapsed] = useState<number>(initialElapsed);
  const [isRunning, setIsRunning] = useState<boolean>(false);

  const autoSubmittedRef = useRef<boolean>(false);
  const minReachedRef = useRef<boolean>(initialElapsed >= minDurationSeconds);

  // Keep latest callbacks in refs to avoid interval churn or stale closures
  const onAutoSubmitRef = useRef(onAutoSubmit);
  const onMinDurationReachedRef = useRef(onMinDurationReached);

  useEffect(() => {
    onAutoSubmitRef.current = onAutoSubmit;
  }, [onAutoSubmit]);

  useEffect(() => {
    onMinDurationReachedRef.current = onMinDurationReached;
  }, [onMinDurationReached]);

  // Fires OUTSIDE the render phase so callers can safely setState or toast
  // (e.g. `toast.success` at RecordingView.tsx). Previously these callbacks ran
  // inside the `setElapsed()` updater, updating the Toast provider (`Fe`) while
  // `RecordingView` was still rendering - the React "Cannot update a component
  // while rendering a different component" warning.
  //
  // `minReachedRef` / `autoSubmittedRef` are seeded by `initialElapsed` and
  // `resetTimer()`, so each effect fires at most once per run.
  useEffect(() => {
    if (elapsed >= minDurationSeconds && !minReachedRef.current) {
      minReachedRef.current = true;
      onMinDurationReachedRef.current?.();
    }
  }, [elapsed, minDurationSeconds]);

  /** Auto-submit once the 5-minute maximum is reached (fires once, outside render). */
  useEffect(() => {
    if (!isRunning || autoSubmittedRef.current || elapsed < maxDurationSeconds) return;
    autoSubmittedRef.current = true;
    setIsRunning(false); // the interval above tears down via `isRunning`
    onAutoSubmitRef.current?.();
  }, [elapsed, isRunning, maxDurationSeconds]);

  // Handle timer tick - keeps the state update pure: no external callbacks, no
  // nested setState calls, and no side effects decayed into the render phase.
  useEffect(() => {
    if (!isRunning) return;

    const intervalId = window.setInterval(() => {
      // Clamp at the maximum; the auto-submit effect above reacts to elapsed.
      setElapsed((prev) => Math.min(prev + 1, maxDurationSeconds));
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [isRunning, maxDurationSeconds]);

  const startTimer = useCallback(() => {
    setIsRunning(true);
  }, []);

  const pauseTimer = useCallback(() => {
    setIsRunning(false);
  }, []);

  const resetTimer = useCallback((newElapsed = 0) => {
    setElapsed(newElapsed);
    setIsRunning(false);
    autoSubmittedRef.current = false;
    minReachedRef.current = newElapsed >= minDurationSeconds;
  }, [minDurationSeconds]);

  const remaining = Math.max(0, maxDurationSeconds - elapsed);
  const minRemaining = Math.max(0, minDurationSeconds - elapsed);
  const canManualStop = elapsed >= minDurationSeconds;
  const isMaxReached = elapsed >= maxDurationSeconds;
  const progressPercent = Math.min(100, Math.max(0, (elapsed / maxDurationSeconds) * 100));

  return {
    elapsed,
    remaining,
    minRemaining,
    canManualStop,
    isMaxReached,
    progressPercent,
    formattedElapsed: formatTimerMMSS(elapsed),
    formattedRemaining: formatTimerMMSS(remaining),
    formattedMinRemaining: formatTimerMMSS(minRemaining),
    isRunning,
    startTimer,
    pauseTimer,
    resetTimer,
  };
}


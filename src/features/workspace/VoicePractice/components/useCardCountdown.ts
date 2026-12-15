"use client";

/**
 * useCardCountdown — shared "3… 2… 1… Start!" flow for the level-based
 * practice components (Speed Drill LevelView & Vocabulary DailyVocabulary).
 *
 * Contract:
 *  - run() plays the visual countdown; the caller's `onStart` fires exactly
 *    when "Start!" is displayed — only then does the component begin actively
 *    listening/evaluating speech.
 *  - stop() cancels a pending countdown (e.g. user left the card).
 *  - Attempts policy: every card must be attempted; after
 *    MAX_ATTEMPTS_PER_CARD failed attempts the caller records the attempt and
 *    moves on. AUTO_RETRY_AFTER_FAIL_MS gives the candidate a breather before
 *    the next automatic attempt (cancelled by stop()/user action).
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { useLatest } from "@/lib/gemini-live/useLatest";

/** 3 → 2 → 1 → Start! — 700 ms per step. */
const COUNTDOWN_STEP_MS = 700;
/** "Start!" stays visible briefly while listening begins underneath. */
const START_HOLD_MS = 600;

/** Every card must be attempted; force-advance after this many failed tries. */
export const MAX_ATTEMPTS_PER_CARD = 3;
/** Breather before the next automatic attempt after a failed one. */
export const AUTO_RETRY_AFTER_FAIL_MS = 2500;

export type CountdownValue = 3 | 2 | 1 | "start" | null;

export function useCardCountdown(onStart: () => void) {
  const [count, setCount] = useState<CountdownValue>(null);
  const timersRef = useRef<number[]>([]);
  const onStartRef = useLatest(onStart);

  const clearTimers = useCallback(() => {
    for (const t of timersRef.current) window.clearTimeout(t);
    timersRef.current = [];
  }, []);

  /** Cancel the countdown entirely (no listening starts). */
  const stop = useCallback(() => {
    clearTimers();
    setCount(null);
  }, [clearTimers]);

  /** Play 3…2…1…Start! and begin listening at the "Start!" beat. */
  const run = useCallback(() => {
    clearTimers();
    setCount(3);
    timersRef.current.push(window.setTimeout(() => setCount(2), COUNTDOWN_STEP_MS));
    timersRef.current.push(window.setTimeout(() => setCount(1), COUNTDOWN_STEP_MS * 2));
    // Active listening/evaluation starts exactly at the "Start!" beat.
    timersRef.current.push(window.setTimeout(() => {
      setCount("start");
      onStartRef.current();
    }, COUNTDOWN_STEP_MS * 3));
    timersRef.current.push(
      window.setTimeout(() => setCount(null), COUNTDOWN_STEP_MS * 3 + START_HOLD_MS),
    );
  }, [clearTimers, onStartRef]);

  /** Schedule an automatic retry after a failed attempt (cancelable). */
  const scheduleRetry = useCallback((onRetry: () => void): void => {
    clearTimers();
    timersRef.current.push(window.setTimeout(onRetry, AUTO_RETRY_AFTER_FAIL_MS));
  }, [clearTimers]);

  useEffect(() => () => clearTimers(), [clearTimers]);

  return { count, run, stop, scheduleRetry };
}

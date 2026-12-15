"use client";

import { useEffect, useRef, useState } from "react";

export interface UseCountdownClockOptions {
  /**
   * Budget mode: tick down from this many seconds. Re-arms whenever
   * `durationSec` or `resetKey` changes. `<= 0` stays idle.
   */
  durationSec?: number;
  /**
   * Wall-clock mode (takes precedence over `durationSec`): absolute epoch-ms
   * deadline. Remaining time is derived from `Date.now()` every tick, so a
   * delayed tick (background tab, slow main thread) cannot make the clock
   * drift. Re-arms whenever the value changes. `<= 0` stays idle.
   */
  deadlineMs?: number;
  /** Bump to re-arm the clock in budget mode. */
  resetKey?: number;
  /** Fires exactly once per arm cycle when the countdown reaches zero. */
  onTimeout?: () => void;
  /**
   * Fired with `true` on urgent transitions and when a short budget arms
   * (<= `urgentSecs` remaining). The consumer resets its derived urgent
   * state when it re-arms the clock.
   */
  onUrgent?: (urgent: boolean) => void;
  /** Remaining seconds at which the urgent state triggers. Default 10. */
  urgentSecs?: number;
  /** Poll rate in ms. Default 1000. */
  intervalMs?: number;
}

export interface CountdownClockState {
  /** Seconds left in the current arm cycle. */
  remaining: number;
  /** True after the count crossed `urgentSecs` (until the next arm). */
  urgent: boolean;
}

const secondsUntil = (deadlineMs: number): number =>
  Math.max(0, Math.round((deadlineMs - Date.now()) / 1000));

/**
 * Self-contained countdown clock logic (leaf-component building block).
 *
 * The tick lives entirely inside the caller's leaf: parents re-render only
 * on urgent/timeout transitions, never per tick. Re-arming derives new
 * state during render (React's recommended alternative to setState inside
 * an effect); the effect below only starts/stops the interval timer, an
 * external system. Callbacks are held in refs so callback identity churn
 * never re-arms the clock.
 */
export function useCountdownClock({
  durationSec = 0,
  deadlineMs,
  resetKey = 0,
  onTimeout,
  onUrgent,
  urgentSecs = 10,
  intervalMs = 1000,
}: UseCountdownClockOptions): CountdownClockState {
  const wallClock = typeof deadlineMs === "number";
  const idle = wallClock ? deadlineMs <= 0 : durationSec <= 0;
  const initialRemaining = idle
    ? 0
    : wallClock
      ? secondsUntil(deadlineMs)
      : Math.max(0, Math.floor(durationSec));
  const armKey = wallClock ? deadlineMs : durationSec;

  // Keep the last armed cycle in state, but never mutate state during render.
  // While the arm inputs are new, derive the fresh remaining value for this
  // render; the first tick of the new effect stamps the cycle into state.
  const [clock, setClock] = useState({
    armKey,
    resetKey,
    idle,
    remaining: initialRemaining,
  });
  const armChanged =
    clock.armKey !== armKey || clock.resetKey !== resetKey || clock.idle !== idle;
  const remaining = armChanged ? initialRemaining : clock.remaining;

  // Keep the latest callbacks without re-arming the clock.
  const onTimeoutRef = useRef(onTimeout);
  const onUrgentRef = useRef(onUrgent);
  useEffect(() => {
    onTimeoutRef.current = onTimeout;
  }, [onTimeout]);
  useEffect(() => {
    onUrgentRef.current = onUrgent;
  }, [onUrgent]);

  useEffect(() => {
    if (idle) return undefined;

    // All per-arm clock bookkeeping lives in this effect's closure, so a
    // re-arm gets a clean slate and no cross-cycle state leaks.
    let lastLeft = initialRemaining;
    let timeoutFired = false;
    let urgentFired = false;
    if (lastLeft <= urgentSecs) {
      urgentFired = true;
      onUrgentRef.current?.(true);
    }
    let intervalId: number | null = null;
    const tick = (): void => {
      lastLeft = wallClock
        ? secondsUntil(deadlineMs)
        : Math.max(0, lastLeft - 1);
      // Stamp the current arm so the derived `remaining` above stops falling
      // back to `initialRemaining` once the new cycle starts ticking.
      setClock({ armKey, resetKey, idle, remaining: lastLeft });
      if (timeoutFired) return;
      if (lastLeft <= urgentSecs && !urgentFired) {
        urgentFired = true;
        onUrgentRef.current?.(true);
      }
      if (lastLeft === 0) {
        timeoutFired = true;
        if (intervalId !== null) window.clearInterval(intervalId);
        intervalId = null;
        onTimeoutRef.current?.();
      }
    };
    intervalId = window.setInterval(tick, intervalMs);
    return () => {
      if (intervalId !== null) window.clearInterval(intervalId);
    };
    // `initialRemaining` is derived from the arm inputs, which the
    // dependency list already covers.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [armKey, resetKey, urgentSecs, intervalMs, idle]);

  return { remaining, urgent: !idle && remaining <= urgentSecs };
}

export default useCountdownClock;

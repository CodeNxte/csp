"use client";

import { useEffect, useRef, useState } from "react";

export type FocusViolationType = "hidden" | "blur";

export interface UseAssessmentFocusOptions {
  /**
   * Arm the guard only while the assessment phase is active. Arming resets
   * the violation counter; disarming removes every listener (clean
   * teardown).
   */
  active: boolean;
  /**
   * Focus-loss violations are deduplicated inside this window: a tab switch
   * typically fires `blur` AND `visibilitychange(hidden)` back to back, and
   * that pair counts as a single violation. `0` disables deduplication.
   */
  dedupeMs?: number;
  /** Called per recorded violation. Keep it stable or store it in a ref. */
  onViolation?: (type: FocusViolationType) => void;
}

export interface AssessmentFocusState {
  /** Number of recorded focus-loss violations for the current arming cycle. */
  violations: number;
  lastViolation: FocusViolationType | null;
}

/**
 * Tab-switch / blur guard for assessment flows.
 *
 * Listens to document `visibilitychange` and window `blur` only while
 * `active` is true, records focus-loss violations (deduplicated), and
 * returns the live violation count so the UI can surface it honestly.
 * Re-arms derive their counter reset during render (React's recommended
 * alternative to setState inside an effect); the effect below only manages
 * the listeners. The hook deliberately does not auto-submit or punish: it
 * detects, reports, and lets the assessment flow decide.
 */
export function useAssessmentFocus({
  active,
  dedupeMs = 1500,
  onViolation,
}: UseAssessmentFocusOptions): AssessmentFocusState {
  // Re-arm derivation: arming resets the counter during render.
  const [state, setState] = useState<{
    active: boolean;
    violations: number;
    lastViolation: FocusViolationType | null;
  }>({ active, violations: 0, lastViolation: null });
  if (state.active !== active) {
    setState({ active, violations: 0, lastViolation: null });
  }

  // Keep the latest callback without re-attaching listeners.
  const onViolationRef = useRef(onViolation);
  const lastRecordedAtRef = useRef(0);
  useEffect(() => {
    onViolationRef.current = onViolation;
  }, [onViolation]);

  useEffect(() => {
    if (!state.active || !active) return undefined;
    lastRecordedAtRef.current = 0;

    const record = (type: FocusViolationType): void => {
      const now = Date.now();
      if (dedupeMs > 0 && now - lastRecordedAtRef.current < dedupeMs) return;
      lastRecordedAtRef.current = now;
      setState((s) => ({ ...s, violations: s.violations + 1, lastViolation: type }));
      onViolationRef.current?.(type);
    };
    const handleVisibility = (): void => {
      if (document.hidden) record("hidden");
    };
    const handleBlur = (): void => {
      // Tab switches usually fire blur AND visibilitychange(hidden); the
      // dedupe window collapses that pair while a plain window blur
      // (e.g. clicking another window) is still caught.
      if (!document.hidden) record("blur");
    };
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("blur", handleBlur);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("blur", handleBlur);
    };
    // `state.active` mirrors `active` (render-derivation above).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, dedupeMs]);

  return { violations: state.violations, lastViolation: state.lastViolation };
}

export default useAssessmentFocus;

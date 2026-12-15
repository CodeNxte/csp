"use client";

import { Timer } from "lucide-react";
import { cn } from "@/lib/cn";
import { useCountdownClock } from "@/hooks/useCountdownClock";

const DEFAULT_URGENT_SECS = 10;

export interface TestCountdownProps {
  /**
   * Total budget in seconds. `<= 0` renders an idle chip and starts no
   * interval (the parent keeps the chip statically mounted when untimed).
   */
  durationSec: number;
  /** Bump to re-arm the clock with a fresh `durationSec` (extend time / recovery). */
  resetKey: number;
  /** Fires exactly once per arm cycle when the budget reaches zero. */
  onTimeout: () => void;
  /**
   * Fires only on urgent transitions (<= `urgentSecs` remaining), twice per
   * arm cycle at most - the parent re-render cost of running the clock is
   * zero except for those two transitions.
   */
  onUrgent?: (urgent: boolean) => void;
  /** Remaining seconds at which the urgent state triggers. Default 10. */
  urgentSecs?: number;
  className?: string;
}

/**
 * Self-contained test countdown clock (leaf component).
 *
 * Owns the 1Hz tick internally (via `useCountdownClock`) so the assessment
 * parent never re-renders while the clock runs; the parent re-renders at
 * most twice per arm cycle, on the urgent transitions it opts into.
 */
export function TestCountdown({
  durationSec,
  resetKey,
  onTimeout,
  onUrgent,
  urgentSecs = DEFAULT_URGENT_SECS,
  className,
}: TestCountdownProps) {
  const { remaining, urgent } = useCountdownClock({
    durationSec,
    resetKey,
    onTimeout,
    onUrgent,
    urgentSecs,
  });

  const label = `${String(Math.floor(remaining / 60)).padStart(2, "0")}:${String(remaining % 60).padStart(2, "0")}`;

  return (
    <span
      className={cn(
        "flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-sm font-bold tabular-nums shadow-xs",
        urgent ? "border-red-200 bg-red-50 text-red-700 animate-pulse" : "border-[#EFF6FF] bg-[#EFF6FF] text-[#2563EB]",
        className,
      )}
    >
      <Timer className="w-3.5 h-3.5" /> {label}
    </span>
  );
}

export default TestCountdown;

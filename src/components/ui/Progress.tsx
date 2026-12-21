"use client";

import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/cn";

export function LinearProgress({
  value,
  color = "gradient",
  height = "md",
  className,
  label,
}: {
  value: number;
  color?: "gradient" | "blue" | "purple" | "pink" | "success" | "warning" | "error";
  height?: "sm" | "md" | "lg";
  className?: string;
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const fill =
    color === "gradient"
      ? "bg-brand-gradient"
      : color === "blue"
        ? "bg-gradient-to-r from-[#3185F6] to-[#4361EE]"
        : color === "purple"
          ? "bg-gradient-to-r from-[#7138E8] to-[#9B4DFF]"
          : color === "pink"
            ? "bg-gradient-to-r from-[#9B4DFF] to-[#D94FEA]"
            : color === "success"
              ? "bg-gradient-to-r from-[#10B981] to-[#16B981]"
              : color === "warning"
                ? "bg-gradient-to-r from-[#F59E0B] to-[#FBBF24]"
                : "bg-gradient-to-r from-[#EF476F] to-[#F43F5E]";
  const h = height === "sm" ? "h-1.5" : height === "lg" ? "h-3" : "h-2.5";

  return (
    <div
      className={cn("w-full overflow-hidden rounded-full bg-[#EAF3FF]", h, className)}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
        className={cn("h-full rounded-full", fill)}
      />
    </div>
  );
}

export type RingVariant = "gradient" | "blue" | "indigo" | "purple" | "pink" | "success" | "warning";

const RING_STOPS: Record<RingVariant, [string, string, string]> = {
  gradient: ["#38BDF8", "#7138E8", "#D94FEA"],
  blue: ["#38BDF8", "#3185F6", "#4361EE"],
  indigo: ["#3185F6", "#4361EE", "#7138E8"],
  purple: ["#4361EE", "#7138E8", "#9B4DFF"],
  pink: ["#7138E8", "#9B4DFF", "#D94FEA"],
  success: ["#34D399", "#16B981", "#059669"],
  warning: ["#FBBF24", "#F59E0B", "#EA580C"],
};

export function CircularProgress({
  value,
  size = 136,
  strokeWidth = 11,
  label,
  sublabel,
  variant = "gradient",
  trackColor = "#EAF0FF",
  compact = false,
  color,
}: {
  value: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
  variant?: RingVariant;
  trackColor?: string;
  compact?: boolean;
  color?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;
  const gradId = React.useId();
  const [c1, c2, c3] = RING_STOPS[variant];

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90 drop-shadow-[0_4px_12px_rgba(113,56,232,0.12)]">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={c1} />
            <stop offset="52%" stopColor={c2} />
            <stop offset="100%" stopColor={c3} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color ?? trackColor}
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span
          className={cn(
            "font-extrabold text-[#111B55] tabular-nums leading-none",
            compact ? "text-base sm:text-lg" : "text-2xl sm:text-3xl",
          )}
        >
          {label ?? `${clamped}%`}
        </span>
        {sublabel && (
          <span
            className={cn(
              "font-semibold text-[#68739B] mt-1",
              compact ? "text-[10px]" : "text-[11px]",
            )}
          >
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
}


export type ProgressSize = "xs" | "sm" | "md" | "lg" | "none";
export type ProgressColor = "accent" | "ai" | "success" | "warning" | "danger" | "error";

export interface ProgressBarProps {
  value?: number;
  max?: number;
  size?: ProgressSize;
  color?: ProgressColor;
  className?: string;
  label?: string;
  [key: string]: unknown;
}

const PB_HEIGHTS: Record<ProgressSize, string> = {
  xs: "h-1.5",
  sm: "h-2",
  md: "h-2.5",
  lg: "h-3.5",
  none: "h-0",
};

const PB_FILL: Record<ProgressColor, string> = {
  accent: "bg-gradient-to-r from-[#2563EB] to-[#7C3AED]",
  ai: "bg-gradient-to-r from-[#7C3AED] to-[#D94FEA]",
  success: "bg-gradient-to-r from-[#10B981] to-[#16B981]",
  warning: "bg-gradient-to-r from-[#F59E0B] to-[#FBBF24]",
  danger: "bg-gradient-to-r from-[#EF476F] to-[#F43F5E]",
  error: "bg-gradient-to-r from-[#EF476F] to-[#F43F5E]",
};

export function ProgressBar({
  value = 0,
  max,
  size = "md",
  color = "accent",
  className,
  label,
  ...rest
}: ProgressBarProps) {
  const total = max !== undefined && max > 0 ? max : 100;
  const clamped = Math.round(Math.min(total, Math.max(0, Number(value) || 0)));
  const pct = Math.round((clamped / total) * 100);
  const heights = PB_HEIGHTS[size ?? "md"];
  return (
    <div
      className={cn("w-full overflow-hidden rounded-full bg-[#EAF3FF]", heights, className)}
      role={label ? "progressbar" : undefined}
      aria-label={label}
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      {...rest}
    >
      <div
        className={cn("h-full rounded-full transition-all duration-500 ease-out", PB_FILL[color] ?? PB_FILL.accent)}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}



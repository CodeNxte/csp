"use client";

import React from "react";
import { cn } from "@/lib/cn";

export function LinearProgress({
  value,
  color = "gradient",
  height = "md",
  className,
  label,
}: {
  value: number;
  color?: "gradient" | "blue" | "purple" | "success" | "warning" | "error";
  height?: "sm" | "md" | "lg";
  className?: string;
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const fill =
    color === "gradient"
      ? "bg-brand-gradient"
      : color === "blue"
        ? "bg-[#3185F6]"
        : color === "purple"
          ? "bg-[#7138E8]"
          : color === "success"
            ? "bg-[#16B981]"
            : color === "warning"
              ? "bg-[#F59E0B]"
              : "bg-[#EF476F]";
  const h = height === "sm" ? "h-1.5" : height === "lg" ? "h-3" : "h-2";

  return (
    <div
      className={cn("w-full overflow-hidden rounded-full bg-[#EAF3FF]", h, className)}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <div
        className={cn("h-full rounded-full transition-all duration-500", fill)}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

export function CircularProgress({
  value,
  size = 136,
  strokeWidth = 11,
  label,
  sublabel,
}: {
  value: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;
  const gradId = React.useId();

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3185F6" />
            <stop offset="55%" stopColor="#7138E8" />
            <stop offset="100%" stopColor="#D94FEA" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#EAF3FF"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-2xl sm:text-3xl font-extrabold text-[#111B55] tabular-nums leading-none">
          {label ?? `${clamped}%`}
        </span>
        {sublabel && (
          <span className="text-[11px] font-semibold text-[#68739B] mt-1">{sublabel}</span>
        )}
      </div>
    </div>
  );
}

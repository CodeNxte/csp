"use client";
import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export type ProgressSize = "xs" | "sm" | "md" | "lg";

export type ProgressColor = "accent" | "ai" | "success" | "warning" | "danger" | "error";

export interface ProgressBarProps extends HTMLAttributes<HTMLDivElement> {
  value?: number;
  size?: ProgressSize;
  className?: string;
  color?: ProgressColor;
  label?: string;
}

export interface CircularProgressProps {
  value?: number;
  size?: number;
  strokeWidth?: number;
  className?: string;
  color?: ProgressColor;
  label?: ReactNode;
}

const colorClasses: Record<ProgressColor, string> = {
  success: "bg-[#16A34A]",
  warning: "bg-[#F59E0B]",
  danger: "bg-[#DC2626]",
  error: "bg-[#DC2626]",
  accent: "bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7]",
  ai: "bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7]",
};

const strokeClasses: Record<ProgressColor, string> = {
  success: "stroke-[#16A34A]",
  warning: "stroke-[#F59E0B]",
  danger: "stroke-[#DC2626]",
  error: "stroke-[#DC2626]",
  accent: "stroke-[#2563EB]",
  ai: "stroke-[#8B5CF6]",
};

export function ProgressBar({
  value = 0,
  size = "md",
  color = "accent",
  className,
  label,
  ...rest
}: ProgressBarProps) {
  const heights: Record<ProgressSize, string> = {
    xs: "h-1.5",
    sm: "h-2",
    md: "h-2.5",
    lg: "h-3.5",
  };
  const clamped = Math.round(Math.min(100, Math.max(0, Number(value) || 0)));
  const fillClass = colorClasses[color] || colorClasses.accent;

  return (
    <div
      className={cn(
        "w-full overflow-hidden rounded-full bg-indigo-100/70",
        heights[size],
        className,
      )}
      role={label ? "progressbar" : undefined}
      aria-label={label}
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      {...rest}
    >
      <div
        className={cn("h-full rounded-full transition-all duration-500 ease-out", fillClass)}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

export function CircularProgress({
  value = 0,
  size = 100,
  strokeWidth = 7,
  color = "accent",
  className,
  label,
}: CircularProgressProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const clamped = Math.round(Math.min(100, Math.max(0, Number(value) || 0)));
  const offset = circumference - (clamped / 100) * circumference;
  const strokeClass = strokeClasses[color] || strokeClasses.accent;
  const useBrandGrad = color === "accent" || color === "ai";

  return (
    <div className={cn("relative inline-flex items-center justify-center", className)}>
      <svg width={size} height={size} className="-rotate-90">
        {useBrandGrad && (
          <defs>
            <linearGradient id="ui-circular-brand-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#2563EB" />
              <stop offset="55%" stopColor="#6366F1" />
              <stop offset="100%" stopColor="#D946EF" />
            </linearGradient>
          </defs>
        )}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className="stroke-indigo-100/75"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          stroke={useBrandGrad ? "url(#ui-circular-brand-grad)" : undefined}
          className={useBrandGrad ? undefined : strokeClass}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 0.8s cubic-bezier(0.22, 1, 0.36, 1)" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-extrabold tabular-nums text-2xl text-[#11183F]">{clamped}%</span>
        {label && <span className="text-[10px] font-semibold text-[#64748B] -mt-0.5">{label}</span>}
      </div>
    </div>
  );
}

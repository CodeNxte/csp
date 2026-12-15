"use client";

import { useId } from "react";
import { cn } from "@/lib/cn";

interface ProgressRingProps {
  value: number;
  size?: number;
  strokeWidth?: number;
  openBottom?: boolean;
  label?: string;
  sublabel?: string;
  valueClassName?: string;
  className?: string;
  gradientColors?: [string, string, string];
}

/**
 * Crisp SVG Gradient Radial Progress Ring matching Overview & CareerScore™ gauges.
 */
export function ProgressRing({
  value,
  size = 110,
  strokeWidth = 10,
  openBottom = false,
  label,
  sublabel,
  valueClassName,
  className,
  gradientColors = ["#38BDF8", "#6366F1", "#D946EF"],
}: ProgressRingProps) {
  const gradId = useId();
  const safeVal = Math.max(0, Math.min(100, value));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  // Open-bottom arc (~260deg sweep) matches Overview "Your Career Score" & CareerScore™ ring
  const arcFraction = openBottom ? 265 / 360 : 1;
  const arcLength = circumference * arcFraction;
  const filledLength = arcLength * (safeVal / 100);
  const rotation = openBottom ? 137.5 : -90;

  return (
    <div
      className={cn("relative inline-flex items-center justify-center select-none", className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="overflow-visible">
        <defs>
          <linearGradient id={gradId} gradientUnits="userSpaceOnUse" x1="0" y1={size * 0.65} x2={size} y2={size * 0.35}>
            <stop offset="0%" stopColor={gradientColors[0]} />
            <stop offset="50%" stopColor={gradientColors[1]} />
            <stop offset="100%" stopColor={gradientColors[2]} />
          </linearGradient>
        </defs>

        {/* Background Track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#E8EEFA"
          strokeWidth={strokeWidth}
          strokeDasharray={`${arcLength} ${circumference}`}
          strokeLinecap="round"
          transform={`rotate(${rotation} ${size / 2} ${size / 2})`}
        />

        {/* Active Gradient Arc */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={strokeWidth}
          strokeDasharray={`${Math.max(filledLength, safeVal > 0 ? strokeWidth * 0.6 : 0)} ${circumference}`}
          strokeLinecap="round"
          transform={`rotate(${rotation} ${size / 2} ${size / 2})`}
          className="transition-all duration-700 ease-out"
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className={cn("cs-tabular font-extrabold tracking-tight text-[#11183F]", valueClassName ?? "text-xl")}>
          {label ?? `${safeVal}%`}
        </span>
        {sublabel && (
          <span className="text-xs font-semibold text-[#6B7599] leading-none mt-0.5">{sublabel}</span>
        )}
      </div>
    </div>
  );
}

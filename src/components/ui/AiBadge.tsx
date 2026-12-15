"use client";

import type { ReactNode } from "react";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/cn";

export interface AiBadgeProps {
  children: ReactNode;
  className?: string;
  showIcon?: boolean;
  variant?: "soft" | "gradient";
}

/**
 * Standardized AI visual badge:
 * - Soft Lavender (#F5F0FF surface, #DDD0FF border, #6D28D9 text, #8B5CF6 icon)
 * - Gradient (#8B5CF6 -> #D946EF with white text)
 */
export function AiBadge({ children, className, showIcon = true, variant = "soft" }: AiBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wide",
        variant === "gradient"
          ? "bg-[linear-gradient(105deg,#8B5CF6_0%,#D946EF_100%)] text-white shadow-xs"
          : "border border-[#DDD0FF] bg-[#F5F0FF] text-[#6D28D9]",
        className,
      )}
    >
      {showIcon && (
        <Sparkles
          className={cn("h-3 w-3 shrink-0", variant === "gradient" ? "text-white" : "text-[#8B5CF6]")}
          aria-hidden
        />
      )}
      <span>{children}</span>
    </span>
  );
}

export default AiBadge;

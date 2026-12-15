"use client";

import type { ReactNode } from "react";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/cn";

export interface AiInsightPanelProps {
  title?: string;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}

/**
 * Reusable AI insight container using the centralized AI visual identity:
 * Soft Lavender surface (#F5F0FF), Purple border (#DDD0FF), Violet emphasis (#6D28D9),
 * and subtle AI gradient badge.
 */
export function AiInsightPanel({
  title = "AI Insight",
  children,
  action,
  className,
}: AiInsightPanelProps) {
  return (
    <div
      className={cn(
        "rounded-[16px] border border-[#DDD0FF] bg-[#F5F0FF] p-4 sm:p-5 text-[#1E293B] shadow-card",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#6D28D9]">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-[linear-gradient(105deg,#8B5CF6_0%,#D946EF_100%)] text-white">
            <Sparkles className="h-3.5 w-3.5" aria-hidden />
          </span>
          <span>{title}</span>
        </div>
        {action}
      </div>
      <div className="text-xs sm:text-sm leading-relaxed text-[#1E293B]">{children}</div>
    </div>
  );
}

export default AiInsightPanel;

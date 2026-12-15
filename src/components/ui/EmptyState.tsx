"use client";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

export interface EmptyStateProps {
  icon?: LucideIcon;
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
  compact?: boolean;
}

export function EmptyState({
  icon: Icon,
  title = "Nothing here yet",
  description,
  action,
  className,
  compact,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center rounded-2xl border border-indigo-100/70 bg-indigo-50/50",
        compact ? "px-4 py-6" : "px-5 py-12",
        className,
      )}
    >
      {Icon && (
        <div
          className={cn(
            "mb-4 flex items-center justify-center rounded-full border border-indigo-100 bg-white/90 text-[#4F46E5] shadow-2xs",
            compact ? "mb-2.5 h-10 w-10" : "h-12 w-12",
          )}
        >
          <Icon className={cn(compact ? "h-5 w-5" : "h-6 w-6")} aria-hidden />
        </div>
      )}
      <p className={cn("font-bold text-[#0F172A]", compact ? "text-sm" : "text-base")}>{title}</p>
      {description && (
        <p className={cn("mt-1 max-w-sm text-[#64748B] leading-relaxed", compact ? "text-xs" : "text-sm")}>
          {description}
        </p>
      )}
      {action && <div className={cn("mt-4", compact && "mt-3")}>{action}</div>}
    </div>
  );
}

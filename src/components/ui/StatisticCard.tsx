import React from "react";
import { cn } from "@/lib/cn";

export function StatisticCard({
  label,
  value,
  subtext,
  icon,
  tone = "blue",
  gradient = false,
  className,
}: {
  label: string;
  value: string | number;
  subtext?: string;
  icon?: React.ReactNode;
  tone?: "blue" | "purple" | "pink" | "success" | "warning";
  gradient?: boolean;
  className?: string;
}) {
  const iconTone =
    tone === "purple"
      ? "bg-[#F0EBFF] text-[#7138E8]"
      : tone === "pink"
        ? "bg-[#FBEAFF] text-[#D94FEA]"
        : tone === "success"
          ? "bg-[#16B981]/12 text-[#16B981]"
          : tone === "warning"
            ? "bg-[#F59E0B]/12 text-[#F59E0B]"
            : "bg-[#EAF3FF] text-[#3185F6]";

  return (
    <div
      className={cn(
        "rounded-[18px] border p-5 transition-all duration-150",
        gradient
          ? "bg-brand-gradient text-white border-transparent shadow-soft"
          : "bg-white border-[#E1E5F5] shadow-card hover:border-[#3185F6]/35",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p
            className={cn(
              "text-xs font-semibold tracking-wide uppercase",
              gradient ? "text-white/80" : "text-[#68739B]",
            )}
          >
            {label}
          </p>
          <p
            className={cn(
              "mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums",
              gradient ? "text-white" : "text-[#111B55]",
            )}
          >
            {value}
          </p>
          {subtext && (
            <p className={cn("mt-1 text-xs", gradient ? "text-white/85" : "text-[#68739B]")}>
              {subtext}
            </p>
          )}
        </div>
        {icon && (
          <div
            className={cn(
              "h-10 w-10 rounded-xl flex items-center justify-center shrink-0",
              gradient ? "bg-white/20 text-white" : iconTone,
            )}
          >
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}

import React from "react";
import { cn } from "@/lib/cn";

export function StatisticCard({
  label,
  value,
  subtext,
  icon,
  tone = "blue",
  gradient = false,
  compactValue = false,
  className,
}: {
  label: string;
  value: string | number;
  subtext?: string;
  icon?: React.ReactNode;
  tone?: "blue" | "purple" | "pink" | "success" | "warning";
  gradient?: boolean;
  compactValue?: boolean;
  className?: string;
}) {
  const iconTone =
    tone === "purple"
      ? "bg-gradient-to-br from-[#F0EBFF] to-[#E5DBFF] text-[#7138E8] border border-[#7138E8]/15"
      : tone === "pink"
        ? "bg-gradient-to-br from-[#FBEAFF] to-[#F3D8FF] text-[#C026D3] border border-[#D94FEA]/15"
        : tone === "success"
          ? "bg-gradient-to-br from-[#E6FAF3] to-[#C8F3E5] text-[#0F8C61] border border-[#16B981]/20"
          : tone === "warning"
            ? "bg-gradient-to-br from-[#FFF6E5] to-[#FFE7BA] text-[#D97706] border border-[#F59E0B]/20"
            : "bg-gradient-to-br from-[#EAF3FF] to-[#D8E9FF] text-[#3185F6] border border-[#3185F6]/15";

  return (
    <div
      className={cn(
        "rounded-[20px] border p-5 transition-all duration-200 hover:-translate-y-0.5 flex flex-col justify-between",
        gradient
          ? "bg-brand-gradient text-white border-transparent shadow-soft-lg"
          : "bg-white/95 backdrop-blur-xs border-[#E1E5F5] shadow-card hover:border-[#3185F6]/35 hover:shadow-card-hover",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p
            className={cn(
              "text-[11px] font-bold tracking-wider uppercase",
              gradient ? "text-white/80" : "text-[#68739B]",
            )}
          >
            {label}
          </p>
          <p
            className={cn(
              "mt-2 font-extrabold tracking-tight tabular-nums leading-tight",
              compactValue ? "text-lg sm:text-xl" : "text-2xl sm:text-3xl",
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
              "h-11 w-11 rounded-2xl flex items-center justify-center shrink-0",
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

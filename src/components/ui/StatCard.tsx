"use client";
import { useEffect, useRef, useState, memo } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

export type StatCardColor = "primary" | "ai" | "success" | "warning" | "danger";

export interface StatCardProps {
  label: ReactNode;
  value?: number;
  unit?: string;
  icon?: LucideIcon;
  trend?: ReactNode;
  trendUp?: boolean;
  color?: StatCardColor;
  delay?: number;
  hint?: ReactNode;
  sub?: ReactNode;
  className?: string;
}

const colorMap: Record<StatCardColor, string> = {
  primary: "text-[#2563EB] bg-[#EFF6FF] border-[#C7D9FF]",
  ai: "text-[#6D28D9] bg-[#F5F0FF] border-[#DDD0FF]",
  success: "text-[#16A34A] bg-[#16A34A]/10 border-[#16A34A]/25",
  warning: "text-[#D97706] bg-[#F59E0B]/10 border-[#F59E0B]/25",
  danger: "text-[#DC2626] bg-[#DC2626]/10 border-[#DC2626]/25",
};

function StatCardInner({
  label,
  value = 0,
  unit = "",
  icon: Icon,
  trend,
  trendUp = true,
  color = "primary",
  delay = 0,
  hint,
  sub,
  className,
}: StatCardProps) {
  const [display, setDisplay] = useState(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const duration = 700;
    const start = performance.now() + delay;
    const tick = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - start) / duration));
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(value * eased));
      if (progress < 1) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [value, delay]);

  const colors = colorMap[color] || colorMap.primary;

  return (
    <div
      className={cn(
        "group relative h-full flex flex-col justify-between overflow-hidden rounded-[16px] border border-[#E2E8F0] bg-white p-5 shadow-card transition-all duration-200 hover:border-[#C7D9FF] hover:shadow-card-hover",
        className,
      )}
    >
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">{label}</p>
          <p className="mt-2 text-2xl sm:text-3xl font-extrabold tabular-nums tracking-tight text-[#11183F]">
            {display}
            {unit && <span className="ml-0.5 text-base font-bold text-[#2563EB]">{unit}</span>}
          </p>
          {sub && <p className="mt-1 text-xs text-[#64748B]">{sub}</p>}
        </div>
        <div className="flex flex-col items-end gap-2 shrink-0">
          {Icon && (
            <div className={cn("flex h-10 w-10 items-center justify-center rounded-[12px] border", colors)}>
              <Icon className="h-5 w-5" aria-hidden />
            </div>
          )}
          {trend && (
            <span
              className={cn(
                "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-semibold border",
                trendUp
                  ? "bg-[#16A34A]/10 text-[#16A34A] border-[#16A34A]/25"
                  : "bg-[#DC2626]/10 text-[#DC2626] border-[#DC2626]/25",
              )}
            >
              {trendUp ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
              {trend}
            </span>
          )}
        </div>
      </div>
      {hint && <p className="relative mt-3 text-[11px] text-[#64748B]">{hint}</p>}
    </div>
  );
}

export const StatCard = memo(StatCardInner);

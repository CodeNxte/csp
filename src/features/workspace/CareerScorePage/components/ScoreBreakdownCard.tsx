"use client";

import { ArrowRight, Code2, Calculator, FileText, MessageSquare, Brain } from "lucide-react";
import BarChartIcon from "@/features/workspace/CareerScorePage/components/BarChartIcon";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

/** One scored dimension in the breakdown grid. */
export interface BreakdownItem {
  key?: string;
  label: string;
  /** 0-100. */
  value: number;
  weight?: string;
  icon?: LucideIcon;
  color?: string;
  /** When set, the card exposes a direct 1-click improve CTA. */
  path?: string;
}

export interface ScoreBreakdownCardProps {
  breakdownList?: BreakdownItem[] | null;
  /** Count-up values parallel to breakdownList. */
  animatedBars?: Array<number | null>;
  onNavigate: (path: string) => void;
}

/** Status band for a single dimension value. */
function statusFor(value: number | null | undefined): { label: string; className: string } {
  const v = typeof value === "number" ? value : 0;
  if (v >= 70) {
    return {
      label: "Strong",
      className: "bg-[#ECFDF5] text-[#16A34A] border border-[#BBF7D0]",
    };
  }
  if (v >= 40) {
    return {
      label: "On track",
      className: "bg-[#EFF6FF] text-[#2563EB] border border-[#C7D9FF]",
    };
  }
  return {
    label: "Needs focus",
    className: "bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]",
  };
}

function visualForPillar(item: BreakdownItem): {
  Icon: LucideIcon;
  iconBg: string;
  iconColor: string;
  shortLabel: string;
} {
  const key = (item.key || item.label).toLowerCase();
  if (key.includes("skill")) {
    return {
      Icon: Code2,
      iconBg: "bg-[#EFF6FF] border border-[#C7D9FF]",
      iconColor: "text-[#2563EB]",
      shortLabel: "Skill",
    };
  }
  if (key.includes("resume") || key.includes("ats")) {
    return {
      Icon: FileText,
      iconBg: "bg-[#F3EFFF] border border-[#DDD0FF]",
      iconColor: "text-[#6D28D9]",
      shortLabel: "Resume ATS",
    };
  }
  if (key.includes("comm") || key.includes("voice") || key.includes("speak")) {
    return {
      Icon: MessageSquare,
      iconBg: "bg-[#EFF6FF] border border-[#C7D9FF]",
      iconColor: "text-[#2563EB]",
      shortLabel: "Communication",
    };
  }
  if (key.includes("aptitude")) {
    return {
      Icon: Calculator,
      iconBg: "bg-[#F3EFFF] border border-[#DDD0FF]",
      iconColor: "text-[#6D28D9]",
      shortLabel: "Aptitude",
    };
  }
  return {
    Icon: item.icon || Brain,
    iconBg: "bg-[#EFF6FF] border border-[#C7D9FF]",
    iconColor: "text-[#2563EB]",
    shortLabel: item.label.replace(" Score", ""),
  };
}

export default function ScoreBreakdownCard({
  breakdownList,
  animatedBars,
  onNavigate,
}: ScoreBreakdownCardProps) {
  const items: BreakdownItem[] =
    Array.isArray(breakdownList) && breakdownList.length > 0 ? breakdownList : [];

  return (
    <section id="diagnostic-breakdown" className="space-y-3.5">
      <div>
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#C7D9FF] bg-[#EFF6FF] text-[#2563EB]">
            <BarChartIcon />
          </div>
          <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-[#11183F]">
            4-Pillar Diagnostic Breakdown
          </h2>
        </div>
        <p className="mt-0.5 text-xs text-[#64748B]">
          Launch any module directly to raise its weighted pillar
        </p>
      </div>

      <div className="grid auto-rows-fr grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {items.map((item: BreakdownItem, i: number) => {
          const barVal =
            animatedBars?.[i] !== undefined && animatedBars[i] !== null
              ? animatedBars[i]
              : item.value;
          const numericVal = Math.min(100, Math.max(0, Number(barVal) || 0));
          const status = statusFor(numericVal);
          const { Icon, iconBg, iconColor, shortLabel } = visualForPillar(item);

          return (
            <div
              key={item.label}
              className="flex h-full flex-col justify-between rounded-[18px] border border-[#E2E8F0] bg-white p-4 sm:p-5 shadow-[0_2px_12px_rgba(30,64,175,0.05)] transition-all duration-200 hover:border-[#C7D9FF] hover:shadow-[0_8px_22px_rgba(37,99,235,0.09)]"
            >
              <div>
                <div className="flex items-center gap-3">
                  <div
                    className={cn(
                      "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                      iconBg,
                      iconColor,
                    )}
                  >
                    <Icon className="h-5 w-5" aria-hidden />
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-extrabold text-[#11183F]">{item.label}</h3>
                    {item.weight && (
                      <p className="text-[11px] font-medium text-[#64748B]">{item.weight}</p>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2">
                  <span className="text-[26px] font-extrabold leading-none tabular-nums text-[#11183F]">
                    {numericVal}%
                  </span>
                  <span
                    className={cn(
                      "inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                      status.className,
                    )}
                  >
                    {status.label}
                  </span>
                </div>
              </div>

              {item.path && (
                <button
                  type="button"
                  onClick={() => onNavigate(item.path as string)}
                  className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[linear-gradient(105deg,#2563EB_0%,#6D28D9_55%,#D946EF_100%)] px-4 py-2 text-xs font-bold text-white shadow-[0_5px_14px_rgba(37,99,235,0.22)] transition-all duration-200 hover:brightness-105 hover:shadow-[0_8px_20px_rgba(109,40,217,0.28)] active:scale-[0.98] cursor-pointer"
                >
                  Improve {shortLabel} <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

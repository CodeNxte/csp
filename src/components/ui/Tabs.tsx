"use client";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

export type TabsVariant = "underline" | "pill" | "segmented";

export interface TabItem {
  id: string;
  label: ReactNode;
  icon?: LucideIcon;
  badge?: ReactNode;
  shortcut?: string;
  disabled?: boolean;
  reason?: string;
  active?: boolean;
  onClick?: () => void;
  children?: ReactNode;
}

export interface TabsProps {
  tabs?: TabItem[];
  active?: string;
  onChange?: (id: string) => void;
  variant?: TabsVariant;
  className?: string;
  tabClassName?: string;
}

export function Tabs({
  tabs = [],
  active,
  onChange,
  variant = "underline",
  className,
  tabClassName,
}: TabsProps) {
  return (
    <div
      className={cn(
        variant === "segmented" &&
          "flex w-fit max-w-full items-center gap-1 overflow-x-auto no-scrollbar rounded-full border border-indigo-100/80 bg-white/85 backdrop-blur-md p-1 shadow-[0_4px_16px_rgba(99,102,241,0.06)]",
        variant === "pill" && "flex flex-wrap items-center gap-1.5 rounded-full border border-indigo-100/80 bg-white/85 backdrop-blur-md p-1 shadow-[0_4px_16px_rgba(99,102,241,0.06)] w-fit max-w-full",
        variant === "underline" && "flex items-center gap-1.5 overflow-x-auto p-1 no-scrollbar sm:flex-wrap",
        className,
      )}
      role="tablist"
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = active === tab.id;
        const isDisabled = tab.disabled;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            disabled={isDisabled}
            title={tab.reason}
            onClick={() => {
              if (isDisabled) return;
              if (tab.onClick) tab.onClick();
              onChange?.(tab.id);
            }}
            className={cn(
              variant === "underline"
                ? cn(
                    "flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-all duration-200 sm:text-sm shrink-0 whitespace-nowrap cursor-pointer",
                    isActive
                      ? "border-transparent bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white shadow-md shadow-indigo-500/25"
                      : "border-indigo-100/80 bg-white/90 text-[#475569] hover:border-indigo-200 hover:bg-indigo-50/50 hover:text-indigo-700",
                    isDisabled && "opacity-50 cursor-not-allowed pointer-events-none",
                  )
                : variant === "pill"
                  ? cn(
                      "flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-200 sm:text-sm cursor-pointer shrink-0",
                      isActive
                        ? "bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white shadow-md shadow-indigo-500/25"
                        : "text-[#475569] hover:bg-indigo-50/70 hover:text-indigo-700",
                      isDisabled && "opacity-50 cursor-not-allowed pointer-events-none",
                    )
                  : cn(
                      "flex items-center gap-2 rounded-full px-4 py-1.5 text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer shrink-0 whitespace-nowrap",
                      isActive
                        ? "bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white shadow-md shadow-indigo-500/25"
                        : "text-[#475569] hover:bg-indigo-50/70 hover:text-[#1E1B4B]",
                      isDisabled && "opacity-50 cursor-not-allowed pointer-events-none",
                    ),
              tabClassName,
            )}
          >
            {Icon && (
              <Icon
                className={cn(
                  "h-4 w-4 shrink-0 transition-colors",
                  isActive ? "text-white" : "text-[#64748B]",
                )}
              />
            )}
            <span>{tab.label}</span>
            {tab.badge !== undefined && tab.badge !== null && (
              <span
                className={cn(
                  "min-w-[18px] rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none text-center",
                  isActive ? "bg-white/20 text-white" : "bg-[#EEF2FF] text-[#2563EB]",
                )}
              >
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

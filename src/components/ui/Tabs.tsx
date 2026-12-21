"use client";

import React from "react";
import { cn } from "@/lib/cn";
import type { LucideIcon } from "lucide-react";
import { renderIcon } from "@/lib/render-icon";

export interface TabOption {
  id: string;
  label: React.ReactNode;
  badge?: string | number | React.ReactNode;
  icon?: React.ReactNode | LucideIcon;
}

export interface TabItem {
  id: string;
  label: React.ReactNode;
  icon?: React.ReactNode | LucideIcon;
  badge?: React.ReactNode;
  shortcut?: string;
  disabled?: boolean;
  reason?: string;
  active?: boolean;
  onClick?: () => void;
  children?: React.ReactNode;
}

export function Tabs({
  tabs,
  activeId,
  active,
  onChange,
  variant,
  className,
}: {
  tabs: TabOption[];
  activeId?: string;
  active?: string;
  onChange: (id: string) => void;
  variant?: string;
  className?: string;
}) {
  const currentId = activeId ?? active ?? "";
  return (
    <div
      role="tablist"
      className={cn(
        "inline-flex flex-wrap items-center gap-1 rounded-full border border-[#E1E5F5] bg-white p-1 shadow-xs",
        className,
      )}
    >
      {tabs.map((tab) => {
        const isActive = tab.id === currentId;
        return (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={cn(
              "inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer",
              isActive
                ? "bg-brand-gradient text-white shadow-sm"
                : "text-[#68739B] hover:text-[#111B55] hover:bg-[#F5F6FF]",
            )}
          >
            {renderIcon(tab.icon)}
            <span>{tab.label}</span>
            {tab.badge !== undefined && (
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums",
                  isActive ? "bg-white/25 text-white" : "bg-[#EAF3FF] text-[#3185F6]",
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

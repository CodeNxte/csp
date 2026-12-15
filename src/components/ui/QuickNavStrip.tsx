"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

export type QuickNavTone = "primary" | "outline" | "lavender";

export interface QuickNavButtonItem {
  id: string;
  label: string;
  icon: LucideIcon;
  tone?: QuickNavTone;
  active?: boolean;
  href?: string;
  onClick?: () => void;
  iconAccentClass?: string;
}

export interface QuickNavStripProps {
  items: QuickNavButtonItem[];
  ariaLabel?: string;
  className?: string;
}

export function QuickNavStrip({
  items,
  ariaLabel = "Quick navigation shortcuts",
  className,
}: QuickNavStripProps) {
  return (
    <nav
      aria-label={ariaLabel}
      className={cn("grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4", className)}
    >
      {items.map((item, idx) => {
        const Icon = item.icon;
        const resolvedTone: QuickNavTone =
          item.active
            ? "primary"
            : item.tone ?? (idx === 0 ? "primary" : idx === 2 ? "lavender" : "outline");

        const isPrimary = resolvedTone === "primary";
        const isLavender = resolvedTone === "lavender";

        const containerClasses = cn(
          "group flex items-center justify-between gap-3 rounded-[14px] px-4 py-2.5 min-h-[52px] text-left transition-all duration-200 cursor-pointer select-none",
          isPrimary
            ? "bg-[linear-gradient(105deg,#2563EB_0%,#6D28D9_55%,#D946EF_100%)] text-white shadow-[0_6px_18px_rgba(37,99,235,0.22)] hover:opacity-95 hover:-translate-y-0.5"
            : isLavender
            ? "border border-[#DDD0FF] bg-[linear-gradient(105deg,#F3EFFF_0%,#ECE4FF_100%)] text-[#11183F] shadow-card hover:border-[#C4B5FD] hover:shadow-card-hover hover:-translate-y-0.5"
            : "border border-[#E2E8F0] bg-[#FFFFFF] text-[#11183F] shadow-card hover:border-[#C7D9FF] hover:shadow-card-hover hover:-translate-y-0.5"
        );

        const iconBoxClasses = cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] transition-transform duration-200 group-hover:scale-105",
          isPrimary
            ? "bg-white/20 text-white border border-white/25"
            : isLavender
            ? "bg-[#FFFFFF]/80 text-[#6D28D9] border border-[#DDD0FF] shadow-2xs"
            : item.iconAccentClass || "bg-[#EEF4FF] text-[#2563EB] border border-[#C7D9FF]"
        );

        const inner = (
          <>
            <span className="flex items-center gap-3 min-w-0">
              <span className={iconBoxClasses}>
                <Icon className="h-[18px] w-[18px]" aria-hidden />
              </span>
              <span
                className={cn(
                  "truncate text-xs sm:text-sm font-bold tracking-tight",
                  isPrimary ? "text-white" : "text-[#11183F]"
                )}
              >
                {item.label}
              </span>
            </span>
            <ArrowRight
              className={cn(
                "h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5",
                isPrimary ? "text-white/90" : isLavender ? "text-[#6D28D9]" : "text-[#64748B] group-hover:text-[#2563EB]"
              )}
              aria-hidden
            />
          </>
        );

        if (item.href && !item.onClick) {
          return (
            <Link key={item.id} href={item.href} className={containerClasses}>
              {inner}
            </Link>
          );
        }

        return (
          <button
            key={item.id}
            type="button"
            onClick={item.onClick}
            className={containerClasses}
          >
            {inner}
          </button>
        );
      })}
    </nav>
  );
}

export default QuickNavStrip;

"use client";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

export interface SectionHeaderProps {
  title?: ReactNode;
  subtitle?: ReactNode;
  icon?: LucideIcon;
  action?: ReactNode;
  className?: string;
}

export function SectionHeader({ title, subtitle, icon: Icon, action, className }: SectionHeaderProps) {
  return (
    <div className={cn("flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between", className)}>
      <div className="flex items-center gap-3">
        {Icon && (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-[#C7D9FF] bg-[#EFF6FF] text-[#2563EB]">
            <Icon className="h-5 w-5" aria-hidden />
          </div>
        )}
        <div>
          {title && <h2 className="text-lg font-bold leading-tight tracking-tight text-[#11183F]">{title}</h2>}
          {subtitle && <p className="mt-0.5 text-sm text-[#64748B]">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

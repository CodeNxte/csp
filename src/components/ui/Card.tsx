import React from "react";
import { cn } from "@/lib/cn";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: "none" | "sm" | "md" | "lg";
  interactive?: boolean;
  tint?: "white" | "glass" | "lavender" | "blue" | "pink";
}

const PADDING: Record<NonNullable<CardProps["padding"]>, string> = {
  none: "p-0",
  sm: "p-4",
  md: "p-5 sm:p-6",
  lg: "p-6 sm:p-8",
};

const TINTS: Record<NonNullable<CardProps["tint"]>, string> = {
  white: "bg-white/90 backdrop-blur-xs border-[#E1E5F5]/90",
  glass: "bg-white/80 backdrop-blur-md border-white/90 ring-1 ring-[#E1E5F5]/80",
  lavender: "bg-gradient-to-br from-[#F0EBFF]/90 to-[#FBEAFF]/75 backdrop-blur-xs border-[#7138E8]/15",
  blue: "bg-gradient-to-br from-[#EAF3FF]/90 to-[#F0EBFF]/70 backdrop-blur-xs border-[#3185F6]/15",
  pink: "bg-gradient-to-br from-[#FBEAFF]/90 to-[#F0EBFF]/70 backdrop-blur-xs border-[#D94FEA]/15",
};

export function Card({
  className,
  padding = "md",
  interactive = false,
  tint = "white",
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "rounded-[20px] border shadow-card",
        TINTS[tint],
        PADDING[padding],
        interactive &&
          "transition-all duration-200 hover:-translate-y-0.5 hover:border-[#3185F6]/45 hover:shadow-card-hover",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  subtitle,
  action,
  icon,
  className,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-start justify-between gap-3 mb-4", className)}>
      <div className="flex items-start gap-3 min-w-0">
        {icon && (
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#EAF3FF] to-[#F0EBFF] border border-[#3185F6]/15 text-[#3185F6] flex items-center justify-center shrink-0">
            {icon}
          </div>
        )}
        <div className="min-w-0">
          <h2 className="text-[15px] sm:text-base font-extrabold text-[#111B55] tracking-tight truncate">
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs text-[#68739B] mt-0.5 line-clamp-2">{subtitle}</p>
          )}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

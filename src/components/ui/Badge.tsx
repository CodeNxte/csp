import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

export type BadgeColor =
  | "green"
  | "red"
  | "yellow"
  | "orange"
  | "purple"
  | "gray"
  | "blue"
  | "pink"
  | "indigo"
  | "xp"
  | "accent"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "ai";

export type BadgeSize = "xs" | "sm" | "md" | "lg";

const COLORS: Record<BadgeColor, string> = {
  green: "bg-emerald-100/80 text-emerald-700 ring-emerald-200/80",
  success: "bg-emerald-100/80 text-emerald-700 ring-emerald-200/80",
  red: "bg-rose-100/80 text-rose-600 ring-rose-200/80",
  danger: "bg-rose-100/80 text-rose-600 ring-rose-200/80",
  yellow: "bg-amber-100/80 text-amber-700 ring-amber-200/80",
  orange: "bg-amber-100/80 text-amber-700 ring-amber-200/80",
  warning: "bg-amber-100/80 text-amber-700 ring-amber-200/80",
  purple: "bg-indigo-50 text-indigo-600 ring-indigo-200/70",
  indigo: "bg-indigo-50 text-indigo-600 ring-indigo-200/70",
  xp: "bg-indigo-50 text-indigo-600 ring-indigo-200/70",
  ai: "bg-indigo-50 text-indigo-600 ring-indigo-200/70",
  pink: "bg-fuchsia-100/70 text-fuchsia-700 ring-fuchsia-200/80",
  gray: "bg-slate-100/80 text-[#64748B] ring-slate-200/80",
  blue: "bg-indigo-50 text-[#2563EB] ring-indigo-200/70",
  info: "bg-indigo-50 text-[#2563EB] ring-indigo-200/70",
  accent: "bg-indigo-50 text-[#2563EB] ring-indigo-200/70",
};

const SIZES: Record<BadgeSize, string> = {
  xs: "text-[10px] px-2.5 py-0.5 uppercase tracking-wider",
  sm: "text-xs px-3 py-0.5 font-semibold",
  md: "text-xs px-3 py-1 font-semibold",
  lg: "text-sm px-3.5 py-1.5 font-semibold",
};

export interface BadgeProps {
  children?: ReactNode;
  color?: BadgeColor;
  size?: BadgeSize;
  className?: string;
  dot?: boolean;
  icon?: LucideIcon;
}

export function Badge({
  children,
  color = "gray",
  size = "md",
  className,
  dot = false,
  icon: Icon,
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 font-semibold rounded-full whitespace-nowrap ring-1",
        COLORS[color] ?? COLORS.gray,
        SIZES[size],
        className,
      )}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />}
      {Icon && <Icon className="h-3 w-3 shrink-0" aria-hidden />}
      {children}
    </span>
  );
}

export default Badge;

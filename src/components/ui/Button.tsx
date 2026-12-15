"use client";

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

export type ButtonVariant =
  | "primary"
  | "gradient"
  | "secondary"
  | "tertiary"
  | "ai"
  | "success"
  | "destructive"
  | "danger"
  | "ghost"
  | "subtle"
  | "outline"
  | "icon"
  | "fab";

export type ButtonSize = "xs" | "sm" | "md" | "lg" | "xl";

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white shadow-md shadow-indigo-500/25 hover:brightness-105 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-indigo-500/30",
  gradient:
    "bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white shadow-md shadow-indigo-500/25 hover:brightness-105 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-indigo-500/30",
  secondary:
    "bg-white/90 backdrop-blur-sm border border-indigo-100 text-indigo-700 shadow-[0_2px_10px_rgba(99,102,241,0.06)] hover:border-indigo-200 hover:bg-indigo-50/60 hover:-translate-y-0.5",
  outline:
    "bg-white/90 backdrop-blur-sm border border-indigo-100 text-indigo-700 shadow-[0_2px_10px_rgba(99,102,241,0.06)] hover:border-indigo-200 hover:bg-indigo-50/60 hover:-translate-y-0.5",
  tertiary:
    "bg-transparent text-[#1E293B] hover:bg-indigo-50/70 hover:text-indigo-700",
  ghost:
    "bg-transparent text-[#64748B] hover:bg-indigo-50/70 hover:text-[#1E1B4B]",
  subtle:
    "bg-indigo-50 text-indigo-600 border border-indigo-100/80 hover:bg-indigo-100",
  ai:
    "bg-indigo-50 text-indigo-600 border border-indigo-100/80 hover:bg-indigo-100 shadow-[0_2px_10px_rgba(99,102,241,0.08)]",
  success:
    "bg-[#16A34A] text-white shadow-md shadow-emerald-500/20 hover:bg-[#15803D]",
  destructive:
    "bg-[#DC2626] text-white shadow-md shadow-rose-500/20 hover:bg-[#B91C1C]",
  danger:
    "bg-[#DC2626] text-white shadow-md shadow-rose-500/20 hover:bg-[#B91C1C]",
  icon:
    "bg-white/90 backdrop-blur-sm border border-indigo-100/80 text-[#64748B] hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-600 shadow-[0_2px_8px_rgba(99,102,241,0.05)]",
  fab:
    "bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white rounded-full shadow-lg shadow-indigo-500/30 hover:brightness-105 hover:scale-[1.03]",
};

const SIZES: Record<ButtonSize, string> = {
  xs: "h-7 px-3 text-xs gap-1.5",
  sm: "h-9 px-4 text-xs sm:text-sm gap-1.5",
  md: "h-10 px-5 text-sm gap-2",
  lg: "h-11 px-6 text-sm sm:text-base gap-2",
  xl: "h-12 px-7 text-base gap-2.5",
};

const ICON_SIZES: Record<ButtonSize, string> = {
  xs: "h-7 w-7 p-0",
  sm: "h-9 w-9 p-0",
  md: "h-10 w-10 p-0",
  lg: "h-11 w-11 p-0",
  xl: "h-12 w-12 p-0",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  pill?: boolean;
  fullWidth?: boolean;
  gradient?: boolean;
  subtle?: boolean;
  icon?: LucideIcon;
  children?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    children,
    variant = "primary",
    size = "md",
    isLoading = false,
    disabled = false,
    className,
    pill,
    fullWidth = false,
    icon: Icon,
    gradient = false,
    subtle = false,
    type = "button",
    ...props
  },
  ref,
) {
  const effectiveVariant: ButtonVariant = gradient
    ? "gradient"
    : subtle
      ? "subtle"
      : variant;

  const isIconOnly = effectiveVariant === "icon" || (effectiveVariant === "fab" && !children);
  const usePill = pill ?? !isIconOnly;

  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        "inline-flex items-center justify-center font-semibold rounded-[12px] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#F5F7FF] disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-[0.98] whitespace-nowrap",
        VARIANTS[effectiveVariant] ?? VARIANTS.primary,
        isIconOnly ? ICON_SIZES[size] : (SIZES[size] ?? SIZES.md),
        (usePill || effectiveVariant === "fab") && "rounded-full",
        fullWidth && "w-full",
        className,
      )}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      {...props}
    >
      {isLoading && <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden />}
      {!isLoading && Icon ? <Icon className="h-4 w-4 shrink-0" aria-hidden /> : null}
      {children}
    </button>
  );
});

export default Button;

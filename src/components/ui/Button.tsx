"use client";

import React from "react";
import { cn } from "@/lib/cn";
import type { LucideIcon } from "lucide-react";
import { renderIcon } from "@/lib/render-icon";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?:
    | "primary"
    | "secondary"
    | "outline"
    | "ghost"
    | "danger"
    | "soft"
    | "gradient"
    | "lavender"
    | "ai"
    | "subtle"
    | "tertiary";
  size?: "sm" | "md" | "lg" | "icon" | "xs";
  loading?: boolean;
  fullWidth?: boolean;
  gradient?: boolean;
  pill?: boolean;
  isLoading?: boolean;
  icon?: React.ReactNode | LucideIcon;
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary:
    "bg-brand-gradient text-white shadow-soft hover:shadow-soft-lg hover:brightness-[1.03] active:scale-[0.99]",
  secondary:
    "bg-[#111B55] text-white hover:bg-[#1a2875] shadow-sm",
  soft:
    "bg-[#EAF3FF] text-[#3185F6] hover:bg-[#dcebff] border border-[#3185F6]/15",
  outline:
    "bg-white text-[#111B55] border border-[#E1E5F5] hover:border-[#3185F6]/50 hover:bg-[#F5F6FF]",
  ghost:
    "bg-transparent text-[#68739B] hover:text-[#111B55] hover:bg-[#EAF3FF]/60",
  danger:
    "bg-[#EF476F]/10 text-[#EF476F] border border-[#EF476F]/25 hover:bg-[#EF476F] hover:text-white",
  gradient:
    "bg-gradient-to-r from-[#2563EB] to-[#7C3AED] text-white shadow-soft hover:shadow-soft-lg",
  lavender:
    "bg-gradient-to-br from-[#F0EBFF] to-[#FBEAFF] text-[#7138E8] border border-[#7138E8]/20",
  ai: "bg-gradient-to-r from-[#7C3AED] to-[#D94FEA] text-white",
  subtle: "bg-[#F5F6FF] text-[#111B55] border border-[#E1E5F5]",
  tertiary: "bg-transparent text-[#68739B] hover:text-[#111B55] hover:bg-[#EAF3FF]/60",
};

const SIZE_CLASSES: Record<NonNullable<ButtonProps["size"]>, string> = {
  sm: "h-9 px-3.5 text-xs gap-1.5 rounded-full",
  md: "h-10 px-5 text-sm gap-2 rounded-full",
  lg: "h-12 px-6 text-sm gap-2 rounded-full",
  icon: "h-10 w-10 p-0 rounded-full",
  xs: "h-7 px-2.5 text-[10px] gap-1 rounded-full",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      loading = false,
      isLoading,
      icon,
      fullWidth = false,
      gradient,
      pill,
      disabled,
      children,
      type = "button",
      ...props
    },
    ref,
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading || isLoading}
        className={cn(
          "inline-flex items-center justify-center font-semibold transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3185F6]/40 disabled:opacity-55 disabled:pointer-events-none cursor-pointer",
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          fullWidth && "w-full",
          gradient && "bg-gradient-to-r from-[#2563EB] to-[#7C3AED] text-white",
          pill && "rounded-full",
          className,
        )}
        {...props}
      >
        {(loading || isLoading) && (
          <span
            aria-hidden="true"
            className="h-3.5 w-3.5 rounded-full border-2 border-current border-t-transparent animate-spin"
          />
        )}
        {renderIcon(icon)}
        {children}
      </button>
    );
  },
);

Button.displayName = "Button";

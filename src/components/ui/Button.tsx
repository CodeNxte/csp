"use client";

import React from "react";
import { cn } from "@/lib/cn";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger" | "soft";
  size?: "sm" | "md" | "lg" | "icon";
  loading?: boolean;
  fullWidth?: boolean;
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
};

const SIZE_CLASSES: Record<NonNullable<ButtonProps["size"]>, string> = {
  sm: "h-9 px-3.5 text-xs gap-1.5 rounded-full",
  md: "h-10 px-5 text-sm gap-2 rounded-full",
  lg: "h-12 px-6 text-sm gap-2 rounded-full",
  icon: "h-10 w-10 p-0 rounded-full",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      loading = false,
      fullWidth = false,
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
        disabled={disabled || loading}
        className={cn(
          "inline-flex items-center justify-center font-semibold transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3185F6]/40 disabled:opacity-55 disabled:pointer-events-none cursor-pointer",
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          fullWidth && "w-full",
          className,
        )}
        {...props}
      >
        {loading && (
          <span
            aria-hidden="true"
            className="h-3.5 w-3.5 rounded-full border-2 border-current border-t-transparent animate-spin"
          />
        )}
        {children}
      </button>
    );
  },
);

Button.displayName = "Button";

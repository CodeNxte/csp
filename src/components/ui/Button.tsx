"use client";

import * as React from "react";
import { cn } from "@/lib/cn";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "gradient" | "primary" | "secondary" | "lavender" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  iconLeft?: React.ReactNode;
  iconRight?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "gradient", size = "md", type = "button", iconLeft, iconRight, children, ...props }, ref) => {
    const variantStyles: Record<NonNullable<ButtonProps["variant"]>, string> = {
      gradient:
        "bg-gradient-to-r from-[#3B82F6] via-[#6366F1] to-[#C026D3] text-white shadow-[0_8px_20px_rgba(99,102,241,0.28)] hover:brightness-105 hover:-translate-y-0.5 active:translate-y-0",
      primary:
        "bg-gradient-to-r from-[#3B82F6] via-[#6366F1] to-[#A855F7] text-white shadow-[0_8px_20px_rgba(99,102,241,0.24)] hover:brightness-105 hover:-translate-y-0.5",
      secondary:
        "bg-white/95 text-[#11183F] border border-[#E4E9F7] shadow-[0_4px_14px_rgba(99,102,241,0.07)] hover:bg-white hover:border-[#C7D4FF] hover:-translate-y-0.5",
      lavender:
        "bg-[#F3EEFF] text-[#5B21B6] border border-[#E5DAFF] hover:bg-[#EAE0FF] hover:-translate-y-0.5",
      ghost: "bg-transparent text-[#4B5578] hover:bg-[#EEF2FF]/70 hover:text-[#11183F]",
      danger: "bg-[#FEECEF] text-[#E11D48] border border-[#FECDD3] hover:bg-[#FDE2E7]",
    };

    const sizeStyles: Record<NonNullable<ButtonProps["size"]>, string> = {
      sm: "h-9 px-4 text-xs font-semibold",
      md: "h-10 px-5 text-sm font-semibold",
      lg: "h-11 px-6 text-sm font-bold",
    };

    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          "inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-full transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1]/50 focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none",
          variantStyles[variant],
          sizeStyles[size],
          className,
        )}
        {...props}
      >
        {iconLeft}
        {children}
        {iconRight}
      </button>
    );
  },
);

Button.displayName = "Button";

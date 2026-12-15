"use client";
import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export type CardShadow = "card" | "elevated" | "none";

export type CardVariant =
  | "standard"
  | "feature"
  | "ai"
  | "analytics"
  | "course"
  | "progress"
  | "achievement"
  | "featured"
  | "interactive"
  | "stat";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode;
  className?: string;
  variant?: CardVariant;
  /** Lift the card on hover. */
  hover?: boolean;
  /** Apply the subtle frosted treatment for floating AI panels. */
  glass?: boolean;
  /** Tint the surface with a subtle brand gradient. */
  gradient?: boolean;
  padding?: boolean;
  shadow?: CardShadow;
}

export interface CardSectionProps {
  children?: ReactNode;
  className?: string;
}

const shadowStyles: Record<CardShadow, string> = {
  card: "shadow-[0_8px_30px_rgba(99,102,241,0.06)]",
  elevated: "shadow-[0_12px_32px_rgba(99,102,241,0.12)]",
  none: "",
};

const variantStyles: Record<CardVariant, string> = {
  standard: "bg-white/90 backdrop-blur-md border border-indigo-100/80 rounded-[20px] hover:border-indigo-200",
  feature:
    "bg-white/90 backdrop-blur-md border border-indigo-100/80 rounded-[20px] hover:border-indigo-200 hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(99,102,241,0.10)]",
  ai: "bg-gradient-to-br from-indigo-50/90 via-purple-50/75 to-white/90 backdrop-blur-md border border-indigo-100/80 rounded-[20px] hover:border-indigo-200",
  analytics: "bg-white/90 backdrop-blur-md border border-indigo-100/80 rounded-[20px] hover:border-indigo-200",
  course:
    "bg-white/90 backdrop-blur-md border border-indigo-100/80 rounded-2xl hover:border-indigo-200 hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(99,102,241,0.10)]",
  progress:
    "bg-gradient-to-br from-indigo-50/90 via-purple-50/75 to-white/90 backdrop-blur-md border border-indigo-100/80 rounded-[20px] hover:border-[#2563EB]",
  achievement:
    "bg-white/90 backdrop-blur-md border border-indigo-100/80 rounded-2xl hover:border-[#8B5CF6] hover:shadow-[0_12px_32px_rgba(99,102,241,0.10)]",
  featured:
    "bg-gradient-to-br from-[#2563EB] via-[#6D28D9] to-[#C026D3] border border-transparent text-white rounded-[20px] shadow-[0_10px_28px_rgba(109,40,217,0.24)]",
  interactive:
    "bg-white/90 backdrop-blur-md border border-indigo-100/80 rounded-2xl cursor-pointer hover:-translate-y-0.5 hover:border-[#2563EB] hover:shadow-[0_12px_32px_rgba(99,102,241,0.10)]",
  stat: "bg-white/90 backdrop-blur-md border border-indigo-100/80 rounded-2xl hover:border-indigo-200",
};

export function Card({
  children,
  className,
  variant = "standard",
  hover = false,
  glass = false,
  gradient = false,
  padding = true,
  shadow = "card",
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "transition-all duration-200",
        variantStyles[variant] ?? variantStyles.standard,
        variant !== "featured" && (shadowStyles[shadow] ?? shadowStyles.card),
        padding && (variant === "stat" ? "p-4 sm:p-5" : "p-5 sm:p-6"),
        gradient && variant !== "featured" && "bg-gradient-to-br from-[#EFF6FF]/70 via-white to-[#F5F0FF]/70",
        hover && "hover:-translate-y-0.5 hover:border-[#C7D9FF] hover:shadow-card-hover",
        glass && "bg-white/85 backdrop-blur-md",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className }: CardSectionProps) {
  return <div className={cn("mb-4", className)}>{children}</div>;
}

export function CardTitle({ children, className }: CardSectionProps) {
  return <h3 className={cn("text-lg font-bold tracking-tight text-[#11183F]", className)}>{children}</h3>;
}

export function CardDescription({ children, className }: CardSectionProps) {
  return <p className={cn("mt-1 text-sm text-[#64748B]", className)}>{children}</p>;
}

export function CardContent({ children, className }: CardSectionProps) {
  return <div className={cn("", className)}>{children}</div>;
}

export function CardFooter({ children, className }: CardSectionProps) {
  return <div className={cn("mt-4 pt-4 border-t border-[#E2E8F0]", className)}>{children}</div>;
}

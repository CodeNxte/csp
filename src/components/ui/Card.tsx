import React from "react";
import { cn } from "@/lib/cn";
import type { LucideIcon } from "lucide-react";
import { renderIcon } from "@/lib/render-icon";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: "none" | "sm" | "md" | "lg" | false;
  interactive?: boolean;
  hover?: boolean;
  tint?: "white" | "glass" | "lavender" | "blue" | "pink";
  variant?: "default" | "ai" | "glass" | "lavender" | "blue" | "pink";
  key?: number | string;
}

const PADDING: Record<Exclude<CardProps["padding"], false | undefined>, string> = {
  none: "p-0",
  sm: "p-4",
  md: "p-5 sm:p-6",
  lg: "p-6 sm:p-8",
};

const TINTS: Record<NonNullable<CardProps["tint"]>, string> = {
  white: "bg-white/[0.97] backdrop-blur-xs border-[#E1E5F5]",
  glass: "bg-white/[0.94] backdrop-blur-md border-white/95 ring-1 ring-[#E1E5F5]/95",
  lavender: "bg-gradient-to-br from-[#F3EFFF]/[0.96] to-[#FBEAFF]/[0.90] backdrop-blur-xs border-[#7138E8]/18",
  blue: "bg-gradient-to-br from-[#EFF6FF]/[0.96] to-[#F3EFFF]/[0.88] backdrop-blur-xs border-[#3185F6]/18",
  pink: "bg-gradient-to-br from-[#FBEAFF]/[0.96] to-[#F3EFFF]/[0.88] backdrop-blur-xs border-[#D94FEA]/18",
};

export function Card({
  className,
  padding = "md",
  interactive = false,
  tint,
  variant,
  children,
  ...props
}: CardProps) {
  const resolvedTint: NonNullable<CardProps["tint"]> =
    tint ?? (variant === "ai" ? "lavender" : variant === "default" || !variant ? "white" : variant);
  const padClass = typeof padding === "string" ? PADDING[padding] : "";
  return (
    <div
      className={cn(
        "rounded-[20px] border shadow-card",
        TINTS[resolvedTint],
        padClass,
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

export interface CardSectionProps {
  children?: React.ReactNode;
  className?: string;
}

export function CardHeader({
  title,
  subtitle,
  description,
  action,
  icon,
  children,
  className,
}: {
  title?: string;
  subtitle?: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  icon?: React.ReactNode | LucideIcon;
  children?: React.ReactNode;
  className?: string;
}) {
  if (children && !title && !subtitle && !description && !icon && !action) {
    return <div className={cn("mb-4", className)}>{children}</div>;
  }
  return (
    <div className={cn("flex flex-wrap items-start justify-between gap-3 mb-4", className)}>
      <div className="flex items-start gap-3 min-w-0">
        {icon && (
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#EAF3FF] to-[#F0EBFF] border border-[#3185F6]/15 text-[#3185F6] flex items-center justify-center shrink-0">
            {renderIcon(icon)}
          </div>
        )}
        <div className="min-w-0">
          <h2 className="text-[15px] sm:text-base font-extrabold text-[#111B55] tracking-tight truncate">
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs text-[#68739B] mt-0.5 line-clamp-2">{subtitle}</p>
          )}
          {description && (
            <p className="text-xs text-[#68739B] mt-0.5">{description}</p>
          )}
          {children}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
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

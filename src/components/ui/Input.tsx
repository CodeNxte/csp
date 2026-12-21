"use client";

import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/cn";
import type { LucideIcon } from "lucide-react";
import { renderIcon } from "@/lib/render-icon";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  icon?: React.ReactNode | LucideIcon;
  prefixIcon?: React.ReactNode | LucideIcon;
  rightSlot?: React.ReactNode;
  helperText?: string;
  showPasswordToggle?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, hint, error, icon, prefixIcon, rightSlot, id, type, ...props }, ref) => {
    const generatedId = React.useId();
    const inputId = id || generatedId;
    const hintId = `${inputId}-hint`;
    const errorId = `${inputId}-error`;
    const isPassword = type === "password";
    const [showPassword, setShowPassword] = useState(false);
    const resolvedType = isPassword && showPassword ? "text" : type;

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label htmlFor={inputId} className="block text-xs font-bold text-[#111B55]">
            {label}
          </label>
        )}
        <div className="relative">
          {icon && (
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#68739B]">
              {renderIcon(icon)}
            </span>
          )}
          {prefixIcon && (
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#68739B]">
              {renderIcon(prefixIcon)}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            type={resolvedType}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : hint ? hintId : undefined}
            className={cn(
              "w-full h-11 rounded-xl border bg-white/95 px-3.5 text-sm text-[#111B55] placeholder:text-[#68739B]/70 transition-all focus:outline-none focus:ring-2 focus:ring-[#3185F6]/25",
              icon && "pl-10",
              prefixIcon && "pl-10",
              (isPassword || rightSlot) && "pr-11",
              error
                ? "border-[#EF476F] focus:border-[#EF476F] focus:ring-[#EF476F]/20"
                : "border-[#E1E5F5] focus:border-[#3185F6]",
              className,
            )}
            {...props}
          />
          {isPassword ? (
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-lg text-[#68739B] hover:bg-[#EAF3FF] hover:text-[#111B55] focus:outline-none focus:ring-2 focus:ring-[#3185F6]/30 transition-colors cursor-pointer"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          ) : rightSlot ? (
            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center">
              {rightSlot}
            </div>
          ) : null}
        </div>
        {error ? (
          <p id={errorId} role="alert" className="text-xs font-semibold text-[#C82952]">
            {error}
          </p>
        ) : hint ? (
          <p id={hintId} className="text-xs text-[#68739B]">
            {hint}
          </p>
        ) : null}
      </div>
    );
  },
);

Input.displayName = "Input";

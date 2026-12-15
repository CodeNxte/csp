"use client";

import { forwardRef, useId, useState, type InputHTMLAttributes } from "react";
import { Eye, EyeOff, CheckCircle2, AlertCircle, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  success?: string;
  helperText?: string;
  prefixIcon?: LucideIcon;
  suffixIcon?: LucideIcon;
  showPasswordToggle?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    label,
    error,
    success,
    helperText,
    prefixIcon: PrefixIcon,
    suffixIcon: SuffixIcon,
    showPasswordToggle = true,
    type,
    className,
    required,
    id,
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const [revealed, setRevealed] = useState(false);

  const isPassword = type === "password" && showPasswordToggle;
  const resolvedType = isPassword ? (revealed ? "text" : "password") : type;
  const describedBy = error
    ? `${inputId}-error`
    : success
      ? `${inputId}-success`
      : helperText
        ? `${inputId}-help`
        : undefined;

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-semibold text-[#11183F]">
          {label}
          {required && (
            <span className="ml-0.5 text-[#DC2626]" aria-hidden>
              *
            </span>
          )}
        </label>
      )}
      <div className="relative">
        {PrefixIcon && (
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
            <PrefixIcon className="h-4 w-4 text-[#64748B]" aria-hidden />
          </div>
        )}
        <input
          ref={ref}
          id={inputId}
          type={resolvedType}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            "h-10 w-full rounded-xl border border-indigo-100/90 bg-white/90 backdrop-blur-xs px-3.5 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition-all duration-200 hover:border-indigo-200 focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 disabled:bg-indigo-50/40 disabled:text-[#94A3B8] disabled:cursor-not-allowed",
            PrefixIcon && "pl-10",
            (SuffixIcon || isPassword) && "pr-10",
            error && "border-[#DC2626] hover:border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/20",
            !error && success && "border-[#16A34A] hover:border-[#16A34A] focus:border-[#16A34A] focus:ring-[#16A34A]/20",
            className,
          )}
          {...props}
        />
        {isPassword ? (
          <button
            type="button"
            onClick={() => setRevealed((v) => !v)}
            className="absolute inset-y-0 right-0 flex items-center pr-3 text-[#64748B] hover:text-[#11183F] transition-colors"
            aria-label={revealed ? "Hide password" : "Show password"}
          >
            {revealed ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
          </button>
        ) : (
          SuffixIcon && (
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5">
              <SuffixIcon className="h-4 w-4 text-[#64748B]" aria-hidden />
            </div>
          )
        )}
      </div>
      {error && (
        <p id={`${inputId}-error`} className="flex items-center gap-1 text-xs font-medium text-[#DC2626]" role="alert">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden />
          <span>{error}</span>
        </p>
      )}
      {!error && success && (
        <p id={`${inputId}-success`} className="flex items-center gap-1 text-xs font-medium text-[#16A34A]">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden />
          <span>{success}</span>
        </p>
      )}
      {helperText && !error && !success && (
        <p id={`${inputId}-help`} className="text-xs text-[#64748B]">
          {helperText}
        </p>
      )}
    </div>
  );
});

export default Input;

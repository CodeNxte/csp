"use client";

import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
  type ReactNode,
} from "react";
import { AlertCircle, CheckCircle2, Info, AlertTriangle, ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

/* ── Textarea ───────────────────────────────────────────────────────────────── */
export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, error, helperText, className, required, id, rows = 4, ...props },
  ref,
) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={fieldId} className="block text-sm font-semibold text-[#11183F]">
          {label}
          {required && <span className="ml-0.5 text-[#DC2626]" aria-hidden>*</span>}
        </label>
      )}
      <textarea
        ref={ref}
        id={fieldId}
        rows={rows}
        aria-invalid={error ? true : undefined}
        className={cn(
          "w-full rounded-[10px] border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#1E293B] placeholder:text-[#94A3B8] transition-all duration-200 hover:border-[#C7D9FF] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20",
          error && "border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/20",
          className,
        )}
        {...props}
      />
      {error && (
        <p className="flex items-center gap-1 text-xs font-medium text-[#DC2626]" role="alert">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden />
          <span>{error}</span>
        </p>
      )}
      {helperText && !error && <p className="text-xs text-[#64748B]">{helperText}</p>}
    </div>
  );
});

/* ── Select ─────────────────────────────────────────────────────────────────── */
export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  helperText?: string;
  options?: SelectOption[];
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, error, helperText, options, children, className, required, id, ...props },
  ref,
) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={fieldId} className="block text-sm font-semibold text-[#11183F]">
          {label}
          {required && <span className="ml-0.5 text-[#DC2626]" aria-hidden>*</span>}
        </label>
      )}
      <div className="relative">
        <select
          ref={ref}
          id={fieldId}
          aria-invalid={error ? true : undefined}
          className={cn(
            "h-10 w-full appearance-none rounded-[10px] border border-[#E2E8F0] bg-white pl-3.5 pr-9 text-sm text-[#1E293B] transition-all duration-200 hover:border-[#C7D9FF] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20",
            error && "border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/20",
            className,
          )}
          {...props}
        >
          {options
            ? options.map((opt) => (
                <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                  {opt.label}
                </option>
              ))
            : children}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" aria-hidden />
      </div>
      {error && (
        <p className="flex items-center gap-1 text-xs font-medium text-[#DC2626]" role="alert">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden />
          <span>{error}</span>
        </p>
      )}
      {helperText && !error && <p className="text-xs text-[#64748B]">{helperText}</p>}
    </div>
  );
});

/* ── Checkbox & Radio ───────────────────────────────────────────────────────── */
export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label?: ReactNode;
  description?: ReactNode;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, description, className, id, ...props },
  ref,
) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;

  return (
    <label htmlFor={fieldId} className={cn("inline-flex items-start gap-2.5 cursor-pointer select-none", className)}>
      <input
        ref={ref}
        id={fieldId}
        type="checkbox"
        className="mt-0.5 h-4 w-4 rounded-[4px] border border-[#C7D9FF] bg-white text-[#2563EB] accent-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/30"
        {...props}
      />
      {(label || description) && (
        <span className="text-sm leading-snug">
          {label && <span className="block font-medium text-[#1E293B]">{label}</span>}
          {description && <span className="block text-xs text-[#64748B]">{description}</span>}
        </span>
      )}
    </label>
  );
});

export interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
  className?: string;
}

export function Toggle({ checked, onChange, label, description, disabled, className }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => !disabled && onChange(!checked)}
      className={cn(
        "flex items-center justify-between gap-3 text-left disabled:opacity-50 disabled:cursor-not-allowed",
        className,
      )}
    >
      {(label || description) && (
        <span>
          {label && <span className="block text-sm font-medium text-[#11183F]">{label}</span>}
          {description && <span className="block text-xs text-[#64748B]">{description}</span>}
        </span>
      )}
      <span
        className={cn(
          "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-200",
          checked ? "border-[#2563EB] bg-[#2563EB]" : "border-[#E2E8F0] bg-[#EEF2FF]",
        )}
      >
        <span
          className={cn(
            "inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform duration-200",
            checked ? "translate-x-5" : "translate-x-1",
          )}
        />
      </span>
    </button>
  );
}

/* ── Alert Banner ───────────────────────────────────────────────────────────── */
export type AlertVariant = "info" | "success" | "warning" | "error" | "ai";

const ALERT_STYLES: Record<AlertVariant, { wrap: string; icon: typeof Info; iconColor: string }> = {
  info: { wrap: "border-[#C7D9FF] bg-[#EFF6FF] text-[#1E293B]", icon: Info, iconColor: "text-[#2563EB]" },
  success: { wrap: "border-[#16A34A]/25 bg-[#16A34A]/8 text-[#1E293B]", icon: CheckCircle2, iconColor: "text-[#16A34A]" },
  warning: { wrap: "border-[#F59E0B]/30 bg-[#F59E0B]/10 text-[#1E293B]", icon: AlertTriangle, iconColor: "text-[#F59E0B]" },
  error: { wrap: "border-[#DC2626]/25 bg-[#DC2626]/8 text-[#1E293B]", icon: AlertCircle, iconColor: "text-[#DC2626]" },
  ai: { wrap: "border-[#DDD0FF] bg-[#F5F0FF] text-[#1E293B]", icon: Info, iconColor: "text-[#6D28D9]" },
};

export function FormAlert({
  variant = "info",
  title,
  children,
  className,
}: {
  variant?: AlertVariant;
  title?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const cfg = ALERT_STYLES[variant];
  const Icon = cfg.icon;
  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={cn("flex items-start gap-2.5 rounded-[12px] border px-3.5 py-2.5 text-xs sm:text-sm", cfg.wrap, className)}
    >
      <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", cfg.iconColor)} aria-hidden />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold text-[#11183F]">{title}</p>}
        <div className="leading-relaxed">{children}</div>
      </div>
    </div>
  );
}

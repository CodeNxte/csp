import React from "react";
import { cn } from "@/lib/cn";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  icon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, hint, error, icon, id, ...props }, ref) => {
    const generatedId = React.useId();
    const inputId = id || generatedId;
    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label htmlFor={inputId} className="block text-xs font-semibold text-[#111B55]">
            {label}
          </label>
        )}
        <div className="relative">
          {icon && (
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#68739B]">
              {icon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            className={cn(
              "w-full h-11 rounded-xl border bg-white px-3.5 text-sm text-[#111B55] placeholder:text-[#68739B]/70 transition-colors focus:outline-none focus:ring-2 focus:ring-[#3185F6]/25",
              icon && "pl-10",
              error ? "border-[#EF476F] focus:border-[#EF476F]" : "border-[#E1E5F5] focus:border-[#3185F6]",
              className,
            )}
            {...props}
          />
        </div>
        {error ? (
          <p className="text-xs font-medium text-[#EF476F]">{error}</p>
        ) : hint ? (
          <p className="text-xs text-[#68739B]">{hint}</p>
        ) : null}
      </div>
    );
  },
);

Input.displayName = "Input";

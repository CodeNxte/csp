"use client";

import { useState, useRef, useEffect } from "react";
import { ChevronDown, Check } from "lucide-react";
import { cn } from "@/lib/cn";

export interface DropdownOption {
  value: string;
  label: string;
}

interface DropdownProps {
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
  prefix?: string;
  className?: string;
  ariaLabel?: string;
}

export function Dropdown({
  value,
  options,
  onChange,
  prefix,
  className,
  ariaLabel = "Select option",
}: DropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const selected = options.find((o) => o.value === value) ?? options[0];

  return (
    <div ref={ref} className={cn("relative inline-block text-left", className)}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex h-9 items-center justify-between gap-2 whitespace-nowrap rounded-full border border-[#E4E9F7] bg-white/95 px-4 text-xs font-semibold text-[#11183F] shadow-[0_3px_12px_rgba(99,102,241,0.06)] transition hover:border-[#C7D4FF] hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1]/40"
      >
        <span>
          {prefix ? <span className="text-[#5B6488] font-medium">{prefix} </span> : null}
          {selected?.label}
        </span>
        <ChevronDown
          className={cn("h-3.5 w-3.5 text-[#5B6488] transition-transform duration-150", open && "rotate-180")}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute right-0 z-40 mt-2 min-w-[190px] overflow-hidden rounded-2xl border border-[#E4E9F7] bg-white/98 p-1.5 shadow-[0_16px_40px_rgba(17,24,63,0.12)] backdrop-blur-xl"
        >
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold transition",
                  active
                    ? "bg-gradient-to-r from-[#EEF4FF] to-[#F5EEFF] text-[#4F46E5]"
                    : "text-[#11183F] hover:bg-[#F5F7FF]",
                )}
              >
                <span>{opt.label}</span>
                {active && <Check className="h-3.5 w-3.5 text-[#4F46E5]" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

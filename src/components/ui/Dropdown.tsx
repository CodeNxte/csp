"use client";

import React, { useState, useRef, useEffect } from "react";
import { ChevronDown, Check } from "lucide-react";
import { cn } from "@/lib/cn";

export interface DropdownOption {
  value: string;
  label: string;
  sublabel?: string;
}

export function Dropdown({
  options,
  value,
  onChange,
  placeholder = "Select option",
  label,
  className,
}: {
  options: DropdownOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const selected = options.find((o) => o.value === value);

  return (
    <div ref={ref} className={cn("relative w-full", className)}>
      {label && <span className="block text-xs font-semibold text-[#111B55] mb-1.5">{label}</span>}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="w-full h-11 rounded-xl border border-[#E1E5F5] bg-white px-3.5 text-sm text-[#111B55] flex items-center justify-between gap-2 hover:border-[#3185F6]/50 focus:outline-none focus:ring-2 focus:ring-[#3185F6]/25 cursor-pointer"
      >
        <span className={cn("truncate", !selected && "text-[#68739B]")}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown className={cn("h-4 w-4 text-[#68739B] transition-transform shrink-0", open && "rotate-180")} />
      </button>
      {open && (
        <div className="absolute z-40 mt-1.5 w-full max-h-64 overflow-y-auto rounded-2xl border border-[#E1E5F5] bg-white p-1.5 shadow-soft-lg">
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={cn(
                  "w-full rounded-xl px-3 py-2 text-left text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer",
                  active ? "bg-[#EAF3FF] text-[#3185F6] font-semibold" : "text-[#111B55] hover:bg-[#F5F6FF]",
                )}
              >
                <div className="min-w-0">
                  <div className="truncate">{opt.label}</div>
                  {opt.sublabel && <div className="text-xs text-[#68739B] truncate">{opt.sublabel}</div>}
                </div>
                {active && <Check className="h-4 w-4 text-[#3185F6] shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

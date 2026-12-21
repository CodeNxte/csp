"use client";

import { Search } from "lucide-react";
import { Dropdown } from "@/components/ui/Dropdown";

export function EnhancedSearchBar({
  value,
  onChange,
  placeholder,
  ariaLabel,
  selects,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  ariaLabel: string;
  selects?: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; ariaLabel: string }[];
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="relative flex-1">
        <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-indigo-400" />
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-label={ariaLabel}
          className="w-full h-10 rounded-full border border-indigo-100 bg-white/90 pl-10 pr-4 text-xs sm:text-sm text-[#0F172A] placeholder:text-[#94A3B8] outline-none transition-all focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 shadow-2xs"
        />
      </div>
      {selects?.map((s) => (
        <Dropdown
          key={s.ariaLabel}
          value={s.value}
          onChange={s.onChange}
          ariaLabel={s.ariaLabel}
          options={s.options}
          searchable={s.options.length > 8}
        />
      ))}
    </div>
  );
}

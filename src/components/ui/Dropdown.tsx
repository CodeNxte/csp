"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { cn } from "@/lib/cn";

export interface DropdownOption<T extends string = string> {
  value: T;
  label: string;
  description?: string;
  disabled?: boolean;
  icon?: React.ComponentType<{ className?: string }>;
}

export interface DropdownProps<T extends string = string> {
  value: T;
  onChange: (value: T) => void;
  options: ReadonlyArray<DropdownOption<T> | string>;
  placeholder?: string;
  label?: string;
  ariaLabel?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  disabled?: boolean;
  size?: "sm" | "md";
  align?: "left" | "right";
  className?: string;
  menuClassName?: string;
  fullWidth?: boolean;
  prefixIcon?: React.ComponentType<{ className?: string }>;
}

function normalizeOptions<T extends string>(
  raw: ReadonlyArray<DropdownOption<T> | string>
): DropdownOption<T>[] {
  return raw.map((item) =>
    typeof item === "string"
      ? ({ value: item as T, label: item } satisfies DropdownOption<T>)
      : item
  );
}

export function Dropdown<T extends string = string>({
  value,
  onChange,
  options: rawOptions,
  placeholder = "Select option",
  label,
  ariaLabel,
  searchable = false,
  searchPlaceholder = "Filter options…",
  disabled = false,
  size = "md",
  align = "left",
  className,
  menuClassName,
  fullWidth = false,
  prefixIcon: PrefixIcon,
}: DropdownProps<T>) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  const options = useMemo(() => normalizeOptions(rawOptions), [rawOptions]);
  const selected = useMemo(
    () => options.find((o) => o.value === value),
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        (o.description && o.description.toLowerCase().includes(q))
    );
  }, [options, query]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const handleSelect = (opt: DropdownOption<T>) => {
    if (opt.disabled) return;
    onChange(opt.value);
    setOpen(false);
    setQuery("");
  };

  return (
    <div
      ref={containerRef}
      className={cn("relative inline-block text-left", fullWidth && "w-full", className)}
    >
      {label && (
        <span className="mb-1.5 block text-xs font-semibold text-[#11183F]">
          {label}
        </span>
      )}
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={ariaLabel || label || placeholder}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex items-center justify-between gap-2 rounded-xl border bg-white/90 backdrop-blur-sm text-[#1E1B4B] transition-all duration-150 cursor-pointer",
          size === "sm" ? "h-8 px-3.5 text-xs font-semibold" : "h-10 px-4 text-sm font-medium",
          fullWidth ? "w-full" : "min-w-[140px]",
          open
            ? "border-[#4F46E5] ring-2 ring-[#4F46E5]/15 shadow-xs"
            : "border-indigo-100/90 hover:border-indigo-200 hover:bg-indigo-50/40",
          disabled && "opacity-50 cursor-not-allowed pointer-events-none"
        )}
      >
        <span className="flex items-center gap-2 truncate min-w-0">
          {PrefixIcon && <PrefixIcon className="h-3.5 w-3.5 shrink-0 text-[#64748B]" aria-hidden />}
          {selected?.icon && <selected.icon className="h-3.5 w-3.5 shrink-0 text-[#2563EB]" aria-hidden />}
          <span className={cn("truncate", !selected && "text-[#94A3B8]")}>
            {selected ? selected.label : placeholder}
          </span>
        </span>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 shrink-0 text-[#64748B] transition-transform duration-150",
            open && "rotate-180 text-[#2563EB]"
          )}
          aria-hidden
        />
      </button>

      {open && (
        <div
          id={listId}
          role="listbox"
          className={cn(
            "absolute z-50 mt-1.5 min-w-full w-max max-w-[300px] rounded-2xl border border-indigo-100 bg-white/95 backdrop-blur-md p-1.5 shadow-[0_12px_32px_rgba(99,102,241,0.14)] animate-in fade-in zoom-in-95 duration-150",
            align === "right" ? "right-0" : "left-0",
            menuClassName
          )}
        >
          {(searchable || options.length > 8) && (
            <div className="mb-1.5 flex items-center gap-2 rounded-[8px] border border-[#E2E8F0] bg-[#FAFBFF] px-2.5 py-1.5">
              <Search className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" aria-hidden />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full bg-transparent text-xs text-[#11183F] placeholder:text-[#94A3B8] focus:outline-none"
                autoFocus
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="text-[#94A3B8] hover:text-[#11183F] cursor-pointer"
                  aria-label="Clear filter"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          )}

          <div className="max-h-60 overflow-y-auto space-y-0.5 pr-0.5">
            {filteredOptions.length === 0 ? (
              <p className="px-3 py-2 text-xs text-[#94A3B8] text-center">No matching options</p>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = opt.value === value;
                const OptIcon = opt.icon;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    disabled={opt.disabled}
                    onClick={() => handleSelect(opt)}
                    className={cn(
                      "flex w-full items-center justify-between gap-2.5 rounded-[8px] px-2.5 py-2 text-left text-xs transition-colors cursor-pointer",
                      isSelected
                        ? "bg-[#EFF6FF] font-semibold text-[#2563EB]"
                        : "font-medium text-[#11183F] hover:bg-[#F5F0FF] hover:text-[#6D28D9]",
                      opt.disabled && "opacity-45 cursor-not-allowed pointer-events-none"
                    )}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      {OptIcon && <OptIcon className="h-3.5 w-3.5 shrink-0" aria-hidden />}
                      <span className="min-w-0">
                        <span className="block truncate">{opt.label}</span>
                        {opt.description && (
                          <span className="block truncate text-[10px] font-normal text-[#64748B]">
                            {opt.description}
                          </span>
                        )}
                      </span>
                    </span>
                    {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-[#2563EB]" aria-hidden />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export interface MultiSelectDropdownProps<T extends string = string> {
  values: T[];
  onChange: (values: T[]) => void;
  options: ReadonlyArray<DropdownOption<T> | string>;
  placeholder?: string;
  label?: string;
  ariaLabel?: string;
  size?: "sm" | "md";
  align?: "left" | "right";
  className?: string;
}

export function MultiSelectDropdown<T extends string = string>({
  values,
  onChange,
  options: rawOptions,
  placeholder = "Select options",
  label,
  ariaLabel,
  size = "md",
  align = "left",
  className,
}: MultiSelectDropdownProps<T>) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const options = useMemo(() => normalizeOptions(rawOptions), [rawOptions]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const toggleValue = (val: T) => {
    if (values.includes(val)) {
      onChange(values.filter((v) => v !== val));
    } else {
      onChange([...values, val]);
    }
  };

  return (
    <div ref={containerRef} className={cn("relative inline-block text-left", className)}>
      {label && <span className="mb-1.5 block text-xs font-semibold text-[#11183F]">{label}</span>}
      <button
        type="button"
        aria-expanded={open}
        aria-label={ariaLabel || label || placeholder}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex items-center justify-between gap-2 rounded-[10px] border bg-[#FFFFFF] text-[#11183F] transition-all cursor-pointer",
          size === "sm" ? "h-8 px-3 text-xs font-semibold" : "h-10 px-3.5 text-sm font-medium",
          open ? "border-[#2563EB] ring-2 ring-[#2563EB]/15" : "border-[#E2E8F0] hover:border-[#C7D9FF]"
        )}
      >
        <span className="flex items-center gap-1.5 truncate">
          <span className={values.length === 0 ? "text-[#94A3B8]" : "text-[#11183F]"}>
            {values.length === 0 ? placeholder : `${values.length} selected`}
          </span>
        </span>
        <ChevronDown className={cn("h-3.5 w-3.5 text-[#64748B] transition-transform", open && "rotate-180 text-[#2563EB]")} />
      </button>

      {open && (
        <div
          className={cn(
            "absolute z-50 mt-1.5 min-w-[220px] rounded-[12px] border border-[#E2E8F0] bg-[#FFFFFF] p-1.5 shadow-[0_12px_32px_rgba(30,64,175,0.12)]",
            align === "right" ? "right-0" : "left-0"
          )}
        >
          <div className="max-h-60 overflow-y-auto space-y-0.5">
            {options.map((opt) => {
              const checked = values.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => toggleValue(opt.value)}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-left text-xs transition-colors cursor-pointer",
                    checked ? "bg-[#EFF6FF] font-semibold text-[#2563EB]" : "text-[#11183F] hover:bg-[#F5F0FF]"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors",
                      checked ? "border-[#2563EB] bg-[#2563EB] text-white" : "border-[#E2E8F0] bg-white"
                    )}
                  >
                    {checked && <Check className="h-3 w-3" />}
                  </span>
                  <span className="truncate">{opt.label}</span>
                </button>
              );
            })}
          </div>
          {values.length > 0 && (
            <div className="mt-1.5 border-t border-[#E2E8F0] pt-1.5 flex justify-end">
              <button
                type="button"
                onClick={() => onChange([])}
                className="rounded-[6px] px-2 py-1 text-[11px] font-semibold text-[#64748B] hover:text-[#DC2626] cursor-pointer"
              >
                Clear all
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default Dropdown;

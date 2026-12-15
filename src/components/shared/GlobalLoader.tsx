"use client";

import { cn } from "@/lib/cn";

export function GlobalLoader({
  variant = "inline",
  label = "Loading…",
}: {
  variant?: "page" | "inline";
  label?: string;
}) {
  return (
    <div
      className={cn(
        "flex w-full flex-col items-center justify-center gap-3",
        variant === "page" ? "min-h-[60vh] py-16" : "py-8",
      )}
      role="status"
      aria-label={label}
    >
      <div className="h-10 w-10 animate-spin rounded-full border-[3px] border-[#E4D9FF] border-t-[#6366F1]" />
      <p className="text-xs font-semibold text-[#5B6488]">{label}</p>
    </div>
  );
}

import React from "react";

export function GlobalLoader({
  label = "Loading workspace...",
  variant = "page",
}: {
  label?: string;
  variant?: "page" | "inline" | "card" | string;
}) {
  return (
    <div
      data-variant={variant}
      className="min-h-[60vh] w-full flex flex-col items-center justify-center gap-3 p-6"
    >
      <div className="h-10 w-10 rounded-full border-4 border-[#EAF3FF] border-t-[#3185F6] animate-spin" />
      <p className="text-sm font-semibold text-[#68739B]">{label}</p>
    </div>
  );
}

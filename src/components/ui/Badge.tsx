import React from "react";
import { cn } from "@/lib/cn";

export type BadgeTone = "blue" | "purple" | "pink" | "success" | "warning" | "error" | "neutral";

const TONE_MAP: Record<BadgeTone, string> = {
  blue: "bg-[#EAF3FF] text-[#3185F6] border-[#3185F6]/20",
  purple: "bg-[#F0EBFF] text-[#7138E8] border-[#7138E8]/20",
  pink: "bg-[#FBEAFF] text-[#B832C9] border-[#D94FEA]/20",
  success: "bg-[#16B981]/15 text-[#0F8C61] border-[#16B981]/25",
  warning: "bg-[#F59E0B]/15 text-[#B45309] border-[#F59E0B]/25",
  error: "bg-[#EF476F]/15 text-[#C82952] border-[#EF476F]/25",
  neutral: "bg-[#F5F6FF] text-[#68739B] border-[#E1E5F5]",
};

export function Badge({
  children,
  tone = "blue",
  className,
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap shrink-0",
        TONE_MAP[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

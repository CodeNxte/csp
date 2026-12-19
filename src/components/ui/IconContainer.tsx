import React from "react";
import { cn } from "@/lib/cn";

export type IconTone =
  | "blue"
  | "purple"
  | "pink"
  | "success"
  | "warning"
  | "error"
  | "gold"
  | "gradient"
  | "gradient-blue"
  | "gradient-purple"
  | "gradient-emerald";

const TONES: Record<IconTone, string> = {
  blue: "bg-gradient-to-br from-[#EAF3FF] to-[#D8E9FF] text-[#3185F6] border border-[#3185F6]/15 shadow-xs",
  purple: "bg-gradient-to-br from-[#F0EBFF] to-[#E5DBFF] text-[#7138E8] border border-[#7138E8]/15 shadow-xs",
  pink: "bg-gradient-to-br from-[#FBEAFF] to-[#F3D8FF] text-[#C026D3] border border-[#D94FEA]/15 shadow-xs",
  success: "bg-gradient-to-br from-[#E6FAF3] to-[#C8F3E5] text-[#0F8C61] border border-[#16B981]/20 shadow-xs",
  warning: "bg-gradient-to-br from-[#FFF6E5] to-[#FFE7BA] text-[#D97706] border border-[#F59E0B]/20 shadow-xs",
  error: "bg-gradient-to-br from-[#FFEBEF] to-[#FFD6DF] text-[#D6335C] border border-[#EF476F]/20 shadow-xs",
  gold: "bg-gradient-to-br from-[#FEF3C7] via-[#FDE68A] to-[#F59E0B]/40 text-[#B45309] border border-[#F59E0B]/30 shadow-xs",
  gradient: "bg-brand-gradient text-white shadow-soft",
  "gradient-blue": "bg-gradient-to-br from-[#38BDF8] via-[#3185F6] to-[#4361EE] text-white shadow-soft",
  "gradient-purple": "bg-gradient-to-br from-[#7138E8] via-[#9B4DFF] to-[#D94FEA] text-white shadow-soft",
  "gradient-emerald": "bg-gradient-to-br from-[#34D399] to-[#059669] text-white shadow-soft",
};

const SIZES = {
  sm: "h-8 w-8 rounded-xl",
  md: "h-10 w-10 rounded-xl",
  lg: "h-12 w-12 rounded-2xl",
  xl: "h-14 w-14 rounded-2xl",
};

export function IconContainer({
  children,
  tone = "blue",
  size = "md",
  shape = "rounded",
  className,
}: {
  children: React.ReactNode;
  tone?: IconTone;
  size?: "sm" | "md" | "lg" | "xl";
  shape?: "rounded" | "circle";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-center shrink-0 transition-transform duration-200",
        TONES[tone],
        SIZES[size],
        shape === "circle" && "rounded-full",
        className,
      )}
    >
      {children}
    </div>
  );
}

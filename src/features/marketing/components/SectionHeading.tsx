import React from "react";
import { cn } from "@/lib/cn";

export function SectionHeading({
  badge,
  title,
  subtitle,
  align = "center",
  className,
}: {
  badge?: string;
  title: string;
  subtitle?: string;
  align?: "left" | "center";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "space-y-3 max-w-3xl",
        align === "center" ? "mx-auto text-center" : "text-left",
        className,
      )}
    >
      {badge && (
        <span className="inline-flex items-center rounded-full bg-[#F0EBFF] border border-[#7138E8]/20 px-3.5 py-1 text-xs font-bold text-[#7138E8] uppercase tracking-wider">
          {badge}
        </span>
      )}
      <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#111B55] tracking-tight leading-tight">
        {title}
      </h2>
      {subtitle && (
        <p className="text-sm sm:text-base text-[#68739B] leading-relaxed">{subtitle}</p>
      )}
    </div>
  );
}

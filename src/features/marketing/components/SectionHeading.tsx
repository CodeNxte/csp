import React from "react";
import { cn } from "@/lib/cn";

export interface SectionHeadingProps {
  badge?: string;
  title: string;
  subtitle?: string;
  align?: "left" | "center";
  className?: string;
}

export function SectionHeading({
  badge,
  title,
  subtitle,
  align = "center",
  className,
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        "max-w-3xl",
        align === "center" ? "mx-auto text-center" : "text-left",
        className,
      )}
    >
      {badge && (
        <span className="inline-flex items-center rounded-full border border-[#DCE4FF] bg-white/90 px-3.5 py-1 text-xs font-bold text-[#5B4CE6] shadow-sm">
          {badge}
        </span>
      )}
      <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[#11183F] sm:text-3xl lg:text-4xl">
        {title}
      </h2>
      {subtitle && (
        <p className="mt-3 text-sm leading-relaxed text-[#4B5578] sm:text-base">
          {subtitle}
        </p>
      )}
    </div>
  );
}

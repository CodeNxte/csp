import React from "react";
import { cn } from "@/lib/cn";

export function GradientBanner({
  eyebrow,
  title,
  description,
  actions,
  imageSrc,
  imageAlt = "",
  rightSlot,
  tone = "light",
  className,
  children,
}: {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  imageSrc?: string;
  imageAlt?: string;
  rightSlot?: React.ReactNode;
  tone?: "light" | "vibrant";
  className?: string;
  children?: React.ReactNode;
}) {
  const isVibrant = tone === "vibrant";

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[24px] border p-6 sm:p-8 shadow-card",
        isVibrant
          ? "bg-brand-gradient border-transparent text-white shadow-soft-lg"
          : "bg-gradient-to-r from-[#EAF3FF] via-[#F2EDFF] to-[#FBEAFF] border-white/90 ring-1 ring-[#E1E5F5]",
        className,
      )}
    >
      {imageSrc && (
        <>
          <img
            src={imageSrc}
            alt={imageAlt}
            className={cn(
              "pointer-events-none select-none absolute inset-0 h-full w-full object-cover object-right",
              isVibrant ? "opacity-30 mix-blend-luminosity" : "opacity-95",
            )}
          />
          <div
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-0",
              isVibrant
                ? "bg-gradient-to-r from-[#3185F6]/90 via-[#7138E8]/80 to-[#D94FEA]/55"
                : "bg-gradient-to-r from-[#F5F6FF]/95 via-[#F2EDFF]/80 to-transparent",
            )}
          />
        </>
      )}

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className={cn("space-y-4", rightSlot ? "lg:col-span-7" : "lg:col-span-8 max-w-2xl")}>
          {eyebrow && <div className="flex flex-wrap items-center gap-2">{eyebrow}</div>}
          <div className="space-y-2">
            <h2
              className={cn(
                "text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight",
                isVibrant ? "text-white" : "text-[#111B55]",
              )}
            >
              {title}
            </h2>
            {description && (
              <p
                className={cn(
                  "text-sm sm:text-[15px] leading-relaxed",
                  isVibrant ? "text-white/90" : "text-[#475280]",
                )}
              >
                {description}
              </p>
            )}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-3 pt-1">{actions}</div>}
          {children}
        </div>

        {rightSlot && <div className="lg:col-span-5 relative z-10">{rightSlot}</div>}
      </div>
    </div>
  );
}

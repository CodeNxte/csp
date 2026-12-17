import React from "react";
import { cn } from "@/lib/cn";

export const GIRL_ILLUSTRATION_SRC =
  "/assets/aistudio/ChatGPT_Image_Dec_15__2026__12_46_10_PM_dbcba589.png";

interface GirlStudentIllustrationProps {
  variant?: "hero" | "avatar";
  alt?: string;
  className?: string;
}

export function GirlStudentIllustration({
  variant = "hero",
  alt = "CareerSphereAI student learner illustration",
  className,
}: GirlStudentIllustrationProps) {
  if (variant === "avatar") {
    return (
      <div
        className={cn(
          "relative overflow-hidden bg-[#EAF3FF] shrink-0",
          className ?? "h-10 w-10 rounded-xl",
        )}
      >
        <img
          src={GIRL_ILLUSTRATION_SRC}
          alt={alt}
          className="absolute max-w-none pointer-events-none select-none w-[893%] h-auto -left-[545%] -top-[116.5%]"
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative w-full aspect-[16/10] overflow-hidden rounded-2xl border border-[#E1E5F5] bg-[#EAF3FF]/60",
        className,
      )}
    >
      <img
        src={GIRL_ILLUSTRATION_SRC}
        alt={alt}
        className="absolute max-w-none pointer-events-none select-none w-[365%] h-auto -left-[189.8%] -top-[67.4%]"
      />
    </div>
  );
}

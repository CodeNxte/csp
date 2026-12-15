import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type TooltipSide = "top" | "bottom" | "left" | "right";

const POSITIONS: Record<TooltipSide, string> = {
  top: "bottom-full left-1/2 -translate-x-1/2 mb-2",
  bottom: "top-full left-1/2 -translate-x-1/2 mt-2",
  left: "right-full top-1/2 -translate-y-1/2 mr-2",
  right: "left-full top-1/2 -translate-y-1/2 ml-2",
};

export interface TooltipProps {
  content?: ReactNode;
  children: ReactNode;
  side?: TooltipSide;
  className?: string;
}

export function Tooltip({ content, children, side = "top", className }: TooltipProps) {
  if (!content) return <>{children}</>;
  return (
    <span className={cn("group/tip relative inline-flex", className)}>
      {children}
      <span
        role="tooltip"
        className={cn(
          "pointer-events-none absolute z-[60] whitespace-nowrap rounded-[8px] border border-[#C7D9FF] bg-[#11183F] px-2.5 py-1 text-xs font-medium text-white opacity-0 shadow-card-hover transition-all duration-150 group-hover/tip:opacity-100",
          POSITIONS[side],
        )}
      >
        {content}
      </span>
    </span>
  );
}

export default Tooltip;

import React from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
  compact,
}: {
  icon?: React.ReactNode | LucideIcon;
  title?: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-[18px] border border-dashed border-[#E1E5F5] bg-[#F5F6FF]/60 p-8 text-center flex flex-col items-center justify-center",
        compact ? "p-4" : "",
        compact ? "p-4" : "",
        className,
      )}
    >
      {icon && (
        <div className="h-12 w-12 rounded-2xl bg-[#EAF3FF] text-[#3185F6] flex items-center justify-center mb-3">
          {typeof icon === "function" ? React.createElement(icon) : icon}
        </div>
      )}
      <h3 className="text-base font-bold text-[#111B55]">{title}</h3>
      <p className="text-sm text-[#68739B] max-w-md mt-1">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

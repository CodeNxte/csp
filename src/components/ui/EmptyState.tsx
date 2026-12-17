import React from "react";
import { cn } from "@/lib/cn";

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-[18px] border border-dashed border-[#E1E5F5] bg-[#F5F6FF]/60 p-8 text-center flex flex-col items-center justify-center",
        className,
      )}
    >
      {icon && (
        <div className="h-12 w-12 rounded-2xl bg-[#EAF3FF] text-[#3185F6] flex items-center justify-center mb-3">
          {icon}
        </div>
      )}
      <h3 className="text-base font-bold text-[#111B55]">{title}</h3>
      <p className="text-sm text-[#68739B] max-w-md mt-1">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

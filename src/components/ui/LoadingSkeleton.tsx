import React from "react";
import { cn } from "@/lib/cn";

export function LoadingSkeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("cs-shimmer rounded-2xl border border-[#E1E5F5]/90", className)}
    />
  );
}

export function PageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2">
          <LoadingSkeleton className="h-4 w-32 rounded-full" />
          <LoadingSkeleton className="h-8 w-64" />
        </div>
        <LoadingSkeleton className="h-10 w-36 rounded-full" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <LoadingSkeleton className="h-28" />
        <LoadingSkeleton className="h-28" />
        <LoadingSkeleton className="h-28" />
        <LoadingSkeleton className="h-28" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <LoadingSkeleton className="h-72 lg:col-span-2" />
        <LoadingSkeleton className="h-72" />
      </div>
    </div>
  );
}

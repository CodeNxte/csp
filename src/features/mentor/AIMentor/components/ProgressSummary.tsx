"use client";

import { Clock, Activity, CheckCircle2 } from "lucide-react";

interface ProgressSummaryProps {
  greeting: string;
}

export default function ProgressSummary({ greeting }: ProgressSummaryProps) {
  return (
    <div className="space-y-3.5">
      <p className="text-xs sm:text-sm leading-relaxed text-[#1E293B] font-medium">{greeting}</p>
      <div className="pt-3.5 border-t border-[#E2E8F0] flex flex-wrap gap-4 text-xs">
        <div className="flex items-center gap-1.5 text-[#64748B]">
          <Activity className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden />
          <span>Learning streak active</span>
        </div>
        <div className="flex items-center gap-1.5 text-[#64748B]">
          <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" aria-hidden />
          <span>Progress tracked privately</span>
        </div>
        <div className="flex items-center gap-1.5 text-[#64748B]">
          <Clock className="w-3.5 h-3.5 text-[#6D28D9]" aria-hidden />
          <span>Sphere is available 24/7</span>
        </div>
      </div>
    </div>
  );
}

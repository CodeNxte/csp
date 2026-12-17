"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { FEATURES_LIST } from "@/features/marketing/data/features";
import { cn } from "@/lib/cn";

export default function FeaturesExplorer() {
  const [selectedSlug, setSelectedSlug] = useState(FEATURES_LIST[0].slug);
  const active = FEATURES_LIST.find((f) => f.slug === selectedSlug) ?? FEATURES_LIST[0];

  return (
    <div className="rounded-[24px] border border-[#E1E5F5] bg-white p-5 sm:p-8 shadow-soft">
      <div className="flex flex-wrap gap-2 pb-6 border-b border-[#E1E5F5]">
        {FEATURES_LIST.map((f) => {
          const isCurrent = f.slug === active.slug;
          return (
            <button
              key={f.slug}
              type="button"
              onClick={() => setSelectedSlug(f.slug)}
              className={cn(
                "rounded-full px-4 py-2 text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer",
                isCurrent
                  ? "bg-brand-gradient text-white shadow-soft"
                  : "bg-[#F5F6FF] text-[#68739B] hover:text-[#111B55] border border-[#E1E5F5]",
              )}
            >
              {f.badge}
            </button>
          );
        })}
      </div>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-4">
          <span className="inline-flex rounded-full bg-[#EAF3FF] px-3 py-1 text-xs font-bold text-[#3185F6]">
            {active.badge}
          </span>
          <h3 className="text-2xl font-extrabold text-[#111B55]">{active.title}</h3>
          <p className="text-sm sm:text-base text-[#68739B] leading-relaxed">{active.description}</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            {active.highlights.map((h) => (
              <div key={h.title} className="rounded-2xl border border-[#E1E5F5] bg-[#F5F6FF]/80 p-4">
                <p className="text-xs font-bold text-[#111B55]">{h.title}</p>
                <p className="text-xs text-[#68739B] mt-1 leading-relaxed">{h.detail}</p>
              </div>
            ))}
          </div>
          <div className="pt-2 flex flex-wrap gap-3">
            <Link
              href={active.workspaceHref}
              className="inline-flex items-center gap-2 rounded-full bg-brand-gradient px-5 py-2.5 text-sm font-semibold text-white shadow-soft"
            >
              <span>Launch {active.badge}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href={`/features/${active.slug}`}
              className="inline-flex items-center gap-2 rounded-full border border-[#E1E5F5] bg-white px-5 py-2.5 text-sm font-semibold text-[#111B55] hover:border-[#3185F6]/50"
            >
              Read Deep Dive
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-[#F0EBFF]/60 border border-[#7138E8]/15 p-5 space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-[#7138E8]">
            How It Works Inside Workspace
          </p>
          <ol className="space-y-3">
            {active.workflow.map((step, idx) => (
              <li key={step} className="flex items-start gap-3">
                <span className="h-6 w-6 rounded-full bg-white border border-[#7138E8]/25 text-xs font-bold text-[#7138E8] flex items-center justify-center shrink-0">
                  {idx + 1}
                </span>
                <p className="text-sm text-[#111B55] leading-relaxed">{step}</p>
              </li>
            ))}
          </ol>
          <div className="pt-2 flex items-center gap-2 text-xs font-semibold text-[#16B981]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>Directly synced to your CareerScore™ telemetry</span>
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { FEATURES_LIST } from "@/features/marketing/data/features";
import { BENTO_CARD_CLASS, BENTO_GRADIENT_CTA } from "@/features/marketing/data/site";
import { cn } from "@/lib/cn";

export default function FeaturesExplorer() {
  const [selectedSlug, setSelectedSlug] = useState(FEATURES_LIST[0].slug);
  const current = FEATURES_LIST.find((f) => f.slug === selectedSlug) ?? FEATURES_LIST[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {FEATURES_LIST.map((item) => {
          const active = item.slug === current.slug;
          return (
            <button
              key={item.slug}
              type="button"
              onClick={() => setSelectedSlug(item.slug)}
              className={cn(
                "rounded-full px-4 py-2 text-xs font-bold transition",
                active
                  ? "bg-gradient-to-r from-[#3B82F6] via-[#6366F1] to-[#A855F7] text-white shadow-sm"
                  : "border border-[#DCE4FF] bg-white/90 text-[#4B5578] hover:border-[#818CF8] hover:text-[#11183F]",
              )}
            >
              {item.name}
            </button>
          );
        })}
      </div>

      <div className={`${BENTO_CARD_CLASS} grid grid-cols-1 gap-6 p-7 lg:grid-cols-12`}>
        <div className="space-y-4 lg:col-span-7">
          <span className="inline-flex rounded-full bg-[#EEF2FF] px-3 py-1 text-xs font-bold text-[#4F46E5]">
            {current.badge}
          </span>
          <h3 className="text-2xl font-extrabold text-[#11183F]">{current.name}</h3>
          <p className="text-sm leading-relaxed text-[#4B5578]">{current.description}</p>
          <div className="space-y-2.5 pt-2">
            {current.highlights.map((h) => (
              <div key={h.title} className="flex items-start gap-2.5 rounded-2xl bg-[#F6F8FF] p-3.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" />
                <div>
                  <p className="text-xs font-extrabold text-[#11183F]">{h.title}</p>
                  <p className="mt-0.5 text-xs text-[#4B5578]">{h.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl bg-gradient-to-br from-[#F4F6FF] via-[#F5F0FF] to-[#EEF2FF] p-6 lg:col-span-5">
          <div className="space-y-3">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#5B4CE6]">Module Highlights</p>
            {current.metrics.map((m) => (
              <div key={m.label} className="flex items-center justify-between rounded-xl bg-white/90 px-4 py-3 shadow-sm">
                <span className="text-xs font-semibold text-[#4B5578]">{m.label}</span>
                <span className="text-xs font-extrabold text-[#11183F]">{m.value}</span>
              </div>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <Link href={current.workspaceHref} className={BENTO_GRADIENT_CTA}>
              Try in Workspace <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href={`/features/${current.slug}`}
              className="inline-flex items-center rounded-full border border-[#DCE4FF] bg-white px-5 py-3 text-xs font-bold text-[#11183F] hover:border-[#818CF8]"
            >
              Deep Dive
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import type { FeatureDetail } from "@/features/marketing/data/features";
import { BENTO_CARD_CLASS, BENTO_GRADIENT_CTA, BENTO_SHELL } from "@/features/marketing/data/site";

export default function FeaturePageTemplate({ feature }: { feature: FeatureDetail }) {
  return (
    <div className="py-12 sm:py-16 space-y-14">
      <section className={BENTO_SHELL}>
        <div className="rounded-[24px] border border-[#E1E5F5] bg-white p-8 sm:p-12 shadow-soft">
          <span className="inline-flex rounded-full bg-[#F0EBFF] border border-[#7138E8]/20 px-3.5 py-1 text-xs font-bold text-[#7138E8] uppercase tracking-wider">
            {feature.badge}
          </span>
          <h1 className="mt-4 text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#111B55] tracking-tight max-w-3xl">
            {feature.title}
          </h1>
          <p className="mt-4 text-base sm:text-lg text-[#68739B] max-w-2xl leading-relaxed">
            {feature.subtitle}
          </p>
          <p className="mt-3 text-sm text-[#68739B] max-w-2xl leading-relaxed">
            {feature.description}
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href={feature.workspaceHref} className={BENTO_GRADIENT_CTA}>
              <span>Open in Workspace</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/features"
              className="inline-flex items-center gap-2 rounded-full border border-[#E1E5F5] bg-[#F5F6FF] px-6 py-3 text-sm font-semibold text-[#111B55]"
            >
              Explore All Modules
            </Link>
          </div>
        </div>
      </section>

      <section className={BENTO_SHELL}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {feature.highlights.map((h) => (
            <div key={h.title} className={BENTO_CARD_CLASS}>
              <h2 className="text-lg font-extrabold text-[#111B55]">{h.title}</h2>
              <p className="mt-2 text-sm text-[#68739B] leading-relaxed">{h.detail}</p>
            </div>
          ))}
        </div>
      </section>

      <section className={BENTO_SHELL}>
        <div className="rounded-[24px] border border-[#E1E5F5] bg-white p-8 shadow-card">
          <h2 className="text-xl font-extrabold text-[#111B55] mb-5">Recommended Workflow</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {feature.workflow.map((step, i) => (
              <div key={step} className="rounded-2xl bg-[#F5F6FF] border border-[#E1E5F5] p-5 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[#3185F6]">
                  <CheckCircle2 className="h-4 w-4 text-[#16B981]" />
                  <span>Step {i + 1}</span>
                </div>
                <p className="text-sm font-medium text-[#111B55] leading-relaxed">{step}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

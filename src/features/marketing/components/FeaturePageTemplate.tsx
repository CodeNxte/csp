import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import type { FeatureSpec } from "@/features/marketing/data/features";
import {
  BENTO_CARD_CLASS,
  BENTO_GRADIENT_CTA,
  BENTO_SECTION_CLASS,
  BENTO_SHELL,
} from "@/features/marketing/data/site";

export default function FeaturePageTemplate({ feature }: { feature: FeatureSpec }) {
  return (
    <div className={BENTO_SECTION_CLASS}>
      <div className={`${BENTO_SHELL} space-y-8`}>
        <div className={`${BENTO_CARD_CLASS} p-8 sm:p-12`}>
          <span className="inline-flex rounded-full bg-[#EEF2FF] px-3.5 py-1 text-xs font-bold text-[#4F46E5]">
            {feature.badge}
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#11183F] sm:text-4xl">
            {feature.name}
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#4B5578]">
            {feature.description}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={feature.workspaceHref} className={BENTO_GRADIENT_CTA}>
              Launch {feature.name} <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/features"
              className="inline-flex items-center rounded-full border border-[#DCE4FF] bg-white px-6 py-3 text-sm font-bold text-[#11183F] hover:border-[#818CF8]"
            >
              View All Features
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {feature.highlights.map((item) => (
            <div key={item.title} className={`${BENTO_CARD_CLASS} p-6`}>
              <CheckCircle2 className="h-5 w-5 text-[#10B981]" />
              <h2 className="mt-3 text-base font-extrabold text-[#11183F]">{item.title}</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#4B5578]">{item.detail}</p>
            </div>
          ))}
        </div>

        <div className={`${BENTO_CARD_CLASS} p-7`}>
          <h2 className="text-lg font-extrabold text-[#11183F]">How It Works in 3 Steps</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            {feature.steps.map((step, idx) => (
              <div key={step} className="rounded-2xl bg-[#F6F8FF] p-4">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-r from-[#3B82F6] to-[#A855F7] text-xs font-extrabold text-white">
                  {idx + 1}
                </span>
                <p className="mt-2.5 text-xs font-semibold leading-relaxed text-[#11183F]">{step}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

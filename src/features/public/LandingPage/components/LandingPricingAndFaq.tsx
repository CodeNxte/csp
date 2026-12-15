"use client";

import Link from "next/link";
import { ArrowRight, Check, Sparkles } from "lucide-react";
import { PLAN_FEATURES } from "@/lib/constants";
import { PRODUCT_FAQS } from "@/features/marketing/data/faq";
import { FAQAccordion } from "@/features/marketing/components/FAQAccordion";
import {
  BENTO_CARD_CLASS,
  BENTO_GRADIENT_CARD_CLASS,
  BENTO_GRADIENT_CTA,
  BENTO_PILL_SECONDARY,
  BENTO_SHELL,
} from "@/features/marketing/data/site";
import { cn } from "@/lib/cn";

const LANDING_PLAN_IDS = ["free", "starter", "pro"] as const;

export default function LandingPricingAndFaq() {
  const previewFaqs = PRODUCT_FAQS.slice(0, 6);

  return (
    <section id="pricing-and-faq" className="w-full bg-[#F5F7FF] py-16 lg:py-20 border-b border-[#E2E8F0]">
      <div className={BENTO_SHELL}>
        {/* Pricing using actual configured plans */}
        <div className="mb-10 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C7D9FF] bg-[#EFF6FF] px-3 py-1 text-xs font-bold text-[#2563EB]">
              Transparent Plans
            </span>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[#11183F] sm:text-3xl lg:text-4xl">
              Start free, upgrade only when you want unlimited studios
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#64748B] sm:text-base">
              Actual configured workspace tiers billed securely via Razorpay—including a Free
              Forever tier with no credit card required.
            </p>
          </div>
          <Link
            href="/pricing"
            className="inline-flex shrink-0 items-center gap-1.5 text-sm font-bold text-[#2563EB] hover:underline"
          >
            View Yearly &amp; Full Matrix
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>

        <div className="grid auto-rows-fr grid-cols-1 gap-6 md:grid-cols-3">
          {LANDING_PLAN_IDS.map((id) => {
            const plan = PLAN_FEATURES[id];
            if (!plan) return null;
            return (
              <div
                key={id}
                className={cn(
                  plan.popular ? BENTO_GRADIENT_CARD_CLASS : BENTO_CARD_CLASS,
                  "relative p-6",
                  plan.popular && "border-[#2563EB] ring-2 ring-[#2563EB]/15",
                )}
              >
                <div>
                  {plan.badge && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[linear-gradient(105deg,#2563EB_0%,#6D28D9_55%,#D946EF_100%)] px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white mb-3">
                      <Sparkles className="h-3 w-3" aria-hidden />
                      {plan.badge}
                    </span>
                  )}
                  <h3 className="text-xl font-extrabold text-[#11183F]">{plan.name}</h3>
                  <p className="mt-1 text-sm text-[#64748B]">{plan.desc}</p>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold text-[#11183F]">
                      {plan.price === 0 ? "Free" : `₹${plan.price.toLocaleString("en-IN")}`}
                    </span>
                    {plan.period && <span className="text-sm font-semibold text-[#64748B]">{plan.period}</span>}
                  </div>

                  <ul className="mt-5 space-y-2.5 border-t border-[#E2E8F0] pt-4">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2 text-sm text-[#1E293B]">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" aria-hidden />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href={id === "free" ? "/register" : "/pricing"}
                  className={cn(
                    "mt-6 inline-flex h-10 w-full items-center justify-center gap-1.5 text-sm font-semibold",
                    plan.popular ? BENTO_GRADIENT_CTA : BENTO_PILL_SECONDARY,
                  )}
                >
                  {id === "free" ? "Create Free Account" : `Choose ${plan.name}`}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </div>
            );
          })}
        </div>

        {/* Frequently Asked Questions */}
        <div className="mt-16 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DDD0FF] bg-[#F5F0FF] px-3 py-1 text-xs font-bold text-[#6D28D9]">
              Frequently Asked Questions
            </span>
            <h2 className="mt-3 text-2xl font-extrabold text-[#11183F] sm:text-3xl">
              Clear answers before you start
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#64748B]">
              Everything about how CareerScore™, Skill Engine roadmaps, ATS formats, AI video loops,
              and candidate data work inside CareerSphereAI.
            </p>
            <Link
              href="/faq"
              className={cn(BENTO_PILL_SECONDARY, "mt-5 inline-flex h-10 items-center gap-1.5 px-4 text-xs font-bold")}
            >
              Browse Full FAQ
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </div>
          <div className="lg:col-span-8">
            <FAQAccordion idPrefix="landing-faq" items={previewFaqs} />
          </div>
        </div>
      </div>
    </section>
  );
}

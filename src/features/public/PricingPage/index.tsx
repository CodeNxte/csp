"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, ArrowRight, ShieldCheck, Sparkles } from "lucide-react";
import { PRICING_PLANS, billingFaqs } from "@/features/public/PricingPage/components/pricingData";
import { BENTO_CARD_CLASS, BENTO_GRADIENT_CTA, BENTO_SHELL } from "@/features/marketing/data/site";
import { cn } from "@/lib/cn";

export default function PricingPage() {
  const [annual, setAnnual] = useState(true);

  return (
    <div className="py-14 sm:py-20">
      <div className={`${BENTO_SHELL} space-y-12`}>
        {/* Hero */}
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE4FF] bg-white/90 px-3.5 py-1 text-xs font-bold text-[#5B4CE6] shadow-sm">
            <Sparkles className="h-3.5 w-3.5" />
            Transparent INR & USD Pricing
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#11183F] sm:text-5xl">
            Invest in Measurable{" "}
            <span className="bg-gradient-to-r from-[#3B82F6] via-[#6366F1] to-[#C026D3] bg-clip-text text-transparent">
              Career Readiness
            </span>
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#4B5578] sm:text-base">
            Start free with zero card required. Upgrade anytime or unlock Pro milestones through Refer & Earn.
          </p>

          {/* Billing Cycle Toggle */}
          <div className="mt-6 inline-flex items-center gap-1 rounded-full border border-[#DCE4FF] bg-white/90 p-1.5 shadow-sm">
            <button
              type="button"
              onClick={() => setAnnual(false)}
              className={cn(
                "rounded-full px-5 py-2 text-xs font-bold transition",
                !annual ? "bg-[#11183F] text-white" : "text-[#4B5578]",
              )}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setAnnual(true)}
              className={cn(
                "rounded-full px-5 py-2 text-xs font-bold transition",
                annual
                  ? "bg-gradient-to-r from-[#3B82F6] via-[#6366F1] to-[#C026D3] text-white"
                  : "text-[#4B5578]",
              )}
            >
              Annual (Save 33%)
            </button>
          </div>
        </div>

        {/* Plans Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {PRICING_PLANS.map((plan) => {
            const price = annual ? plan.annualInr : plan.monthlyInr;
            const unit = plan.id === "free" ? "/ forever" : annual ? "/ year" : "/ month";
            return (
              <div
                key={plan.id}
                className={cn(
                  BENTO_CARD_CLASS,
                  "relative flex flex-col justify-between p-7",
                  plan.highlighted &&
                    "border-[#818CF8] bg-gradient-to-b from-white via-[#F7F5FF] to-[#EEF2FF] shadow-[0_18px_42px_rgba(99,102,241,0.18)]",
                )}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-xl font-extrabold text-[#11183F]">{plan.name}</h2>
                    {plan.badge && (
                      <span className="rounded-full bg-gradient-to-r from-[#3B82F6] to-[#C026D3] px-3 py-1 text-[11px] font-bold text-white">
                        {plan.badge}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#4B5578]">{plan.summary}</p>
                  <div className="mt-5 flex items-baseline gap-1.5">
                    <span className="cs-tabular text-4xl font-extrabold text-[#11183F]">
                      ₹{price.toLocaleString("en-IN")}
                    </span>
                    <span className="text-xs font-semibold text-[#6B7599]">{unit}</span>
                  </div>
                  <p className="mt-1 text-[11px] font-semibold text-[#5B4CE6]">{plan.usdHint}</p>

                  <ul className="mt-6 space-y-2.5">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2 text-xs font-medium text-[#11183F]">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-7">
                  <Link
                    href={plan.id === "free" ? "/dashboard" : "/settings?tab=billing"}
                    className={cn(
                      "flex w-full items-center justify-center gap-2 rounded-full py-3 text-xs font-bold transition",
                      plan.highlighted
                        ? BENTO_GRADIENT_CTA
                        : "border border-[#DCE4FF] bg-white text-[#11183F] hover:border-[#818CF8]",
                    )}
                  >
                    {plan.id === "free" ? "Start Free Workspace" : `Choose ${plan.name}`}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        {/* Billing Security Strip */}
        <div className={`${BENTO_CARD_CLASS} flex flex-wrap items-center justify-between gap-4 p-6`}>
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#DCFCE7] text-[#15803D]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-extrabold text-[#11183F]">Signature-Verified Razorpay Checkout</p>
              <p className="text-xs text-[#4B5578]">Instant UPI, Card & Netbanking activation with one-click cancellation anytime.</p>
            </div>
          </div>
          <Link href="/refer" className="text-xs font-extrabold text-[#4F46E5] hover:underline">
            Or unlock Pro free via Refer & Earn →
          </Link>
        </div>

        {/* Billing FAQs */}
        <div className="space-y-4">
          <h2 className="text-center text-2xl font-extrabold text-[#11183F]">Billing & Plan Questions</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {billingFaqs.map((item) => (
              <div key={item.q} className={`${BENTO_CARD_CLASS} p-5`}>
                <p className="text-sm font-extrabold text-[#11183F]">{item.q}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#4B5578]">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

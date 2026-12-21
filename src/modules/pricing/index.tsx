"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, ArrowRight } from "lucide-react";
import { PRICING_TIERS, billingFaqs } from "@/modules/pricing/pricingData";
import { BENTO_SHELL } from "@/modules/marketing/data/site";
import { cn } from "@/lib/cn";

export default function PricingPage() {
  const [annual, setAnnual] = useState(true);

  return (
    <div className={`${BENTO_SHELL} py-12 sm:py-16 space-y-14`}>
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <span className="inline-flex rounded-full bg-[#F0EBFF] border border-[#7138E8]/20 px-3.5 py-1 text-xs font-bold text-[#7138E8] uppercase tracking-wider">
          Transparent Pricing
        </span>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#111B55] tracking-tight">
          Start free, upgrade only when you want unlimited AI drills.
        </h1>
        <p className="text-sm sm:text-base text-[#68739B]">
          Every candidate begins with full CareerScore™ telemetry. Switch between monthly flexibility or annual savings anytime.
        </p>

        <div className="inline-flex items-center gap-1 rounded-full border border-[#E1E5F5] bg-white p-1 shadow-card">
          <button
            type="button"
            onClick={() => setAnnual(false)}
            className={cn(
              "rounded-full px-4 py-1.5 text-xs font-bold transition-all cursor-pointer",
              !annual ? "bg-brand-gradient text-white" : "text-[#68739B]",
            )}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setAnnual(true)}
            className={cn(
              "rounded-full px-4 py-1.5 text-xs font-bold transition-all cursor-pointer",
              annual ? "bg-brand-gradient text-white" : "text-[#68739B]",
            )}
          >
            Annual (Save 33%)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
        {PRICING_TIERS.map((tier) => {
          const price = annual ? tier.priceYearlyInr : tier.priceMonthlyInr;
          const period = price === 0 ? "forever" : annual ? "/ year" : "/ month";
          return (
            <div
              key={tier.id}
              className={cn(
                "rounded-[24px] p-7 sm:p-8 flex flex-col justify-between transition-all",
                tier.highlighted
                  ? "bg-brand-gradient text-white shadow-soft-lg"
                  : "bg-white border border-[#E1E5F5] text-[#111B55] shadow-card",
              )}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xl font-extrabold">{tier.name}</h2>
                  <span
                    className={cn(
                      "rounded-full px-3 py-1 text-xs font-bold",
                      tier.highlighted ? "bg-white/20 text-white" : "bg-[#EAF3FF] text-[#3185F6]",
                    )}
                  >
                    {tier.badge}
                  </span>
                </div>
                <div className="mt-5 flex items-baseline gap-2">
                  <span className="text-4xl font-extrabold tabular-nums">
                    ₹{price.toLocaleString("en-IN")}
                  </span>
                  <span className={cn("text-sm", tier.highlighted ? "text-white/80" : "text-[#68739B]")}>
                    {period}
                  </span>
                </div>
                <p className={cn("mt-3 text-sm", tier.highlighted ? "text-white/90" : "text-[#68739B]")}>
                  {tier.description}
                </p>

                <ul className="mt-6 space-y-3">
                  {tier.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-sm">
                      <CheckCircle2
                        className={cn(
                          "h-4 w-4 mt-0.5 shrink-0",
                          tier.highlighted ? "text-white" : "text-[#16B981]",
                        )}
                      />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href={tier.href}
                className={cn(
                  "mt-8 inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-bold transition-all",
                  tier.highlighted
                    ? "bg-white text-[#111B55] hover:bg-white/95"
                    : "bg-brand-gradient text-white shadow-soft",
                )}
              >
                <span>{tier.cta}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          );
        })}
      </div>

      <div className="max-w-4xl mx-auto rounded-[24px] border border-[#E1E5F5] bg-white p-7 sm:p-8 shadow-card space-y-5">
        <h2 className="text-xl font-extrabold text-[#111B55]">Billing FAQ</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {billingFaqs.map((item) => {
            const qText = item.question ?? item.q;
            const aText = item.answer ?? item.a;
            return (
              <div key={qText} className="space-y-1.5">
                <h3 className="text-sm font-bold text-[#111B55]">{qText}</h3>
                <p className="text-xs text-[#68739B] leading-relaxed">{aText}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

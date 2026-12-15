"use client";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { FAQAccordion } from "@/features/marketing/components/FAQAccordion";
import { billingFaqs } from "@/features/public/PricingPage/components/pricingData";
import {
  BENTO_GRADIENT_CARD_CLASS,
  BENTO_GRADIENT_CTA,
  BENTO_SECTION_TINT_CLASS,
  BENTO_SHELL,
} from "@/features/marketing/data/site";
import { cn } from "@/lib/cn";

/**
 * Screen 4 on /pricing: billing-only FAQ accordion + bottom conversion CTA.
 * These questions are exclusive to this page — the /faq knowledge base carries
 * product, scoring, and privacy topics instead.
 */
export default function FAQSection() {
  return (
    <section className={cn(BENTO_SECTION_TINT_CLASS, "scroll-mt-24")}>
      <div className={BENTO_SHELL}>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className="text-2xl font-extrabold text-[#11183F] sm:text-3xl">
              Billing questions, answered before checkout
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#64748B]">
              Invoices, activation timing, cancellation mechanics, and what happens to your data
              when you return to Free. Product and privacy questions live in the main FAQ.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link
                href="/faq"
                className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-bold text-[#11183F] shadow-card hover:border-[#C7D9FF] hover:text-[#2563EB]"
              >
                Product &amp; privacy FAQ <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
              <Link
                href="/refund-policy"
                className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#DDD0FF] bg-[#F5F0FF] px-4 py-2 text-xs font-bold text-[#6D28D9] shadow-card hover:border-[#8B5CF6]"
              >
                Refund &amp; Cancellation Policy <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-8">
            <FAQAccordion idPrefix="pricing-billing" items={billingFaqs} />
          </div>
        </div>

        <div className={cn(BENTO_GRADIENT_CARD_CLASS, "mt-12 p-7 sm:p-10")}>
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div>
              <h2 className="text-2xl font-extrabold text-[#11183F] sm:text-3xl">
                Start on the Free tier — upgrade only when you outgrow it
              </h2>
              <p className="mt-2 text-sm font-medium text-[#64748B]">
                No card to sign up, no trial clock to beat. Upgrade inside the workspace whenever
                you need unlimited ATS scans, mock interviews, and Voice Practice.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/register"
                className={cn(
                  "inline-flex items-center gap-2 px-6 py-3.5 text-sm font-bold",
                  BENTO_GRADIENT_CTA,
                )}
              >
                Create Free Account <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link
                href="/features"
                className="inline-flex items-center rounded-[10px] border border-[#C7D9FF] bg-white px-6 py-3.5 text-sm font-bold text-[#11183F] shadow-card hover:border-[#2563EB] hover:text-[#2563EB]"
              >
                Explore Features
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

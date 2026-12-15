"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeIndianRupee, CheckCircle2, Coins, ReceiptText, ShieldCheck } from "lucide-react";
import { useRazorpay } from "@/hooks/useRazorpay";
import { useAuthStore } from "@/stores/auth-store";
import { useBillingStore } from "@/stores/billing-store";
import { PLAN_FEATURES } from "@/lib/constants";
import {
  BENTO_CARD_CLASS,
  BENTO_GRID_CLASS,
  BENTO_SECTION_CLASS,
  BENTO_SHELL,
} from "@/features/marketing/data/site";
import PricingCard from "@/features/public/PricingPage/components/PricingCard";
import FeatureTable from "@/features/public/PricingPage/components/FeatureTable";
import type { PricingPlan } from "@/features/public/PricingPage/components/PricingCard";
import FAQSection from "@/features/public/PricingPage/components/FAQSection";
import ResponsiveTable from "@/features/marketing/components/ResponsiveTable";
import type { TableColumn, TableGroup } from "@/features/marketing/components/ResponsiveTable";
import { BILLING_SECURITY, roiRows } from "@/features/public/PricingPage/components/pricingData";
import { cn } from "@/lib/cn";

type PlanRow = [string, PricingPlan];
type BillingCycle = "monthly" | "yearly";

const MONTHLY_PLAN_IDS = ["free", "starter", "pro"] as const;
const YEARLY_PLAN_IDS = ["free", "pro_annual"] as const;

const ROI_COLUMNS: TableColumn[] = [
  { key: "dimension", label: "Value Dimension" },
  { key: "traditional", label: "Traditional Coaching & Services", align: "left" },
  { key: "careersphere", label: "CareerSphere AI", align: "left", featured: true },
];

const ROI_GROUPS: TableGroup[] = [
  {
    label: "What your money actually buys",
    rows: roiRows.map((row) => ({ key: row.dimension, cells: { ...row } })),
  },
];

const SECURITY_ICONS = { ShieldCheck, Zap: CheckCircle2, ReceiptText, BadgeIndianRupee } as const;

/**
 * Pricing page — 4 non-repeating full-screen sections:
 *   1. Transparent plans & tier cards (Monthly/Yearly toggle)
 *   2. Granular feature comparison matrix
 *   3. Candidate ROI & billing security
 *   4. Billing-only FAQ & plan CTA
 */
export default function PricingPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const { openRazorpay, loading } = useRazorpay();
  const [cycle, setCycle] = useState<BillingCycle>("monthly");
  const storePlans = useBillingStore((s) => s.plans);
  const fetchPlans = useBillingStore((s) => s.fetchPlans);

  useEffect(() => {
    if (isAuthenticated) fetchPlans().catch(() => {});
  }, [isAuthenticated, fetchPlans]);

  const allPlans = new Map<string, PricingPlan>(
    isAuthenticated && storePlans.length
      ? storePlans.map((p) => [
          p.id,
          {
            name: p.name,
            price: Number(p.price ?? 0),
            period: p.interval === "year" ? "/yr" : "/mo",
            features: Array.isArray(p.features) ? p.features : [],
            popular: p.id === "pro",
          },
        ])
      : (Object.entries(PLAN_FEATURES).map(([id, p]) => [
          id,
          {
            name: p.name,
            price: p.price,
            period: p.period,
            desc: p.desc,
            badge: p.badge,
            features: p.features,
            popular: p.popular,
          },
        ]) as PlanRow[])
  );

  const visibleIds: readonly string[] = cycle === "monthly" ? MONTHLY_PLAN_IDS : YEARLY_PLAN_IDS;
  const plans = visibleIds
    .map((id) => allPlans.get(id))
    .filter((p): p is PricingPlan => Boolean(p))
    .map((p, i) => [visibleIds[i], p] as PlanRow);

  const handleUpgrade = (planId: string): void => {
    if (!isAuthenticated) {
      router.push("/register");
      return;
    }
    if (planId === "free") return;
    openRazorpay({ planId });
  };

  return (
    <div className="min-h-dvh w-full overflow-x-hidden">
      {/* Screen 1 · Transparent Plans & Tier Cards */}
      <section className={cn(BENTO_SECTION_CLASS, "scroll-mt-24")}>
        <div className={BENTO_SHELL}>
          <div className="mb-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DDD0FF] bg-[#F5F0FF] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#6D28D9]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#8B5CF6]" aria-hidden />
                Transparent INR / USD Pricing
              </span>
              <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#11183F] sm:text-5xl">
                Choose Your{" "}
                <span className="bg-[linear-gradient(105deg,#2563EB_0%,#6D28D9_55%,#D946EF_100%)] bg-clip-text text-transparent">
                  Career Growth
                </span>{" "}
                Plan
              </h1>
              <p className="mt-4 text-base font-medium text-[#64748B] sm:text-lg">
                Start free ($0) with zero card required, or upgrade in INR via Razorpay
                (international cards supported) when you need unlimited AI studios and higher
                monthly quotas.
              </p>
            </div>

            {/* Billing cycle toggle */}
            <div
              role="group"
              aria-label="Billing cycle"
              className="flex shrink-0 items-center gap-1 rounded-[12px] border border-[#E2E8F0] bg-white p-1 shadow-card"
            >
              {(["monthly", "yearly"] as BillingCycle[]).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={cycle === option}
                  onClick={() => setCycle(option)}
                  className={cn(
                    "rounded-[8px] px-4 py-2 text-xs font-bold capitalize transition-all",
                    cycle === option
                      ? "bg-[linear-gradient(105deg,#2563EB_0%,#6D28D9_55%,#D946EF_100%)] text-white shadow-card"
                      : "text-[#64748B] hover:text-[#2563EB]",
                  )}
                >
                  {option}
                  {option === "yearly" && (
                    <span className="ml-1.5 rounded-full bg-[#16A34A]/15 px-1.5 py-0.5 text-[9px] font-extrabold text-[#16A34A]">
                      −33%
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className={cn(BENTO_GRID_CLASS, "grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3")}>
            {plans.map(([id, plan]: PlanRow) => (
              <PricingCard
                key={id}
                id={id}
                plan={plan}
                popular={plan.popular}
                loading={loading}
                onUpgrade={handleUpgrade}
              />
            ))}
          </div>

          <p className="mt-6 text-center text-xs font-medium text-[#64748B]">
            {cycle === "monthly"
              ? "Starter and Pro bill monthly in INR via Razorpay — international cards convert automatically to USD."
              : "Pro Annual bundles the full Pro suite at ₹3,999/yr (save 33% vs. monthly). Starter is monthly-only."}
          </p>
        </div>
      </section>

      {/* Screen 2 · Granular feature comparison matrix */}
      <FeatureTable />

      {/* Screen 3 · Candidate ROI & billing security */}
      <section className={cn(BENTO_SECTION_CLASS, "scroll-mt-24")}>
        <div className={BENTO_SHELL}>
          <div className="mb-8 max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C7D9FF] bg-[#EFF6FF] px-3 py-1 text-xs font-bold text-[#2563EB]">
              <Coins className="h-3.5 w-3.5" aria-hidden />
              Candidate ROI &amp; Billing Security
            </span>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[#11183F] sm:text-3xl">
              What does a CareerSphereAI plan actually buy you?
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#64748B] sm:text-base">
              A structural comparison with traditional coaching and resume services — no invented
              market prices, just the difference in speed, personalization, and ongoing access.
            </p>
          </div>

          <ResponsiveTable
            caption="Value comparison between traditional coaching and resume services and a CareerSphereAI plan"
            columns={ROI_COLUMNS}
            groups={ROI_GROUPS}
          />

          <div className={cn(BENTO_GRID_CLASS, "mt-10 grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4")}>
            {BILLING_SECURITY.map((item, i) => {
              const Icon = SECURITY_ICONS[["ShieldCheck", "Zap", "ReceiptText", "BadgeIndianRupee"][i] as keyof typeof SECURITY_ICONS];
              return (
                <div key={item.title} className={cn(BENTO_CARD_CLASS, "p-6")}>
                  <div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-[12px] border border-[#C7D9FF] bg-[#EFF6FF] text-[#2563EB]">
                      <Icon className="h-5 w-5" aria-hidden />
                    </div>
                    <h3 className="mt-4 text-base font-extrabold text-[#11183F]">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#64748B]">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Screen 4 · Billing-only FAQ & plan CTA */}
      <FAQSection />
    </div>
  );
}

"use client";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  BENTO_CARD_CLASS,
  BENTO_GRADIENT_CARD_CLASS,
} from "@/features/marketing/data/site";
import { cn } from "@/lib/cn";

const USD_EQUIV_MAP: Record<string, string> = {
  free: "$0 USD · Forever",
  starter: "~$2.50 USD / mo · Razorpay INR",
  pro: "~$6 USD / mo · Razorpay INR",
  pro_annual: "~$48 USD / yr · Razorpay INR",
};

export interface PricingPlan {
  name: string;
  desc?: string;
  price: number;
  period?: string | null;
  badge?: string | null;
  features: string[];
  popular?: boolean;
}

export interface PricingCardProps {
  id: string;
  plan: PricingPlan;
  popular?: boolean;
  loading?: boolean;
  onUpgrade: (id: string) => void;
}

export default function PricingCard({ id, plan, popular, loading, onUpgrade }: PricingCardProps) {
  const period = plan.period ?? (plan.price > 0 ? "/mo" : "");
  const badge = plan.badge || (popular ? "Most Popular" : null);

  return (
    <div
      className={cn(
        popular ? BENTO_GRADIENT_CARD_CLASS : BENTO_CARD_CLASS,
        "relative min-w-0 p-6",
        popular ? "border-[#2563EB] ring-2 ring-[#2563EB]/15 shadow-md" : ""
      )}
    >
      <div>
        {badge && (
          <div
            className={cn(
              "absolute -top-3 left-6 whitespace-nowrap rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-card",
              popular
                ? "bg-[linear-gradient(105deg,#2563EB_0%,#6D28D9_55%,#D946EF_100%)]"
                : "bg-[#6D28D9]",
            )}
          >
            {badge}
          </div>
        )}

        <div className="mb-6">
          <h3 className="text-xl font-extrabold text-[#11183F]">{plan.name}</h3>
          <p className="mt-1 min-h-8 text-sm font-medium text-[#64748B]">{plan.desc}</p>
          <div className="mt-4 flex flex-wrap items-baseline gap-x-1 gap-y-0.5">
            <span className="text-4xl font-extrabold text-[#11183F]">
              {plan.price === 0 ? "Free" : `₹${plan.price.toLocaleString("en-IN")}`}
            </span>
            {plan.price > 0 && (
              <span className="ml-1 text-sm font-semibold text-[#64748B]">{period}</span>
            )}
            <span className="w-full text-[11px] font-medium text-[#64748B]">
              {USD_EQUIV_MAP[id] ?? "Billed in INR via Razorpay"}
            </span>
          </div>
        </div>

        <ul className="mb-6 space-y-3">
          {plan.features.map((feat, i) => (
            <li key={i} className="flex items-start gap-2.5 text-sm font-medium text-[#1E293B]">
              <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#16A34A]/10 text-[#16A34A]">
                <Check className="h-2.5 w-2.5" aria-hidden />
              </span>
              <span>{feat}</span>
            </li>
          ))}
        </ul>
      </div>

      <Button
        variant={popular ? "primary" : "secondary"}
        fullWidth
        onClick={() => onUpgrade(id)}
        isLoading={loading}
        disabled={id === "free"}
      >
        {id === "free" ? "Current Plan" : "Upgrade with Razorpay"}
      </Button>
    </div>
  );
}

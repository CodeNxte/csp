"use client";
import ResponsiveTable from "@/features/marketing/components/ResponsiveTable";
import type { TableColumn } from "@/features/marketing/components/ResponsiveTable";
import { planCompareGroups } from "@/features/public/PricingPage/components/pricingData";
import { BENTO_SECTION_TINT_CLASS, BENTO_SHELL } from "@/features/marketing/data/site";
import { cn } from "@/lib/cn";

const COLUMNS: TableColumn[] = [
  { key: "module", label: "Platform Module / Quota" },
  { key: "free", label: "Free" },
  { key: "starter", label: "Starter" },
  { key: "pro", label: "Pro", featured: true },
  { key: "pro_annual", label: "Pro Annual" },
];

const GROUPS = planCompareGroups.map((group) => ({
  label: group.label,
  rows: group.rows.map((row) => ({
    key: row.label,
    cells: { module: row.label, ...row.cells } as Record<string, string | boolean>,
  })),
}));

/**
 * Screen 2 on /pricing: granular per-module comparison across all four tiers,
 * rendered as a semantic table that stacks into labelled cards on mobile.
 */
export default function FeatureTable() {
  return (
    <section className={cn(BENTO_SECTION_TINT_CLASS, "scroll-mt-24")}>
      <div className={BENTO_SHELL}>
        <div className="mb-8 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-extrabold text-[#11183F] sm:text-3xl">
              How do CareerSphereAI Free, Starter, and Pro plans compare?
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm font-medium leading-relaxed text-[#64748B]">
              Every quota below mirrors the backend plan catalog — the same values the billing API
              serves and enforces. Free (₹0) covers 3 ATS scans, 3 interviews, and 5 mentor chats
              per month; Starter raises the ceilings; Pro and Pro Annual remove them.
            </p>
          </div>
          <span className="text-xs font-bold text-[#16A34A]">✓ Included in plan</span>
        </div>

        <ResponsiveTable
          caption="CareerSphere AI plan comparison across ATS scanning, AI interviews, AI mentoring, Skill Engine, aptitude, voice practice, content studio, analytics, and support"
          columns={COLUMNS}
          groups={GROUPS}
        />
      </div>
    </section>
  );
}

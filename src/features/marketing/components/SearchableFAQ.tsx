"use client";

import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { FAQAccordion } from "@/features/marketing/components/FAQAccordion";
import type { FaqCategory, FaqItem } from "@/features/marketing/data/faq";
import { cn } from "@/lib/cn";

const CATEGORIES: Array<"All" | FaqCategory> = [
  "All",
  "Getting Started",
  "AI & Scoring",
  "ATS & Interviews",
  "Privacy & Data",
];

export default function SearchableFAQ({ items }: { items: FaqItem[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"All" | FaqCategory>("All");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      const catOk = category === "All" || item.category === category;
      if (!catOk) return false;
      if (!q) return true;
      return item.q.toLowerCase().includes(q) || item.a.toLowerCase().includes(q);
    });
  }, [items, query, category]);

  const half = Math.ceil(filtered.length / 2);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-[16px] border border-[#E2E8F0] bg-white p-4 shadow-card sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 lg:max-w-md">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
            aria-hidden
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search CareerScore, roadmaps, ATS formats, privacy..."
            aria-label="Search frequently asked questions"
            className="h-10 w-full rounded-[10px] border border-[#E2E8F0] bg-[#FAFBFF] pl-10 pr-9 text-sm text-[#1E293B] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear FAQ search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-[8px] p-1 text-[#64748B] hover:text-[#11183F]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter FAQs by category">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={cn(
                  "rounded-[10px] px-3.5 py-2 text-xs font-bold transition-all",
                  active
                    ? "bg-[#2563EB] text-white shadow-card"
                    : "border border-[#E2E8F0] bg-white text-[#64748B] hover:border-[#C7D9FF] hover:text-[#2563EB]",
                )}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-[16px] border border-[#E2E8F0] bg-white p-8 text-center shadow-card">
          <p className="text-sm font-bold text-[#11183F]">
            No questions matched &ldquo;{query}&rdquo;.
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            Clear your filter or email support@careersphere.ai for direct help.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <FAQAccordion idPrefix="faq-search-col1" items={filtered.slice(0, half)} />
          {filtered.slice(half).length > 0 && (
            <FAQAccordion idPrefix="faq-search-col2" items={filtered.slice(half)} />
          )}
        </div>
      )}
    </div>
  );
}

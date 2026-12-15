"use client";

import React, { useState } from "react";
import { Search, ChevronDown, ChevronUp } from "lucide-react";
import { PRODUCT_FAQS, type ProductFaqItem } from "@/features/marketing/data/faq";
import { BENTO_CARD_CLASS } from "@/features/marketing/data/site";

export default function SearchableFAQ({ items = PRODUCT_FAQS }: { items?: ProductFaqItem[] }) {
  const [query, setQuery] = useState("");
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const filtered = items.filter(
    (item) =>
      !query.trim() ||
      item.q.toLowerCase().includes(query.toLowerCase()) ||
      item.a.toLowerCase().includes(query.toLowerCase()) ||
      item.category.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div className="space-y-4">
      <div className="relative mx-auto max-w-xl">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7599]" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search CareerScore, ATS Scanner, Mock Interviews, or Privacy..."
          className="w-full rounded-full border border-[#DCE4FF] bg-white/95 py-3 pl-11 pr-5 text-sm text-[#11183F] shadow-sm outline-none focus:border-[#6366F1]"
        />
      </div>

      <div className="mx-auto max-w-3xl space-y-3">
        {filtered.map((item, idx) => {
          const open = openIdx === idx;
          return (
            <div key={item.q} className={`${BENTO_CARD_CLASS} overflow-hidden`}>
              <button
                type="button"
                onClick={() => setOpenIdx(open ? null : idx)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
              >
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#5B4CE6]">
                    {item.category}
                  </span>
                  <p className="mt-0.5 text-sm font-extrabold text-[#11183F]">{item.q}</p>
                </div>
                {open ? (
                  <ChevronUp className="h-4 w-4 shrink-0 text-[#5B4CE6]" />
                ) : (
                  <ChevronDown className="h-4 w-4 shrink-0 text-[#6B7599]" />
                )}
              </button>
              {open && (
                <div className="border-t border-[#E6ECFF] px-5 py-4 text-xs leading-relaxed text-[#4B5578]">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

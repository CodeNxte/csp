"use client";

import React, { useState } from "react";
import { Search, ChevronDown } from "lucide-react";
import type { FAQItem } from "@/modules/marketing/data/faq";
import { cn } from "@/lib/cn";

export default function SearchableFAQ({ items }: { items: FAQItem[] }) {
  const normalized = items.map((f, idx) => ({
    id: f.id ?? `faq-${idx}`,
    category: f.category ?? "General",
    question: f.question ?? f.q,
    answer: f.answer ?? f.a,
  }));
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(normalized[0]?.id ?? null);

  const filtered = query.trim()
    ? normalized.filter(
        (f) =>
          f.question.toLowerCase().includes(query.toLowerCase()) ||
          f.answer.toLowerCase().includes(query.toLowerCase()) ||
          f.category.toLowerCase().includes(query.toLowerCase()),
      )
    : normalized;

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#68739B]" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search CareerScore formula, ATS formats, interviews, privacy..."
          className="w-full h-12 rounded-full border border-[#E1E5F5] bg-white pl-11 pr-5 text-sm text-[#111B55] placeholder:text-[#68739B] focus:border-[#3185F6] focus:outline-none shadow-card"
        />
      </div>

      <div className="space-y-3">
        {filtered.map((item) => {
          const open = openId === item.id;
          return (
            <div
              key={item.id}
              className="rounded-[18px] border border-[#E1E5F5] bg-white shadow-card overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setOpenId(open ? null : item.id)}
                className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 cursor-pointer"
              >
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#7138E8]">
                    {item.category}
                  </span>
                  <h3 className="text-base font-bold text-[#111B55] mt-0.5">{item.question}</h3>
                </div>
                <ChevronDown
                  className={cn(
                    "h-5 w-5 text-[#68739B] transition-transform shrink-0",
                    open && "rotate-180 text-[#3185F6]",
                  )}
                />
              </button>
              {open && (
                <div className="px-6 pb-5 pt-0 text-sm text-[#68739B] leading-relaxed border-t border-[#E1E5F5]/60">
                  <p className="pt-3">{item.answer}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

import React from "react";
import Link from "next/link";
import { BENTO_SHELL } from "@/features/marketing/data/site";

type BlockItem = string | string[];

export interface LegalSection {
  heading: string;
  blocks?: BlockItem[];
  subsections?: Array<{
    heading: string;
    blocks: BlockItem[];
  }>;
}

export interface LegalPageData {
  title: string;
  lead: string;
  updated: string;
  operatorNote?: string;
  relatedLinks?: Array<{ label: string; href: string }>;
  sections: LegalSection[];
}

function renderBlocks(blocks: BlockItem[] = []) {
  return blocks.map((b, i) =>
    Array.isArray(b) ? (
      <ul key={i} className="list-disc pl-5 space-y-1.5 text-sm text-[#68739B]">
        {b.map((li, j) => (
          <li key={j}>{li}</li>
        ))}
      </ul>
    ) : (
      <p key={i} className="text-sm text-[#68739B] leading-relaxed">
        {b}
      </p>
    ),
  );
}

export default function LegalPage({ data }: { data: LegalPageData }) {
  return (
    <div className={`${BENTO_SHELL} py-12 sm:py-16`}>
      <div className="mx-auto max-w-4xl rounded-[24px] border border-[#E1E5F5] bg-white p-6 sm:p-10 shadow-soft space-y-8">
        <div className="space-y-3 border-b border-[#E1E5F5] pb-6">
          <p className="text-xs font-bold uppercase tracking-wider text-[#7138E8]">
            Updated {data.updated}
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#111B55]">{data.title}</h1>
          <p className="text-sm sm:text-base text-[#68739B] leading-relaxed">{data.lead}</p>
          {data.operatorNote && (
            <p className="rounded-xl bg-[#F5F6FF] border border-[#E1E5F5] px-4 py-2.5 text-xs text-[#68739B]">
              {data.operatorNote}
            </p>
          )}
        </div>

        <div className="space-y-8">
          {data.sections.map((sec) => (
            <section key={sec.heading} className="space-y-3">
              <h2 className="text-lg font-extrabold text-[#111B55]">{sec.heading}</h2>
              {sec.blocks && sec.blocks.length > 0 && renderBlocks(sec.blocks)}
              {sec.subsections && (
                <div className="mt-3 space-y-4 pl-4 border-l-2 border-[#E1E5F5]">
                  {sec.subsections.map((sub) => (
                    <div key={sub.heading} className="space-y-2">
                      <h3 className="text-sm font-bold text-[#111B55]">{sub.heading}</h3>
                      {renderBlocks(sub.blocks)}
                    </div>
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>

        {data.relatedLinks && data.relatedLinks.length > 0 && (
          <div className="pt-6 border-t border-[#E1E5F5] flex flex-wrap gap-2.5">
            {data.relatedLinks.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="rounded-full border border-[#E1E5F5] bg-[#F5F6FF] px-4 py-1.5 text-xs font-semibold text-[#111B55] hover:border-[#3185F6]"
              >
                {l.label}
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

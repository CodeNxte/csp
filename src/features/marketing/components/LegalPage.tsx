import React from "react";
import Link from "next/link";
import { BENTO_CARD_CLASS, BENTO_SHELL } from "@/features/marketing/data/site";

export type LegalBlock = string | string[];

export interface LegalSubsection {
  heading: string;
  blocks: LegalBlock[];
}

export interface LegalSection {
  heading: string;
  blocks?: LegalBlock[];
  subsections?: LegalSubsection[];
}

export interface LegalPageData {
  title: string;
  lead: string;
  updated: string;
  operatorNote?: string;
  relatedLinks?: Array<{ label: string; href: string }>;
  sections: LegalSection[];
}

function renderBlocks(blocks?: LegalBlock[]) {
  if (!blocks) return null;
  return blocks.map((block, idx) => {
    if (Array.isArray(block)) {
      return (
        <ul key={idx} className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-[#4B5578]">
          {block.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      );
    }
    return (
      <p key={idx} className="mt-2 text-sm leading-relaxed text-[#4B5578]">
        {block}
      </p>
    );
  });
}

export default function LegalPage({ data }: { data: LegalPageData }) {
  return (
    <div className="py-14 sm:py-20">
      <div className={BENTO_SHELL}>
        <div className="mx-auto max-w-4xl space-y-6">
          <div className={`${BENTO_CARD_CLASS} p-7 sm:p-10`}>
            <span className="inline-flex rounded-full bg-[#EEF2FF] px-3 py-1 text-xs font-bold text-[#4F46E5]">
              Last updated: {data.updated}
            </span>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#11183F] sm:text-4xl">
              {data.title}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#4B5578]">{data.lead}</p>
            {data.operatorNote && (
              <p className="mt-4 rounded-2xl bg-[#F6F8FF] p-3.5 text-xs font-semibold text-[#4B5578]">
                {data.operatorNote}
              </p>
            )}
          </div>

          <div className={`${BENTO_CARD_CLASS} space-y-8 p-7 sm:p-10`}>
            {data.sections.map((sec) => (
              <section key={sec.heading}>
                <h2 className="text-lg font-extrabold text-[#11183F]">{sec.heading}</h2>
                {renderBlocks(sec.blocks)}
                {sec.subsections && (
                  <div className="mt-4 space-y-4">
                    {sec.subsections.map((sub) => (
                      <div key={sub.heading} className="rounded-2xl bg-[#F8FAFF] p-4">
                        <h3 className="text-sm font-extrabold text-[#11183F]">{sub.heading}</h3>
                        {renderBlocks(sub.blocks)}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            ))}
          </div>

          {data.relatedLinks && data.relatedLinks.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {data.relatedLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="rounded-full border border-[#DCE4FF] bg-white/90 px-4 py-2 text-xs font-bold text-[#4F46E5] transition hover:border-[#818CF8]"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import Link from "next/link";
import { ArrowRight, BookOpen, CheckCircle2, FileText, Mail, ShieldCheck } from "lucide-react";
import { breadcrumbJsonLd, JsonLd } from "@/features/marketing/components/JsonLd";
import {
  BENTO_CARD_CLASS,
  BENTO_GRADIENT_CARD_CLASS,
  BENTO_GRADIENT_CTA,
  BENTO_SHELL,
} from "@/features/marketing/data/site";
import { cn } from "@/lib/cn";

export interface LegalSubsection {
  heading: string;
  blocks: (string | string[])[];
}

export interface LegalSection {
  heading: string;
  blocks?: (string | string[])[];
  subsections?: LegalSubsection[];
}

export interface LegalRelatedLink {
  label: string;
  href: string;
}

export interface LegalPageData {
  title: string;
  lead: string;
  updated: string;
  operatorNote?: string;
  sections: LegalSection[];
  relatedLinks?: LegalRelatedLink[];
}

const LEGAL_PATH_MAP: Record<string, string> = {
  "Privacy Policy": "/privacy-policy",
  "Terms & Conditions": "/terms",
  "Cookie Policy": "/cookie-policy",
  "Refund & Cancellation Policy": "/refund-policy",
  Disclaimer: "/disclaimer",
};

/**
 * 4-band full-bleed Cobalt/Amethyst Bento renderer for legal & compliance pages.
 */
export default function LegalPage({ data }: { data: LegalPageData }) {
  const renderBlocks = (blocks?: (string | string[])[]) =>
    blocks?.map((block, j) =>
      Array.isArray(block) ? (
        <ul
          key={j}
          className="list-disc space-y-2.5 pl-5 text-[15px] leading-7 text-[#64748B] marker:text-[#2563EB]"
        >
          {block.map((item) => (
            <li key={item} className="break-words">
              {item}
            </li>
          ))}
        </ul>
      ) : (
        <p key={j} className="break-words text-[15px] leading-7 text-[#64748B]">
          {block}
        </p>
      )
    );

  const canonicalPath = LEGAL_PATH_MAP[data.title] ?? "/";

  return (
    <div className="w-full overflow-x-clip">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", url: "https://careersphereai.codenxte.com" },
          { name: data.title, url: `https://careersphereai.codenxte.com${canonicalPath}` },
        ])}
      />

      {/* Screen 1 · Policy Hero Header */}
      <section className="w-full py-12 lg:py-16">
        <div className={BENTO_SHELL}>
          <header className={cn(BENTO_GRADIENT_CARD_CLASS, "p-6 sm:p-10")}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] border border-[#C7D9FF] bg-[#EFF6FF] text-[#2563EB]">
                  <FileText className="h-5 w-5" aria-hidden />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#2563EB]">
                    CareerSphereAI · Legal &amp; Compliance
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-[#64748B]">
                    Last Updated: {data.updated}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C7D9FF] bg-white px-3 py-1 text-xs font-bold text-[#11183F]">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#16A34A]" aria-hidden />
                CodeNxte Web &amp; Software Solutions
              </span>
            </div>

            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-[#11183F] sm:text-5xl">
              {data.title}
            </h1>
            <p className="mt-3 max-w-4xl text-base font-medium leading-7 text-[#64748B]">
              {data.lead}
            </p>
            {data.operatorNote && (
              <p className="mt-5 rounded-[12px] border border-[#DDD0FF] bg-[#F5F0FF] px-4 py-3 text-xs font-semibold leading-relaxed text-[#6D28D9]">
                {data.operatorNote}
              </p>
            )}
          </header>
        </div>
      </section>

      {/* Screen 2 · Sticky Table of Contents & Full Clauses */}
      <section className="w-full py-6 lg:py-10">
        <div className={BENTO_SHELL}>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            <aside className="lg:sticky lg:top-24 lg:col-span-3">
              <nav
                aria-label="Table of contents"
                className="rounded-[16px] border border-[#E2E8F0] bg-white p-5 shadow-card"
              >
                <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-3">
                  <BookOpen className="h-4 w-4 shrink-0 text-[#2563EB]" aria-hidden />
                  <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-[#11183F]">
                    Table of Contents
                  </h2>
                </div>
                <ol className="mt-3 space-y-1">
                  {data.sections.map((section, i) => (
                    <li key={section.heading}>
                      <a
                        href={`#section-${i}`}
                        className="block rounded-[8px] px-2.5 py-1.5 text-xs font-semibold leading-snug text-[#64748B] transition-colors hover:bg-[#EFF6FF] hover:text-[#2563EB]"
                      >
                        {section.heading}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            </aside>

            <article className="min-w-0 rounded-[16px] border border-[#E2E8F0] bg-white p-6 shadow-card sm:p-10 lg:col-span-9">
              <div className="space-y-10 divide-y divide-[#EEF2FF]">
                {data.sections.map((section, i) => (
                  <div
                    key={section.heading}
                    id={`section-${i}`}
                    className={cn("scroll-mt-24", i > 0 && "pt-9")}
                  >
                    <h2 className="text-xl font-bold tracking-tight text-[#11183F]">
                      {section.heading}
                    </h2>

                    {section.blocks && section.blocks.length > 0 && (
                      <div className="mt-3.5 space-y-3.5">{renderBlocks(section.blocks)}</div>
                    )}

                    {section.subsections && section.subsections.length > 0 && (
                      <div className="mt-5 grid grid-cols-1 gap-4">
                        {section.subsections.map((sub) => (
                          <div
                            key={sub.heading}
                            className="rounded-[12px] border border-[#E2E8F0] bg-[#FAFBFF] p-4 sm:p-5"
                          >
                            <h3 className="text-[15px] font-bold text-[#11183F]">
                              {sub.heading}
                            </h3>
                            <div className="mt-2.5 space-y-2.5">{renderBlocks(sub.blocks)}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* Screen 3 · Data Controller & Compliance Commitments */}
      <section className="w-full border-y border-[#E2E8F0] bg-white py-14 lg:py-20">
        <div className={BENTO_SHELL}>
          <div className="grid auto-rows-fr grid-cols-1 gap-5 md:grid-cols-3">
            {[
              {
                title: "Operator & Jurisdiction",
                desc: "Operated by CodeNxte Web & Software Solutions (codenxte.com), governed by applicable Indian / Tamil Nadu statutory frameworks.",
              },
              {
                title: "Razorpay & AdSense Disclosures",
                desc: "Payments run securely via Razorpay in INR without storing raw card numbers; Google AdSense cookie controls remain transparent.",
              },
              {
                title: "Account & Data Rights",
                desc: "Request JSON data exports inside Settings or submit verified account removal inquiries anytime via support@careersphere.ai.",
              },
            ].map((item) => (
              <div key={item.title} className={cn(BENTO_CARD_CLASS, "p-6")}>
                <div>
                  <CheckCircle2 className="h-5 w-5 text-[#16A34A]" aria-hidden />
                  <h3 className="mt-3 text-base font-extrabold text-[#11183F]">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#64748B]">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Screen 4 · Related Policies & Direct Support CTA */}
      <section className="w-full py-14 lg:py-20">
        <div className={BENTO_SHELL}>
          <div className={cn(BENTO_GRADIENT_CARD_CLASS, "p-6 sm:p-10")}>
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div className="min-w-0">
                <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                  <Mail className="h-3.5 w-3.5" aria-hidden /> Questions About {data.title}?
                </p>
                <h2 className="mt-2 text-xl font-extrabold text-[#11183F] sm:text-2xl">
                  Contact CodeNxte Compliance &amp; Support
                </h2>
                {data.relatedLinks && data.relatedLinks.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {data.relatedLinks.map((rel) => (
                      <Link
                        key={rel.href}
                        href={rel.href}
                        className="rounded-[10px] border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-bold text-[#2563EB] hover:border-[#C7D9FF] hover:bg-[#EFF6FF]"
                      >
                        {rel.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-3">
                <a
                  href="mailto:support@careersphere.ai"
                  className={cn(
                    "inline-flex items-center gap-2 px-6 py-3.5 text-sm font-bold",
                    BENTO_GRADIENT_CTA,
                  )}
                >
                  Email support@careersphere.ai
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </a>
                <Link
                  href="/contact"
                  className="inline-flex items-center rounded-[10px] border border-[#C7D9FF] bg-white px-6 py-3.5 text-sm font-bold text-[#11183F] shadow-card hover:border-[#2563EB] hover:text-[#2563EB]"
                >
                  Support Center
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

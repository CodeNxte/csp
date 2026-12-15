import Link from "next/link";
import { ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import { FAQAccordion } from "@/features/marketing/components/FAQAccordion";
import { SectionHeading } from "@/features/marketing/components/SectionHeading";
import { FEATURE_PAGES, type FeaturePageData } from "@/features/marketing/data/features";
import { breadcrumbJsonLd, faqJsonLd, JsonLd } from "@/features/marketing/components/JsonLd";
import {
  BENTO_CARD_CLASS,
  BENTO_GRADIENT_CARD_CLASS,
  BENTO_GRADIENT_CTA,
  BENTO_SHELL,
} from "@/features/marketing/data/site";
import { env } from "@/lib/env";
import { cn } from "@/lib/cn";

/**
 * 4-screen full-bleed Bento Pro-SaaS renderer for the seven /features/<slug> pages.
 */
export default function FeaturePageTemplate({ feature }: { feature: FeaturePageData }) {
  const related = FEATURE_PAGES.filter((f) => feature.related.includes(f.slug));
  const urlBase = env.clientUrl.replace(/\/+$/, "");
  const canonical = `${urlBase}/features/${feature.slug}`;

  return (
    <>
      <JsonLd
        data={[
          faqJsonLd(feature.faqs),
          breadcrumbJsonLd([
            { name: "Home", url: urlBase },
            { name: "Features", url: `${urlBase}/features` },
            { name: feature.title, url: canonical },
          ]),
        ]}
      />

      {/* Screen 1 · Feature Hero + Module Specification */}
      <section className="flex min-h-[82vh] w-full flex-col justify-center overflow-x-hidden py-16 lg:py-20">
        <div className={BENTO_SHELL}>
          <nav
            aria-label="Breadcrumb"
            className="mb-6 flex flex-wrap items-center gap-1.5 text-xs font-semibold text-[#64748B]"
          >
            <Link href="/" className="hover:text-[#2563EB]">
              Home
            </Link>
            <span aria-hidden>/</span>
            <Link href="/features" className="hover:text-[#2563EB]">
              Features
            </Link>
            <span aria-hidden>/</span>
            <span className="text-[#11183F]">{feature.title}</span>
          </nav>

          <div className="grid auto-rows-fr grid-cols-1 gap-6 lg:grid-cols-12">
            <div className={cn(BENTO_CARD_CLASS, "p-6 sm:p-10 lg:col-span-7")}>
              <div>
                <div className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-[#DDD0FF] bg-[#F5F0FF] px-3 py-1 text-xs font-bold text-[#6D28D9]">
                  <Sparkles className="h-3.5 w-3.5 text-[#8B5CF6]" aria-hidden />
                  {feature.hero.eyebrow}
                </div>
                <h1 className="text-3xl font-extrabold leading-[1.1] tracking-tight text-[#11183F] sm:text-5xl">
                  {feature.hero.lead}{" "}
                  <span className="bg-[linear-gradient(105deg,#2563EB_0%,#6D28D9_55%,#D946EF_100%)] bg-clip-text text-transparent">
                    {feature.hero.highlight}
                  </span>
                </h1>
                <p className="mt-4 text-base font-medium leading-relaxed text-[#64748B] sm:text-lg">
                  {feature.hero.description}
                </p>
              </div>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                {feature.appHref && (
                  <Link
                    href={feature.appHref}
                    className={cn(
                      "inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-bold",
                      BENTO_GRADIENT_CTA,
                    )}
                  >
                    {feature.appLabel ?? "Open in Workspace"}{" "}
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </Link>
                )}
                <Link
                  href="/register"
                  className="inline-flex items-center justify-center gap-2 rounded-[10px] border border-[#C7D9FF] bg-white px-6 py-3.5 text-sm font-bold text-[#11183F] shadow-card transition-colors hover:border-[#2563EB] hover:text-[#2563EB]"
                >
                  Start Free <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </div>
            </div>

            <div className={cn(BENTO_GRADIENT_CARD_CLASS, "p-6 sm:p-10 lg:col-span-5")}>
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                    Module Specification
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#16A34A]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#16A34A]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" aria-hidden />
                    Live in Workspace
                  </span>
                </div>
                <h2 className="mt-3 text-xl font-extrabold text-[#11183F]">
                  {feature.overview.title}
                </h2>
                <p className="mt-3 text-sm font-medium leading-relaxed text-[#64748B]">
                  {feature.overview.description}
                </p>
              </div>

              <div className="mt-6 rounded-[12px] border border-[#E2E8F0] bg-white p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#6D28D9]">
                  CareerScore™ Signal Integration
                </p>
                <p className="mt-1 text-xs font-medium text-[#64748B]">
                  Directly connected to your target role, Skill Engine tracks, and real-time readiness dashboard.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Screen 2 · Capabilities Bento Grid + Practical Outcomes */}
      <section className="flex min-h-[80vh] w-full flex-col justify-center overflow-x-hidden border-y border-[#E2E8F0] bg-white py-16 lg:py-24">
        <div className={BENTO_SHELL}>
          <SectionHeading
            badge="Included Capabilities"
            title="Modular features built into this workspace"
            subtitle="Every capability below is live inside CareerSphereAI today."
          />

          <div className="mt-8 grid auto-rows-fr grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {feature.capabilities.map((cap) => (
              <div key={cap.title} className={cn(BENTO_CARD_CLASS, "p-6")}>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#16A34A]" aria-hidden />
                  <div>
                    <h3 className="text-[15px] font-extrabold text-[#11183F]">{cap.title}</h3>
                    <p className="mt-1.5 text-sm font-medium leading-relaxed text-[#64748B]">
                      {cap.desc}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-12">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#2563EB]">
              Practical Prep Outcomes
            </h3>
            <ul className="mt-4 grid auto-rows-fr grid-cols-1 gap-4 md:grid-cols-3">
              {feature.benefits.map((benefit) => (
                <li key={benefit.title} className={cn(BENTO_CARD_CLASS, "p-5")}>
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-[8px] bg-[#EFF6FF] text-[#2563EB]">
                      <CheckCircle2 className="h-4 w-4" aria-hidden />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-[#11183F]">{benefit.title}</p>
                      <p className="mt-1 text-xs font-medium leading-relaxed text-[#64748B]">
                        {benefit.desc}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Screen 3 · Session Workflow + Related Connected Modules */}
      <section className="flex min-h-[80vh] w-full flex-col justify-center overflow-x-hidden py-16 lg:py-24">
        <div className={BENTO_SHELL}>
          <SectionHeading
            badge="Execution Pipeline"
            title="How a session flows"
            subtitle="Step-by-step flow from input capture to stored telemetry and next-step guidance."
          />

          <ol className="mt-8 grid auto-rows-fr grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {feature.workflow.map((step, i) => (
              <li key={step.title} className={cn(BENTO_CARD_CLASS, "p-6")}>
                <div>
                  <div className="flex items-center justify-between">
                    <span className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-[#2563EB] text-xs font-extrabold text-white">
                      0{i + 1}
                    </span>
                    <span className="rounded-full border border-[#DDD0FF] bg-[#F5F0FF] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#6D28D9]">
                      Stage {i + 1}
                    </span>
                  </div>
                  <p className="mt-3 text-sm font-extrabold text-[#11183F]">{step.title}</p>
                  <p className="mt-1.5 text-sm font-medium leading-relaxed text-[#64748B]">
                    {step.desc}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-12">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#2563EB]">
              Connected Modules
            </h3>
            <div className="mt-4 grid auto-rows-fr grid-cols-1 gap-5 md:grid-cols-3">
              {related.map((rel) => (
                <Link key={rel.slug} href={`/features/${rel.slug}`} className={cn(BENTO_CARD_CLASS, "group p-6")}>
                  <div>
                    <h4 className="text-base font-extrabold text-[#11183F] group-hover:text-[#2563EB]">
                      {rel.title}
                    </h4>
                    <p className="mt-1.5 text-sm font-medium leading-relaxed text-[#64748B]">
                      {rel.hero.description}
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1.5 border-t border-[#EEF2FF] pt-3 text-xs font-bold text-[#2563EB]">
                    Open module details
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                      aria-hidden
                    />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Screen 4 · Module FAQs + Conversion CTA */}
      <section className="flex min-h-[80vh] w-full flex-col justify-center overflow-x-hidden border-t border-[#E2E8F0] bg-white py-16 lg:py-24">
        <div className={BENTO_SHELL}>
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <SectionHeading
                badge="FAQ"
                title="Module questions"
                subtitle="Clear answers about quotas, formats, and scoring."
              />
            </div>
            <div className="lg:col-span-8">
              <FAQAccordion items={feature.faqs} />
            </div>
          </div>

          <div className={cn(BENTO_GRADIENT_CARD_CLASS, "mt-12 p-7 sm:p-10")}>
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <h2 className="text-2xl font-extrabold text-[#11183F] sm:text-3xl">
                  Start using {feature.title} today
                </h2>
                <p className="mt-2 text-sm font-medium text-[#64748B] sm:text-base">
                  Create a free account—3 resume scans, 5 Sphere mentor chats, and 3 mock
                  interviews per month included.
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
                  Start Free <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
                <Link
                  href="/pricing"
                  className="inline-flex items-center rounded-[10px] border border-[#C7D9FF] bg-white px-6 py-3.5 text-sm font-bold text-[#11183F] shadow-card hover:border-[#2563EB] hover:text-[#2563EB]"
                >
                  Compare Plans
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

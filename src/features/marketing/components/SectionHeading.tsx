import Link from "next/link";
import { ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import { easeOut } from "@/features/public/LandingPage/components/landingData";
import { BENTO_GRADIENT_CTA, BENTO_PILL_SECONDARY, BENTO_SHELL, BENTO_TEXT_GRADIENT } from "@/features/marketing/data/site";
import { cn } from "@/lib/cn";

export { easeOut };

export interface SectionHeadingProps {
  badge?: string;
  title: string;
  highlight?: string;
  subtitle?: string;
  className?: string;
  align?: "left" | "center";
  as?: "h1" | "h2";
}

export function SectionHeading({
  badge,
  title,
  highlight,
  subtitle,
  className,
  align = "left",
  as = "h2",
}: SectionHeadingProps) {
  const Tag = as;
  const centered = align === "center";
  return (
    <div className={cn(centered ? "mx-auto max-w-3xl text-center" : "max-w-3xl text-left", className)}>
      {badge && (
        <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-[#DDD0FF] bg-[#F5F0FF] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#6D28D9]">
          <Sparkles className="h-3 w-3 shrink-0 text-[#8B5CF6]" aria-hidden />
          {badge}
        </span>
      )}
      <Tag
        className={cn(
          "font-extrabold tracking-tight text-[#11183F]",
          as === "h1" ? "text-3xl sm:text-5xl" : "text-2xl sm:text-3xl lg:text-4xl",
        )}
      >
        {title}
        {highlight && (
          <>
            {" "}
            <span className={BENTO_TEXT_GRADIENT}>{highlight}</span>
          </>
        )}
      </Tag>
      {subtitle && <p className="mt-3 text-base leading-relaxed text-[#64748B]">{subtitle}</p>}
    </div>
  );
}

export function CTABand({
  title = "Launch your measurable career workspace today",
  subtitle = "Create a free account with zero card required—scan your resume, take an aptitude test, and track your CareerScore™.",
  label = "Get Started Now",
  href = "/register",
}: {
  title?: string;
  subtitle?: string;
  label?: string;
  href?: string;
}) {
  return (
    <section className="w-full py-12 sm:py-16">
      <div className={BENTO_SHELL}>
        <div className="relative overflow-hidden rounded-[24px] border border-[#C7D9FF] bg-gradient-to-br from-[#EFF6FF] via-white to-[#F3EFFF] p-6 shadow-card transition-all hover:shadow-card-hover sm:p-10">
          <div className="relative grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
            <div className="lg:col-span-8 min-w-0">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C7D9FF] bg-[#EFF6FF] px-3 py-1 text-xs font-bold text-[#2563EB]">
                  Precision Career Engine
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DDD0FF] bg-[#F5F0FF] px-3 py-1 text-xs font-bold text-[#6D28D9]">
                  <Sparkles className="h-3 w-3 shrink-0 text-[#8B5CF6]" aria-hidden />
                  AI-Powered Diagnostics
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#16A34A]/10 px-3 py-1 text-xs font-bold text-[#16A34A]">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  Free Forever Tier
                </span>
              </div>

              <h2 className="text-2xl font-extrabold tracking-tight text-[#11183F] sm:text-3xl lg:text-4xl">
                {title}
              </h2>
              <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-[#64748B] sm:text-base">
                {subtitle}
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row lg:col-span-4 lg:justify-end">
              <Link
                href={href}
                className={cn(BENTO_GRADIENT_CTA, "inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold")}
              >
                {label} <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link
                href="/pricing"
                className={cn(BENTO_PILL_SECONDARY, "inline-flex items-center justify-center px-6 py-3.5 text-sm font-semibold")}
              >
                Compare Plans
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

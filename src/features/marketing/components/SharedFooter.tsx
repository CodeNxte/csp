"use client";

import Link from "next/link";
import { ArrowUpRight, Globe, Mail, Sparkles } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { BENTO_CHROME_SHELL, FOOTER_LINKS } from "@/features/marketing/data/site";
import { cn } from "@/lib/cn";

export default function SharedFooter() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="relative w-full border-t border-[#E2E8F0] bg-white">
      <div className={cn(BENTO_CHROME_SHELL, "py-12 lg:py-14")}>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4 min-w-0">
            <BrandLogo size="lg" href="/" ariaLabel="CareerSphereAI Home" />
            <p className="mt-3.5 max-w-md text-sm leading-relaxed text-[#64748B]">
              AI-powered career preparation and skill validation platform uniting CareerScore™
              tracking, Skill Engine roadmaps, timed Aptitude tests, ATS resume analysis, AI Video
              &amp; Resume Interviews, and voice fluency drills.
            </p>

            <div className="mt-4 inline-flex max-w-full items-center gap-2 rounded-full border border-[#DDD0FF] bg-[#F5F0FF] px-3 py-1.5 text-[11px] font-bold text-[#6D28D9]">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#8B5CF6]" aria-hidden />
              <a
                href="https://www.codenxte.com"
                target="_blank"
                rel="noopener noreferrer"
                className="truncate hover:underline"
              >
                CodeNxte Web &amp; Software Solutions
              </a>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-[#64748B]">
              <a
                href="https://www.codenxte.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#E2E8F0] bg-[#FAFBFF] px-3 py-1.5 font-semibold text-[#11183F] transition-colors hover:border-[#C7D9FF] hover:text-[#2563EB]"
              >
                <Globe className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden /> codenxte.com
              </a>
              <a
                href="mailto:support@careersphere.ai"
                className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#E2E8F0] bg-[#FAFBFF] px-3 py-1.5 font-semibold text-[#11183F] transition-colors hover:border-[#C7D9FF] hover:text-[#2563EB]"
              >
                <Mail className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden /> support@careersphere.ai
              </a>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6 sm:grid-cols-4 lg:col-span-8">
            {Object.entries(FOOTER_LINKS).map(([title, links]) => (
              <nav key={title} aria-label={`${title} links`} className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#11183F]">
                  {title}
                </p>
                <ul className="mt-3 space-y-2">
                  {links.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        className="inline-flex min-h-[28px] items-center text-sm font-medium text-[#64748B] transition-colors hover:text-[#2563EB]"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-[#E2E8F0] pt-6 sm:flex-row">
          <p className="text-center text-xs font-medium text-[#64748B] sm:text-left">
            © {new Date().getFullYear()} CareerSphereAI (careersphereai.codenxte.com) · Operated by{" "}
            <a
              href="https://www.codenxte.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#11183F] hover:text-[#2563EB] hover:underline"
            >
              CodeNxte Web &amp; Software Solutions
            </a>
          </p>

          <button
            type="button"
            onClick={scrollToTop}
            className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#E2E8F0] bg-[#FAFBFF] text-[#11183F] shadow-card transition-colors hover:border-[#C7D9FF] hover:text-[#2563EB]"
            aria-label="Scroll to top"
          >
            <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </footer>
  );
}

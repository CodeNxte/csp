"use client";

import React from "react";
import Link from "next/link";
import { CheckCircle2, ShieldCheck, Sparkles, ArrowLeft } from "lucide-react";
import { GirlStudentIllustration } from "@/components/ui/GirlStudentIllustration";

export interface AuthShellProps {
  title: string;
  subtitle: string;
  badge?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  showShowcase?: boolean;
  showcaseTitle?: string;
  showcaseSubtitle?: string;
}

const HIGHLIGHTS = [
  "4-pillar CareerScore™ grounded in real activity",
  "Dual-Mode ATS resume diagnostics & A4 editor",
  "Role-specific Skill Engine & 50-mark Final Exams",
  "Adaptive AI Mock Interviews & Voice Practice",
];

export function AuthShell({
  title,
  subtitle,
  badge,
  icon,
  children,
  footer,
  showShowcase = false,
  showcaseTitle = "Your AI-powered career readiness workspace",
  showcaseSubtitle = "Track skill mastery, ATS resume fit, aptitude speed, and interview clarity in one clean dashboard.",
}: AuthShellProps) {
  return (
    <div className="relative min-h-screen flex flex-col justify-between overflow-x-hidden px-4 py-6 sm:px-6 sm:py-8">
      {/* Subtle Top Back Bar */}
      <div className="relative z-10 mx-auto w-full max-w-6xl flex items-center justify-between gap-4">
        <Link href="/" className="inline-flex items-center gap-2.5 group">
          <img
            src="/Logo.png"
            alt="CareerSphereAI logo"
            className="h-10 w-10 rounded-2xl object-contain bg-white/95 p-1 shadow-xs border border-white group-hover:scale-105 transition-transform"
          />
          <div className="leading-tight">
            <span className="block text-lg font-extrabold text-[#111B55]">
              Career<span className="text-brand-gradient">SphereAI</span>
            </span>
            <span className="hidden sm:block text-[10px] font-bold uppercase tracking-wider text-[#68739B]">
              Career Readiness Platform
            </span>
          </div>
        </Link>

        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-full border border-white bg-white/85 backdrop-blur-md px-3.5 py-1.5 text-xs font-bold text-[#111B55] shadow-xs hover:bg-white hover:text-[#3185F6] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Home</span>
        </Link>
      </div>

      {/* Main Centered Content */}
      <main className="relative z-10 mx-auto w-full flex-1 flex items-center justify-center py-8 sm:py-10">
        {showShowcase ? (
          <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
            {/* Desktop Left Showcase Panel */}
            <aside className="hidden lg:flex lg:col-span-6 relative overflow-hidden rounded-[28px] border border-white/90 bg-gradient-to-br from-[#EAF3FF]/95 via-[#F0EBFF]/95 to-[#FBEAFF]/95 backdrop-blur-md p-8 shadow-soft-lg flex-col justify-between">
              <div className="relative z-10 space-y-4">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3.5 py-1 text-[11px] font-extrabold text-[#7138E8] shadow-xs">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Unified Preparation Hub</span>
                </span>
                <h2 className="text-3xl font-extrabold text-[#111B55] leading-[1.15]">
                  {showcaseTitle}
                </h2>
                <p className="text-sm text-[#475280] leading-relaxed max-w-md">
                  {showcaseSubtitle}
                </p>
                <ul className="space-y-2.5 pt-2">
                  {HIGHLIGHTS.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm font-semibold text-[#111B55]">
                      <CheckCircle2 className="h-4 w-4 text-[#16B981] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="relative z-10 mt-6 rounded-2xl border border-white/90 bg-white/80 backdrop-blur-sm p-3.5 flex items-center gap-4 shadow-xs">
                <GirlStudentIllustration
                  variant="avatar"
                  alt="Candidate practicing on CareerSphereAI"
                  className="h-14 w-14 rounded-2xl border border-[#E1E5F5] shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[#111B55]">
                    Built for measurable readiness
                  </p>
                  <p className="text-[11px] text-[#68739B] leading-snug mt-0.5">
                    Every quiz, resume scan, and mock interview feeds directly into your live CareerScore™.
                  </p>
                </div>
              </div>
            </aside>

            {/* Right Form Card */}
            <section className="lg:col-span-6 flex flex-col justify-center">
              <div className="w-full max-w-md mx-auto space-y-5">
                <div className="text-center lg:text-left space-y-2">
                  {badge && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 border border-[#7138E8]/20 px-3 py-1 text-[11px] font-bold text-[#7138E8] shadow-xs">
                      {icon}
                      <span>{badge}</span>
                    </span>
                  )}
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111B55] tracking-tight">
                    {title}
                  </h1>
                  <p className="text-sm text-[#475280] leading-relaxed">{subtitle}</p>
                </div>

                <div className="rounded-[26px] border border-white/90 bg-white/90 backdrop-blur-md p-6 sm:p-7 shadow-soft-lg space-y-5">
                  {children}
                </div>

                {footer && <div className="text-center text-sm text-[#68739B]">{footer}</div>}
              </div>
            </section>
          </div>
        ) : (
          <div className="w-full max-w-md space-y-5">
            <div className="text-center space-y-2">
              {icon && (
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-gradient text-white shadow-cta">
                  {icon}
                </div>
              )}
              {badge && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 border border-[#7138E8]/20 px-3 py-1 text-[11px] font-bold text-[#7138E8] shadow-xs">
                  {badge}
                </span>
              )}
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111B55] tracking-tight">
                {title}
              </h1>
              <p className="text-sm text-[#475280] leading-relaxed">{subtitle}</p>
            </div>

            <div className="rounded-[26px] border border-white/90 bg-white/90 backdrop-blur-md p-6 sm:p-7 shadow-soft-lg space-y-5">
              {children}
            </div>

            {footer && <div className="text-center text-sm text-[#68739B]">{footer}</div>}
          </div>
        )}
      </main>

      {/* Subtle Security Footer */}
      <footer className="relative z-10 mx-auto w-full max-w-6xl flex flex-wrap items-center justify-center sm:justify-between gap-3 text-[11px] font-medium text-[#68739B] pt-2">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-[#16B981]" />
          <span>Encrypted session handling &amp; privacy-first storage</span>
        </span>
        <div className="flex items-center gap-4">
          <Link href="/privacy-policy" className="hover:text-[#111B55] transition-colors">
            Privacy Policy
          </Link>
          <Link href="/terms" className="hover:text-[#111B55] transition-colors">
            Terms
          </Link>
          <Link href="/help-center" className="hover:text-[#111B55] transition-colors">
            Help
          </Link>
        </div>
      </footer>
    </div>
  );
}

export default AuthShell;

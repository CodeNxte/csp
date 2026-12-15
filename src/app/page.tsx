import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Bot,
  CheckCircle2,
  FileSearch,
  Gauge,
  Sparkles,
  Trophy,
  Video,
} from "lucide-react";
import SharedNavbar from "@/features/marketing/components/SharedNavbar";
import SharedFooter from "@/features/marketing/components/SharedFooter";
import { CanvasBackdrop } from "@/features/marketing/components/CanvasBackdrop";
import { SectionHeading } from "@/features/marketing/components/SectionHeading";
import { HowItWorks } from "@/features/marketing/components/HowItWorks";
import FeaturesExplorer from "@/features/marketing/components/FeaturesExplorer";
import {
  BENTO_CANVAS_BASE,
  BENTO_CARD_CLASS,
  BENTO_GRADIENT_CTA,
  BENTO_SECTION_CLASS,
  BENTO_SECTION_TINT_CLASS,
  BENTO_SHELL,
} from "@/features/marketing/data/site";

export default function HomePage() {
  return (
    <div className={BENTO_CANVAS_BASE}>
      <CanvasBackdrop />
      <SharedNavbar />

      <main className="relative z-10 pt-16">
        {/* Hero Section */}
        <section className="relative py-14 sm:py-20">
          <div className={BENTO_SHELL}>
            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
              <div className="space-y-5 lg:col-span-6">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE4FF] bg-white/95 px-4 py-1.5 text-xs font-bold text-[#5B4CE6] shadow-sm">
                  <Sparkles className="h-3.5 w-3.5" />
                  AI-Powered Career Readiness Workspace
                </span>
                <h1 className="text-4xl font-extrabold leading-[1.12] tracking-tight text-[#11183F] sm:text-5xl lg:text-[54px]">
                  Learn · Grow ·{" "}
                  <span className="bg-gradient-to-r from-[#3B82F6] via-[#6366F1] to-[#C026D3] bg-clip-text text-transparent">
                    Achieve
                  </span>
                </h1>
                <p className="max-w-xl text-base leading-relaxed text-[#4B5578]">
                  Measure your true hiring readiness with a 4-pillar CareerScore™, sharpen technical skills, scan resumes for ATS gaps, and run realistic AI interviews in one luminous workspace.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link href="/dashboard" className={BENTO_GRADIENT_CTA}>
                    Open Workspace <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/career-score"
                    className="inline-flex items-center gap-2 rounded-full border border-[#DCE4FF] bg-white/95 px-6 py-3 text-sm font-bold text-[#11183F] shadow-sm transition hover:border-[#818CF8]"
                  >
                    Inspect CareerScore™
                  </Link>
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-2 text-xs font-semibold text-[#4B5578]">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                    Free tier — no card required
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                    4-Pillar objective rubrics
                  </span>
                </div>
              </div>

              {/* Right Interactive Frosted Workspace Preview */}
              <div className="lg:col-span-6">
                <div className="cs-hero-card relative overflow-hidden p-6 sm:p-7">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                    <div className="rounded-2xl bg-white/90 p-4 shadow-sm sm:col-span-7">
                      <span className="inline-flex rounded-full bg-[#F1EEFF] px-3 py-0.5 text-[11px] font-bold text-[#5B4CE6]">
                        Live Workspace Preview
                      </span>
                      <h2 className="mt-2 text-lg font-extrabold text-[#11183F]">
                        Your Career Readiness Hub
                      </h2>
                      <p className="mt-1 text-xs text-[#4B5578]">
                        Track Skill Engine, Resume ATS, Communication, and Aptitude in real time.
                      </p>
                      <div className="mt-4 space-y-2.5">
                        {[
                          { label: "Resume ATS Match", val: 88 },
                          { label: "Communication & Voice", val: 76 },
                          { label: "Courses & Roadmaps", val: 78 },
                        ].map((bar) => (
                          <div key={bar.label}>
                            <div className="flex items-center justify-between text-[11px] font-bold">
                              <span className="text-[#4B5578]">{bar.label}</span>
                              <span className="cs-tabular text-[#11183F]">{bar.val}%</span>
                            </div>
                            <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#E6ECFF]">
                              <div className="cs-progress-bar h-full rounded-full" style={{ width: `${bar.val}%` }} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col items-center justify-center rounded-2xl bg-white/95 p-4 text-center shadow-sm sm:col-span-5">
                      <span className="text-xs font-extrabold text-[#11183F]">Your Career Score</span>
                      <div className="mt-3 flex h-28 w-28 items-center justify-center rounded-full border-[10px] border-[#6366F1]/25 bg-gradient-to-br from-[#EEF2FF] to-[#F5F0FF]">
                        <div>
                          <span className="cs-tabular text-3xl font-extrabold text-[#11183F]">86</span>
                          <span className="block text-[11px] font-semibold text-[#6B7599]">/100</span>
                        </div>
                      </div>
                      <span className="mt-3 rounded-full bg-[#DCFCE7] px-3 py-1 text-[11px] font-bold text-[#15803D]">
                        ↑ +8 this month
                      </span>
                      <span className="mt-1.5 rounded-full bg-[#F3E8FF] px-3 py-1 text-[11px] font-bold text-[#6D28D9]">
                        Top 10% in Learners
                      </span>
                    </div>
                  </div>

                  {/* Quick Module Strip */}
                  <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {[
                      { label: "CareerScore", icon: Gauge, href: "/career-score" },
                      { label: "ATS Scan", icon: FileSearch, href: "/ats-check" },
                      { label: "Interviews", icon: Video, href: "/studio" },
                      { label: "AI Mentor", icon: Bot, href: "/mentor" },
                    ].map((tile) => {
                      const Icon = tile.icon;
                      return (
                        <Link
                          key={tile.label}
                          href={tile.href}
                          className="flex items-center gap-2 rounded-2xl bg-white/90 px-3 py-2.5 text-xs font-bold text-[#11183F] shadow-sm transition hover:-translate-y-0.5 hover:text-[#4F46E5]"
                        >
                          <Icon className="h-4 w-4 text-[#5B4CE6]" />
                          <span className="truncate">{tile.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Module Explorer */}
        <section className={BENTO_SECTION_TINT_CLASS}>
          <div className={`${BENTO_SHELL} space-y-8`}>
            <SectionHeading
              badge="All-In-One Career Suite"
              title="Every Module Connected to Your CareerScore™"
              subtitle="Explore how CareerSphereAI unifies technical roadmaps, ATS resume analysis, interview simulations, and gamified streaks."
            />
            <FeaturesExplorer />
          </div>
        </section>

        {/* How It Works */}
        <section className={BENTO_SECTION_CLASS}>
          <div className={`${BENTO_SHELL} space-y-8`}>
            <SectionHeading
              badge="Structured Momentum"
              title="From Baseline to Offer-Ready in 4 Clear Steps"
              subtitle="No vague prep checklists—every completed quiz, scan, and mock loop updates your weighted readiness score."
            />
            <HowItWorks />
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="pb-16">
          <div className={BENTO_SHELL}>
            <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-r from-[#3B82F6] via-[#6366F1] to-[#C026D3] p-8 text-white shadow-[0_18px_44px_rgba(99,102,241,0.28)] sm:p-12">
              <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
                <div className="max-w-xl">
                  <div className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3.5 py-1 text-xs font-bold">
                    <Trophy className="h-3.5 w-3.5" />
                    Earn Verified XP, Badges & Pro Milestones
                  </div>
                  <h2 className="mt-3 text-2xl font-extrabold sm:text-3xl">
                    Ready to see your real CareerScore™?
                  </h2>
                  <p className="mt-2 text-sm text-white/85">
                    Jump straight into your CareerSphereAI dashboard and run your first Skill, ATS, or Interview benchmark today.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <Link
                    href="/dashboard"
                    className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-extrabold text-[#11183F] shadow-md transition hover:bg-[#F8FAFF]"
                  >
                    Launch Dashboard <ArrowRight className="h-4 w-4 text-[#5B4CE6]" />
                  </Link>
                  <Link
                    href="/pricing"
                    className="inline-flex items-center gap-2 rounded-full border border-white/40 bg-white/10 px-6 py-3 text-sm font-bold text-white backdrop-blur hover:bg-white/20"
                  >
                    <Award className="h-4 w-4" />
                    Compare Plans
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SharedFooter />
    </div>
  );
}

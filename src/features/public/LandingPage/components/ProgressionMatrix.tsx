"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  ClipboardCheck,
  Cpu,
  Flame,
  TrendingUp,
  Trophy,
} from "lucide-react";
import { easeOut } from "@/features/public/LandingPage/components/landingData";
import {
  BENTO_CARD_CLASS,
  BENTO_GRID_CLASS,
  BENTO_SHELL,
} from "@/features/marketing/data/site";
import { cn } from "@/lib/cn";
import ResponsiveTable from "@/features/marketing/components/ResponsiveTable";
import type { TableColumn, TableGroup } from "@/features/marketing/components/ResponsiveTable";
import { BADGES, XP_LEVELS } from "@/lib/game";

const STEPS = [
  {
    number: "01",
    badge: "Step 01 · Baseline",
    badgeClass: "bg-[#EFF6FF] text-[#2563EB] border border-[#C7D9FF]",
    iconWrap: "bg-[#2563EB] text-white",
    icon: ClipboardCheck,
    title: "Baseline Diagnostic",
    summary:
      "Sign up free, pick your target role from 74 catalog blueprints, upload a PDF/DOCX/TXT resume for ATS parsing, and benchmark Quantitative & Logical aptitude.",
    href: "/features/resume-builder",
    cta: "Start Baseline Scan",
  },
  {
    number: "02",
    badge: "Step 02 · Execution",
    badgeClass: "bg-[#F5F0FF] text-[#6D28D9] border border-[#DDD0FF]",
    iconWrap: "bg-[#6D28D9] text-white",
    icon: Cpu,
    title: "Targeted AI Drills",
    summary:
      "Close ranked skill gaps through 30-mark quizzes and 50-mark Skill Engine exams while rehearsing AI video mocks, voice drills, and Sphere coaching.",
    href: "/features/mock-interview",
    cta: "Practice AI Drills",
  },
  {
    number: "03",
    badge: "Step 03 · Outcome",
    badgeClass: "bg-[#16A34A]/10 text-[#16A34A] border border-[#16A34A]/25",
    iconWrap: "bg-[#16A34A] text-white",
    icon: TrendingUp,
    title: "Interview-Ready Score",
    summary:
      "Watch your verified 0–100 CareerScore™ rise as Skill mastery (50%) and ATS, Communication & Aptitude results (50%) converge before you apply.",
    href: "/features/career-score",
    cta: "See Scoring Formula",
  },
] as const;

const COMPARISON_COLUMNS: TableColumn[] = [
  { key: "dimension", label: "Product Benefit" },
  { key: "traditional", label: "Traditional Job Prep", align: "left" },
  { key: "careersphere", label: "CareerSphereAI", align: "left", featured: true },
];

const COMPARISON_GROUPS: TableGroup[] = [
  {
    label: "Measurable learning outcomes vs. fragmented prep",
    rows: [
      {
        key: "speed",
        cells: {
          dimension: "Speed to Feedback",
          traditional: "Days waiting on peer reviews or manual resume edits.",
          careersphere: "Instant ATS parser audits, drill telemetry, and rubric scores.",
        },
      },
      {
        key: "depth",
        cells: {
          dimension: "Feedback Depth",
          traditional: "Surface-level advice disconnected from role catalogs.",
          careersphere: "Keyword alignment, WPM speech cadence, and weighted readiness.",
        },
      },
      {
        key: "ats",
        cells: {
          dimension: "ATS Accuracy",
          traditional: "Visual templates that hide broken parser sections.",
          careersphere: "Verifies PDF, DOCX & TXT raw text in General + JD modes.",
        },
      },
      {
        key: "interview",
        cells: {
          dimension: "Interview Realism",
          traditional: "Static flashcard Q&A with no pacing or follow-up pressure.",
          careersphere: "Timed AI video loops whose follow-ups adapt to your CV.",
        },
      },
      {
        key: "cost",
        cells: {
          dimension: "Cost & Access",
          traditional: "High coaching retainers or locked annual contracts.",
          careersphere: "Free Forever tier included; transparent INR/USD plans.",
        },
      },
    ],
  },
];

export default function ProgressionMatrix() {
  const featuredBadges = BADGES.slice(0, 6);

  return (
    <section id="how-it-works" className="w-full bg-[#F5F7FF] py-16 lg:py-20 border-b border-[#E2E8F0] scroll-mt-24">
      <div className={BENTO_SHELL}>
        {/* Career Development Workflow */}
        <div className="mb-10 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C7D9FF] bg-[#EFF6FF] px-3 py-1 text-xs font-bold text-[#2563EB]">
              Career Development Workflow
            </span>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[#11183F] sm:text-3xl lg:text-4xl">
              From baseline assessment to verified interview readiness
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#64748B] sm:text-base">
              CareerSphereAI replaces guesswork with a structured three-stage loop—diagnose your
              starting baseline, drill measured skill and communication gaps, and track progress
              through real assessments.
            </p>
          </div>
          <Link
            href="/how-it-works"
            className="inline-flex shrink-0 items-center gap-2 text-sm font-bold text-[#2563EB] hover:underline"
          >
            Full Workflow Guide
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>

        <ol className={cn(BENTO_GRID_CLASS, "grid-cols-1 gap-6 lg:grid-cols-3")}>
          {STEPS.map((step, idx) => {
            const Icon = step.icon;
            return (
              <motion.li
                key={step.number}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.3, delay: idx * 0.05, ease: easeOut }}
                className={cn(BENTO_CARD_CLASS, "p-6")}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className={cn("flex h-10 w-10 items-center justify-center rounded-[12px]", step.iconWrap)}>
                      <Icon className="h-5 w-5" aria-hidden />
                    </div>
                    <span className={cn("rounded-full px-2.5 py-1 text-[11px] font-bold", step.badgeClass)}>
                      {step.badge}
                    </span>
                  </div>

                  <h3 className="mt-4 text-lg font-extrabold text-[#11183F]">
                    {idx + 1}. {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#64748B]">{step.summary}</p>
                </div>

                <Link
                  href={step.href}
                  className="mt-5 inline-flex items-center gap-1.5 border-t border-[#EEF2FF] pt-3.5 text-xs font-bold text-[#2563EB] hover:underline"
                >
                  {step.cta}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </Link>
              </motion.li>
            );
          })}
        </ol>

        {/* Learning Progress, XP Ladder & Achievements */}
        <div className="mt-14 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className={cn(BENTO_CARD_CLASS, "p-6 lg:col-span-5")}>
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DDD0FF] bg-[#F5F0FF] px-3 py-1 text-xs font-bold text-[#6D28D9]">
                  <Flame className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden />
                  Learning Progress &amp; XP Tiers
                </span>
                <span className="text-xs font-bold text-[#2563EB]">4 Verified Levels</span>
              </div>
              <h3 className="mt-4 text-xl font-extrabold text-[#11183F]">
                Consistent daily momentum that compounds
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
                Every completed skill test, ATS scan, aptitude quiz, and voice drill awards real XP
                toward your rank and daily learning streak.
              </p>

              <div className="mt-5 space-y-2.5">
                {XP_LEVELS.map((tier, index) => (
                  <div
                    key={tier.level}
                    className="flex items-center justify-between rounded-[12px] border border-[#E2E8F0] bg-[#FAFBFF] px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#EFF6FF] text-xs font-bold text-[#2563EB]">
                        {index + 1}
                      </span>
                      <span className="text-sm font-bold text-[#11183F]">{tier.level}</span>
                    </div>
                    <span className="text-xs font-semibold text-[#64748B]">
                      {tier.minXp.toLocaleString("en-IN")}+ XP
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className={cn(BENTO_CARD_CLASS, "p-6 lg:col-span-7")}>
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C7D9FF] bg-[#EFF6FF] px-3 py-1 text-xs font-bold text-[#2563EB]">
                  <Trophy className="h-3.5 w-3.5" aria-hidden />
                  Achievements &amp; Skill Milestones
                </span>
                <span className="text-xs font-bold text-[#6D28D9]">{BADGES.length} Total Badges</span>
              </div>
              <h3 className="mt-4 text-xl font-extrabold text-[#11183F]">
                Unlock verified badges across exams, resumes, and streaks
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
                Milestones unlock automatically from real assessment completions—from your first
                aptitude test to 90+ ATS compatibility and 50-question final mastery.
              </p>

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {featuredBadges.map((badge) => (
                  <div
                    key={badge.id}
                    className="flex items-start gap-3 rounded-[12px] border border-[#E2E8F0] bg-[#FAFBFF] p-3"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[#DDD0FF] bg-[#F5F0FF] text-base">
                      <Award className="h-4 w-4 text-[#6D28D9]" aria-hidden />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-xs font-bold text-[#11183F]">{badge.name}</p>
                        <span className="rounded-full bg-[#16A34A]/10 px-2 py-0.5 text-[10px] font-bold text-[#16A34A]">
                          +{badge.xpReward} XP
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#64748B]">{badge.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Product Benefits Comparison Matrix */}
        <div className="mt-14">
          <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <h3 className="text-xl font-extrabold text-[#11183F]">
              Product Benefits: Traditional prep vs. CareerSphereAI
            </h3>
            <Link
              href="/pricing"
              className="inline-flex shrink-0 items-center gap-1.5 text-sm font-bold text-[#2563EB] hover:underline"
            >
              Compare Plans
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
          <ResponsiveTable
            caption="Traditional job preparation compared with CareerSphereAI across speed, feedback depth, ATS accuracy, interview realism, and cost"
            columns={COMPARISON_COLUMNS}
            groups={COMPARISON_GROUPS}
          />
        </div>
      </div>
    </section>
  );
}

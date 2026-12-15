"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  FileSearch,
  Mic,
  Sparkles,
  Target,
  type LucideIcon,
} from "lucide-react";
import { easeOut } from "@/features/public/LandingPage/components/landingData";
import {
  BENTO_CARD_CLASS,
  BENTO_GRID_CLASS,
  BENTO_SHELL,
  PRODUCT_FACTS,
} from "@/features/marketing/data/site";
import { cn } from "@/lib/cn";

interface ReadinessPillar {
  icon: LucideIcon;
  name: string;
  weight: string;
  weightClass: string;
  source: string;
  example: string;
}

const PILLARS: ReadinessPillar[] = [
  {
    icon: Target,
    name: "Skill Score",
    weight: "50% Weight",
    weightClass: "bg-[#EFF6FF] text-[#2563EB] border border-[#C7D9FF]",
    source: "Average of your completed 50-mark Skill Engine Final Exams.",
    example: "Clear a PostgreSQL final at 44/50 (88%) and it lifts the Skill pillar directly.",
  },
  {
    icon: FileSearch,
    name: "Resume ATS",
    weight: "Core Pillar",
    weightClass: "bg-[#16A34A]/10 text-[#16A34A] border border-[#16A34A]/25",
    source: "Your highest Dual-Mode ATS scan score across saved resumes.",
    example: "Re-scan after rewriting bullets — only your best verified score counts.",
  },
  {
    icon: Mic,
    name: "Communication",
    weight: "Core Pillar",
    weightClass: "bg-[#F5F0FF] text-[#6D28D9] border border-[#DDD0FF]",
    source: "AI-evaluated speaking drills, live voice sessions, and interview delivery.",
    example: "A 3–5 minute Speaking Mock scored for fluency, grammar, and pacing.",
  },
  {
    icon: Calculator,
    name: "Aptitude",
    weight: "Core Pillar",
    weightClass: "bg-[#EFF6FF] text-[#2563EB] border border-[#C7D9FF]",
    source: "Accuracy across timed Quantitative, Logical Reasoning, and Verbal tests.",
    example: "Mixed timed sets at Basic, Intermediate, or Advanced difficulty.",
  },
];

export default function ReadinessFramework() {
  return (
    <section id="readiness" className="w-full bg-white py-16 lg:py-20 border-b border-[#E2E8F0] scroll-mt-24">
      <div className={BENTO_SHELL}>
        {/* Career Insights & Readiness Math */}
        <div className="mb-10 max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DDD0FF] bg-[#F5F0FF] px-3 py-1 text-xs font-bold text-[#6D28D9]">
            <Sparkles className="h-3.5 w-3.5 text-[#8B5CF6]" aria-hidden />
            Career Insights &amp; Readiness Formula
          </span>
          <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[#11183F] sm:text-3xl lg:text-4xl">
            Four transparent pillars decide your CareerScore™
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#64748B] sm:text-base">
            Your overall score is{" "}
            <strong className="text-[#11183F]">
              round(Skill × 0.5 + average(ATS, Communication, Aptitude) × 0.5)
            </strong>{" "}
            — recalculated from your saved assessments every time you finish a scan, exam, or drill.
          </p>
        </div>

        <div className={cn(BENTO_GRID_CLASS, "grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4")}>
          {PILLARS.map((pillar, idx) => {
            const Icon = pillar.icon;
            return (
              <motion.article
                key={pillar.name}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.3, delay: (idx % 4) * 0.05, ease: easeOut }}
                className={cn(BENTO_CARD_CLASS, "p-6")}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-[12px] border border-[#C7D9FF] bg-[#EFF6FF] text-[#2563EB]">
                      <Icon className="h-5 w-5" aria-hidden />
                    </div>
                    <span className={cn("rounded-full px-2.5 py-1 text-[11px] font-bold", pillar.weightClass)}>
                      {pillar.weight}
                    </span>
                  </div>

                  <h3 className="mt-4 text-base font-extrabold text-[#11183F]">{pillar.name}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#64748B]">{pillar.source}</p>
                </div>

                <p className="mt-4 border-t border-[#EEF2FF] pt-3.5 text-xs font-medium leading-relaxed text-[#64748B]">
                  {pillar.example}
                </p>
              </motion.article>
            );
          })}
        </div>

        {/* Final Conversion CTA Banner */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.4, ease: easeOut }}
          className="relative mt-14 overflow-hidden rounded-[24px] bg-[linear-gradient(105deg,#2563EB_0%,#6D28D9_55%,#D946EF_100%)] p-7 shadow-card-hover sm:p-10 lg:p-12"
        >
          <div className="relative grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-8">
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-white">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden />
                  Start Your Readiness Pipeline
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-white">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                  Free Forever Tier
                </span>
              </div>

              <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Ready to measure your real CareerScore™?
              </h2>

              <p className="mt-3 max-w-2xl text-base font-medium leading-relaxed text-white/90">
                Create your free account in under a minute — run your first ATS scan, unlock Stage 1
                of your Skill Engine roadmap, and watch every pillar build from real activity.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row lg:col-span-4 lg:flex-col lg:justify-end xl:flex-row">
              <Link
                href="/register"
                className="inline-flex items-center justify-center gap-2 rounded-[10px] bg-white px-6 py-3.5 text-sm font-bold text-[#11183F] shadow-card transition-all hover:bg-[#EFF6FF] hover:text-[#2563EB]"
              >
                Start Free
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link
                href="/pricing"
                className="inline-flex items-center justify-center rounded-[10px] border border-white/70 px-6 py-3.5 text-sm font-bold text-white transition-colors hover:bg-white/15"
              >
                Compare Plans
              </Link>
            </div>
          </div>

          <p className="relative mt-6 border-t border-white/20 pt-4 text-xs font-medium text-white/85">
            {PRODUCT_FACTS.productName} is built and operated by {PRODUCT_FACTS.operatorName}. Free
            plan includes 3 ATS scans, 5 mentor chats, and 3 AI interviews per month — no card
            required.
          </p>
        </motion.div>
      </div>
    </section>
  );
}

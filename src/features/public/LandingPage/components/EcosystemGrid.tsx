"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Bot,
  Calculator,
  CheckCircle2,
  FileSearch,
  Gauge,
  Mic,
  Route,
  Sparkles,
  Video,
  type LucideIcon,
} from "lucide-react";
import { easeOut } from "@/features/public/LandingPage/components/landingData";
import {
  BENTO_CARD_CLASS,
  BENTO_GRID_CLASS,
  BENTO_SHELL,
} from "@/features/marketing/data/site";
import { cn } from "@/lib/cn";

interface EcosystemModule {
  id: string;
  title: string;
  tag: string;
  tagClass: string;
  iconWrap: string;
  icon: LucideIcon;
  summary: string;
  bullets: { lead: string; body: string }[];
  metricLabel: string;
  metricValue: string;
  href: string;
}

const MODULES: EcosystemModule[] = [
  {
    id: "01",
    title: "Career Score Engine",
    tag: "0–100 Benchmark",
    tagClass: "bg-[#EFF6FF] text-[#2563EB] border border-[#C7D9FF]",
    iconWrap: "bg-[#EFF6FF] text-[#2563EB] border border-[#C7D9FF]",
    icon: Gauge,
    summary:
      "One verifiable readiness number assembled from your verified exam, scan, speaking, and aptitude output — never self-reported.",
    bullets: [
      { lead: "Transparent weights:", body: "50% Skill Score plus 50% averaged pillar results." },
      { lead: "Live recalculation:", body: "updates the moment a scan or exam is saved." },
    ],
    metricLabel: "Outcome metric",
    metricValue: "4-pillar weekly trend",
    href: "/features/career-score",
  },
  {
    id: "02",
    title: "Skill Engine & Roadmaps",
    tag: "50-Mark Exams",
    tagClass: "bg-[#F5F0FF] text-[#6D28D9] border border-[#DDD0FF]",
    iconWrap: "bg-[#F5F0FF] text-[#6D28D9] border border-[#DDD0FF]",
    icon: Route,
    summary:
      "Stage-based roadmaps across 74 curated role blueprints that rank what to learn next with sequential exam unlocks.",
    bullets: [
      { lead: "Gap ranking:", body: "must-have, good-to-have, and core topics per role." },
      { lead: "Sequential unlocks:", body: "clear stage assessments to open the next tier." },
    ],
    metricLabel: "Outcome metric",
    metricValue: "30-mark tests · 50-mark finals",
    href: "/features/skill-gap-analysis",
  },
  {
    id: "03",
    title: "ATS Resume Scanner",
    tag: "PDF / DOCX / TXT",
    tagClass: "bg-[#EFF6FF] text-[#2563EB] border border-[#C7D9FF]",
    iconWrap: "bg-[#EFF6FF] text-[#2563EB] border border-[#C7D9FF]",
    icon: FileSearch,
    summary:
      "Dual-Mode scanning that reveals the exact text an ATS parser extracts, then scores structure and job-description keyword fit.",
    bullets: [
      { lead: "Parser preview:", body: "spot layout breaks before recruiters do." },
      { lead: "JD matching:", body: "General audit plus targeted role alignment." },
    ],
    metricLabel: "Outcome metric",
    metricValue: "Files up to 10 MB",
    href: "/features/resume-builder",
  },
  {
    id: "04",
    title: "AI Video & Resume Interviews",
    tag: "Timed Mock Loops",
    tagClass: "bg-[#F5F0FF] text-[#6D28D9] border border-[#DDD0FF]",
    iconWrap: "bg-[#F5F0FF] text-[#6D28D9] border border-[#DDD0FF]",
    icon: Video,
    summary:
      "Camera-and-mic interview rooms that adapt follow-ups to your uploaded resume and score every answer against a rubric.",
    bullets: [
      { lead: "Resume-grounded:", body: "questions target your listed projects and claims." },
      { lead: "Per-answer reports:", body: "technical depth, clarity, and transcript review." },
    ],
    metricLabel: "Outcome metric",
    metricValue: "15-min mock · 10 questions",
    href: "/features/mock-interview",
  },
  {
    id: "05",
    title: "Voice, Vocab & Speed Drills",
    tag: "Speech Fluency",
    tagClass: "bg-[#EFF6FF] text-[#2563EB] border border-[#C7D9FF]",
    iconWrap: "bg-[#EFF6FF] text-[#2563EB] border border-[#C7D9FF]",
    icon: Mic,
    summary:
      "Spoken-English training built on leveled word sets, Gemini TTS reference audio, live voice calls, and timed pronunciation drills.",
    bullets: [
      { lead: "Phonetic scoring:", body: "flags hesitation, pacing drops, and clarity." },
      { lead: "Level unlocks:", body: "10 vocabulary levels and 10 speed-drill levels." },
    ],
    metricLabel: "Outcome metric",
    metricValue: "2–5 min speaking sessions",
    href: "/features/voice-practice",
  },
  {
    id: "06",
    title: "AI Career Mentor & Aptitude",
    tag: "AI + Quant/Logic",
    tagClass: "bg-[#F5F0FF] text-[#6D28D9] border border-[#DDD0FF]",
    iconWrap: "bg-[#F5F0FF] text-[#6D28D9] border border-[#DDD0FF]",
    icon: Bot,
    summary:
      "Profile-grounded coaching from Sphere paired with timed Quantitative, Logical, and Verbal aptitude tests across three difficulty tiers.",
    bullets: [
      { lead: "Score-aware advice:", body: "references your real roadmap and ATS findings." },
      { lead: "Aptitude mastery:", body: "timed sets that feed directly into CareerScore™." },
    ],
    metricLabel: "Outcome metric",
    metricValue: "Saved history + escalation",
    href: "/features/career-mentor",
  },
];

export default function EcosystemGrid() {
  return (
    <section id="modules" className="w-full bg-white py-16 lg:py-20 border-b border-[#E2E8F0] scroll-mt-24">
      <div className={BENTO_SHELL}>
        {/* Product Overview + AI Learning Features */}
        <div className="mb-10 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DDD0FF] bg-[#F5F0FF] px-3 py-1 text-xs font-bold text-[#6D28D9]">
              <Sparkles className="h-3.5 w-3.5 text-[#8B5CF6]" aria-hidden />
              Product Overview &amp; AI Learning Suite
            </span>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[#11183F] sm:text-3xl lg:text-4xl">
              Everything students need in one connected career platform
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#64748B] sm:text-base">
              CareerSphereAI unifies Course &amp; Skill Development, ATS Resume Parsing, AI Video &amp;
              Voice Interviews, Aptitude Prep, and AI Career Mentoring around one real-time student
              readiness profile.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/features/aptitude-sql"
              className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#E2E8F0] bg-[#FAFBFF] px-3.5 py-2 text-xs font-bold text-[#11183F] hover:border-[#C7D9FF] hover:text-[#2563EB]"
            >
              <Calculator className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden />
              Aptitude Specs
            </Link>
            <Link
              href="/features"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#2563EB] hover:underline"
            >
              Explore All Features
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </div>

        {/* 6-Module Grid */}
        <div className={cn(BENTO_GRID_CLASS, "grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3")}>
          {MODULES.map((mod, idx) => {
            const Icon = mod.icon;
            return (
              <motion.article
                key={mod.id}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.3, delay: (idx % 3) * 0.05, ease: easeOut }}
                className={cn(BENTO_CARD_CLASS, "p-6")}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className={cn("flex h-10 w-10 items-center justify-center rounded-[12px]", mod.iconWrap)}>
                      <Icon className="h-5 w-5" aria-hidden />
                    </div>
                    <span className={cn("rounded-full px-2.5 py-1 text-[11px] font-bold", mod.tagClass)}>
                      {mod.tag}
                    </span>
                  </div>

                  <h3 className="mt-4 text-lg font-extrabold text-[#11183F]">{mod.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#64748B]">{mod.summary}</p>

                  <ul className="mt-4 space-y-2 border-t border-[#EEF2FF] pt-3.5 text-xs text-[#64748B]">
                    {mod.bullets.map((b) => (
                      <li key={b.lead} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#16A34A]" aria-hidden />
                        <span>
                          <strong className="text-[#11183F]">{b.lead}</strong> {b.body}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-5">
                  <div className="flex items-center justify-between gap-2 rounded-[10px] border border-[#E2E8F0] bg-[#FAFBFF] px-3.5 py-2 text-xs">
                    <span className="font-semibold text-[#64748B]">{mod.metricLabel}</span>
                    <span className="font-bold text-[#2563EB]">{mod.metricValue}</span>
                  </div>
                  <Link
                    href={mod.href}
                    className="mt-3.5 inline-flex items-center gap-1.5 text-xs font-bold text-[#2563EB] hover:underline"
                  >
                    Inspect {mod.title}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                  </Link>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

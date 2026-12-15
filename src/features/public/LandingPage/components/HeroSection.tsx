"use client";

import { useState, type ComponentType } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  Bot,
  CheckCircle2,
  FileSearch,
  Gauge,
  Mic,
  Route,
  ShieldCheck,
  Sparkles,
  Video,
  Zap,
} from "lucide-react";
import { MODULE_CHIPS, easeOut } from "@/features/public/LandingPage/components/landingData";
import {
  BENTO_GRADIENT_CTA,
  BENTO_PILL_SECONDARY,
  BENTO_SHELL,
  BENTO_TEXT_GRADIENT,
  PRODUCT_FACTS,
} from "@/features/marketing/data/site";
import { cn } from "@/lib/cn";

const PILLAR_ROWS: Array<{ label: string; value: number; color: string }> = [
  { label: "Skill Score", value: 86, color: "bg-[#2563EB]" },
  { label: "Resume ATS", value: 88, color: "bg-[#16A34A]" },
  { label: "Communication", value: 79, color: "bg-[#8B5CF6]" },
  { label: "Aptitude", value: 82, color: "bg-[#6D28D9]" },
];

function GaugePreview() {
  const circumference = 2 * Math.PI * 52;
  const progress = 0.84;

  return (
    <div className="rounded-[14px] border border-[#E2E8F0] bg-[#FAFBFF] p-4">
      <div className="flex flex-col items-center gap-4 sm:flex-row">
        <div className="relative h-28 w-28 shrink-0">
          <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
            <circle cx="60" cy="60" r="52" fill="none" stroke="#EEF2FF" strokeWidth="10" />
            <circle
              cx="60"
              cy="60"
              r="52"
              fill="none"
              stroke="url(#hero-readiness-gradient)"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - progress)}
            />
            <defs>
              <linearGradient id="hero-readiness-gradient" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#2563EB" />
                <stop offset="55%" stopColor="#6D28D9" />
                <stop offset="100%" stopColor="#D946EF" />
              </linearGradient>
            </defs>
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-extrabold text-[#11183F]">84</span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">/ 100</span>
          </div>
        </div>

        <ul className="w-full flex-1 space-y-2">
          {PILLAR_ROWS.map((row) => (
            <li key={row.label} className="flex items-center gap-2 text-[11px] font-semibold text-[#64748B]">
              <span className="w-24 shrink-0 sm:w-28">{row.label}</span>
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#EEF2FF]">
                <span className={cn("block h-full rounded-full", row.color)} style={{ width: `${row.value}%` }} />
              </span>
              <span className="w-7 shrink-0 text-right font-extrabold text-[#11183F]">{row.value}</span>
            </li>
          ))}
        </ul>
      </div>

      <p className="mt-3 text-[11px] font-medium text-[#64748B]">
        50% Skill Score + 50% average of the ATS, Communication &amp; Aptitude pillars.
      </p>
    </div>
  );
}

function AtsPreview() {
  return (
    <div className="rounded-[14px] border border-[#E2E8F0] bg-[#FAFBFF] p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-xs font-bold text-[#11183F]">candidate_resume_v3.pdf</span>
        <span className="shrink-0 rounded-full bg-[#16A34A]/10 px-2.5 py-0.5 text-[10px] font-bold text-[#16A34A]">
          88 / 100 Fit
        </span>
      </div>

      <div className="mt-3 space-y-2 text-[11px] font-medium leading-relaxed text-[#64748B]">
        <p className="flex items-start gap-1.5">
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#16A34A]" aria-hidden />
          Extracted text parses cleanly across every resume section
        </p>
        <p className="flex items-start gap-1.5">
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2563EB]" aria-hidden />
          18 / 20 role keywords matched against the Full-Stack JD
        </p>
        <p className="flex items-start gap-1.5">
          <Zap className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F59E0B]" aria-hidden />
          Suggested additions: CI/CD, Docker in project impact bullets
        </p>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {["General ATS Check", "Role-Based JD Match", "Raw Text Preview"].map((chip) => (
          <span
            key={chip}
            className="rounded-full border border-[#E2E8F0] bg-white px-2.5 py-1 text-[10px] font-semibold text-[#64748B]"
          >
            {chip}
          </span>
        ))}
      </div>
    </div>
  );
}

function LogPreview() {
  const turns: [string, string][] = [
    ["Walk me through the schema behind your capstone project.", "interviewer"],
    ["I split reads and writes across PostgreSQL and Redis…", "you"],
  ];

  return (
    <div className="rounded-[14px] border border-[#E2E8F0] bg-[#FAFBFF] p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-[#11183F]">Mock Interview · Round 2</span>
        <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[10px] font-bold text-[#2563EB]">
          15-min loop
        </span>
      </div>

      <div className="mt-3 space-y-2">
        {turns.map(([text, from]) => (
          <p
            key={text}
            className={cn(
              "max-w-[95%] rounded-[12px] px-3 py-2 text-[11px] font-medium leading-relaxed",
              from === "you"
                ? "ml-auto bg-[#2563EB] text-white"
                : "border border-[#E2E8F0] bg-white text-[#64748B]",
            )}
          >
            {text}
          </p>
        ))}
        <p className="rounded-[12px] border border-[#DDD0FF] bg-[#F5F0FF] px-3 py-2 text-[11px] font-semibold leading-relaxed text-[#6D28D9]">
          <Bot className="mr-1 inline h-3.5 w-3.5 text-[#8B5CF6]" aria-hidden />
          Sphere AI: Strong data-model story — quantify the query-latency win next.
        </p>
      </div>
    </div>
  );
}

const HERO_PREVIEW_TABS = [
  { key: "gauge", label: "Readiness Gauge", icon: Gauge, badge: "84 / 100" },
  { key: "ats", label: "ATS Diagnostic", icon: FileSearch, badge: "88 / 100" },
  { key: "log", label: "AI Interview Log", icon: Video, badge: "Q&A" },
] as const;

type PreviewKey = (typeof HERO_PREVIEW_TABS)[number]["key"];

const PREVIEW_PANELS: Record<PreviewKey, ComponentType> = {
  gauge: GaugePreview,
  ats: AtsPreview,
  log: LogPreview,
};

export default function HeroSection() {
  const [activeKey, setActiveKey] = useState<PreviewKey>("gauge");
  const activeTab = HERO_PREVIEW_TABS.find((t) => t.key === activeKey) ?? HERO_PREVIEW_TABS[0];
  const ActivePanel = PREVIEW_PANELS[activeKey];

  return (
    <section className="relative w-full overflow-x-hidden bg-[linear-gradient(135deg,#EFF6FF_0%,#F5F7FF_48%,#F3EFFF_100%)] pt-28 pb-16 lg:pt-32 lg:pb-20 border-b border-[#E2E8F0]">
      <div className={BENTO_SHELL}>
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Column: Brand Pill, Bold Headline, Supporting Copy, Dual CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: easeOut }}
            className="lg:col-span-6"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-[#DDD0FF] bg-[#F5F0FF] px-3.5 py-1.5 text-xs font-bold text-[#6D28D9] shadow-card">
              <Sparkles className="h-3.5 w-3.5 text-[#8B5CF6]" aria-hidden />
              <span>AI Career Preparation &amp; Skill Validation</span>
            </div>

            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-[#11183F] sm:text-5xl lg:text-[52px] lg:leading-[1.1]">
              Build Verified Skills and{" "}
              <span className={BENTO_TEXT_GRADIENT}>Interview Readiness.</span>
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#64748B] sm:text-lg">
              CareerSphereAI audits PDF and DOCX resumes against real ATS parsers, maps target-role
              skill roadmaps through 50-mark exams, rehearses timed AI video &amp; voice interviews,
              and tracks everything in one 0–100 CareerScore™.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/register"
                className={cn(
                  BENTO_GRADIENT_CTA,
                  "inline-flex h-12 items-center justify-center gap-2 px-6 text-sm font-semibold",
                )}
              >
                Start Free Workspace
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link
                href="/features"
                className={cn(
                  BENTO_PILL_SECONDARY,
                  "inline-flex h-12 items-center justify-center gap-2 px-6 text-sm font-semibold",
                )}
              >
                Explore All Features
              </Link>
            </div>

            <ul className="mt-8 grid grid-cols-1 gap-3 border-t border-[#C7D9FF]/80 pt-5 text-xs font-semibold text-[#64748B] sm:grid-cols-3">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A34A]" aria-hidden />
                <span>Free Tier · No Card</span>
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#2563EB]" aria-hidden />
                <span>{PRODUCT_FACTS.roleCatalogSize} Role Blueprints</span>
              </li>
              <li className="flex items-center gap-2">
                <Mic className="h-4 w-4 shrink-0 text-[#8B5CF6]" aria-hidden />
                <span>AI Voice &amp; Video Prep</span>
              </li>
            </ul>
          </motion.div>

          {/* Right Column: Interactive Product Illustration & Floating Learning Signals */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.08, ease: easeOut }}
            className="relative lg:col-span-6"
          >
            {/* Floating top-right AI Mentor chip */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 sm:mb-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#C7D9FF] bg-white px-3 py-1.5 text-xs font-bold text-[#11183F] shadow-card">
                <Route className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden />
                <span>Stage 1 → 50-Mark Final</span>
              </div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#DDD0FF] bg-[#F5F0FF] px-3 py-1.5 text-xs font-bold text-[#6D28D9] shadow-card">
                <Sparkles className="h-3.5 w-3.5 text-[#D946EF]" aria-hidden />
                <span>AI Mentor Co-Pilot Active</span>
              </div>
            </div>

            <div className="rounded-[24px] border border-[#C7D9FF] bg-white p-5 sm:p-6 shadow-[0_12px_36px_rgba(37,99,235,0.10)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-extrabold text-[#11183F]">
                  <span className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-[#EFF6FF] text-[#2563EB]">
                    <Gauge className="h-4 w-4" aria-hidden />
                  </span>
                  Student Readiness Preview
                </span>
                <span className="rounded-full border border-[#DDD0FF] bg-[#F5F0FF] px-2.5 py-0.5 text-[11px] font-bold text-[#6D28D9]">
                  {activeTab.badge}
                </span>
              </div>

              <div
                role="tablist"
                aria-label="Inspect live CareerSphereAI module previews"
                className="mt-4 grid grid-cols-3 gap-2"
              >
                {HERO_PREVIEW_TABS.map((tab) => {
                  const TabIcon = tab.icon;
                  const active = tab.key === activeKey;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveKey(tab.key)}
                      className={cn(
                        "flex flex-col items-center gap-1 rounded-[10px] px-2.5 py-2 text-[11px] font-semibold transition-all duration-200 cursor-pointer",
                        active
                          ? "bg-[linear-gradient(105deg,#2563EB_0%,#6D28D9_55%,#D946EF_100%)] text-white shadow-card"
                          : "border border-[#E2E8F0] bg-[#FAFBFF] text-[#64748B] hover:border-[#C7D9FF] hover:text-[#2563EB]",
                      )}
                    >
                      <TabIcon className="h-3.5 w-3.5" aria-hidden />
                      <span className="text-center leading-tight">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeKey}
                  role="tabpanel"
                  aria-label={`${activeTab.label} preview`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                  className="mt-4"
                >
                  <ActivePanel />
                </motion.div>
              </AnimatePresence>

              {/* Educational milestone strip */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#E2E8F0] bg-[#FAFBFF] px-3.5 py-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#11183F]">
                  <Award className="h-4 w-4 text-[#8B5CF6]" aria-hidden />
                  <span>Skill Mastery Badge Unlocked</span>
                </div>
                <span className="rounded-full bg-[#16A34A]/10 px-2.5 py-0.5 text-[10px] font-bold text-[#16A34A]">
                  +300 XP
                </span>
              </div>

              <p className="mt-3 text-[11px] font-medium text-[#64748B]">
                Illustrative workspace preview for {PRODUCT_FACTS.mentorName} — live scores inside
                your dashboard compute strictly from your own saved assessments.
              </p>
            </div>
          </motion.div>
        </div>

        {/* Scrolling module marquee */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.25 }}
          className="relative mt-12 w-full overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]"
        >
          <div className="flex w-max animate-marquee gap-2.5 motion-reduce:animate-none">
            {[...MODULE_CHIPS, ...MODULE_CHIPS].map((chip, i) => (
              <span
                key={`${chip}-${i}`}
                className="flex shrink-0 items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#11183F] shadow-card"
              >
                <Zap
                  className={cn("h-3 w-3", i % 2 === 0 ? "text-[#2563EB]" : "text-[#8B5CF6]")}
                  aria-hidden
                />
                {chip}
              </span>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}

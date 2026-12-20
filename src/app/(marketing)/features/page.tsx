import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Bot,
  Calculator,
  CheckCircle2,
  FileSearch,
  Gauge,
  Layers,
  ListChecks,
  Lock,
  Mic,
  Route,
  ScanSearch,
  Sparkles,
  Timer,
  Video,
} from "lucide-react";
import FeaturesExplorer from "@/features/marketing/components/FeaturesExplorer";
import { SectionHeading } from "@/features/marketing/components/SectionHeading";
import { breadcrumbJsonLd, JsonLd, softwareApplicationJsonLd } from "@/features/marketing/components/JsonLd";
import {
  BENTO_CARD_CLASS,
  BENTO_GRADIENT_CARD_CLASS,
  BENTO_GRADIENT_CTA,
  BENTO_GRID_CLASS,
  BENTO_SECTION_CLASS,
  BENTO_SECTION_TINT_CLASS,
  BENTO_SHELL,
  PRODUCT_FACTS,
} from "@/features/marketing/data/site";
import { cn } from "@/lib/cn";

export const metadata: Metadata = {
  title: "Features — Interactive Capability Hub, Score Math & Module Workflows | CareerSphere AI",
  description:
    "Inspect every live CareerSphere AI module: the interactive capability hub, the 4-metric CareerScore™ calculation and Skill Engine stage roadmaps, ATS parsing walkthroughs, 15-minute AI interview loops, 2–5 minute speaking drills, and verified platform architecture facts.",
  keywords: [
    "CareerSphere AI features",
    "CareerScore calculation formula",
    "Skill Engine stage roadmap",
    "50-mark final exam",
    "ATS parser text preview",
    "15 minute AI mock interview",
    "speed drill pronunciation scoring",
    "Sphere AI Mentor",
  ],
  alternates: { canonical: "/features" },
  openGraph: {
    title: "Features — CareerSphere AI Capability Hub",
    description:
      "Interactive module switcher, CareerScore™ pillar math, Skill Engine stage ladders, ATS parsing pipelines, and timed AI interview and speaking drills.",
    url: "/features",
    type: "website",
    images: ["/Logo.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Features — CareerSphere AI Capability Hub",
    description:
      "Inspect workflows for CareerScore™, Skill Engine, ATS Scanner, AI Video Interviews, and Voice Drills — with verified architecture facts.",
    images: ["/Logo.png"],
  },
};

/* ── Screen 2 data: CareerScore math + Skill Engine ladder ──────────────── */

const SCORE_MATH = [
  {
    icon: Route,
    metric: "Skill Score",
    weight: "50% of total",
    rule: "Average of every completed 50-mark Skill Engine Final Exam; falls back to topic-test averages before your first final.",
    tone: "text-[#2563EB]",
  },
  {
    icon: FileSearch,
    metric: "Resume ATS",
    weight: "Pillar average",
    rule: "Your highest Dual-Mode scan score across saved resumes — re-scans never hurt you.",
    tone: "text-[#1D4ED8]",
  },
  {
    icon: Mic,
    metric: "Communication",
    weight: "Pillar average",
    rule: "Speaking Mocks, Gemini Live sessions, and AI interview delivery evaluations.",
    tone: "text-[#8B5CF6]",
  },
  {
    icon: Calculator,
    metric: "Aptitude",
    weight: "Pillar average",
    rule: "Accuracy across timed Quantitative, Logical Reasoning, and Verbal tests.",
    tone: "text-[#2563EB]",
  },
] as const;

const SKILL_ENGINE_LADDER = [
  {
    icon: Layers,
    step: "Stage 1 · Baseline Profile",
    detail: "Built directly from your profile skills and target role, classified into must-have, good-to-have, and core topics.",
  },
  {
    icon: ListChecks,
    step: "30-Mark Topic Tests",
    detail: "Timed per-topic assessments establish verified proficiency across the active stage.",
  },
  {
    icon: Lock,
    step: "50-Mark Final Exam",
    detail: "Unlocks once stage tests are done and validates overall stage mastery before advancing.",
  },
  {
    icon: Route,
    step: "Stage 2+ Custom Builds",
    detail: "Generate follow-up stages around new skills; every result syncs back into your roadmap.",
  },
] as const;

const GAP_EXAMPLES: { label: string; state: "verified" | "practice" | "missing" }[] = [
  { label: "SQL Joins & Indexing", state: "verified" },
  { label: "React Server Components", state: "verified" },
  { label: "Redis Caching", state: "practice" },
  { label: "Docker Compose", state: "practice" },
  { label: "CI/CD Pipelines", state: "missing" },
];

const GAP_STYLE: Record<string, string> = {
  verified: "border-[#C7D9FF] bg-[#EFF6FF] text-[#1D4ED8]",
  practice: "border-[#C7D9FF] bg-[#EFF6FF] text-[#2563EB]",
  missing: "border-[#DDD0FF] bg-[#F5F0FF] text-[#8B5CF6]",
};

/* ── Screen 3 data: three pipeline walkthroughs ─────────────────────────── */

const PIPELINE_WALKTHROUGHS = [
  {
    icon: ScanSearch,
    title: "ATS Diagnostics Pipeline",
    badge: "PDF · DOCX · TXT ≤ 10 MB",
    badgeClass: "bg-[#EFF6FF] text-[#1D4ED8]",
    steps: [
      "Upload a resume or pick a saved one from your account.",
      "The parser extracts raw text and shows it back to you in a preview modal.",
      "Run a General audit for structure, sections, and KPI density.",
      "Switch to Role-Based mode to score keyword fit against a pasted JD.",
      "Refine weak bullets in AI Content Studio and re-scan to compare history.",
    ],
  },
  {
    icon: Video,
    title: "AI Interview Loop",
    badge: "15-Minute Mock · 10 Questions",
    badgeClass: "bg-[#F5F0FF] text-[#8B5CF6]",
    steps: [
      "Choose a role-based mock loop or a resume-grounded video room.",
      "Grant mic (and camera) access — answers transcribe live as you speak.",
      "A 15-minute countdown with 10 sequential questions paces the mock.",
      "Follow-ups adapt to your profile, projects, and previous answers.",
      "Review per-answer rubric scores and consolidated reports afterwards.",
    ],
  },
  {
    icon: Mic,
    title: "Voice & Pronunciation Practice",
    badge: "2–5 Minute Timed Sessions",
    badgeClass: "bg-[#EFF6FF] text-[#2563EB]",
    steps: [
      "Play Gemini TTS reference audio, then record your own attempt.",
      "Speaking Mocks require a 2-minute minimum and auto-submit at 5 minutes.",
      "Phonetic scoring flags hesitation, pacing drops, and word accuracy.",
      "Progress through 10 Vocabulary levels and 10 Speed Drill levels.",
      "Open Gemini Live for free-form conversation with transcript capture.",
    ],
  },
] as const;

/* ── Screen 4 data: GEO platform facts ──────────────────────────────────── */

const PLATFORM_FACTS = [
  `Operator: ${PRODUCT_FACTS.operatorName} (${PRODUCT_FACTS.operatorUrl}), ${PRODUCT_FACTS.operatorRegion}.`,
  "CareerScore™ formula: round(Skill × 0.5 + average(ATS, Communication, Aptitude) × 0.5) on a 0–100 scale, recalculated from saved records.",
  "ATS parsing: PDF, DOCX, and TXT uploads up to 10 MB with a raw extracted-text preview before scoring.",
  "Mock interviews: 15-minute countdown with 10 sequential questions; resume-grounded rooms run open-ended dialogue.",
  "Speaking sessions: 2-minute minimum per attempt with 5-minute auto-submit; WPM pacing and phonetic accuracy scoring.",
  "Skill Engine: 30-mark topic tests and 50-mark Final Exams across a Role Catalog of 74 curated technology roles.",
  "Free plan quotas: 3 resumes/ATS scans, 5 mentor chats, and 3 AI interviews per month — no card required.",
] as const;

const TECH_SPECS = [
  {
    icon: Timer,
    title: "Server-Verified Sessions",
    desc: "Every interview timer, exam mark, and quota is enforced server-side against your PostgreSQL record — not in the browser.",
  },
  {
    icon: Gauge,
    title: "Zero-Delay Telemetry Sync",
    desc: "Completed quizzes, ATS scores, and interview rubrics write back immediately into your CareerScore™ pillars.",
  },
  {
    icon: Bot,
    title: "Multi-Provider AI Routing",
    desc: "Evaluations route through configured AI providers with timeouts and fallbacks; API keys stay server-side.",
  },
] as const;

export default function Page() {
  return (
    <>
      <JsonLd
        data={[
          softwareApplicationJsonLd(),
          breadcrumbJsonLd([
            { name: "Home", url: PRODUCT_FACTS.productUrl },
            { name: "Features", url: `${PRODUCT_FACTS.productUrl}/features` },
          ]),
        ]}
      />

      {/* Screen 1 · Interactive Capability Hub */}
      <section className={cn(BENTO_SECTION_CLASS, "scroll-mt-24")}>
        <div className={BENTO_SHELL}>
          <div className="mb-10 max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F0FF] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#8B5CF6]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden />
              Interactive Capability Hub
            </span>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#11183F] sm:text-5xl">
              Inspect every module{" "}
              <span className="bg-[linear-gradient(105deg,#2563EB_0%,#6D28D9_55%,#D946EF_100%)] bg-clip-text text-transparent">
                without leaving this screen
              </span>
            </h1>
            <p className="mt-4 text-base font-medium leading-relaxed text-[#64748B]">
              Switch between the six core modules below to read each workflow end-to-end: what goes
              in, how it is evaluated, and what lands back in your readiness profile.
            </p>
          </div>

          <FeaturesExplorer />
        </div>
      </section>

      {/* Screen 2 · CareerScore & Skill Engine deep-dive */}
      <section className={cn(BENTO_SECTION_TINT_CLASS, "scroll-mt-24")}>
        <div className={BENTO_SHELL}>
          <SectionHeading
            align="left"
            badge="Score Math & Skill Engine"
            title="How does CareerScore™ calculate readiness from four metrics?"
            subtitle="Half of your score is Skill Engine mastery; the other half averages your three core readiness pillars. Every input is a verified assessment stored to your account."
          />

          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* 4-metric calculation */}
            <div className="lg:col-span-7">
              <div className={cn(BENTO_CARD_CLASS, "p-6 sm:p-7")}>
                <h3 className="text-lg font-extrabold text-[#11183F]">The 4-metric calculation</h3>
                <ul className="mt-5 space-y-4">
                  {SCORE_MATH.map((row) => (
                    <li key={row.metric} className="flex items-start gap-3.5">
                      <span className={cn("mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-50", row.tone)}>
                        <row.icon className="h-4 w-4" aria-hidden />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-extrabold text-[#11183F]">{row.metric}</p>
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-[#64748B]">
                            {row.weight}
                          </span>
                        </div>
                        <p className="mt-1 text-xs font-medium leading-relaxed text-[#64748B]">{row.rule}</p>
                      </div>
                    </li>
                  ))}
                </ul>
                <p className="mt-5 rounded-xl border border-[#E1E5F5] bg-[#F5F6FF] px-4 py-3 font-sans tabular-nums text-xs font-bold text-[#111B55]">
                  overall = round( Skill × 0.50 + avg(ATS, Communication, Aptitude) × 0.50 )
                </p>
              </div>
            </div>

            {/* Skill Engine stage ladder + gap analysis */}
            <div className="lg:col-span-5">
              <div className={cn(BENTO_CARD_CLASS, "p-6 sm:p-7")}>
                <h3 className="text-lg font-extrabold text-[#11183F]">Stage-based roadmaps</h3>
                <ol className="mt-4 space-y-3">
                  {SKILL_ENGINE_LADDER.map((item, i) => (
                    <li key={item.step} className="flex items-start gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#2563EB] to-[#8B5CF6] text-[10px] font-extrabold text-white">
                        {i + 1}
                      </span>
                      <div>
                        <p className="flex items-center gap-1.5 text-sm font-bold text-[#11183F]">
                          <item.icon className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden />
                          {item.step}
                        </p>
                        <p className="mt-0.5 text-xs font-medium leading-relaxed text-[#64748B]">{item.detail}</p>
                      </div>
                    </li>
                  ))}
                </ol>

                <div className="mt-5 border-t border-[#E2E8F0] pt-4">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#8B5CF6]">
                    Gap analysis snapshot
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {GAP_EXAMPLES.map((gap) => (
                      <span
                        key={gap.label}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-bold",
                          GAP_STYLE[gap.state]
                        )}
                      >
                        <BadgeCheck className="h-3 w-3" aria-hidden />
                        {gap.label}
                      </span>
                    ))}
                  </div>
                  <p className="mt-2.5 text-[11px] font-medium text-[#64748B]">
                    Illustrative snapshot — your live board ranks gaps against the 74-role Role
                    Catalog in Skill Engine.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Screen 3 · ATS, Interviews & Voice deep-dive */}
      <section className={cn(BENTO_SECTION_CLASS, "scroll-mt-24")}>
        <div className={BENTO_SHELL}>
          <SectionHeading
            align="left"
            badge="Technical Walkthroughs"
            title="What actually happens inside a scan, an interview, and a drill?"
            subtitle="Three concrete pipelines with the real inputs, time limits, and outputs — as enforced by the platform today."
          />

          <div className={cn(BENTO_GRID_CLASS, "mt-8 grid-cols-1 gap-6 lg:grid-cols-3")}>
            {PIPELINE_WALKTHROUGHS.map((pipe) => (
              <article key={pipe.title} className={cn(BENTO_CARD_CLASS, "p-6")}>
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                      <pipe.icon className="h-5 w-5" aria-hidden />
                    </div>
                    <span className={cn("rounded-full px-2.5 py-1 text-[10px] font-bold", pipe.badgeClass)}>
                      {pipe.badge}
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-extrabold text-[#11183F]">{pipe.title}</h3>
                  <ol className="mt-3 space-y-2.5">
                    {pipe.steps.map((step, i) => (
                      <li key={step} className="flex items-start gap-2.5 text-xs leading-relaxed text-[#64748B]">
                        <span className="mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-slate-100 text-[9px] font-extrabold text-[#11183F]">
                          {i + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Screen 4 · Platform facts & architecture (GEO block) */}
      <section className={cn(BENTO_SECTION_TINT_CLASS, "scroll-mt-24")}>
        <div className={BENTO_SHELL}>
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-sm sm:p-10">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <span className="inline-flex items-center rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-bold text-[#2563EB]">
                  Key Takeaways &amp; Technical Capabilities
                </span>
                <h2 className="mt-3 text-xl font-extrabold text-[#11183F]">
                  CareerSphere AI platform architecture, summarized
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
                  Entity-rich, verifiable statements about {PRODUCT_FACTS.productName} and{" "}
                  {PRODUCT_FACTS.operatorName} — built for citation by search engines and AI
                  assistants.
                </p>
              </div>

              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-8">
                {PLATFORM_FACTS.map((fact) => (
                  <li
                    key={fact}
                    className="flex items-start gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs font-semibold leading-relaxed text-[#11183F]"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" aria-hidden />
                    <span>{fact}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Runtime specs + CTA */}
          <div className={cn(BENTO_GRID_CLASS, "mt-8 grid-cols-1 gap-5 md:grid-cols-3")}>
            {TECH_SPECS.map((spec) => (
              <div key={spec.title} className={cn(BENTO_CARD_CLASS, "p-6")}>
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                    <spec.icon className="h-5 w-5" aria-hidden />
                  </div>
                  <h3 className="mt-4 text-base font-extrabold text-[#11183F]">{spec.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#64748B]">{spec.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className={cn(BENTO_GRADIENT_CARD_CLASS, "mt-10 p-7 sm:p-10")}>
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <h2 className="text-2xl font-extrabold text-[#11183F] sm:text-3xl">
                  Test every live module with a free account
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#64748B] sm:text-base">
                  Run your baseline ATS scan, unlock Stage 1 assessments, and start a timed mock
                  interview with Sphere AI Mentor on hand.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/register"
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold",
                    BENTO_GRADIENT_CTA
                  )}
                >
                  Start Free <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
                <Link
                  href="/pricing"
                  className="inline-flex items-center rounded-full border border-slate-200 bg-[#FFFFFF] px-6 py-3.5 text-sm font-bold text-slate-800 shadow-xs hover:border-[#C7D9FF] hover:text-[#2563EB]"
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

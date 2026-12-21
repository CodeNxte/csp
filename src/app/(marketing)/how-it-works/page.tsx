import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, FileCheck2, Gauge, Video } from "lucide-react";
import { HowItWorks } from "@/modules/marketing/components/HowItWorks";
import { SectionHeading } from "@/modules/marketing/components/SectionHeading";
import { breadcrumbJsonLd, faqJsonLd, JsonLd } from "@/modules/marketing/components/JsonLd";
import {
  BENTO_CARD_CLASS,
  BENTO_GRADIENT_CARD_CLASS,
  BENTO_GRADIENT_CTA,
  BENTO_SECTION_CLASS,
  BENTO_SECTION_TINT_CLASS,
  BENTO_SHELL,
} from "@/modules/marketing/data/site";
import { cn } from "@/lib/cn";

export const metadata: Metadata = {
  title: "How It Works — 3-Stage Interview Preparation Loop | CareerSphere AI",
  description:
    "How CareerSphere AI prepares candidates in three stages: Baseline Assessment (ATS & Aptitude), Targeted AI Drills (Skill Engine & Video Mocks), and Interview-Ready CareerScore™.",
  alternates: { canonical: "/how-it-works" },
  openGraph: {
    title: "How It Works — CareerSphere AI",
    description:
      "Baseline Assessment → Targeted AI Drills → Interview-Ready CareerScore™.",
    url: "/how-it-works",
    type: "website",
    images: ["/Logo.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "How CareerSphere AI Works",
    description:
      "Three structured stages: Baseline Assessment, Targeted AI Drills, and Verified CareerScore™.",
    images: ["/Logo.png"],
  },
};

const WORKFLOW_FAQS = [
  {
    q: "Does anything in the workflow cost money to start?",
    a: "No. Creating an account, setting your target role, running baseline ATS resume scans, taking aptitude tests, and starting Stage 1 Skill Engine assessments are included on the Free plan.",
  },
  {
    q: "Can I jump straight to a specific tool?",
    a: "Yes. Every tool opens directly after sign-up—you can start with ATS Check, Aptitude Prep, Skill Engine, AI Interview Studio, Voice Practice, or Sphere AI Mentor in any order.",
  },
];

const STAGE_ARTIFACTS = [
  {
    stage: "Stage 01 · Baseline Assessment",
    input: "PDF / DOCX / TXT resume + target role selection",
    engine: "Parser extraction + Quantitative & Logical aptitude suite",
    output: "ATS match score, missing keyword list, initial skill baseline",
    icon: FileCheck2,
  },
  {
    stage: "Stage 02 · Targeted AI Drills",
    input: "Profile skill gaps + browser microphone/camera stream",
    engine: "30-mark & 50-mark Skill Engine exams + AI Video & Speed Drills",
    output: "Per-answer technical rubrics, WPM speech pace & phonetic clarity",
    icon: Video,
  },
  {
    stage: "Stage 03 · Interview-Ready Score",
    input: "Verified PostgreSQL quiz, ATS, voice & aptitude records",
    engine: "50% Skill Score + 50% averaged ATS, Voice & Aptitude formula",
    output: "0–100 CareerScore™ curve & shareable public /u/[username] card",
    icon: Gauge,
  },
] as const;

export default function Page() {
  return (
    <>
      <JsonLd
        data={[
          faqJsonLd(WORKFLOW_FAQS),
          breadcrumbJsonLd([
            { name: "Home", url: "https://careersphereai.codenxte.com" },
            { name: "How It Works", url: "https://careersphereai.codenxte.com/how-it-works" },
          ]),
        ]}
      />

      {/* Screen 1 · 4-Stage Readiness Loop Hero */}
      <HowItWorks />

      {/* Screen 2 · Per-Stage Inputs, Processing & Concrete Artifacts */}
      <section id="stage-breakdown" className={cn(BENTO_SECTION_TINT_CLASS, "scroll-mt-24")}>
        <div className={BENTO_SHELL}>
          <SectionHeading
            align="left"
            badge="Stage Breakdown"
            title="What artifacts does each workflow stage produce?"
            subtitle="Every stage turns raw candidate inputs into stored PostgreSQL metrics that feed your next recommended study action."
          />

          <div className="mt-8 grid auto-rows-fr grid-cols-1 gap-x-4 gap-y-5 lg:grid-cols-3">
            {STAGE_ARTIFACTS.map((row) => {
              const Icon = row.icon;
              return (
                <div key={row.stage} className={cn(BENTO_CARD_CLASS, "p-6")}>
                  <div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                      <Icon className="h-5 w-5" aria-hidden />
                    </div>
                    <h3 className="mt-4 text-base font-extrabold text-[#11183F]">{row.stage}</h3>

                    <dl className="mt-4 space-y-3 border-t border-[#E2E8F0] pt-4 text-xs">
                      <div>
                        <dt className="font-bold uppercase tracking-wider text-[#8B5CF6]">Input</dt>
                        <dd className="mt-0.5 font-medium text-[#64748B]">{row.input}</dd>
                      </div>
                      <div>
                        <dt className="font-bold uppercase tracking-wider text-[#2563EB]">Engine</dt>
                        <dd className="mt-0.5 font-medium text-[#64748B]">{row.engine}</dd>
                      </div>
                      <div>
                        <dt className="font-bold uppercase tracking-wider text-[#1D4ED8]">Output</dt>
                        <dd className="mt-0.5 font-semibold text-[#11183F]">{row.output}</dd>
                      </div>
                    </dl>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Screen 3 · Why the Connected Loop Outperforms Scattered Tools */}
      <section className={cn(BENTO_SECTION_CLASS, "scroll-mt-24")}>
        <div className={BENTO_SHELL}>
          <div className="grid grid-cols-1 items-center gap-x-5 gap-y-6 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F0FF] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#8B5CF6]">
                Connected Architecture
              </span>
              <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[#11183F] sm:text-3xl">
                Why a single connected profile beats isolated prep tools
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#64748B]">
                Instead of repeating your target stack in five different apps, one profile powers
                your resume diagnostics, roadmap drills, and AI interviews.
              </p>
            </div>

            <dl className="grid auto-rows-fr grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-3 lg:col-span-8">
              {[
                {
                  dt: "One profile, not ten spreadsheets",
                  dd: "Your uploaded resume score shapes your skill gap roadmap, and interview follow-ups adapt to those saved projects.",
                },
                {
                  dt: "Measure first, then drill",
                  dd: "Every cycle begins with a diagnostic score—ATS, skills, aptitude, voice—so study time targets proven gaps.",
                },
                {
                  dt: "Shareable readiness proof",
                  dd: "CareerScore™ history cards turn completed exams and interviews into transparent readiness evidence.",
                },
              ].map((item) => (
                <div key={item.dt} className={cn(BENTO_CARD_CLASS, "p-6")}>
                  <div>
                    <dt className="flex items-center gap-2 text-sm font-extrabold text-[#11183F]">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2563EB]" aria-hidden />
                      {item.dt}
                    </dt>
                    <dd className="mt-2.5 text-sm font-medium leading-relaxed text-[#64748B]">
                      {item.dd}
                    </dd>
                  </div>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* Screen 4 · Workflow FAQs & Launch CTA */}
      <section className={cn(BENTO_SECTION_TINT_CLASS, "scroll-mt-24")}>
        <div className={BENTO_SHELL}>
          <h2 className="text-2xl font-extrabold tracking-tight text-[#11183F] sm:text-3xl">
            Workflow Questions Answered
          </h2>
          <div className="mt-6 grid auto-rows-fr grid-cols-1 gap-x-4 gap-y-5 lg:grid-cols-2">
            {WORKFLOW_FAQS.map((item) => (
              <div key={item.q} className={cn(BENTO_CARD_CLASS, "p-6")}>
                <div>
                  <p className="text-sm font-extrabold text-[#11183F]">{item.q}</p>
                  <p className="mt-2 text-sm font-medium leading-relaxed text-[#64748B]">{item.a}</p>
                </div>
              </div>
            ))}
          </div>

          <div className={cn(BENTO_GRADIENT_CARD_CLASS, "mt-10 p-7 sm:p-10")}>
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div>
                <h2 className="text-2xl font-extrabold text-[#11183F] sm:text-3xl">
                  Start Stage 01 with your free workspace account
                </h2>
                <p className="mt-2 text-sm font-medium text-[#64748B] sm:text-base">
                  Upload a resume, select a Career Path, and calculate your initial CareerScore™ in minutes.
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
                  href="/career-paths"
                  className="inline-flex items-center rounded-full border border-slate-200 bg-[#FFFFFF] px-6 py-3.5 text-sm font-bold text-slate-800 shadow-xs hover:border-[#C7D9FF] hover:text-[#2563EB]"
                >
                  Browse Career Paths
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

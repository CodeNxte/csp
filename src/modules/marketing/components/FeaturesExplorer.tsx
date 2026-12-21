"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  FileSearch,
  Gauge,
  Mic,
  Route,
  Video,
} from "lucide-react";
import { cn } from "@/lib/cn";
import {
  BENTO_GRADIENT_CARD_CLASS,
  BENTO_GRADIENT_CTA,
} from "@/modules/marketing/data/site";

type ModuleKey = "score" | "skills" | "ats" | "interview" | "voice" | "mentor";

interface ModuleSpec {
  key: ModuleKey;
  title: string;
  badge: string;
  icon: React.ComponentType<{ className?: string }>;
  href: string;
  headline: string;
  summary: string;
  workflow: string[];
  outputs: Array<{ label: string; value: string }>;
}

const MODULES: ModuleSpec[] = [
  {
    key: "score",
    title: "Career Score Engine",
    badge: "0–100 Index",
    icon: Gauge,
    href: "/features/career-score",
    headline: "Unified Career Readiness Index Backed by Live Activity",
    summary:
      "CareerScore™ removes preparation guesswork by calculating a transparent 0–100 score directly from saved PostgreSQL evaluations: 50% weighted toward Skill Engine mastery and 50% averaged across Resume ATS, Communication, and Aptitude.",
    workflow: [
      "Skill Score contributes 50% of your total readiness index.",
      "Resume ATS, Communication Voice, and Aptitude pillars split the remaining 50%.",
      "Re-running scans, retaking drills, or clearing Final Exams updates your score immediately.",
    ],
    outputs: [
      { label: "Formula Weights", value: "50% Skills + 50% Pillars" },
      { label: "Data Source", value: "Live PostgreSQL Records" },
      { label: "Shareability", value: "Public /u/[username] Card" },
    ],
  },
  {
    key: "skills",
    title: "Skill Engine & Roadmaps",
    badge: "50-Mark Exams",
    icon: Route,
    href: "/features/skill-gap-analysis",
    headline: "Stage-Based Roadmaps with 30-Mark Quizzes & 50-Mark Finals",
    summary:
      "Compare your current skill proficiency against the 74-role CareerSphere Role Catalog. Priority gaps unlock sequential learning stages and verified exams that feed directly back into your profile.",
    workflow: [
      "Select a target role during onboarding or inside Settings.",
      "Take timed 30-mark diagnostic quizzes to establish per-topic proficiency.",
      "Pass 50-mark Final Exams to unlock higher stages and lift CareerScore™.",
    ],
    outputs: [
      { label: "Catalog Depth", value: "74 Curated Tech Roles" },
      { label: "Assessment Tiers", value: "30-Mark & 50-Mark Finals" },
      { label: "Profile Sync", value: "Dual-Synced to Roadmap" },
    ],
  },
  {
    key: "ats",
    title: "ATS Resume Scanner",
    badge: "PDF / DOCX / TXT",
    icon: FileSearch,
    href: "/features/resume-builder",
    headline: "Dual-Mode ATS Parser Verification & Bullet Diagnostics",
    summary:
      "Upload resumes up to 10 MB in PDF, DOCX, or TXT format to inspect exact extracted parser text and score keyword alignment against General ATS standards or specific job descriptions.",
    workflow: [
      "Extract and inspect raw text output before submitting to automated portals.",
      "Run General ATS Mode for structure/KPI density or Role-Based JD Mode.",
      "Refine weak bullets in AI Content Studio to resolve missing target keywords.",
    ],
    outputs: [
      { label: "Supported Formats", value: "PDF, DOCX, TXT (<= 10 MB)" },
      { label: "Scan Modes", value: "General & Role-Based JD" },
      { label: "Free Tier Quota", value: "3 Scans Included" },
    ],
  },
  {
    key: "interview",
    title: "AI Video & Resume Interviews",
    badge: "Timed Mock Loops",
    icon: Video,
    href: "/features/mock-interview",
    headline: "Role-Based & Resume-Grounded Mock Interviews with Telemetry",
    summary:
      "Simulate structured technical and behavioral interviews with adaptive AI follow-ups anchored to your uploaded resume projects, timed responses, live transcription, and per-answer evaluation rubrics.",
    workflow: [
      "Choose Role-Based Mock Interview or Resume-Grounded Video Room.",
      "Respond aloud via browser mic/camera while answers transcribe in real time.",
      "Inspect per-turn rubric feedback and speaking clarity telemetry inside Reports.",
    ],
    outputs: [
      { label: "Interview Modes", value: "Role-Based & CV-Grounded" },
      { label: "Evaluation Output", value: "Per-Answer Rubric & Transcript" },
      { label: "Free Tier Quota", value: "3 Interviews / Month" },
    ],
  },
  {
    key: "voice",
    title: "Vocabulary & Speed Drill",
    badge: "Pronunciation AI",
    icon: Mic,
    href: "/features/voice-practice",
    headline: "Phonetic Clarity, Pacing Drills & Gemini Live Conversation",
    summary:
      "Train spoken delivery under timed constraints using leveled Vocabulary roadmaps, Gemini TTS audio models, Speech Speed Drills, and phonetic scoring built for real interview pacing.",
    workflow: [
      "Listen to reference pronunciation via Gemini TTS audio.",
      "Record responses in Speed Drills to measure pacing (WPM) and articulation.",
      "Practice open conversational turns in Gemini Live speaking sessions.",
    ],
    outputs: [
      { label: "Practice Suites", value: "Speaking, Vocab & Speed Drill" },
      { label: "Audio Engine", value: "Gemini Live + TTS Reference" },
      { label: "Session Length", value: "2–5 Minute Timed Drills" },
    ],
  },
  {
    key: "mentor",
    title: "AI Mentor (Sphere)",
    badge: "Human Escalation",
    icon: Bot,
    href: "/features/career-mentor",
    headline: "Profile-Grounded Tactical Guidance & Session Debriefs",
    summary:
      "Consult Sphere, your AI Career Mentor, for weekly study sprints, interview recovery plans, and ATS fixes anchored directly to your saved telemetry—with one-click human escalation when needed.",
    workflow: [
      "Ask tactical questions grounded in your target role and recent scores.",
      "Receive ordered study priorities rather than generic prep checklists.",
      "Escalate unresolved questions to CodeNxte human support inside chat.",
    ],
    outputs: [
      { label: "Mentor Context", value: "ATS + Skill + Interview History" },
      { label: "Persistence", value: "Saved Session History" },
      { label: "Escalation", value: "Direct to support@careersphere.ai" },
    ],
  },
];

export default function FeaturesExplorer() {
  const [selected, setSelected] = useState<ModuleKey>("score");
  const current = MODULES.find((m) => m.key === selected) ?? MODULES[0];
  const Icon = current.icon;

  return (
    <div className={cn(BENTO_GRADIENT_CARD_CLASS, "overflow-hidden")}>
      {/* Interactive Module Selector Tabs */}
      <div
        role="tablist"
        aria-label="Core CareerSphereAI modules"
        className="flex flex-wrap items-center justify-center gap-2 border-b border-[#E2E8F0] bg-[#FAFBFF] p-3"
      >
        {MODULES.map((mod) => {
          const TabIcon = mod.icon;
          const active = mod.key === selected;
          return (
            <button
              key={mod.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelected(mod.key)}
              className={cn(
                "flex items-center justify-center gap-2 rounded-[10px] px-3.5 py-2.5 text-xs font-bold transition-all cursor-pointer whitespace-nowrap",
                active
                  ? "bg-[linear-gradient(105deg,#2563EB_0%,#6D28D9_55%,#D946EF_100%)] text-white shadow-card"
                  : "text-[#64748B] hover:bg-white hover:text-[#11183F]",
              )}
            >
              <TabIcon className="h-3.5 w-3.5 shrink-0" aria-hidden />
              <span>{mod.title}</span>
            </button>
          );
        })}
      </div>

      {/* Selected Module Technical Breakdown */}
      <div className="bg-white p-6 sm:p-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.key}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="grid grid-cols-1 gap-x-5 gap-y-6 lg:grid-cols-12 items-stretch"
          >
            <div className="lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-[12px] border border-[#C7D9FF] bg-[#EFF6FF] text-[#2563EB]">
                  <Icon className="h-5 w-5" aria-hidden />
                </div>
                <span className="rounded-full border border-[#DDD0FF] bg-[#F5F0FF] px-3 py-1 text-xs font-bold text-[#6D28D9]">
                  {current.badge}
                </span>
              </div>

              <h3 className="mt-4 text-2xl font-extrabold text-[#11183F]">{current.headline}</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#64748B] sm:text-base">
                {current.summary}
              </p>

              <ol className="mt-5 space-y-2.5 text-sm text-[#1E293B]">
                {current.workflow.map((step, idx) => (
                  <li key={step} className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] text-[11px] font-extrabold text-[#2563EB]">
                      {idx + 1}
                    </span>
                    <span className="text-[#64748B]">{step}</span>
                  </li>
                ))}
              </ol>

              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href={current.href}
                  className={cn(
                    "inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold",
                    BENTO_GRADIENT_CTA,
                  )}
                >
                  Open {current.title} Spec
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 rounded-[10px] border border-[#C7D9FF] bg-white px-5 py-2.5 text-xs font-bold text-[#11183F] hover:border-[#2563EB] hover:text-[#2563EB]"
                >
                  Start Free Account
                </Link>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-3 rounded-[16px] border border-[#E2E8F0] bg-[#FAFBFF] p-5 lg:col-span-5">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#2563EB]">
                  Technical Specifications
                </p>
                <div className="mt-4 space-y-3">
                  {current.outputs.map((item) => (
                    <div
                      key={item.label}
                      className="flex items-center justify-between gap-3 rounded-[12px] border border-[#E2E8F0] bg-white px-4 py-3 text-xs"
                    >
                      <span className="font-semibold text-[#64748B]">{item.label}</span>
                      <span className="font-extrabold text-[#11183F]">{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-[12px] border border-[#16A34A]/25 bg-[#16A34A]/10 px-3.5 py-2.5 text-xs font-bold text-[#16A34A]">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
                Integrated live in CareerSphereAI Workspace
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

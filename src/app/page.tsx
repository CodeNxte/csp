import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Gauge,
  Layers,
  FileSearch,
  FileText,
  Brain,
  Video,
  Mic,
  MessageSquareHeart,
  Compass,
  Trophy,
  Flame,
  Gift,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import SharedNavbar from "@/features/marketing/components/SharedNavbar";
import SharedFooter from "@/features/marketing/components/SharedFooter";
import { CanvasBackdrop } from "@/features/marketing/components/CanvasBackdrop";
import FeaturesExplorer from "@/features/marketing/components/FeaturesExplorer";
import { HowItWorks } from "@/features/marketing/components/HowItWorks";
import CareerPaths from "@/features/marketing/components/CareerPaths";
import SearchableFAQ from "@/features/marketing/components/SearchableFAQ";
import { SectionHeading } from "@/features/marketing/components/SectionHeading";
import { PRODUCT_FAQS } from "@/features/marketing/data/faq";
import { GirlStudentIllustration } from "@/components/ui/GirlStudentIllustration";

const CAPABILITIES = [
  { icon: Gauge, title: "CareerScore™ Engine", desc: "Real 0–100 diagnostic built on 4 weighted pillars." },
  { icon: Layers, title: "Skill Engine", desc: "30-mark role skill tests and 50-mark Final Exams." },
  { icon: Brain, title: "Aptitude Lab", desc: "Quantitative, Logical, and Verbal sprints with solutions." },
  { icon: FileSearch, title: "Dual-Mode ATS", desc: "General + JD keyword gap diagnostics up to 10 MB." },
  { icon: FileText, title: "Resume Workbench", desc: "Live A4 editor with template versioning & PDF/DOCX." },
  { icon: Video, title: "Interview Studio", desc: "Role mock + resume-grounded adaptive live rooms." },
  { icon: Mic, title: "Voice Practice", desc: "Speaking mocks, 10-level vocabulary & speed drills." },
  { icon: MessageSquareHeart, title: "Sphere AI Mentor", desc: "Guidance grounded in your live profile telemetry." },
  { icon: Compass, title: "70+ Role Explorer", desc: "Live skill-fit percentages across IT job tracks." },
  { icon: Flame, title: "Daily Challenges", desc: "30-day technical puzzle sprints with streak tracking." },
  { icon: Trophy, title: "Cohort Leaderboard", desc: "Compare XP, consistency, and badges fairly." },
  { icon: Gift, title: "Refer & Earn", desc: "Invite peers for dual XP bonuses and Pro milestones." },
];

export default function HomePage() {
  return (
    <div className="relative isolate min-h-screen bg-[#F5F6FF] text-[#111B55]">
      <CanvasBackdrop />
      <SharedNavbar />

      <main className="space-y-16 sm:space-y-24 pb-16">
        {/* 1. Hero Section */}
        <section className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-6">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#F0EBFF] border border-[#7138E8]/20 px-4 py-1.5 text-xs font-bold text-[#7138E8]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>AI-Powered Career Preparation & Readiness Workspace</span>
              </span>
              <h1 className="text-3xl sm:text-5xl lg:text-[52px] font-extrabold tracking-tight text-[#111B55] leading-[1.1]">
                Turn preparation into measurable{" "}
                <span className="text-brand-gradient">Career Readiness.</span>
              </h1>
              <p className="text-base sm:text-lg text-[#68739B] max-w-2xl leading-relaxed">
                Unify Skill Engine roadmaps, Dual-Mode ATS resume scoring, timed Aptitude drills, and AI Mock Interviews inside one clean workspace driven by your live CareerScore™.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 rounded-full bg-brand-gradient px-7 py-3.5 text-sm font-bold text-white shadow-soft hover:brightness-105 transition-all whitespace-nowrap shrink-0"
                >
                  <span>Enter Interactive Workspace</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/features"
                  className="inline-flex items-center gap-2 rounded-full border border-[#E1E5F5] bg-white px-6 py-3.5 text-sm font-semibold text-[#111B55] hover:border-[#3185F6]/50 transition-colors whitespace-nowrap shrink-0"
                >
                  Explore Modules
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-2 text-xs font-semibold text-[#68739B]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#16B981]" />
                  Transparent 4-pillar scoring
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[#3185F6]" />
                  PII-redacted AI interview evaluation
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#7138E8]" />
                  PDF, DOCX & A4 Resume Workbench
                </span>
              </div>
            </div>

            {/* Live Hero Preview Card */}
            <div className="lg:col-span-5">
              <div className="rounded-[24px] border border-[#E1E5F5] bg-white p-6 shadow-soft-lg space-y-5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#68739B]">
                      Sample Workspace Snapshot
                    </p>
                    <p className="text-base font-extrabold text-[#111B55]">Full Stack Developer Track</p>
                  </div>
                  <span className="rounded-full bg-[#16B981]/12 text-[#0F8C61] border border-[#16B981]/25 px-3 py-1 text-xs font-bold">
                    78% Ready
                  </span>
                </div>

                <GirlStudentIllustration
                  variant="hero"
                  alt="Candidate preparing with CareerSphereAI dashboard"
                />

                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: "Skill Score", val: "82%", color: "text-[#3185F6]", bg: "bg-[#EAF3FF]" },
                    { label: "Resume ATS", val: "84%", color: "text-[#7138E8]", bg: "bg-[#F0EBFF]" },
                    { label: "Communication", val: "74%", color: "text-[#B832C9]", bg: "bg-[#FBEAFF]" },
                    { label: "Aptitude", val: "72%", color: "text-[#0F8C61]", bg: "bg-[#16B981]/12" },
                  ].map((m) => (
                    <div key={m.label} className={`rounded-2xl p-3.5 ${m.bg}`}>
                      <p className="text-[11px] font-semibold text-[#68739B]">{m.label}</p>
                      <p className={`text-xl font-extrabold tabular-nums mt-0.5 ${m.color}`}>{m.val}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Interactive Capability Explorer */}
        <section className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 space-y-10">
          <SectionHeading
            badge="Platform Capabilities"
            title="Every career preparation workflow connected under one roof"
            subtitle="Explore how CareerScore, Skill Engine, ATS Optimization, Interview Studio, Voice Practice, and Sphere AI Mentor work together."
          />
          <FeaturesExplorer />
        </section>

        {/* 3. Full Module Grid */}
        <section className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 space-y-10">
          <SectionHeading
            badge="Workspace Suite"
            title="12 integrated modules built for measurable candidate outcomes"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {CAPABILITIES.map((c) => {
              const Icon = c.icon;
              return (
                <div
                  key={c.title}
                  className="rounded-[18px] border border-[#E1E5F5] bg-white p-5 shadow-card hover:-translate-y-0.5 hover:border-[#3185F6]/45 transition-all"
                >
                  <div className="h-10 w-10 rounded-xl bg-[#EAF3FF] text-[#3185F6] flex items-center justify-center mb-3">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-sm font-extrabold text-[#111B55]">{c.title}</h3>
                  <p className="text-xs text-[#68739B] mt-1 leading-relaxed">{c.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 4. 3-Stage How It Works */}
        <section className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 space-y-10">
          <SectionHeading
            badge="Preparation Loop"
            title="From first baseline scan to confident final interviews"
          />
          <HowItWorks />
        </section>

        {/* 5. Role Tracks */}
        <section className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 space-y-10">
          <SectionHeading
            badge="Career Tracks"
            title="Role-specific roadmaps across engineering, data, cloud, and AI"
          />
          <CareerPaths />
        </section>

        {/* 6. FAQ */}
        <section className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 space-y-10">
          <SectionHeading
            badge="Questions"
            title="Clear answers on scoring, formats, and privacy"
          />
          <SearchableFAQ items={PRODUCT_FAQS} />
        </section>

        {/* 7. Bottom CTA */}
        <section className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8">
          <div className="rounded-[24px] bg-brand-gradient p-8 sm:p-12 text-white shadow-soft-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <h2 className="text-2xl sm:text-3xl font-extrabold">
                Ready to measure your real CareerScore?
              </h2>
              <p className="text-sm sm:text-base text-white/90">
                Launch the workspace now — explore the preloaded candidate dashboard or create your own account in seconds.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                href="/register"
                className="rounded-full bg-white text-[#111B55] px-6 py-3 text-sm font-bold hover:bg-white/95"
              >
                Create Free Account
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-full border border-white/35 bg-white/15 px-6 py-3 text-sm font-bold text-white hover:bg-white/25"
              >
                <span>Open Dashboard</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SharedFooter />
    </div>
  );
}

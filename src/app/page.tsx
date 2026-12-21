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
import SharedNavbar from "@/modules/marketing/components/SharedNavbar";
import SharedFooter from "@/modules/marketing/components/SharedFooter";
import { CanvasBackdrop } from "@/modules/marketing/components/CanvasBackdrop";
import FeaturesExplorer from "@/modules/marketing/components/FeaturesExplorer";
import { HowItWorks } from "@/modules/marketing/components/HowItWorks";
import CareerPaths from "@/modules/marketing/components/CareerPaths";
import SearchableFAQ from "@/modules/marketing/components/SearchableFAQ";
import { SectionHeading } from "@/modules/marketing/components/SectionHeading";
import { PRODUCT_FAQS } from "@/modules/marketing/data/faq";
import { GirlStudentIllustration } from "@/components/ui/GirlStudentIllustration";
import { IconContainer, type IconTone } from "@/components/ui/IconContainer";
import { CircularProgress } from "@/components/ui/Progress";
import { FadeInUp, ScrollReveal } from "@/components/ui/MotionPrimitives";

const CAPABILITIES: Array<{
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  desc: string;
  tone: IconTone;
  href: string;
}> = [
  { icon: Gauge, title: "CareerScore™ Engine", desc: "Real 0–100 diagnostic built on 4 weighted pillars.", tone: "blue", href: "/career-score" },
  { icon: Layers, title: "Skill Engine", desc: "30-mark role skill tests and 50-mark Final Exams.", tone: "purple", href: "/skills" },
  { icon: Brain, title: "Aptitude Lab", desc: "Quantitative, Logical, and Verbal sprints with solutions.", tone: "pink", href: "/aptitude" },
  { icon: FileSearch, title: "Dual-Mode ATS", desc: "General + JD keyword gap diagnostics up to 10 MB.", tone: "success", href: "/ats-check" },
  { icon: FileText, title: "Resume Workbench", desc: "Live A4 editor with template versioning & PDF/DOCX.", tone: "blue", href: "/resume" },
  { icon: Video, title: "Interview Studio", desc: "Role mock + resume-grounded adaptive live rooms.", tone: "purple", href: "/studio" },
  { icon: Mic, title: "Voice Practice", desc: "Speaking mocks, 10-level vocabulary & speed drills.", tone: "pink", href: "/voice" },
  { icon: MessageSquareHeart, title: "AI Mentor", desc: "Guidance grounded in your live profile telemetry.", tone: "gradient", href: "/mentor" },
  { icon: Compass, title: "70+ Role Explorer", desc: "Live skill-fit percentages across IT job tracks.", tone: "blue", href: "/explorers" },
  { icon: Flame, title: "Daily Challenges", desc: "30-day technical puzzle sprints with streak tracking.", tone: "warning", href: "/daily-challenge" },
  { icon: Trophy, title: "Cohort Leaderboard", desc: "Compare XP, consistency, and badges fairly.", tone: "gold", href: "/leaderboard" },
  { icon: Gift, title: "Refer & Earn", desc: "Invite peers for dual XP bonuses and Pro milestones.", tone: "purple", href: "/refer" },
];

export default function HomePage() {
  return (
    <div className="relative isolate min-h-screen text-[#111B55]">
      <CanvasBackdrop />
      <SharedNavbar />

      <main className="pt-16 space-y-16 sm:space-y-24 pb-20">
        {/* 1. Hero Section */}
        <section className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-x-6 gap-y-8 items-center">
            <FadeInUp className="lg:col-span-7 space-y-6">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/90 border border-[#7138E8]/20 shadow-xs px-4 py-1.5 text-xs font-bold text-[#7138E8]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>AI-Powered Career Preparation &amp; Readiness Workspace</span>
              </span>
              <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-extrabold tracking-tight text-[#111B55] leading-[1.06]">
                Learn, practice &amp; build measurable{" "}
                <span className="text-brand-gradient">Career Readiness.</span>
              </h1>
              <p className="text-base sm:text-lg text-[#475280] max-w-2xl leading-relaxed">
                Unify Skill Engine roadmaps, Dual-Mode ATS resume scoring, timed Aptitude drills, and AI Mock Interviews inside one clean workspace driven by your live CareerScore™.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 rounded-full bg-brand-gradient px-7 py-3.5 text-sm font-bold text-white shadow-cta hover:brightness-105 hover:-translate-y-0.5 transition-all whitespace-nowrap shrink-0"
                >
                  <span>Create Free Account</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-full border border-white bg-white/90 px-6 py-3.5 text-sm font-bold text-[#111B55] shadow-card hover:border-[#3185F6]/50 transition-all whitespace-nowrap shrink-0"
                >
                  Try Demo Workspace
                </Link>
                <Link
                  href="/features"
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-bold text-[#475280] hover:text-[#3185F6] transition-colors whitespace-nowrap"
                >
                  <span>Explore Modules</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-2 text-xs font-semibold text-[#475280]">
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
                  PDF, DOCX &amp; A4 Resume Workbench
                </span>
              </div>
            </FadeInUp>

            {/* Live Hero Preview Card */}
            <FadeInUp delay={0.1} className="lg:col-span-5">
              <div className="rounded-[26px] border border-white/90 bg-white/90 backdrop-blur-md p-6 shadow-soft-lg space-y-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <GirlStudentIllustration
                      variant="avatar"
                      alt="CareerSphereAI candidate preview"
                      className="h-11 w-11 rounded-2xl border border-[#E1E5F5]"
                    />
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#68739B]">
                        Sample Workspace Preview
                      </p>
                      <p className="text-sm sm:text-base font-extrabold text-[#111B55] truncate">
                        Full Stack Developer Track
                      </p>
                    </div>
                  </div>
                  <CircularProgress value={78} size={62} strokeWidth={6} label="78" compact variant="gradient" />
                </div>

                <div className="relative rounded-2xl overflow-hidden border border-[#E1E5F5] bg-gradient-to-br from-[#EAF3FF] to-[#F0EBFF]">
                  <img
                    src="/illustrations/hero-student.jpg"
                    alt="Student preparing with CareerSphereAI"
                    className="w-full h-44 object-cover object-right"
                  />
                  <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(245,246,255,0.95)_0%,rgba(245,246,255,0.82)_42%,rgba(245,246,255,0.18)_68%,rgba(245,246,255,0)_85%)] p-4 flex flex-col justify-center">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#7138E8] max-w-[60%]">
                      Diagnostic Index
                    </span>
                    <p className="text-sm font-extrabold text-[#111B55] mt-1 leading-snug max-w-[58%]">
                      Live score tracking across every module
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: "Skill Mastery", val: 82, variant: "blue" as const, bg: "bg-[#EAF3FF]/85" },
                    { label: "Resume ATS", val: 84, variant: "purple" as const, bg: "bg-[#F0EBFF]/85" },
                    { label: "Voice Clarity", val: 74, variant: "pink" as const, bg: "bg-[#FBEAFF]/85" },
                    { label: "Aptitude Speed", val: 72, variant: "indigo" as const, bg: "bg-[#E6FAF3]/85" },
                  ].map((m) => (
                    <div
                      key={m.label}
                      className={`rounded-2xl border border-white/80 p-3 flex items-center justify-between gap-2 ${m.bg}`}
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-[#475280] truncate">{m.label}</p>
                        <p className="text-base font-extrabold text-[#111B55] tabular-nums">{m.val}%</p>
                      </div>
                      <CircularProgress value={m.val} size={42} strokeWidth={4.5} label="" variant={m.variant} compact />
                    </div>
                  ))}
                </div>
              </div>
            </FadeInUp>
          </div>
        </section>

        {/* 2. Visual Spotlight Pair: ATS & Interview Studio */}
        <ScrollReveal>
          <section className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-x-4 gap-y-5 items-stretch">
            <div className="relative overflow-hidden rounded-[24px] border border-white bg-gradient-to-r from-[#EAF3FF] to-[#F5EEFF] shadow-card p-6 sm:p-8 min-h-[210px] flex flex-col justify-between">
              <img
                src="/illustrations/ats-scanner-banner.jpg"
                alt="Dual-Mode Resume ATS Scanner"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-90"
              />
              <div className="pointer-events-none absolute inset-0 bg-[#F5F6FF]/90 sm:bg-transparent sm:bg-[linear-gradient(90deg,rgba(245,246,255,0.95)_0%,rgba(245,246,255,0.82)_46%,rgba(245,246,255,0.15)_72%,rgba(245,246,255,0)_88%)]" />
              <div className="relative z-10 max-w-sm space-y-2">
                <span className="inline-flex rounded-full bg-white/90 px-3 py-1 text-[11px] font-bold text-[#3185F6]">
                  Dual-Mode ATS Diagnostics
                </span>
                <h3 className="text-xl font-extrabold text-[#111B55]">
                  Score resumes &amp; close JD keyword gaps fast
                </h3>
                <p className="text-xs sm:text-sm text-[#475280]">
                  Upload PDF or DOCX files up to 10 MB with OCR support and instant bullet rewriting.
                </p>
              </div>
              <Link
                href="/ats-check"
                className="relative z-10 mt-4 inline-flex w-fit items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#3185F6] shadow-xs hover:bg-[#EAF3FF]"
              >
                <span>Open ATS Analyzer</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="relative overflow-hidden rounded-[24px] border border-white bg-gradient-to-r from-[#F0EBFF] to-[#FBEAFF] shadow-card p-6 sm:p-8 min-h-[210px] flex flex-col justify-between">
              <img
                src="/illustrations/interview-studio-banner.jpg"
                alt="AI Interview Studio and Voice Practice"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-90"
              />
              <div className="pointer-events-none absolute inset-0 bg-[#F5F6FF]/90 sm:bg-transparent sm:bg-[linear-gradient(90deg,rgba(245,246,255,0.95)_0%,rgba(240,235,255,0.82)_46%,rgba(240,235,255,0.15)_72%,rgba(240,235,255,0)_88%)]" />
              <div className="relative z-10 max-w-sm space-y-2">
                <span className="inline-flex rounded-full bg-white/90 px-3 py-1 text-[11px] font-bold text-[#7138E8]">
                  Interview &amp; Voice Studio
                </span>
                <h3 className="text-xl font-extrabold text-[#111B55]">
                  Rehearse adaptive AI mocks with live voice feedback
                </h3>
                <p className="text-xs sm:text-sm text-[#475280]">
                  Practice role-specific panels, speaking drills, and 8 selectable AI interviewer voices.
                </p>
              </div>
              <Link
                href="/studio"
                className="relative z-10 mt-4 inline-flex w-fit items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#7138E8] shadow-xs hover:bg-[#F0EBFF]"
              >
                <span>Enter Interview Studio</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </section>
        </ScrollReveal>

        {/* 3. Interactive Capability Explorer */}
        <ScrollReveal>
          <section className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 space-y-10">
            <SectionHeading
              badge="Platform Capabilities"
              title="Every career preparation workflow connected under one roof"
              subtitle="Explore how CareerScore, Skill Engine, ATS Optimization, Interview Studio, Voice Practice, and AI Mentor work together."
            />
            <FeaturesExplorer />
          </section>
        </ScrollReveal>

        {/* 4. Full Module Grid */}
        <ScrollReveal>
          <section className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 space-y-10">
            <SectionHeading
              badge="Workspace Suite"
              title="12 integrated modules built for measurable candidate outcomes"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-3.5 gap-y-4 items-stretch">
              {CAPABILITIES.map((c) => {
                const Icon = c.icon;
                return (
                  <Link
                    key={c.title}
                    href={c.href}
                    className="group rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-xs p-5 shadow-card hover:-translate-y-1 hover:border-[#3185F6]/45 hover:shadow-card-hover transition-all"
                  >
                    <IconContainer tone={c.tone} size="md" className="mb-3.5 group-hover:scale-105">
                      <Icon className="h-5 w-5" />
                    </IconContainer>
                    <h3 className="text-sm font-extrabold text-[#111B55]">{c.title}</h3>
                    <p className="text-xs text-[#68739B] mt-1 leading-relaxed">{c.desc}</p>
                  </Link>
                );
              })}
            </div>
          </section>
        </ScrollReveal>

        {/* 5. 3-Stage How It Works */}
        <ScrollReveal>
          <section className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 space-y-10">
            <SectionHeading
              badge="Preparation Loop"
              title="From first baseline scan to confident final interviews"
            />
            <HowItWorks />
          </section>
        </ScrollReveal>

        {/* 6. Role Tracks */}
        <ScrollReveal>
          <section className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 space-y-10">
            <SectionHeading
              badge="Career Tracks"
              title="Role-specific roadmaps across engineering, data, cloud, and AI"
            />
            <CareerPaths />
          </section>
        </ScrollReveal>

        {/* 7. FAQ */}
        <ScrollReveal>
          <section className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 space-y-10">
            <SectionHeading
              badge="Questions"
              title="Clear answers on scoring, formats, and privacy"
            />
            <SearchableFAQ items={PRODUCT_FAQS} />
          </section>
        </ScrollReveal>

        {/* 8. Bottom CTA */}
        <ScrollReveal>
          <section className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8">
            <div className="relative overflow-hidden rounded-[26px] bg-brand-gradient p-8 sm:p-12 text-white shadow-soft-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <img
                src="/illustrations/upgrade-rocket.jpg"
                alt=""
                className="pointer-events-none absolute right-0 top-0 h-full w-1/2 object-cover opacity-25 mix-blend-screen"
              />
              <div className="relative z-10 space-y-2 max-w-2xl">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
                  Ready to measure your real CareerScore?
                </h2>
                <p className="text-sm sm:text-base text-white/90">
                  Launch the workspace now — explore the preloaded candidate dashboard or create your own account in seconds.
                </p>
              </div>
              <div className="relative z-10 flex flex-wrap gap-3 shrink-0">
                <Link
                  href="/register"
                  className="rounded-full bg-white text-[#111B55] px-6 py-3 text-sm font-bold shadow-sm hover:bg-white/95 transition-colors"
                >
                  Create Free Account
                </Link>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 rounded-full border border-white/40 bg-white/15 backdrop-blur-xs px-6 py-3 text-sm font-bold text-white hover:bg-white/25 transition-colors"
                >
                  <span>Open Dashboard</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </section>
        </ScrollReveal>
      </main>

      <SharedFooter />
    </div>
  );
}

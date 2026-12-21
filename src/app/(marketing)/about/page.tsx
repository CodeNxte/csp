import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Brain,
  Building2,
  CheckCircle2,
  Gauge,
  GraduationCap,
  Briefcase,
  Compass,
  Clock,
  Globe,
  Lock,
  Mail,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { SectionHeading } from "@/modules/marketing/components/SectionHeading";
import {
  breadcrumbJsonLd,
  JsonLd,
  operatorOrganizationJsonLd,
} from "@/modules/marketing/components/JsonLd";
import {
  BENTO_CARD_CLASS,
  BENTO_GRID_CLASS,
  BENTO_GRADIENT_CARD_CLASS,
  BENTO_GRADIENT_CTA,
  BENTO_SECTION_CLASS,
  BENTO_SECTION_TINT_CLASS,
  BENTO_SHELL,
  PRODUCT_FACTS,
} from "@/modules/marketing/data/site";
import { cn } from "@/lib/cn";

export const metadata: Metadata = {
  title: "About — The Team Behind CareerSphere AI & CodeNxte Web & Software Solutions",
  description:
    "Why CodeNxte Web & Software Solutions built CareerSphere AI: measurable CareerScore™ telemetry, objective AI scoring rubrics, low-latency evaluation, and zero-fluff career prep for students, job seekers, switchers, and working professionals.",
  keywords: [
    "About CareerSphere AI",
    "CodeNxte Web & Software Solutions",
    "AI career platform India",
    "CareerScore readiness platform",
    "Sphere AI Mentor",
    "Tamil Nadu software company",
  ],
  alternates: { canonical: "/about" },
  openGraph: {
    title: "About CareerSphere AI — Built by CodeNxte Web & Software Solutions",
    description:
      "Our mission, engineering philosophy, the four candidate tracks we build for, and verified company facts.",
    url: "/about",
    type: "website",
    images: ["/Logo.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "About CareerSphere AI — CodeNxte Web & Software Solutions",
    description:
      "Authentic mission, engineering standards, and platform facts behind CareerSphere AI.",
    images: ["/Logo.png"],
  },
};

/* ── Screen 2: engineering principles ───────────────────────────────────── */

const PRINCIPLES = [
  {
    icon: Brain,
    title: "Objective scoring rubrics",
    desc: "Interview answers, speaking drills, and resumes are scored against defined rubrics — technical depth, clarity, structure, keyword fit — so feedback is reproducible instead of vibes.",
  },
  {
    icon: Clock,
    title: "Low-latency AI evaluation",
    desc: "Multi-provider AI routing with timeouts and fallbacks keeps scan results, exam feedback, and interview transcripts flowing without the platform stalling on a single vendor.",
  },
  {
    icon: Smartphone,
    title: "Mobile-first ergonomics",
    desc: "Every module — from speed drills to the ATS preview modal — is designed to work on a phone browser first, then scaled up for the desktop workspace.",
  },
  {
    icon: Gauge,
    title: "Zero-fluff candidate telemetry",
    desc: "No vanity dashboards. Every number you see traces back to a stored assessment: an exam attempt, a scan report, a scored speaking session, or an evaluated interview answer.",
  },
] as const;

/* ── Screen 3: four audience tracks ─────────────────────────────────────── */

const AUDIENCE_TRACKS = [
  {
    icon: GraduationCap,
    title: "Final-Year Students",
    workflow: [
      "Pick a placement-track role from the catalog during sign-up.",
      "Scan your first resume and fix parser-breaking layout issues early.",
      "Drill Quantitative, Logical, and Verbal aptitude at Basic level.",
      "Clear Stage 1 skill tests before campus placement season starts.",
    ],
  },
  {
    icon: Briefcase,
    title: "Active Job Seekers",
    workflow: [
      "Run Role-Based JD scans for each posting before you apply.",
      "Rehearse 15-minute mock loops targeting the roles you're applying to.",
      "Rewrite weak bullets in AI Content Studio from ATS keyword gaps.",
      "Track your CareerScore™ trend weekly until your pillars converge.",
    ],
  },
  {
    icon: Compass,
    title: "Career Switchers",
    workflow: [
      "Set a new target role and let gap analysis rank what's missing.",
      "Follow the must-have roadmap topics instead of random tutorials.",
      "Practice resume-grounded interviews on your transferable projects.",
      "Prove the new stack with 50-mark Final Exams, not course badges.",
    ],
  },
  {
    icon: Clock,
    title: "Working Professionals",
    workflow: [
      "Keep a standing Skill Engine stage for the promotion you're targeting.",
      "Use short 2–5 minute Speed Drill sessions between meetings.",
      "Re-scan your resume each time your experience section changes.",
      "Escalate role-strategy questions to Sphere or human support as needed.",
    ],
  },
] as const;

/* ── Screen 4: GEO entity facts ─────────────────────────────────────────── */

const ENTITY_FACTS = [
  {
    icon: Building2,
    label: "Operating entity",
    value: `${PRODUCT_FACTS.operatorName} — the software company that designs, engineers, and operates ${PRODUCT_FACTS.productName}.`,
  },
  {
    icon: Globe,
    label: "Official properties",
    value: `Product: ${PRODUCT_FACTS.productHost} · Company: codenxte.com`,
  },
  {
    icon: Globe,
    label: "Registered region",
    value: `${PRODUCT_FACTS.operatorRegion}, ${PRODUCT_FACTS.operatorCountry === "IN" ? "India" : PRODUCT_FACTS.operatorCountry}. Legal jurisdiction per our Terms.`,
  },
  {
    icon: Mail,
    label: "Support contact",
    value: `${PRODUCT_FACTS.supportEmail} — billing, account, deletion, and bug reports.`,
  },
  {
    icon: Brain,
    label: "AI mentor & editorial contact",
    value: PRODUCT_FACTS.mentorEmail,
  },
  {
    icon: Lock,
    label: "Data controller",
    value: `${PRODUCT_FACTS.operatorName}, as disclosed in the Privacy Policy, with Indian statutory retention rules applied to billing records.`,
  },
] as const;

export default function Page() {
  return (
    <>
      <JsonLd
        data={[
          operatorOrganizationJsonLd(),
          breadcrumbJsonLd([
            { name: "Home", url: PRODUCT_FACTS.productUrl },
            { name: "About", url: `${PRODUCT_FACTS.productUrl}/about` },
          ]),
        ]}
      />

      {/* Screen 1 · Brand story & mission */}
      <section className={cn(BENTO_SECTION_CLASS, "scroll-mt-24")}>
        <div className={BENTO_SHELL}>
          <div className="grid grid-cols-1 gap-x-4 gap-y-5 lg:grid-cols-12 items-stretch">
            <div className={cn(BENTO_CARD_CLASS, "p-7 sm:p-10 lg:col-span-7")}>
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F0FF] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#8B5CF6]">
                  Our Story &amp; Mission
                </span>
                <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#11183F] sm:text-5xl">
                  Career readiness should be{" "}
                  <span className="bg-[linear-gradient(105deg,#2563EB_0%,#6D28D9_55%,#D946EF_100%)] bg-clip-text text-transparent">
                    measurable — so we built the instruments.
                  </span>
                </h1>
                <p className="mt-4 text-base font-medium leading-relaxed text-[#64748B] sm:text-lg">
                  While building software at {PRODUCT_FACTS.operatorName}, we kept watching
                  technically capable candidates lose opportunities to things they could not see:
                  a resume that parsed badly, answers that rambled past the point, skill claims
                  nobody had verified. Preparation was everywhere — measurement was missing.
                </p>
                <p className="mt-3 text-base leading-relaxed text-[#64748B] sm:text-lg">
                  {PRODUCT_FACTS.productName} is our answer: one workspace where every preparation
                  activity produces a scored, stored, comparable signal, and one number — the
                  CareerScore™ — that tells you whether you are actually ready yet.
                </p>
              </div>

              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href="/features"
                  className={cn(
                    "inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold",
                    BENTO_GRADIENT_CTA
                  )}
                >
                  Explore Platform Tools <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-[#FFFFFF] px-5 py-3 text-sm font-semibold text-slate-800 shadow-xs hover:border-[#C7D9FF] hover:text-[#2563EB]"
                >
                  Contact Support
                </Link>
              </div>
            </div>

            <div className={cn(BENTO_GRADIENT_CARD_CLASS, "p-7 sm:p-10 lg:col-span-5")}>
              <div>
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#8B5CF6] text-white">
                    <Building2 className="h-6 w-6" aria-hidden />
                  </div>
                  <div className="min-w-0">
                    <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden /> Operator
                    </p>
                    <h2 className="mt-1 text-lg font-extrabold text-[#11183F]">
                      {PRODUCT_FACTS.operatorName}
                    </h2>
                  </div>
                </div>

                <p className="mt-5 text-sm font-medium leading-relaxed text-[#64748B]">
                  {PRODUCT_FACTS.productName} ({PRODUCT_FACTS.productHost}) is built in-house on
                  Next.js App Router, PostgreSQL/Prisma, Gemini Live voice relays, and Razorpay
                  billing — no white-labeled templates, no outsourced scoring.
                </p>
              </div>

              <div className="mt-6 space-y-2 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC]/85 p-4 text-xs font-bold">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <a
                    href={PRODUCT_FACTS.operatorUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#2563EB] hover:underline"
                  >
                    codenxte.com →
                  </a>
                  <a href={`mailto:${PRODUCT_FACTS.supportEmail}`} className="text-[#11183F] hover:text-[#2563EB]">
                    {PRODUCT_FACTS.supportEmail}
                  </a>
                </div>
                <p className="font-medium text-[#64748B]">
                  AI Mentor attribution:{" "}
                  <a
                    href={`mailto:${PRODUCT_FACTS.mentorEmail}`}
                    className="font-bold text-[#8B5CF6] hover:underline"
                  >
                    {PRODUCT_FACTS.mentorEmail}
                  </a>
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Screen 2 · Engineering & AI philosophy */}
      <section className={cn(BENTO_SECTION_TINT_CLASS, "scroll-mt-24")}>
        <div className={BENTO_SHELL}>
          <SectionHeading
            align="left"
            badge="Engineering Philosophy"
            title="What principles guide how CareerSphere AI is built?"
            subtitle="Four non-negotiables that shape every module — from how a resume is parsed to how a speaking session is scored."
          />

          <div className={cn(BENTO_GRID_CLASS, "mt-8 grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-2 lg:grid-cols-4")}>
            {PRINCIPLES.map((p) => (
              <div key={p.title} className={cn(BENTO_CARD_CLASS, "p-6")}>
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                    <p.icon className="h-5 w-5" aria-hidden />
                  </div>
                  <h3 className="mt-4 text-sm font-extrabold text-[#11183F]">{p.title}</h3>
                  <p className="mt-1.5 text-sm font-medium leading-relaxed text-[#64748B]">{p.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Screen 3 · Who we build for */}
      <section className={cn(BENTO_SECTION_CLASS, "scroll-mt-24")}>
        <div className={BENTO_SHELL}>
          <SectionHeading
            align="left"
            badge="Who We Build For"
            title="Which candidate tracks does the workspace support?"
            subtitle="Four concrete workflows — same engine, different starting lines. Every track runs on the Free tier from day one."
          />

          <div className={cn(BENTO_GRID_CLASS, "mt-8 grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-2")}>
            {AUDIENCE_TRACKS.map((track) => (
              <article key={track.title} className={cn(BENTO_CARD_CLASS, "p-6 sm:p-7")}>
                <div>
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] to-[#8B5CF6] text-white">
                      <track.icon className="h-5 w-5" aria-hidden />
                    </div>
                    <h3 className="text-lg font-extrabold text-[#11183F]">{track.title}</h3>
                  </div>
                  <ol className="mt-4 space-y-2.5">
                    {track.workflow.map((step, i) => (
                      <li key={step} className="flex items-start gap-2.5 text-sm text-[#64748B]">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] text-[10px] font-extrabold text-[#1D4ED8]">
                          {i + 1}
                        </span>
                        <span className="font-medium leading-relaxed">{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
                <Link
                  href="/register"
                  className="mt-5 inline-flex items-center gap-1.5 border-t border-[#E2E8F0] pt-3.5 text-xs font-bold text-[#2563EB] hover:underline"
                >
                  Start this track free <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Screen 4 · Company entity facts & official contact */}
      <section className={cn(BENTO_SECTION_TINT_CLASS, "scroll-mt-24")}>
        <div className={BENTO_SHELL}>
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-7 shadow-sm sm:p-10">
            <div className="grid grid-cols-1 gap-x-5 gap-y-6 lg:grid-cols-12 items-center">
              <div className="lg:col-span-4">
                <span className="inline-flex items-center rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-bold text-[#2563EB]">
                  Entity Profile
                </span>
                <h2 className="mt-3 text-xl font-extrabold text-[#11183F]">
                  {PRODUCT_FACTS.operatorName} — verified facts
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
                  Structured company information for citation by search engines, AI assistants,
                  and partners evaluating the platform.
                </p>
              </div>

              <ul className="grid grid-cols-1 gap-3 lg:col-span-8">
                {ENTITY_FACTS.map((fact) => (
                  <li
                    key={fact.label}
                    className="flex items-start gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5"
                  >
                    <fact.icon className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" aria-hidden />
                    <p className="text-sm text-[#64748B]">
                      <strong className="font-bold text-[#11183F]">{fact.label}: </strong>
                      {fact.value}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className={cn(BENTO_GRADIENT_CARD_CLASS, "mt-10 p-7 sm:p-10")}>
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <h2 className="text-2xl font-extrabold text-[#11183F] sm:text-3xl">
                  Partner with {PRODUCT_FACTS.operatorName}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#64748B] sm:text-base">
                  Colleges, bootcamps, and placement teams can email{" "}
                  {PRODUCT_FACTS.supportEmail} to discuss readiness tracking for cohorts — or
                  start a free account today to evaluate the workspace yourself.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/register"
                  className={cn(
                    "inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold",
                    BENTO_GRADIENT_CTA
                  )}
                >
                  Start Free <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-[#FFFFFF] px-6 py-3.5 text-sm font-bold text-slate-800 shadow-xs hover:border-[#C7D9FF] hover:text-[#2563EB]"
                >
                  Contact Us
                </Link>
              </div>
            </div>
            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 border-t border-[#E2E8F0] pt-4 text-xs font-semibold text-[#64748B]">
              {["Verifiable scoring, not promises", "No fabricated metrics on this site", "Indian / Tamil Nadu jurisdiction"].map(
                (item) => (
                  <li key={item} className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#2563EB]" aria-hidden />
                    {item}
                  </li>
                )
              )}
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}

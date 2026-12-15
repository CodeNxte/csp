import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Cloud, Code2, Cpu, ShieldCheck } from "lucide-react";
import { SectionHeading } from "@/features/marketing/components/SectionHeading";
import CareerPaths from "@/features/marketing/components/CareerPaths";
import { breadcrumbJsonLd, JsonLd } from "@/features/marketing/components/JsonLd";
import {
  BENTO_CARD_CLASS,
  BENTO_GRADIENT_CARD_CLASS,
  BENTO_GRADIENT_CTA,
  BENTO_SHELL,
} from "@/features/marketing/data/site";
import { cn } from "@/lib/cn";

export const metadata: Metadata = {
  title: "Career Paths — Roadmaps for 10 Tech Roles | CareerSphere AI",
  description:
    "Explore CareerSphere AI career paths — Full Stack, Frontend, Backend, Data Analyst, Python, Java, UI/UX, Cybersecurity, Cloud, and AI/ML — with skill gap analysis and structured roadmaps.",
  alternates: { canonical: "/career-paths" },
  openGraph: {
    title: "Career Paths — CareerSphere AI",
    description:
      "Explore CareerSphere AI career paths across 10 engineering, data, security, cloud, and AI tracks.",
    url: "/career-paths",
    type: "website",
    images: ["/Logo.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "10 Tech Career Paths & Skill Roadmaps — CareerSphere AI",
    description:
      "Skill gap diagnostics, 30-mark tests, and learning roadmaps for 10 software & analytics careers.",
    images: ["/Logo.png"],
  },
};

const TRACK_CLUSTERS = [
  {
    icon: Code2,
    cluster: "Product & Application Engineering",
    roles: "Full Stack, Frontend, Backend, Python & Java",
    desc: "Structured skill trees spanning React/Next.js, REST & database architecture, API security, and production caching.",
  },
  {
    icon: Cpu,
    cluster: "Data Analytics & Applied AI/ML",
    roles: "Data Analyst & AI / ML Engineer",
    desc: "SQL querying, statistical reasoning, RAG pipelines, evaluation harnesses, and quantitative problem solving.",
  },
  {
    icon: Cloud,
    cluster: "Infrastructure & Cloud Operations",
    roles: "Cloud Engineer",
    desc: "Containerization, CI/CD pipelines, IAM permissions, monitoring telemetry, and resilient network architecture.",
  },
  {
    icon: ShieldCheck,
    cluster: "Security & Interface Systems",
    roles: "Cybersecurity Analyst & UI/UX Designer",
    desc: "Application vulnerability audits, threat modeling, accessibility standards, and conversion-focused design systems.",
  },
] as const;

export default function Page() {
  return (
    <>
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: "CareerSphere AI career paths",
            itemListElement: [
              "Full Stack Developer",
              "Frontend Developer",
              "Backend Developer",
              "Data Analyst",
              "Python Developer",
              "Java Developer",
              "UI/UX Designer",
              "Cybersecurity Analyst",
              "Cloud Engineer",
              "AI/ML Engineer",
            ].map((name, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name,
            })),
          },
          breadcrumbJsonLd([
            { name: "Home", url: "https://careersphereai.codenxte.com" },
            { name: "Career Paths", url: "https://careersphereai.codenxte.com/career-paths" },
          ]),
        ]}
      />

      {/* Screen 1 · Career Paths Hero + 4 Track Clusters */}
      <section className="flex min-h-[80vh] w-full flex-col justify-center overflow-x-hidden py-16 lg:py-20">
        <div className={BENTO_SHELL}>
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-7 shadow-sm sm:p-10">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F0FF] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#8B5CF6]">
              Role Catalog Tracks
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#11183F] sm:text-5xl">
              Choose a career path.{" "}
              <span className="bg-[linear-gradient(105deg,#2563EB_0%,#6D28D9_55%,#D946EF_100%)] bg-clip-text text-transparent">
                Map every skill node.
              </span>
            </h1>
            <p className="mt-4 max-w-3xl text-base font-medium leading-relaxed text-[#64748B] sm:text-lg">
              These ten technology tracks power CareerSphere AI&apos;s Skill Engine roadmaps, gap
              diagnostics, and role-matched interview question banks inside your workspace.
            </p>
          </div>

          <div className="mt-8 grid auto-rows-fr grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
            {TRACK_CLUSTERS.map((c) => (
              <div key={c.cluster} className={cn(BENTO_CARD_CLASS, "p-6")}>
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                    <c.icon className="h-5 w-5" aria-hidden />
                  </div>
                  <h2 className="mt-4 text-sm font-extrabold text-[#11183F]">{c.cluster}</h2>
                  <p className="mt-1 text-xs font-bold text-[#8B5CF6]">{c.roles}</p>
                  <p className="mt-2 text-xs leading-relaxed text-[#64748B]">{c.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Screen 2 · Complete 10-Track Role Catalog */}
      <CareerPaths />

      {/* Screen 3 · 4-Step Skill Engine & Exam Unlock Progression */}
      <section className="flex min-h-[85vh] w-full flex-col justify-center overflow-x-hidden border-y border-[#E2E8F0] bg-gradient-to-b from-[#FFFFFF]/85 via-[#F8FAFC]/90 to-[#EEF2FF]/85 py-16 lg:py-24">
        <div className={BENTO_SHELL}>
          <SectionHeading
            align="left"
            badge="How Paths Work"
            title="From target role to verified readiness"
            subtitle="Every career path connects to the same Skill Engine exams, ATS keyword checks, and AI Interview Studio loop."
          />
          <ol className="mt-8 grid auto-rows-fr grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                t: "1. Pick your role",
                d: "Set a target role from the catalog during setup to anchor your skill gap diagnostics.",
              },
              {
                t: "2. Assess your skills",
                d: "Timed 30-mark skill tests establish verified topic proficiency across core concepts.",
              },
              {
                t: "3. Close priority gaps",
                d: "Follow ranked gaps inside Skill Engine to eliminate missing role keywords.",
              },
              {
                t: "4. Clear 50-mark Finals",
                d: "Unlock 50-mark Final Exams, run AI mock interviews, and lift your CareerScore™.",
              },
            ].map((step) => (
              <li key={step.t} className={cn(BENTO_CARD_CLASS, "p-6")}>
                <div>
                  <p className="text-sm font-extrabold text-[#11183F]">{step.t}</p>
                  <p className="mt-2 text-sm font-medium leading-relaxed text-[#64748B]">{step.d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Screen 4 · Per-Track Deliverables & Launch CTA */}
      <section className="flex min-h-[70vh] w-full flex-col justify-center overflow-x-hidden py-20 lg:py-24">
        <div className={BENTO_SHELL}>
          <div className={cn(BENTO_GRADIENT_CARD_CLASS, "p-7 sm:p-10")}>
            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <span className="inline-flex items-center rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-bold text-[#1D4ED8]">
                  Included Per Track
                </span>
                <h2 className="mt-3 text-2xl font-extrabold text-[#11183F] sm:text-3xl">
                  Ready to benchmark your target track?
                </h2>
                <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {[
                    "Target-role ATS keyword matrix",
                    "30-mark & 50-mark Skill Engine assessments",
                    "Role-matched AI mock interview loops",
                    "Live CareerScore™ pillar weighting",
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2 text-xs font-semibold text-[#11183F]">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2563EB]" aria-hidden />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row lg:col-span-5 lg:justify-end">
                <Link
                  href="/register"
                  className={cn(
                    "inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold",
                    BENTO_GRADIENT_CTA
                  )}
                >
                  Pick Your Path Free <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
                <Link
                  href="/features/skill-gap-analysis"
                  className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-[#FFFFFF] px-6 py-3.5 text-sm font-bold text-slate-800 shadow-xs hover:border-[#C7D9FF] hover:text-[#2563EB]"
                >
                  Skill Engine Spec
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  AtSign,
  CreditCard,
  FileText,
  Gauge,
  Mail,
  Mic,
  ShieldCheck,
  Sparkles,
  Video,
} from "lucide-react";
import { SectionHeading } from "@/features/marketing/components/SectionHeading";
import { breadcrumbJsonLd, JsonLd } from "@/features/marketing/components/JsonLd";
import {
  BENTO_CARD_CLASS,
  BENTO_GRID_CLASS,
  BENTO_GRADIENT_CARD_CLASS,
  BENTO_GRADIENT_CTA,
  BENTO_SECTION_CLASS,
  BENTO_SECTION_TINT_CLASS,
  BENTO_SHELL,
  PRODUCT_FACTS,
} from "@/features/marketing/data/site";
import { cn } from "@/lib/cn";

export const metadata: Metadata = {
  title: "Help Center — Workspace Guides, Prerequisites & Quick Fixes | CareerSphere AI",
  description:
    "Step-by-step CareerSphere AI help: ATS upload rules, AI interview setup, Skill Engine stages, voice drill permissions, billing self-service, and a troubleshooting matrix for the most common issues.",
  alternates: { canonical: "/help-center" },
  openGraph: {
    title: "Help Center — CareerSphere AI",
    description:
      "Prerequisites, module walkthroughs, and a troubleshooting matrix matching how the workspace behaves in production.",
    url: "/help-center",
    type: "website",
    images: ["/Logo.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Help Center — CareerSphere AI",
    description:
      "Guides for the ATS Scanner, AI Interviews, Skill Engine, Voice Drills, and billing self-service.",
    images: ["/Logo.png"],
  },
};

/* ── Screen 2 data: module walkthroughs (instructional steps, not FAQ copy) ── */

const TOPICS = [
  {
    icon: FileText,
    title: "ATS Resume Scanner",
    desc: "Scanning, inspecting, and optimizing resumes.",
    items: [
      "Upload PDF, DOCX, or TXT files (up to 10 MB) in ATS Check (/ats-check).",
      "Open the extracted-text preview modal to verify parser readability first.",
      "Choose General ATS Check or Role-Based Check with a pasted job description.",
      "Draft replacement bullets in AI Content Studio (/content), then re-scan.",
    ],
    href: "/features/resume-builder",
  },
  {
    icon: Video,
    title: "AI Video & Resume Interviews",
    desc: "Interview Studio sessions and reports.",
    items: [
      "Pick Mock Interview (role-based) or Resume Interview (grounded in your CV).",
      "Allow microphone (and camera if available) in your browser before starting.",
      "Mocks run a 15-minute countdown with 10 questions; resume rooms are open-ended.",
      "Every completed session generates a consolidated evaluation report.",
    ],
    href: "/features/mock-interview",
  },
  {
    icon: Gauge,
    title: "Skill Engine & CareerScore™",
    desc: "Roadmaps, tests, and readiness tracking.",
    items: [
      "Set a target role in Skill Engine or Settings to unlock Stage 1 baseline tests.",
      "Complete 30-mark skill tests to unlock each stage's 50-mark Final Exam.",
      "CareerScore™ combines 50% Skill Score + 50% avg(ATS, Voice, Aptitude).",
      "Re-test weak topics to watch the pillar and your overall score respond.",
    ],
    href: "/features/skill-gap-analysis",
  },
  {
    icon: Mic,
    title: "Voice, Vocab & Speed Drills",
    desc: "Speaking scenarios and pronunciation practice.",
    items: [
      "Voice Practice includes Speaking Mock, Gemini Live, Vocabulary, and Speed Drills.",
      "Use Pronunciation Practice to hear Gemini TTS audio and record your attempt.",
      "Speaking Mocks need a 2-minute minimum and auto-submit at 5 minutes.",
      "Check browser microphone permissions if audio capture does not start.",
    ],
    href: "/features/voice-practice",
  },
  {
    icon: CreditCard,
    title: "Billing Self-Service",
    desc: "Plans, invoices, cancellation.",
    items: [
      "Open Settings → Billing to see live usage meters against your plan quotas.",
      "View and print invoices for every verified Razorpay payment.",
      "Cancel with one click — the account returns to Free immediately, data intact.",
      "Refund reviews follow the Refund & Cancellation Policy timelines.",
    ],
    href: "/pricing",
  },
  {
    icon: ShieldCheck,
    title: "Account & Privacy",
    desc: "Verification, security, deletion.",
    items: [
      "Sign-up requires email OTP verification; resend from the verification screen if expired.",
      "Sessions use httpOnly JWT cookies — never share your login or OTP codes.",
      "Export your profile JSON anytime from Settings → Privacy.",
      "Start verified account deletion from Settings → Privacy, then confirm by email.",
    ],
    href: "/privacy-policy",
  },
] as const;

/* ── Screen 3 data: troubleshooting matrix ───────────────────────────────── */

const TROUBLESHOOTING_ROWS = [
  {
    issue: "PDF resume extracts blank or garbled text",
    fix: "Re-export as a standard text-selectable PDF (not a scanned image) or upload DOCX/TXT (≤ 10 MB).",
  },
  {
    issue: "Microphone unavailable in Voice or Video Interview",
    fix: "Grant mic permissions via the address-bar lock icon and close any other app holding the device.",
  },
  {
    issue: "Email OTP code expired before entry",
    fix: "Click Resend OTP on the verification screen to issue a fresh single-use code.",
  },
  {
    issue: "Paid upgrade not reflected immediately",
    fix: "Refresh Settings → Billing a few seconds after Razorpay confirmation; contact support with your payment ID if it persists.",
  },
  {
    issue: "Skill test won't unlock the Final Exam",
    fix: "Finish every 30-mark topic test in the active stage first — the 50-mark Final unlocks automatically after that.",
  },
  {
    issue: "Gemini Live session won't connect",
    fix: "The relay uses single-use tickets; reload Voice Practice to request a fresh one and check your network allows WSS.",
  },
] as const;

/* ── Screen 4 data: jump links into the live workspace ───────────────────── */

const WORKSPACE_JUMPS = [
  { icon: FileText, label: "ATS Check", desc: "Run a fresh scan", href: "/ats-check" },
  { icon: Video, label: "Interview Studio", desc: "Start a mock loop", href: "/studio" },
  { icon: Gauge, label: "Skill Engine", desc: "Continue your stage", href: "/skills" },
  { icon: Mic, label: "Voice Practice", desc: "Warm up your delivery", href: "/voice" },
] as const;

export default function Page() {
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", url: PRODUCT_FACTS.productUrl },
          { name: "Help Center", url: `${PRODUCT_FACTS.productUrl}/help-center` },
        ])}
      />

      {/* Screen 1 · Help Center hero + system prerequisites */}
      <section className={cn(BENTO_SECTION_CLASS, "scroll-mt-24")}>
        <div className={BENTO_SHELL}>
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#2563EB]">
              Help Center &amp; Setup Guides
            </span>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#11183F] sm:text-5xl">
              Step-by-step{" "}
              <span className="bg-[linear-gradient(105deg,#2563EB_0%,#6D28D9_55%,#D946EF_100%)] bg-clip-text text-transparent">
                workspace guides
              </span>
            </h1>
            <p className="mt-4 text-base font-medium leading-relaxed text-[#64748B] sm:text-lg">
              Practical setup steps, file size rules, and quick fixes — written against how
              CareerSphere AI behaves in production today, not how we wish it did.
            </p>
          </div>

          <div className={cn(BENTO_GRID_CLASS, "mt-10 grid-cols-1 gap-5 md:grid-cols-3")}>
            {[
              { title: "Resume Uploads ≤ 10 MB", desc: "PDF, DOCX, and TXT with an extracted parser preview before scoring." },
              { title: "Browser Mic & Camera", desc: "Chrome, Edge, or Safari with WebRTC mic access for interviews and drills." },
              { title: "OTP-Verified Access", desc: "Check your registered inbox or spam folder during account creation." },
            ].map((req) => (
              <div key={req.title} className={cn(BENTO_CARD_CLASS, "p-6")}>
                <div>
                  <h2 className="text-sm font-extrabold text-[#11183F]">{req.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#64748B]">{req.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Screen 2 · 6-module walkthrough grid */}
      <section className={cn(BENTO_SECTION_TINT_CLASS, "scroll-mt-24")}>
        <div className={BENTO_SHELL}>
          <SectionHeading
            align="left"
            badge="Module Guides"
            title="Walkthroughs across every workspace tool"
            subtitle="Instructional steps for each module, with specification links when you want the deeper detail."
          />

          <div className={cn(BENTO_GRID_CLASS, "mt-8 grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3")}>
            {TOPICS.map((topic) => (
              <article key={topic.title} className={cn(BENTO_CARD_CLASS, "p-6")}>
                <div>
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#C7D9FF] bg-[#EFF6FF] text-[#2563EB]">
                      <topic.icon className="h-5 w-5" aria-hidden />
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold text-[#11183F]">{topic.title}</h3>
                      <p className="text-xs font-medium text-[#64748B]">{topic.desc}</p>
                    </div>
                  </div>
                  <ul className="mt-4 space-y-2.5">
                    {topic.items.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2 text-[13px] font-medium leading-relaxed text-[#64748B]"
                      >
                        <Sparkles className="mt-1 h-3 w-3 shrink-0 text-[#2563EB]" aria-hidden />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  href={topic.href}
                  className="mt-5 inline-flex items-center gap-1.5 border-t border-[#E2E8F0] pt-3.5 text-sm font-bold text-[#2563EB] hover:text-blue-800"
                >
                  Open specification <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Screen 3 · troubleshooting matrix */}
      <section className={cn(BENTO_SECTION_CLASS, "scroll-mt-24")}>
        <div className={BENTO_SHELL}>
          <SectionHeading
            align="left"
            badge="Troubleshooting Matrix"
            title="Common setup issues & quick fixes"
            subtitle="Six resolutions that cover the majority of support tickets — try these before writing in."
          />

          <div className="mt-8 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
                    <th scope="col" className="px-5 py-3.5 text-xs font-extrabold uppercase tracking-wider text-[#11183F]">
                      Issue Observed
                    </th>
                    <th scope="col" className="px-5 py-3.5 text-xs font-extrabold uppercase tracking-wider text-[#2563EB]">
                      Recommended Fix
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80">
                  {TROUBLESHOOTING_ROWS.map((row) => (
                    <tr key={row.issue} className="hover:bg-[#EFF6FF]/45">
                      <th scope="row" className="px-5 py-4 font-bold text-[#11183F]">{row.issue}</th>
                      <td className="px-5 py-4 font-medium text-[#64748B]">{row.fix}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Screen 4 · human escalation + workspace jumps */}
      <section className={cn(BENTO_SECTION_TINT_CLASS, "scroll-mt-24")}>
        <div className={BENTO_SHELL}>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className={cn(BENTO_GRADIENT_CARD_CLASS, "p-6 sm:p-8 lg:col-span-5")}>
              <div>
                <SectionHeading
                  align="left"
                  badge="Human Escalation"
                  title="When the guides aren't enough"
                />
                <p className="mt-3 text-sm font-medium leading-relaxed text-[#64748B]">
                  Email {PRODUCT_FACTS.supportEmail} from your registered address — include the
                  page route, the file format if relevant, and any visible error text. For
                  prep-strategy questions mid-session, escalate from a Sphere AI Mentor chat instead.
                </p>
              </div>
              <div className="mt-6 flex flex-col gap-2.5">
                <a
                  href={`mailto:${PRODUCT_FACTS.supportEmail}`}
                  className={cn(
                    "inline-flex items-center justify-center gap-1.5 rounded-xl px-5 py-3 text-sm font-bold",
                    BENTO_GRADIENT_CTA
                  )}
                >
                  <Mail className="h-4 w-4" aria-hidden /> Email Support
                </a>
                <Link
                  href="/contact"
                  className="inline-flex items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-[#FFFFFF] px-5 py-3 text-sm font-bold text-slate-800 shadow-xs hover:border-[#C7D9FF] hover:text-[#2563EB]"
                >
                  <AtSign className="h-4 w-4" aria-hidden /> All Contact Channels
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className={cn(BENTO_GRID_CLASS, "grid-cols-1 gap-4 sm:grid-cols-2")}>
                {WORKSPACE_JUMPS.map((jump) => (
                  <Link
                    key={jump.label}
                    href={jump.href}
                    className={cn(BENTO_CARD_CLASS, "group p-5")}
                  >
                    <div>
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                          <jump.icon className="h-4 w-4" aria-hidden />
                        </div>
                        <div>
                          <p className="text-sm font-extrabold text-[#11183F] group-hover:text-[#2563EB]">
                            {jump.label}
                          </p>
                          <p className="text-xs font-medium text-[#64748B]">{jump.desc}</p>
                        </div>
                      </div>
                    </div>
                    <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-[#2563EB]">
                      Open module <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
                    </span>
                  </Link>
                ))}
              </div>

              <p className="mt-4 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-4 py-3 text-xs font-medium leading-relaxed text-[#64748B] shadow-xs">
                Workspace links open after sign-in. New here? Create a free account first — the
                Free tier includes 3 ATS scans, 5 mentor chats, and 3 AI interviews every month.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

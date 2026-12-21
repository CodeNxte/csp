import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Building2, CheckCircle2, Globe, KeyRound, Mail, ShieldCheck, Wrench } from "lucide-react";
import { SectionHeading } from "@/modules/marketing/components/SectionHeading";
import { breadcrumbJsonLd, JsonLd } from "@/modules/marketing/components/JsonLd";
import {
  BENTO_CARD_CLASS,
  BENTO_GRADIENT_CARD_CLASS,
  BENTO_GRADIENT_CTA,
  BENTO_SHELL,
} from "@/modules/marketing/data/site";
import { cn } from "@/lib/cn";

export const metadata: Metadata = {
  title: "Contact & Support — CareerSphere AI",
  description:
    "Get support for your CareerSphere AI account: Razorpay billing help, verified account deletion requests, and bug reports via support@careersphere.ai or Sphere@careersphereai.codenxte.com.",
  alternates: { canonical: "/contact" },
  openGraph: {
    title: "Contact & Support — CareerSphere AI",
    description:
      "Get support for your CareerSphere AI account via support@careersphere.ai or Sphere@careersphereai.codenxte.com.",
    url: "/contact",
    type: "website",
    images: ["/Logo.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Contact & Support — CareerSphere AI",
    description:
      "Support, Razorpay billing help, and account privacy requests for CareerSphere AI.",
    images: ["/Logo.png"],
  },
};

const CHANNELS = [
  {
    title: "Email Support",
    desc: "Billing questions, Razorpay payment verification, account deletion requests, and bug reports.",
    action: { label: "support@careersphere.ai", href: "mailto:support@careersphere.ai" },
    badge: "Primary",
    badgeClass: "border-[#C7D9FF] bg-[#EFF6FF] text-[#2563EB]",
  },
  {
    title: "In-App Mentor Escalation",
    desc: "If a conversation with Sphere (AI Career Mentor) requires human assistance, escalate directly from chat.",
    action: { label: "About AI Mentor", href: "/features/career-mentor" },
    badge: "In-App",
    badgeClass: "border-[#DDD0FF] bg-[#F5F0FF] text-[#8B5CF6]",
  },
  {
    title: "Help Center",
    desc: "Step-by-step guidance for ATS Resume Scanner, Interview Studio, Razorpay billing, and Settings.",
    action: { label: "Browse Help Center", href: "/help-center" },
    badge: "Guides",
    badgeClass: "border-[#C7D9FF] bg-[#EFF6FF] text-[#1D4ED8]",
  },
  {
    title: "Knowledge Base FAQ",
    desc: "Clear answers on AI evaluations, supported formats, cancellation, refunds, and data privacy.",
    action: { label: "Read the FAQ", href: "/faq" },
    badge: "Answers",
    badgeClass: "border-[#E2E8F0] bg-[#F5F7FF] text-[#64748B]",
  },
];

const SELF_SERVE_SHORTCUTS = [
  {
    icon: ShieldCheck,
    title: "Cancel Plan Anytime",
    desc: "Open Settings → Billing inside the app to switch back to Free immediately with zero email required.",
    cta: "View Billing Info",
    href: "/pricing",
  },
  {
    icon: KeyRound,
    title: "Email OTP & Password Reset",
    desc: "Request a fresh verification OTP or reset link directly from Login, Forgot Password, or OTP screens.",
    cta: "Go to Login",
    href: "/login",
  },
  {
    icon: Wrench,
    title: "Troubleshooting Checklists",
    desc: "Fix microphone permission blocks, PDF parser formatting issues, or Voice Practice setup in minutes.",
    cta: "Open Help Center",
    href: "/help-center",
  },
] as const;

export default function Page() {
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", url: "https://careersphereai.codenxte.com" },
          { name: "Contact", url: "https://careersphereai.codenxte.com/contact" },
        ])}
      />

      {/* Screen 1 · Split Contact Hero & 4 Support Channels */}
      <section className="flex min-h-[82vh] w-full flex-col justify-center overflow-x-hidden py-16 lg:py-20">
        <div className={BENTO_SHELL}>
          <div className="grid auto-rows-fr grid-cols-1 gap-x-4 gap-y-5 lg:grid-cols-12">
            <div className={cn(BENTO_GRADIENT_CARD_CLASS, "p-7 sm:p-10 lg:col-span-5")}>
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DDD0FF] bg-[#F5F0FF] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#8B5CF6]">
                  Contact &amp; Support
                </span>
                <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#11183F] sm:text-5xl">
                  Talk to{" "}
                  <span className="bg-[linear-gradient(105deg,#2563EB_0%,#6D28D9_55%,#D946EF_100%)] bg-clip-text text-transparent">
                    our team
                  </span>
                </h1>
                <p className="mt-4 text-base font-medium leading-relaxed text-[#64748B]">
                  CareerSphere AI is operated by CodeNxte Web &amp; Software Solutions with Sphere
                  coordinating AI-mentor escalations. Reach out for billing verification, account
                  deletion, or bug reports.
                </p>
              </div>

              <div className="mt-8 space-y-3 rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 text-sm shadow-sm">
                <div className="flex items-center gap-2.5 font-bold text-[#11183F]">
                  <Building2 className="h-4 w-4 shrink-0 text-[#2563EB]" aria-hidden />
                  <span>CodeNxte Web &amp; Software Solutions</span>
                </div>
                <div className="flex items-center gap-2.5 font-semibold text-[#64748B]">
                  <Globe className="h-4 w-4 shrink-0 text-[#2563EB]" aria-hidden />
                  <a
                    href="https://www.codenxte.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#2563EB] hover:underline"
                  >
                    www.codenxte.com
                  </a>
                </div>
                <div className="flex items-center gap-2.5 font-semibold text-[#64748B]">
                  <Mail className="h-4 w-4 shrink-0 text-[#8B5CF6]" aria-hidden />
                  <a href="mailto:support@careersphere.ai" className="text-[#2563EB] hover:underline">
                    support@careersphere.ai
                  </a>
                </div>
                <div className="flex items-center gap-2.5 font-semibold text-[#64748B]">
                  <Mail className="h-4 w-4 shrink-0 text-[#2563EB]" aria-hidden />
                  <a
                    href="mailto:Sphere@careersphereai.codenxte.com"
                    className="text-[#8B5CF6] hover:underline"
                  >
                    Sphere@careersphereai.codenxte.com
                  </a>
                </div>
              </div>
            </div>

            <div className="grid auto-rows-fr grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2 lg:col-span-7">
              {CHANNELS.map((channel) => (
                <div key={channel.title} className={cn(BENTO_CARD_CLASS, "group p-6")}>
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-base font-extrabold text-[#11183F]">{channel.title}</h2>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${channel.badgeClass}`}
                      >
                        {channel.badge}
                      </span>
                    </div>
                    <p className="mt-2.5 text-sm font-medium leading-relaxed text-[#64748B]">
                      {channel.desc}
                    </p>
                  </div>

                  <Link
                    href={channel.action.href}
                    className="mt-5 inline-flex items-center gap-1.5 border-t border-[#E2E8F0] pt-3.5 text-sm font-bold text-[#2563EB] hover:text-blue-800"
                  >
                    {channel.action.label}
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                      aria-hidden
                    />
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Screen 2 · Pre-Ticket Triage Checklist */}
      <section className="flex min-h-[85vh] w-full flex-col justify-center overflow-x-hidden border-y border-[#E2E8F0] bg-gradient-to-b from-[#FFFFFF]/85 via-[#F8FAFC]/90 to-[#EEF2FF]/85 py-16 lg:py-24">
        <div className={BENTO_SHELL}>
          <SectionHeading
            align="left"
            badge="Faster Resolution"
            title="Before you write in"
            subtitle="Include the relevant details below so CodeNxte support can resolve billing or technical requests quickly."
          />

          <div className="mt-8 grid auto-rows-fr grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-3">
            {[
              {
                title: "Razorpay Payment Inquiries",
                body: "Share your registered CareerSphere AI email address, Razorpay transaction ID, and the approximate payment timestamp.",
              },
              {
                title: "Verified Account Deletion",
                body: "Start from Settings → Privacy in your workspace and email support@careersphere.ai from the registered inbox to confirm removal.",
              },
              {
                title: "Technical Bug Reports",
                body: "Include the page route (such as /ats-check or /skills), file format if uploading a resume, and any visible error message.",
              },
            ].map((item) => (
              <div key={item.title} className={cn(BENTO_CARD_CLASS, "p-6")}>
                <div>
                  <CheckCircle2 className="h-5 w-5 text-[#2563EB]" aria-hidden />
                  <h3 className="mt-3 text-base font-extrabold text-[#11183F]">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#64748B]">{item.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Screen 3 · Instant Self-Serve Shortcuts */}
      <section className="flex min-h-[70vh] w-full flex-col justify-center overflow-x-hidden py-20 lg:py-24">
        <div className={BENTO_SHELL}>
          <SectionHeading
            align="left"
            badge="Self-Serve Actions"
            title="Tasks you can complete immediately without waiting"
            subtitle="Most billing, password, and setup tasks resolve straight inside your account."
          />

          <div className="mt-8 grid auto-rows-fr grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-3">
            {SELF_SERVE_SHORTCUTS.map((card) => (
              <div key={card.title} className={cn(BENTO_CARD_CLASS, "p-6")}>
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                    <card.icon className="h-5 w-5" aria-hidden />
                  </div>
                  <h3 className="mt-4 text-base font-extrabold text-[#11183F]">{card.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#64748B]">{card.desc}</p>
                </div>
                <Link
                  href={card.href}
                  className="mt-5 inline-flex items-center gap-1.5 border-t border-[#E2E8F0] pt-3.5 text-xs font-bold text-[#2563EB] hover:underline"
                >
                  {card.cta} <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Screen 4 · FAQ & Legal Policies CTA Band */}
      <section className="flex min-h-[85vh] w-full flex-col justify-center overflow-x-hidden border-t border-[#E2E8F0] bg-gradient-to-b from-[#FFFFFF]/85 via-[#F8FAFC]/90 to-[#EEF2FF]/85 py-16 lg:py-24">
        <div className={BENTO_SHELL}>
          <div className={cn(BENTO_GRADIENT_CARD_CLASS, "p-7 sm:p-10")}>
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <h2 className="text-2xl font-extrabold text-[#11183F] sm:text-3xl">
                  Review our policies or browse the searchable FAQ
                </h2>
                <p className="mt-2 text-sm font-medium text-[#64748B] sm:text-base">
                  Inspect full Razorpay cancellation/refund terms, Privacy Policy disclosures, or search common answers.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/faq"
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold",
                    BENTO_GRADIENT_CTA
                  )}
                >
                  Search FAQ <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
                <Link
                  href="/privacy-policy"
                  className="inline-flex items-center rounded-full border border-slate-200 bg-[#FFFFFF] px-6 py-3.5 text-sm font-bold text-slate-800 shadow-xs hover:border-[#C7D9FF] hover:text-[#2563EB]"
                >
                  Privacy Policy
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

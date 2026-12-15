import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, LifeBuoy, Mail, MessagesSquare, ShieldQuestion } from "lucide-react";
import SearchableFAQ from "@/features/marketing/components/SearchableFAQ";
import { PRODUCT_FAQS } from "@/features/marketing/data/faq";
import { breadcrumbJsonLd, faqJsonLd, JsonLd } from "@/features/marketing/components/JsonLd";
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
  title: "FAQ & Knowledge Base — Scoring, ATS Formats, AI Interviews & Privacy | CareerSphere AI",
  description:
    "Searchable CareerSphere AI knowledge base: direct answers on the CareerScore™ formula, Skill Engine roadmaps, ATS file formats, AI mock interview durations, speaking drills, and how your data stays private. Billing questions live on the Pricing page.",
  keywords: [
    "CareerSphere AI FAQ",
    "CareerScore formula explained",
    "ATS resume formats PDF DOCX",
    "AI mock interview duration",
    "skill roadmap questions",
    "career platform privacy",
  ],
  alternates: { canonical: "/faq" },
  openGraph: {
    title: "FAQ & Knowledge Base — CareerSphere AI",
    description:
      "Direct-answer grid plus searchable, categorized Q&A on scoring, ATS parsing, AI interviews, voice drills, and privacy.",
    url: "/faq",
    type: "website",
    images: ["/Logo.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "FAQ & Knowledge Base — CareerSphere AI",
    description:
      "Searchable answers on CareerScore™, Skill Engine, ATS scanning, AI interviews, and data privacy.",
    images: ["/Logo.png"],
  },
};

/** Category route cards shown in the hub hero. */
const CATEGORY_CARDS = [
  {
    icon: BookOpen,
    label: "Getting Started",
    desc: "Accounts, target roles, and your first session.",
  },
  {
    icon: ShieldQuestion,
    label: "AI & Scoring",
    desc: "CareerScore™ math, roadmaps, exams, and mentor logic.",
  },
  {
    icon: MessagesSquare,
    label: "ATS & Interviews",
    desc: "File formats, parsing, mock loops, and voice drills.",
  },
  {
    icon: LifeBuoy,
    label: "Privacy & Data",
    desc: "Session security, exports, and deletion requests.",
  },
] as const;

/**
 * Screen 2 · AEO direct-answer blocks engineered for AI Overviews and
 * answer engines. Each answer is a self-contained 40–60 word paragraph.
 */
const DIRECT_ANSWERS = [
  {
    q: "What is CareerSphere AI?",
    a: "CareerSphere AI is an AI career-readiness platform built by CodeNxte Web & Software Solutions. It unifies ATS resume scanning, Skill Engine roadmaps with 30-mark tests and 50-mark Final Exams, timed aptitude tests, AI video interviews, pronunciation drills, and profile-grounded AI mentoring behind one 0–100 CareerScore™.",
  },
  {
    q: "How does the CareerScore™ formula work?",
    a: "Your score is round(Skill × 0.5 + average(ATS, Communication, Aptitude) × 0.5). Skill comes from completed 50-mark Final Exams, ATS from your best resume scan, Communication from evaluated speaking and interview sessions, and Aptitude from timed reasoning tests — all recalculated from saved records.",
  },
  {
    q: "Which resume formats does the ATS Scanner support?",
    a: "The Dual-Mode ATS Scanner accepts PDF, DOCX, and TXT files up to 10 MB. Before scoring, you can open a preview modal that shows the exact text the parser extracted, so layout or encoding problems are caught before a General or Role-Based JD scan runs.",
  },
  {
    q: "How long is an AI mock interview?",
    a: "Role-based mock interviews are timed 15-minute loops containing 10 sequential questions with adaptive follow-ups. Resume-grounded video rooms are open-ended and tailored to your uploaded CV. Both produce a consolidated report with per-answer rubric scores and full transcripts.",
  },
  {
    q: "Is my data private on CareerSphere AI?",
    a: "Yes. Sessions run on httpOnly JWT cookies with rotating refresh tokens, passwords are bcrypt-hashed, and sign-ups require email OTP verification. Your resumes, transcripts, and scores are scoped strictly to your account, and profile JSON export plus verified deletion are available from Settings → Privacy.",
  },
  {
    q: "Do I need experience to start preparing?",
    a: "No. Final-year students, freshers, and switchers start with the same free baseline: pick a target role, scan your resume, take a Basic-level aptitude test, and let Stage 1 of the Skill Engine roadmap build itself from the skills you already have. No card is required to sign up.",
  },
] as const;

/** Screen 4 · guided support routing. */
const SUPPORT_ROUTES = [
  {
    icon: BookOpen,
    title: "Setup & troubleshooting",
    desc: "Step-by-step guides for uploads, microphone permissions, OTP issues, and module walkthroughs.",
    href: "/help-center",
    cta: "Open Help Center",
  },
  {
    icon: MessagesSquare,
    title: "Product & scoring questions",
    desc: "The categorized, searchable accordion above covers scoring, formats, and workflows in depth.",
    href: "#faq-explorer",
    cta: "Back to Q&A",
  },
  {
    icon: Mail,
    title: "Billing, invoices & refunds",
    desc: "Plan quotas, Razorpay checkout, activation, and cancellation answers live on the Pricing page.",
    href: "/pricing",
    cta: "View Billing FAQ",
  },
  {
    icon: ShieldQuestion,
    title: "Privacy & account requests",
    desc: "Export and deletion instructions, plus the full data-handling policy from the operator.",
    href: "/privacy-policy",
    cta: "Read Privacy Policy",
  },
] as const;

export default function Page() {
  return (
    <>
      <JsonLd
        data={[
          faqJsonLd([...DIRECT_ANSWERS, ...PRODUCT_FAQS]),
          breadcrumbJsonLd([
            { name: "Home", url: PRODUCT_FACTS.productUrl },
            { name: "FAQ", url: `${PRODUCT_FACTS.productUrl}/faq` },
          ]),
        ]}
      />

      {/* Screen 1 · Searchable Knowledge Hub Hero */}
      <section className={cn(BENTO_SECTION_CLASS, "scroll-mt-24")}>
        <div className={BENTO_SHELL}>
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F0FF] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#8B5CF6]">
              Searchable Knowledge Base
            </span>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#11183F] sm:text-5xl">
              Direct answers about{" "}
              <span className="bg-[linear-gradient(105deg,#2563EB_0%,#6D28D9_55%,#D946EF_100%)] bg-clip-text text-transparent">
                how CareerSphere AI works
              </span>
            </h1>
            <p className="mt-4 text-base font-medium leading-relaxed text-[#64748B] sm:text-lg">
              Start with the direct answers below, then search the full categorized Q&amp;A — every
              reply verified against how the platform actually behaves today.
            </p>
          </div>

          <div className={cn(BENTO_GRID_CLASS, "mt-10 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4")}>
            {CATEGORY_CARDS.map((card) => (
              <a key={card.label} href="#faq-explorer" className={cn(BENTO_CARD_CLASS, "group p-5")}>
                <div>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                    <card.icon className="h-[18px] w-[18px]" aria-hidden />
                  </div>
                  <p className="mt-3 text-sm font-extrabold text-[#11183F] group-hover:text-[#2563EB]">
                    {card.label}
                  </p>
                  <p className="mt-1.5 text-xs font-medium leading-relaxed text-[#64748B]">{card.desc}</p>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Screen 2 · AEO direct-answer grid */}
      <section className={cn(BENTO_SECTION_TINT_CLASS, "scroll-mt-24")}>
        <div className={BENTO_SHELL}>
          <div className="mb-8 max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-bold text-[#2563EB]">
              Quick Answers
            </span>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[#11183F] sm:text-3xl">
              Six answers most candidates ask first
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#64748B]">
              Concise, self-contained replies written to be quoted directly by search engines and
              AI assistants.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {DIRECT_ANSWERS.map((item) => (
              <article key={item.q} className={cn(BENTO_CARD_CLASS, "p-6")}>
                <h3 className="text-base font-extrabold text-[#11183F]">{item.q}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#64748B]">{item.a}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Screen 3 · Categorized searchable accordions */}
      <section id="faq-explorer" className={cn(BENTO_SECTION_CLASS, "scroll-mt-24")}>
        <div className={BENTO_SHELL}>
          <SearchableFAQ items={PRODUCT_FAQS} />
        </div>
      </section>

      {/* Screen 4 · Direct support & next steps */}
      <section className={cn(BENTO_SECTION_TINT_CLASS, "scroll-mt-24")}>
        <div className={BENTO_SHELL}>
          <div className="mb-8 max-w-3xl">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#11183F] sm:text-3xl">
              Route your question to the right place
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#64748B]">
              Four paths depending on what you need — guides, deeper Q&amp;A, billing, or privacy
              requests.
            </p>
          </div>

          <div className={cn(BENTO_GRID_CLASS, "grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4")}>
            {SUPPORT_ROUTES.map((route) => (
              <div key={route.title} className={cn(BENTO_CARD_CLASS, "group p-6")}>
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                    <route.icon className="h-5 w-5" aria-hidden />
                  </div>
                  <h3 className="mt-4 text-sm font-extrabold text-[#11183F]">{route.title}</h3>
                  <p className="mt-1.5 text-xs font-medium leading-relaxed text-[#64748B]">{route.desc}</p>
                </div>
                <Link
                  href={route.href}
                  className="mt-5 inline-flex items-center gap-1.5 border-t border-[#E2E8F0] pt-3.5 text-xs font-bold text-[#2563EB] hover:underline"
                >
                  {route.cta}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </Link>
              </div>
            ))}
          </div>

          <div className={cn(BENTO_GRADIENT_CARD_CLASS, "mt-10 p-7 sm:p-10")}>
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div className="min-w-0">
                <h2 className="text-2xl font-extrabold text-[#11183F] sm:text-3xl">
                  Still stuck? Talk to a human
                </h2>
                <p className="mt-2 text-sm font-medium text-[#64748B] sm:text-base">
                  Email {PRODUCT_FACTS.supportEmail} from your registered address, or use the
                  contact page to route your message to the right team at{" "}
                  {PRODUCT_FACTS.operatorName}.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/contact"
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold",
                    BENTO_GRADIENT_CTA
                  )}
                >
                  Contact Support <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center rounded-full border border-slate-200 bg-[#FFFFFF] px-6 py-3.5 text-sm font-bold text-slate-800 shadow-xs hover:border-[#C7D9FF] hover:text-[#2563EB]"
                >
                  Start Free
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

import type { Metadata } from "next";
import LegalPage, { type LegalPageData } from "@/features/marketing/components/LegalPage";

export const metadata: Metadata = {
  title: "Terms & Conditions - CareerSphereAI",
  description:
    "Terms & Conditions governing CareerSphere AI (careersphereai.codenxte.com), operated by CodeNxte Web & Software Solutions: eligibility, AI educational disclaimer, acceptable use, Razorpay billing, intellectual property, and Indian law.",
  alternates: { canonical: "/terms" },
  openGraph: {
    title: "Terms & Conditions - CareerSphereAI",
    description:
      "Read the Terms & Conditions for CareerSphere AI, operated by CodeNxte Web & Software Solutions, including AI preparation disclaimers, Razorpay billing, IP rights, and governing law.",
    url: "/terms",
    type: "website",
  },
};

const data: LegalPageData = {
  title: "Terms & Conditions",
  lead: "These Terms & Conditions govern your access to and use of CareerSphere AI (careersphereai.codenxte.com), operated by CodeNxte Web & Software Solutions (codenxte.com). Please read them carefully before creating an account or purchasing a plan.",
  updated: "4 December 2026",
  operatorNote:
    "Platform Operator: CodeNxte Web & Software Solutions (www.codenxte.com) · Jurisdiction: Tamil Nadu, India · Support Email: support@careersphere.ai",
  relatedLinks: [
    { label: "Privacy Policy", href: "/privacy-policy" },
    { label: "Refund & Cancellation Policy", href: "/refund-policy" },
    { label: "Cookie Policy", href: "/cookie-policy" },
    { label: "Disclaimer", href: "/disclaimer" },
  ],
  sections: [
    {
      heading: "1. Acceptance of Terms & Eligibility",
      subsections: [
        {
          heading: "1.1 Binding Agreement",
          blocks: [
            "By creating an account, accessing, or using CareerSphere AI at careersphereai.codenxte.com, you agree to be bound by these Terms & Conditions along with our Privacy Policy, Cookie Policy, Refund & Cancellation Policy, and Disclaimer.",
            "If you do not agree to these terms, you must discontinue use of the platform.",
          ],
        },
        {
          heading: "1.2 Account Registration & Security",
          blocks: [
            [
              "You must be at least 13 years of age (or the minimum legal age required in your jurisdiction) and capable of entering into a binding agreement—or using the service with parental/guardian consent.",
              "You agree to provide accurate registration information and complete email OTP verification.",
              "Your account and sessions are personal. You must not share login credentials, session cookies, or OTP codes with third parties, and you are responsible for all activity under your account.",
            ],
          ],
        },
      ],
    },
    {
      heading: "2. Platform Services & AI Disclaimer",
      subsections: [
        {
          heading: "2.1 Career Preparation Tools Provided",
          blocks: [
            "CareerSphere AI provides an integrated suite of career preparation tools: CareerScore™ tracking, Skill Engine roadmaps (30-mark tests and 50-mark Final Exams), timed Aptitude tests, Dual-Mode ATS Resume Scanner, AI Video & Resume Interviews, Vocabulary & Speed Drill pronunciation practice, AI Content Studio, and AI Career Mentor.",
          ],
        },
        {
          heading: "2.2 Educational Purpose & No Employment Guarantee",
          blocks: [
            "All CareerScore™ calculations, ATS resume scores, Skill Engine evaluations, Aptitude reports, AI Video/Resume Interview feedback, pronunciation ratings, and AI Mentor suggestions are strictly educational and career-preparation tools.",
            "CareerSphere AI and CodeNxte Web & Software Solutions make no guarantee of job placement, interview callbacks, hiring outcomes, compensation levels, or official certification. AI-generated outputs can occasionally contain inaccuracies or omissions; you are solely responsible for reviewing resumes, cover letters, and decisions before relying on them with employers.",
          ],
        },
      ],
    },
    {
      heading: "3. User Content & Acceptable Use",
      subsections: [
        {
          heading: "3.1 Ownership & Limited License",
          blocks: [
            "You retain full ownership of all resumes, personal career information, text, audio/video responses, and documents you upload or create on CareerSphere AI.",
            "By submitting content to the platform, you grant CodeNxte Web & Software Solutions a limited, non-exclusive, worldwide, revocable license solely to process, analyze, store, format, and display that content as needed to operate CareerSphere AI features for your account.",
          ],
        },
        {
          heading: "3.2 Prohibited Conduct",
          blocks: [
            [
              "Do not upload resumes, personal data, or copyrighted materials belonging to other people without their authorization.",
              "Do not scrape, crawl, reverse-engineer, decompile, benchmark-harvest, or attempt to extract source code, prompts, or question banks from the platform.",
              "Do not bypass rate limits, authentication checks, quota controls, or payment verification flows.",
              "Do not use the AI Content Studio, AI Mentor, or Voice/Interview tools to generate unlawful, abusive, harassing, defamatory, or fraudulent material.",
            ],
          ],
        },
      ],
    },
    {
      heading: "4. Payments, Subscriptions & Refunds",
      subsections: [
        {
          heading: "4.1 Plans & Razorpay Checkout",
          blocks: [
            "CareerSphere AI offers a Free plan (₹0) alongside paid plans—Starter (₹199/month), Pro (₹499/month), and Pro Annual (₹3,999/year)—priced in INR with applicable taxes shown at checkout.",
            "Payments are processed securely through Razorpay (UPI, credit/debit cards, and net banking). All paid upgrades require explicit Razorpay checkout confirmation; we do not enroll users in hidden trial-to-paid auto-debits.",
          ],
        },
        {
          heading: "4.2 Cancellation & Refund Policy",
          blocks: [
            "You may cancel your paid plan anytime from Settings → Billing. Cancellation stops future renewals and immediately switches your account back to the Free plan while preserving your saved resumes, Skill Engine progress, and CareerScore™ records.",
            "Refunds are reviewed case by case for duplicate charges, billing errors, or confirmed technical failures on our side. Full rules and timelines are set out in our Refund & Cancellation Policy (/refund-policy).",
          ],
        },
      ],
    },
    {
      heading: "5. Intellectual Property",
      blocks: [
        "Except for User Content you submit, all software, UI components, visual design, CareerSphere AI and CareerScore™ trademarks, logos, structured Role Catalog and Skill Catalog datasets, Aptitude and Interview question banks, AI prompt workflows, and documentation are the exclusive intellectual property of CodeNxte Web & Software Solutions and its licensors.",
        "Nothing in these Terms grants you any right to use the CareerSphere AI or CodeNxte trademarks, trade dress, or proprietary datasets outside normal personal use of the web application.",
      ],
    },
    {
      heading: "6. Availability, Termination & Limitation of Liability",
      subsections: [
        {
          heading: "6.1 Service Availability & Account Termination",
          blocks: [
            "The platform is provided on an 'as-is' and 'as-available' basis. Third-party dependencies (including AI model providers, payment gateways, and network infrastructure) may occasionally cause downtime or degraded performance.",
            "You may stop using CareerSphere AI and request account deletion at any time via Settings → Privacy and support@careersphere.ai. We reserve the right to suspend or terminate accounts that violate these Terms, abuse platform resources, engage in payment fraud/abusive chargebacks, or threaten system security.",
          ],
        },
        {
          heading: "6.2 Limitation of Liability",
          blocks: [
            "To the maximum extent permitted by applicable law, CodeNxte Web & Software Solutions, CareerSphere AI, and its directors, employees, and partners shall not be liable for any indirect, incidental, special, consequential, or punitive damages—including loss of data, loss of profits, or missed employment opportunities—arising out of or related to your use of the platform.",
            "Where liability cannot be excluded by law, our aggregate liability for any claim arising out of these Terms or the service shall not exceed the total fees actually paid by you to CareerSphere AI during the twelve (12) months preceding the claim.",
          ],
        },
      ],
    },
    {
      heading: "7. Governing Law & Jurisdiction",
      blocks: [
        "These Terms & Conditions and any disputes arising out of or in connection with CareerSphere AI shall be governed by and construed in accordance with the laws of India, without regard to conflict-of-law principles.",
        "Subject to applicable consumer protection laws, the competent courts located in Tamil Nadu, India shall have exclusive jurisdiction over any legal proceedings arising under these Terms.",
      ],
    },
    {
      heading: "8. Changes & Contact Information",
      blocks: [
        "We may revise these Terms & Conditions from time to time by posting an updated version on this page with a new 'Last Updated' date. Continued use of CareerSphere AI after changes take effect constitutes acceptance of the updated Terms.",
        "For legal notices, billing questions, or support inquiries, contact CodeNxte Web & Software Solutions (www.codenxte.com) at support@careersphere.ai or via https://careersphereai.codenxte.com/contact.",
      ],
    },
  ],
};

export default function Page() {
  return <LegalPage data={data} />;
}

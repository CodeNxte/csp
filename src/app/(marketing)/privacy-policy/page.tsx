import type { Metadata } from "next";
import LegalPage, { type LegalPageData } from "@/features/marketing/components/LegalPage";

export const metadata: Metadata = {
  title: "Privacy Policy - CareerSphereAI",
  description:
    "How CareerSphere AI (careersphereai.codenxte.com), operated by CodeNxte Web & Software Solutions, collects, processes, protects, and retains your account, resume, interview, voice, Razorpay billing, and Google AdSense cookie data.",
  alternates: { canonical: "/privacy-policy" },
  openGraph: {
    title: "Privacy Policy - CareerSphereAI",
    description:
      "Learn how CareerSphere AI collects, processes, and protects your career data, resumes, voice recordings, Razorpay payments, and advertising cookies.",
    url: "/privacy-policy",
    type: "website",
  },
};

const data: LegalPageData = {
  title: "Privacy Policy",
  lead: "This Privacy Policy explains how CareerSphere AI (careersphereai.codenxte.com), operated by CodeNxte Web & Software Solutions (codenxte.com), collects, uses, processes, and protects your personal and career preparation data.",
  updated: "4 December 2026",
  operatorNote:
    "Data Controller: CodeNxte Web & Software Solutions (www.codenxte.com) · Platform URL: https://careersphereai.codenxte.com · Privacy & Deletion Contact: support@careersphere.ai",
  relatedLinks: [
    { label: "Terms & Conditions", href: "/terms" },
    { label: "Cookie Policy", href: "/cookie-policy" },
    { label: "Refund & Cancellation Policy", href: "/refund-policy" },
    { label: "Disclaimer", href: "/disclaimer" },
  ],
  sections: [
    {
      heading: "1. Scope & Operator",
      blocks: [
        "CareerSphere AI is an AI-powered career preparation platform owned and operated by CodeNxte Web & Software Solutions (codenxte.com). By registering for an account or using careersphereai.codenxte.com, you acknowledge the data practices described in this Privacy Policy.",
        "This policy applies to all public marketing pages, authenticated workspace tools, API endpoints, and real-time voice/video features offered on CareerSphere AI.",
      ],
    },
    {
      heading: "2. Information We Collect",
      blocks: [
        "We collect only the information needed to run your career preparation workspace, secure your account, and deliver requested AI evaluations:",
      ],
      subsections: [
        {
          heading: "2.1 Account & Profile Details",
          blocks: [
            [
              "Registration details such as your full name, email address, username, and bcrypt-hashed password.",
              "Optional profile fields you choose to add in Settings: target role, current skills and proficiency levels, bio, location, phone number, education history, and GitHub or LinkedIn URLs.",
              "Account verification and status metadata, including email OTP verification status and referral codes.",
            ],
          ],
        },
        {
          heading: "2.2 Uploaded Resumes & Career Documents",
          blocks: [
            [
              "Resume files you upload (PDF, DOCX, or TXT up to 10 MB) for the Dual-Mode ATS Resume Scanner, profile auto-fill extraction, and Resume-Grounded Interviews.",
              "Extracted text, structured work/project summaries, ATS scan scores, keyword gap diagnostics, and AI Content Studio drafts you generate.",
            ],
          ],
        },
        {
          heading: "2.3 Interview & Speaking Practice Audio, Video & Transcripts",
          blocks: [
            [
              "Microphone audio streams, speech transcripts, and pronunciation attempts captured during AI Video & Resume Interviews, Live Speaking (Gemini Live), Speaking Mock scenarios, Vocabulary practice, and Speed Drill pronunciation exercises.",
              "Optional camera video feed during AI Video Interview Studio sessions (used in-browser for your interview simulation; browser permissions are always under your control).",
            ],
          ],
        },
        {
          heading: "2.4 Aptitude, Skill Engine & CareerScore™ Records",
          blocks: [
            [
              "Skill Engine roadmap stages, 30-mark skill test attempts, 50-mark Final Exam results, and target-role gap analyses.",
              "Aptitude test answers, category accuracy, and timing across Quantitative Aptitude, Logical Reasoning, and Verbal Ability.",
              "Calculated CareerScore™ pillar metrics (Skill, Resume ATS, Communication, and Aptitude), weekly score history, AI Mentor chat threads, XP, streaks, and earned badges.",
            ],
          ],
        },
        {
          heading: "2.5 Standard Usage, Device & Security Logs",
          blocks: [
            [
              "Server access logs, rate-limiting metadata, IP address, browser user-agent, session refresh records, security audit logs, and application error diagnostics required to keep the platform reliable and prevent abuse.",
            ],
          ],
        },
      ],
    },
    {
      heading: "3. How We Use Data & AI Processing",
      blocks: [
        "We use your information strictly to provide, secure, and improve CareerSphere AI—never to sell your personal data.",
      ],
      subsections: [
        {
          heading: "3.1 Core Workspace Functionality",
          blocks: [
            [
              "To authenticate your account, enforce email OTP verification, and maintain secure workspace access.",
              "To persist your target role, Skill Engine roadmaps, Aptitude progress, ATS scan history, and 4-pillar CareerScore™ analytics.",
              "To send essential transactional emails (account verification OTPs, password resets, and requested digests) via our configured email service.",
            ],
          ],
        },
        {
          heading: "3.2 AI Model Processing",
          blocks: [
            "When you submit resumes, interview answers, speaking audio/transcripts, or AI Mentor messages, CareerSphere AI routes that input to our server-side AI processing providers (including Google Gemini / Gemini Live and configured LLM routing) solely to generate your CareerScore™, Skill Engine roadmaps, ATS Resume Scanner reports, interview evaluations, pronunciation feedback, and AI Mentor guidance.",
            "Before forwarding text to external AI evaluation endpoints where applicable, our sanitization pipeline strips unnecessary sensitive PII patterns. We do not sell your uploaded resumes, interview transcripts, or personal records to third parties or data brokers.",
          ],
        },
      ],
    },
    {
      heading: "4. Payments & Billing (Razorpay)",
      blocks: [
        "All paid plan purchases (Starter, Pro, and Pro Annual) are processed securely in INR through Razorpay (supporting UPI, credit/debit cards, and net banking).",
        "CareerSphere AI does not collect, process, or store your full credit/debit card numbers, CVV codes, or net-banking passwords on our servers. Razorpay handles payment instrument data directly under PCI-DSS security standards and returns only payment status, order/payment identifiers, and invoice metadata to activate your plan.",
      ],
    },
    {
      heading: "5. Cookies & Advertising (Google AdSense)",
      subsections: [
        {
          heading: "5.1 Essential Session Cookies & Local Storage",
          blocks: [
            "We use httpOnly JWT access and rotating refresh cookies to keep you signed in securely. These cookies cannot be read by client-side JavaScript. Local storage is used strictly for workspace usability preferences such as selected Gemini voice settings and active tab state.",
          ],
        },
        {
          heading: "5.2 Google AdSense & Third-Party Ad Vendors",
          blocks: [
            "CareerSphere AI displays advertisements served via Google AdSense on supported public and non-restricted pages. Third-party vendors, including Google, use cookies to serve ads based on a user's prior visits to careersphereai.codenxte.com or other websites.",
            "Google's use of advertising cookies enables it and its partners to serve ads to you based on your visit to our site and/or other sites on the Internet. We do not sell your private resumes, test scores, or interview responses to ad networks.",
            "You may opt out of personalized advertising by visiting Google Ad Settings (https://adssettings.google.com) or by managing cookies in your browser settings. See our Cookie Policy (/cookie-policy) for full details.",
          ],
        },
      ],
    },
    {
      heading: "6. Data Sharing & Public Profiles",
      blocks: [
        "We share data only in the following narrow circumstances:",
      ],
      subsections: [
        {
          heading: "6.1 Infrastructure & Service Providers",
          blocks: [
            [
              "Database and cloud hosting providers (PostgreSQL / Supabase infrastructure) that store your account and progress records.",
              "AI inference providers (such as Google Gemini) strictly to process your submitted prompts, resumes, and live voice streams and return outputs to you.",
              "Razorpay for payment checkout, webhook verification, and invoice reconciliation, plus transactional SMTP delivery for verification and security emails.",
            ],
          ],
        },
        {
          heading: "6.2 Optional Public Links & Legal Disclosures",
          blocks: [
            [
              "If you choose to share your CareerScore™ Career Card or public profile (/u/your-username), only the public summary data intended for sharing is displayed.",
              "We may disclose records if required by applicable law, court order, or to protect platform security against fraud or abuse.",
            ],
          ],
        },
      ],
    },
    {
      heading: "7. Data Storage, Security & Retention",
      subsections: [
        {
          heading: "7.1 Security Measures",
          blocks: [
            [
              "Passwords are stored as salted bcrypt hashes and are never stored or logged in plain text.",
              "Authentication relies on short-lived JWT access tokens (15m) and SHA-256-hashed rotating refresh tokens (7d) inside httpOnly cookies.",
              "All user-scoped API routes enforce server-side session verification, Zod input validation, anti-IDOR ownership checks, rate limiting, and HTTPS transport encryption.",
            ],
          ],
        },
        {
          heading: "7.2 Retention & Account Deletion Rights",
          blocks: [
            "We retain your account, resumes, assessment attempts, and CareerScore™ history for as long as your account remains active so you can track longitudinal progress.",
            "You can export your profile data as JSON anytime from Settings → Privacy. To permanently delete your account and career data (resumes, ATS reports, skill scores, roadmaps, and credentials), start the request in Settings → Privacy and complete identity verification by emailing support@careersphere.ai from your registered email address.",
            "Upon verified deletion, core personal and career records are purged; minimal records required by Indian tax/accounting law (such as payment/invoice logs) or active security ban enforcement may be retained where legally necessary.",
          ],
        },
      ],
    },
    {
      heading: "8. Children's Privacy",
      blocks: [
        "CareerSphere AI is intended for students, graduates, and working professionals preparing for employment. We do not knowingly collect personal information from children under 13 years of age. If you believe a child under 13 has registered an account, please contact support@careersphere.ai so we can remove it promptly.",
      ],
    },
    {
      heading: "9. Changes & Contact Information",
      blocks: [
        "We may update this Privacy Policy as the platform evolves. Any updates will be published on this page with a revised 'Last Updated' date.",
        "For privacy questions, data access requests, or account deletion verification, contact CodeNxte Web & Software Solutions (www.codenxte.com) at support@careersphere.ai or via https://careersphereai.codenxte.com/contact.",
      ],
    },
  ],
};

export default function Page() {
  return <LegalPage data={data} />;
}

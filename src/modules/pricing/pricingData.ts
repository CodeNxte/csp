export interface Faq {
  q: string;
  a: string;
  question?: string;
  answer?: string;
}

export const PRICING_TIERS = [
  {
    id: "free",
    name: "Starter Free",
    priceMonthlyInr: 0,
    priceYearlyInr: 0,
    badge: "Free Forever",
    description: "Essential diagnostic tools to baseline your CareerScore and skills.",
    features: [
      "Full CareerScore™ 4-Pillar Dashboard",
      "Skill Engine Roadmaps & Topic Tests",
      "Aptitude Practice & Daily Challenge",
      "Starter Resume Workbench & General ATS",
    ],
    cta: "Start Free",
    href: "/register",
    highlighted: false,
  },
  {
    id: "pro",
    name: "Pro Accelerator",
    priceMonthlyInr: 499,
    priceYearlyInr: 3999,
    badge: "Most Popular",
    description: "Unlimited AI mock interviews, speaking fluency coaching, and JD tailoring.",
    features: [
      "Everything in Starter Free",
      "Unlimited AI Role & Resume Interviews",
      "Full Voice Practice, Speaking Mock & Speed Drills",
      "Role-Based JD ATS Optimizer & PDF/DOCX Exports",
      "Priority Sphere AI Career Mentor",
    ],
    cta: "Upgrade to Pro",
    href: "/billing",
    highlighted: true,
  },
];

/** Billing-exclusive FAQs rendered strictly on `/pricing` (zero overlap with `/faq`). */
export const billingFaqs: Faq[] = [
  {
    q: "What is included on the Free tier before upgrading?",
    a: "The Free plan (₹0 / $0 USD) never expires and requires no card—giving you 3 ATS resume scans, 5 Sphere AI mentor chats per month, 3 AI interviews per month, 1 live voice session, and core Skill Engine & Aptitude access.",
  },
  {
    q: "How do Razorpay INR & international USD card payments work?",
    a: "Paid plans (Starter ₹199/mo · ~$2.50 USD, Pro ₹499/mo · ~$6 USD, Pro Annual ₹3,999/yr · ~$48 USD) are billed securely in INR via Razorpay supporting UPI, net banking, and Indian or international credit/debit cards (converted by your issuing bank). Card details never touch CareerSphere AI servers.",
  },
  {
    q: "When do upgraded plan quotas activate after checkout?",
    a: "Quotas unlock immediately upon Razorpay payment verification—granting Starter or unlimited Pro access across ATS Scanner, AI Video Interviews, Vocabulary & Speed Drills, and AI Content Studio.",
  },
  {
    q: "Can I cancel my paid plan or request an invoice or refund?",
    a: "Yes. Cancel anytime with one click from Settings → Billing to return immediately to Free while retaining all resumes and CareerScore™ history. Invoices are downloadable in Billing, and duplicate or verified error charges are eligible under our Refund & Cancellation Policy.",
  },
];

/** Alias kept for backwards compatibility. */
export const faqs: Faq[] = billingFaqs;

/** Plan ids that appear as columns in the comparison table. */
export type ComparedPlanId = "free" | "starter" | "pro" | "pro_annual";

export type CompareCell = string | boolean;

export interface PlanCompareGroup {
  label: string;
  rows: Array<{
    label: string;
    cells: Record<ComparedPlanId, CompareCell>;
  }>;
}

export const planCompareGroups: PlanCompareGroup[] = [
  {
    label: "Core AI Assessments & Diagnostics",
    rows: [
      {
        label: "ATS Resume Scans",
        cells: { free: "3/mo", starter: "10/mo", pro: "Unlimited", pro_annual: "Unlimited" },
      },
      {
        label: "Role-Based JD ATS Scan",
        cells: { free: true, starter: true, pro: true, pro_annual: true },
      },
      {
        label: "Skill Engine Roadmaps & 50-Mark Exams",
        cells: { free: true, starter: true, pro: true, pro_annual: true },
      },
      {
        label: "Aptitude Tests (Quant, Logical, Verbal)",
        cells: { free: true, starter: true, pro: true, pro_annual: true },
      },
    ],
  },
  {
    label: "Interactive Studio, Speaking & Coaching",
    rows: [
      {
        label: "AI Mentor Chats (Sphere)",
        cells: { free: "5/mo", starter: "20/day", pro: "Unlimited", pro_annual: "Unlimited" },
      },
      {
        label: "AI Video & Resume Interviews",
        cells: { free: "3/mo", starter: "10/mo", pro: "Unlimited", pro_annual: "Unlimited" },
      },
      {
        label: "Voice, Vocab & Speed Drills",
        cells: { free: "1 session", starter: "10/mo", pro: "Unlimited", pro_annual: "Unlimited" },
      },
      {
        label: "AI Content Studio",
        cells: { free: false, starter: false, pro: true, pro_annual: true },
      },
    ],
  },
  {
    label: "Telemetry, Analytics & Support",
    rows: [
      {
        label: "CareerScore™ Analytics",
        cells: { free: "Basic", starter: "Full", pro: "Full", pro_annual: "Full" },
      },
      {
        label: "Priority Support",
        cells: { free: false, starter: false, pro: true, pro_annual: true },
      },
    ],
  },
];

export const planCompare: Record<string, Record<ComparedPlanId, CompareCell>> = Object.fromEntries(
  planCompareGroups.flatMap((group) => group.rows.map((row) => [row.label, row.cells]))
);

export interface RoiRow {
  dimension: string;
  traditional: string;
  careersphere: string;
}

export const roiRows: RoiRow[] = [
  {
    dimension: "Feedback Turnaround",
    traditional: "Days waiting on external reviewers for static resume markups.",
    careersphere: "Instant General & Role-Based ATS parser audits and score breakdowns.",
  },
  {
    dimension: "Interview & Speaking Practice",
    traditional: "Scheduled one-off sessions with limited replay transcripts.",
    careersphere: "On-demand 15m timed video mocks plus 2–5m Speed Drill pacing feedback.",
  },
  {
    dimension: "Skill Roadmaps & Benchmarks",
    traditional: "Generic topic checklists disconnected from test results.",
    careersphere: "30-mark drills and 50-mark Final Exams feeding live CareerScore™ math.",
  },
  {
    dimension: "Plan Commitment",
    traditional: "Upfront retainers or multi-month bootcamp lock-ins.",
    careersphere: "Free Forever tier included; cancel paid plans with one click anytime.",
  },
];

export const BILLING_SECURITY = [
  {
    title: "Signature-Verified Razorpay Checkout",
    desc: "Every transaction verifies cryptographic HMAC payment signatures server-side via Razorpay without storing raw card numbers.",
  },
  {
    title: "Instant Quota Activation",
    desc: "Starter, Pro, and Pro Annual limits unlock immediately in your workspace upon payment verification.",
  },
  {
    title: "Downloadable Billing Receipts",
    desc: "Access itemized payment history and PDF receipts directly inside Settings → Billing whenever needed.",
  },
  {
    title: "Transparent INR & USD Clarity",
    desc: "Clear INR pricing (₹0, ₹199/mo, ₹499/mo, ₹3,999/yr) with international card bank conversion and instant Settings cancellation.",
  },
] as const;

export const billingFaqs = [
  {
    question: "Can I start using CareerSphereAI without a credit card?",
    answer:
      "Yes. The Free plan gives you immediate access to CareerScore, Skill Engine roadmaps, Aptitude tests, and starter Resume ATS scans with zero credit card required.",
  },
  {
    question: "How does Razorpay payment and instant activation work?",
    answer:
      "Pro upgrades are verified server-side via HMAC signature validation on Razorpay orders, activating unlimited interviews, voice practice, and exports immediately.",
  },
  {
    question: "Can I earn Pro access through referrals?",
    answer:
      "Yes. Invite classmates or colleagues through Refer & Earn inside your workspace to earn milestone XP and unlock bonus Pro rewards.",
  },
];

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

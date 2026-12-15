export interface PlanSpec {
  id: string;
  name: string;
  badge?: string;
  monthlyInr: number;
  annualInr: number;
  usdHint: string;
  summary: string;
  highlighted?: boolean;
  features: string[];
}

export const PRICING_PLANS: PlanSpec[] = [
  {
    id: "free",
    name: "Free",
    monthlyInr: 0,
    annualInr: 0,
    usdHint: "$0 forever",
    summary: "Baseline CareerScore™ diagnostic, Skill Engine roadmaps, and starter drills.",
    features: [
      "CareerScore™ 4-Pillar Hub",
      "3 Dual-Mode ATS Resume Scans / mo",
      "Core Skill Engine Roadmaps & 30-Mark Quizzes",
      "Daily Challenge 30-Day Streak Cycle",
      "Global Cohort Leaderboard & Achievements",
    ],
  },
  {
    id: "starter",
    name: "Starter",
    monthlyInr: 199,
    annualInr: 1990,
    usdHint: "~$2.50 / mo",
    summary: "Expanded Aptitude, SQL, and Resume Workbench capacity for active placement prep.",
    features: [
      "Everything in Free",
      "15 Role-Based ATS Scans / mo",
      "Full Aptitude & SQL Placement Question Bank",
      "Live A4 Resume Builder & AI Content Studio",
      "5 Voice Practice Speaking Scenarios / mo",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    badge: "Most Popular",
    monthlyInr: 499,
    annualInr: 3999,
    usdHint: "~$6 / mo · Annual ₹3,999",
    summary: "Unlimited AI Interview Studio, Voice Practice Lab, custom Skill Tracks, and Sphere AI Mentor.",
    highlighted: true,
    features: [
      "Unlimited 15-Minute AI Mock & Video Interviews",
      "Unlimited Role-Based ATS Scans & Instant Fixes",
      "All 10-Level Vocabulary & Speed Drill Tracks",
      "24/7 Profile-Grounded Sphere AI Career Mentor",
      "50-Mark Mastery Benchmarks & Priority Support",
    ],
  },
];

export const billingFaqs = [
  {
    q: "How does Razorpay billing and plan activation work?",
    a: "All paid CareerSphereAI plans use signature-verified Razorpay checkout in INR (cards, UPI, netbanking). Your workspace upgrades automatically immediately after payment confirmation.",
  },
  {
    q: "Can I cancel my Starter or Pro subscription anytime?",
    a: "Yes. You can cancel in one click from Settings → Subscription & Billing with zero lock-in; your Pro access continues until the end of the current billing period.",
  },
  {
    q: "Can I unlock Pro access without paying?",
    a: "Yes! Through the Refer & Earn program, inviting peers unlocks automatic 7-Day Pro Trial (1 friend), 1-Month Pro (3 friends), 6-Month Pro (10 friends), and Lifetime Pro Access (25 friends).",
  },
  {
    q: "Do I need a credit card to start on the Free tier?",
    a: "No credit card is required. Create your account and immediately access CareerScore™, Skill Engine roadmaps, Daily Challenges, and the Global Leaderboard.",
  },
];

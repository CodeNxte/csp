export type PlanId = "free" | "pro_monthly" | "pro_yearly" | "pro";

export interface PlanDefinition {
  id: PlanId;
  name: string;
  price: number;
  priceInr: number;
  priceUsd: number;
  interval: "forever" | "month" | "year";
  limits: {
    resumes: number;
    chats: number;
    interviews: number;
  };
  features: string[];
}

export const PLANS: Record<PlanId, PlanDefinition> = {
  free: {
    id: "free",
    name: "Starter Free",
    price: 0,
    priceInr: 0,
    priceUsd: 0,
    interval: "forever",
    limits: { resumes: 2, chats: 15, interviews: 3 },
    features: [
      "CareerScore diagnostic & Skill Engine",
      "Aptitude practice tests & roadmaps",
      "Starter Resume Workbench & ATS scan",
      "Daily Challenge & Cohort Leaderboard",
    ],
  },
  pro: {
    id: "pro",
    name: "Pro Career Accelerator",
    price: 499,
    priceInr: 499,
    priceUsd: 9,
    interval: "month",
    limits: { resumes: -1, chats: -1, interviews: -1 },
    features: [
      "Unlimited AI Mock Interviews & Voice Practice",
      "Unlimited Resume JD Optimizer & DOCX/PDF exports",
      "Priority Sphere AI Mentor & Custom Roadmaps",
      "Full Aptitude & Skill Question Banks",
    ],
  },
  pro_monthly: {
    id: "pro_monthly",
    name: "Pro Monthly",
    price: 499,
    priceInr: 499,
    priceUsd: 9,
    interval: "month",
    limits: { resumes: -1, chats: -1, interviews: -1 },
    features: [
      "Unlimited AI Mock Interviews & Voice Practice",
      "Unlimited Resume JD Optimizer & DOCX/PDF exports",
      "Priority Sphere AI Mentor & Custom Roadmaps",
    ],
  },
  pro_yearly: {
    id: "pro_yearly",
    name: "Pro Yearly",
    price: 3999,
    priceInr: 3999,
    priceUsd: 79,
    interval: "year",
    limits: { resumes: -1, chats: -1, interviews: -1 },
    features: [
      "Everything in Pro Monthly",
      "Save 33% on annual billing",
      "Downloadable CareerScore & Verified Certificates",
    ],
  },
};

export interface BadgeCatalogItem {
  id: string;
  badgeId: string;
  name: string;
  description: string;
  category: string;
  icon: string;
  xpReward: number;
}

export const XP_LEVELS = [
  { level: "Beginner", minXp: 0, color: "#94A3B8" },
  { level: "Hustler", minXp: 500, color: "#2563EB" },
  { level: "CareerPro", minXp: 2000, color: "#2563EB" },
  { level: "Elite", minXp: 5000, color: "#2563EB" },
];

export const BADGES: BadgeCatalogItem[] = [
  {
    id: "first_steps",
    badgeId: "first_steps",
    name: "First Steps",
    description: "Completed your first learning activity or assessment on CareerSphereAI.",
    category: "Onboarding",
    icon: "Compass",
    xpReward: 50,
  },
  {
    id: "aptitude_ace",
    badgeId: "aptitude_ace",
    name: "Aptitude Ace",
    description: "Scored 80%+ on an Aptitude Practice test.",
    category: "Aptitude",
    icon: "Brain",
    xpReward: 100,
  },
  {
    id: "skill_builder",
    badgeId: "skill_builder",
    name: "Skill Builder",
    description: "Passed a Skill Engine milestone test with 75%+ accuracy.",
    category: "Skills",
    icon: "Layers",
    xpReward: 100,
  },
  {
    id: "ats_ready",
    badgeId: "ats_ready",
    name: "ATS Ready",
    description: "Achieved an ATS compatibility score of 75 or higher.",
    category: "Resume",
    icon: "FileCheck2",
    xpReward: 120,
  },
  {
    id: "voice_confident",
    badgeId: "voice_confident",
    name: "Voice Confident",
    description: "Completed 3 Voice Practice or Mock Interview sessions.",
    category: "Communication",
    icon: "Mic",
    xpReward: 120,
  },
  {
    id: "streak_7",
    badgeId: "streak_7",
    name: "7-Day Momentum",
    description: "Maintained a 7-day learning streak across the platform.",
    category: "Consistency",
    icon: "Flame",
    xpReward: 150,
  },
  {
    id: "referral_champion",
    badgeId: "referral_champion",
    name: "Community Builder",
    description: "Successfully invited a peer using your referral link.",
    category: "Community",
    icon: "Gift",
    xpReward: 200,
  },
  {
    id: "career_ready_80",
    badgeId: "career_ready_80",
    name: "CareerReady 80+",
    description: "Reached an overall CareerScore of 80 or above.",
    category: "Mastery",
    icon: "Award",
    xpReward: 250,
  },
];

export function levelFor(xpInput: number | bigint) {
  const xp = Number(xpInput ?? 0);
  const safeXp = Number.isFinite(xp) && xp > 0 ? Math.floor(xp) : 0;
  let level = 1;
  let threshold = 0;
  let span = 250;
  while (safeXp >= threshold + span) {
    threshold += span;
    level += 1;
    span = Math.round(span * 1.25);
  }
  const intoLevel = safeXp - threshold;
  const percent = Math.min(100, Math.max(0, Math.round((intoLevel / span) * 100)));
  return {
    level,
    xp: safeXp,
    intoLevel,
    needed: span,
    percent,
    nextLevelXp: threshold + span,
  };
}

export type PlanId = "free" | "starter" | "pro" | "pro_annual";

export interface PlanDefinition {
  id: PlanId;
  name: string;
  interval: string;
  price: number;
  priceInr: number;
  durationDays: number;
  atsScansPerMonth: number;
  mockInterviewsPerMonth: number;
  limits: {
    atsScans: number;
    mockInterviews: number;
    mentorMessages: number;
    voiceSessions: number;
    resumes: number;
    [key: string]: number;
  };
}

export const PLANS: Record<string, PlanDefinition> = {
  free: {
    id: "free",
    name: "Free",
    interval: "forever",
    price: 0,
    priceInr: 0,
    durationDays: 0,
    atsScansPerMonth: 3,
    mockInterviewsPerMonth: 2,
    limits: { atsScans: 3, mockInterviews: 2, mentorMessages: 25, voiceSessions: 3, resumes: 2 },
  },
  starter: {
    id: "starter",
    name: "Starter",
    interval: "month",
    price: 199,
    priceInr: 199,
    durationDays: 30,
    atsScansPerMonth: 15,
    mockInterviewsPerMonth: 10,
    limits: { atsScans: 15, mockInterviews: 10, mentorMessages: 100, voiceSessions: 15, resumes: 10 },
  },
  pro: {
    id: "pro",
    name: "Pro",
    interval: "month",
    price: 499,
    priceInr: 499,
    durationDays: 30,
    atsScansPerMonth: 999,
    mockInterviewsPerMonth: 999,
    limits: { atsScans: 999, mockInterviews: 999, mentorMessages: 999, voiceSessions: 999, resumes: 50 },
  },
  pro_annual: {
    id: "pro_annual",
    name: "Pro Annual",
    interval: "year",
    price: 3999,
    priceInr: 3999,
    durationDays: 365,
    atsScansPerMonth: 999,
    mockInterviewsPerMonth: 999,
    limits: { atsScans: 999, mockInterviews: 999, mentorMessages: 999, voiceSessions: 999, resumes: 100 },
  },
};

export interface BadgeCatalogSeed {
  id: string;
  name: string;
  description: string;
  category: string;
  icon: string;
  xp: number;
  xpReward: number;
  tier: string;
}

export const BADGES: BadgeCatalogSeed[] = [
  {
    id: "quick-learner",
    name: "Quick Learner",
    description: "Completed your first timed baseline assessment with verified accuracy.",
    category: "Achievements",
    icon: "star",
    xp: 50,
    xpReward: 50,
    tier: "Bronze",
  },
  {
    id: "top-performer",
    name: "Top Performer",
    description: "Reached Top 3 in the Global Cohort XP Rankings.",
    category: "Credentials",
    icon: "crown",
    xp: 50,
    xpReward: 50,
    tier: "Silver",
  },
  {
    id: "skill-master",
    name: "Skill Master",
    description: "Scored 88% on your Dual-Mode Resume ATS Diagnostic scan.",
    category: "Badges",
    icon: "trophy",
    xp: 25,
    xpReward: 25,
    tier: "Bronze",
  },
  {
    id: "full-stack-pioneer",
    name: "Full-Stack Pioneer",
    description: "Mapped your baseline skills and target role roadmap in Skill Engine.",
    category: "Credentials",
    icon: "code",
    xp: 25,
    xpReward: 25,
    tier: "Bronze",
  },
];

export function levelFor(xp: number): { level: string; name: string; title: string; nextXp: number } {
  if (xp >= 3000) return { level: "Champion", name: "Champion", title: "Champion", nextXp: 5000 };
  if (xp >= 800) return { level: "Hustler", name: "Hustler", title: "Hustler", nextXp: 3000 };
  if (xp >= 300) return { level: "Builder", name: "Builder", title: "Builder", nextXp: 800 };
  return { level: "Beginner", name: "Beginner", title: "Beginner", nextXp: 300 };
}

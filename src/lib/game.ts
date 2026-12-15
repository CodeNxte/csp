/** Shared game constants - TypeScript port of server/src/config/constants.js (PLANS, XP_LEVELS, BADGES). */

export const PLANS = {
  free: {
    id: "free",
    name: "Free",
    price: 0,
    interval: "month",
    features: ["3 resumes", "5 AI chats/month", "3 interviews/month", "Basic analytics"],
    limits: { resumes: 3, chats: 5, interviews: 3, downloads: 5 },
  },
  starter: {
    id: "starter",
    name: "Starter",
    price: 199,
    interval: "month",
    features: ["10 resumes", "20 AI chats/day", "10 interviews/month", "Advanced ATS scan", "All templates", "Skill diagnostics"],
    limits: { resumes: 10, chats: -1, interviews: 10, downloads: 20 },
  },
  pro: {
    id: "pro",
    name: "Pro",
    price: 499,
    interval: "month",
    features: ["Unlimited resumes", "Unlimited AI chats", "Unlimited interviews", "Advanced analytics", "PDF & DOCX export", "Priority support"],
    limits: { resumes: -1, chats: -1, interviews: -1, downloads: -1 },
  },
  pro_annual: {
    id: "pro_annual",
    name: "Pro Annual",
    price: 3999,
    interval: "year",
    features: ["Everything in Pro", "Billed yearly - save 33%", "Unlimited resumes", "Unlimited AI chats", "Unlimited interviews", "Priority support"],
    limits: { resumes: -1, chats: -1, interviews: -1, downloads: -1 },
  },
} as const;

export type PlanId = keyof typeof PLANS;

export const XP_LEVELS = [
  { level: "Beginner", minXp: 0, color: "#94A3B8" },
  { level: "Hustler", minXp: 500, color: "#2563EB" },
  { level: "CareerPro", minXp: 2000, color: "#2563EB" },
  { level: "Elite", minXp: 5000, color: "#2563EB" },
];

export function levelFor(xp: number): { level: string; minXp: number; nextMinXp: number | null; progress: number } {
  let current = XP_LEVELS[0];
  let next: { minXp: number } | null = null;
  for (let i = 0; i < XP_LEVELS.length; i++) {
    if (xp >= XP_LEVELS[i].minXp) {
      current = XP_LEVELS[i];
      next = XP_LEVELS[i + 1] ?? null;
    }
  }
  const progress = next ? Math.min(1, (xp - current.minXp) / (next.minXp - current.minXp)) : 1;
  return { level: current.level, minXp: current.minXp, nextMinXp: next?.minXp ?? null, progress };
}

/**
 * Canonical badge catalog - the single definition of every badge the app can
 * award. `prisma/seed.ts` mirrors this into the `Achievement` table (the
 * admin-managed catalog), and `/api/content/achievements` + `/api/gamify/badges`
 * fall back to this list when the table is empty. Ids must stay stable: they
 * are the foreign keys `badge_unlocks` rows point at.
 */
export const BADGES = [
  { id: "first_quiz", name: "First Quiz", description: "Complete your first assessment", icon: "🎯", xpReward: 25, category: "milestone" },
  { id: "first_aptitude", name: "Aptitude Starter", description: "Complete your first aptitude test", icon: "🧮", xpReward: 25, category: "milestone" },
  { id: "first_skill_test", name: "Skill Tester", description: "Complete your first skill test", icon: "🛠️", xpReward: 25, category: "milestone" },
  { id: "first_interview", name: "First Interview", description: "Complete your first interview", icon: "🎤", xpReward: 25, category: "milestone" },
  { id: "first_resume", name: "First Draft", description: "Created your first resume", icon: "📄", xpReward: 50, category: "milestone" },
  { id: "perfect_score", name: "Perfect Score", description: "Score 100% on any test", icon: "💯", xpReward: 100, category: "excellence" },
  { id: "streak_3", name: "Getting Started", description: "3-day learning streak", icon: "🔥", xpReward: 25, category: "streak" },
  { id: "streak_7", name: "Week Warrior", description: "7-day learning streak", icon: "🔥", xpReward: 200, category: "streak" },
  { id: "streak_30", name: "Monthly Champion", description: "30-day learning streak", icon: "💪", xpReward: 500, category: "streak" },
  { id: "aptitude_10", name: "Question Crusher", description: "Answer 10 aptitude questions", icon: "📚", xpReward: 50, category: "aptitude" },
  { id: "aptitude_100", name: "Aptitude Veteran", description: "Answer 100 aptitude questions", icon: "🎓", xpReward: 150, category: "aptitude" },
  { id: "aptitude_ace", name: "Aptitude Ace", description: "Scored 90%+ on an aptitude test", icon: "🧠", xpReward: 100, category: "aptitude" },
  { id: "resume_score_90", name: "ATS Ready", description: "Reach a 90+ ATS score", icon: "⚡", xpReward: 100, category: "resume" },
  { id: "fast_learner", name: "Fast Learner", description: "Complete 3 activities in a single day", icon: "🚀", xpReward: 50, category: "consistency" },
  { id: "skill_mastery", name: "Skill Master", description: "Score 80%+ on the 50-question final assessment and complete the mastery loop", icon: "🎓", xpReward: 300, category: "excellence" },
];

/**
 * Pure domain calculations for CareerScore™, Referral Milestones, Leaderboard Sorting,
 * and Achievement Tier Progression — decoupled from UI components for unit testing.
 */

export interface CareerScorePillars {
  skill: number;
  ats: number;
  communication: number;
  aptitude: number;
}

export interface CareerScoreSummary {
  overall: number;
  total: number;
  status: "Strong" | "Building" | "Needs Focus";
  highestLeverage: {
    key: keyof CareerScorePillars;
    label: string;
    score: number;
    weightLabel: string;
    href: string;
  };
  strengths: Array<{ key: keyof CareerScorePillars; label: string; score: number; href: string }>;
  focusAreas: Array<{ key: keyof CareerScorePillars; label: string; score: number; href: string }>;
}

const PILLAR_META: Record<
  keyof CareerScorePillars,
  { label: string; weight: number; weightLabel: string; href: string }
> = {
  skill: { label: "Skill Score", weight: 0.5, weightLabel: "50% Weight", href: "/skills" },
  ats: { label: "Resume ATS Score", weight: 1 / 6, weightLabel: "16.7% Weight", href: "/ats-check" },
  communication: {
    label: "Communication Score",
    weight: 1 / 6,
    weightLabel: "16.7% Weight",
    href: "/voice",
  },
  aptitude: {
    label: "Aptitude Score",
    weight: 1 / 6,
    weightLabel: "16.7% Weight",
    href: "/aptitude",
  },
};

export function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

/**
 * Canonical CareerSphereAI formula:
 * round(Skill * 0.5 + avg(ATS, Communication, Aptitude) * 0.5)
 */
export function computeCareerScore(pillars: CareerScorePillars): CareerScoreSummary {
  const skill = clampScore(pillars.skill);
  const ats = clampScore(pillars.ats);
  const communication = clampScore(pillars.communication);
  const aptitude = clampScore(pillars.aptitude);

  const coreAvg = (ats + communication + aptitude) / 3;
  const overall = Math.round(skill * 0.5 + coreAvg * 0.5);
  const status: CareerScoreSummary["status"] =
    overall >= 70 ? "Strong" : overall >= 45 ? "Building" : "Needs Focus";

  const entries: Array<{
    key: keyof CareerScorePillars;
    label: string;
    score: number;
    weight: number;
    weightLabel: string;
    href: string;
    headroomImpact: number;
  }> = (["skill", "ats", "communication", "aptitude"] as const).map((key) => {
    const score = { skill, ats, communication, aptitude }[key];
    const meta = PILLAR_META[key];
    return {
      key,
      label: meta.label,
      score,
      weight: meta.weight,
      weightLabel: meta.weightLabel,
      href: meta.href,
      headroomImpact: (100 - score) * meta.weight,
    };
  });

  const highest = [...entries].sort((a, b) => b.headroomImpact - a.headroomImpact)[0];

  return {
    overall,
    total: overall,
    status,
    highestLeverage: {
      key: highest.key,
      label: highest.label,
      score: highest.score,
      weightLabel: highest.weightLabel,
      href: highest.href,
    },
    strengths: entries
      .filter((e) => e.score >= 70)
      .map(({ key, label, score, href }) => ({ key, label, score, href })),
    focusAreas: entries
      .filter((e) => e.score < 70)
      .map(({ key, label, score, href }) => ({ key, label, score, href })),
  };
}

export interface ReferralMilestone {
  id: string;
  target: number;
  title: string;
  subtitle: string;
  achieved: boolean;
  remaining: number;
}

export function computeReferralProgress(completedReferrals: number) {
  const safeCount = Math.max(0, Math.floor(completedReferrals));
  const tiers = [
    { id: "trial", target: 1, title: "7-Day Pro Trial", subtitle: "Instant feature trial unlock" },
    { id: "month", target: 3, title: "1-Month Pro", subtitle: "Full studio & mock access" },
    { id: "six-month", target: 10, title: "6-Month Pro", subtitle: "Accelerated career sprint" },
    { id: "lifetime", target: 25, title: "Lifetime Pro Access", subtitle: "Permanent platform unlocked" },
  ];

  const milestones: ReferralMilestone[] = tiers.map((t) => ({
    ...t,
    achieved: safeCount >= t.target,
    remaining: Math.max(0, t.target - safeCount),
  }));

  const nextMilestone = milestones.find((m) => !m.achieved) ?? milestones[milestones.length - 1];
  const progressPct = nextMilestone.achieved
    ? 100
    : Math.min(100, Math.round((safeCount / nextMilestone.target) * 100));

  return { milestones, nextMilestone, progressPct };
}

export interface LeaderboardEntry {
  id: number;
  name: string;
  role: string;
  level: string;
  xp: number;
  consistency: number;
  careerScore: number;
  isCurrentUser?: boolean;
  avatarBg: string;
  initials: string;
}

export type LeaderboardSortKey = "xp_desc" | "career_score_desc" | "consistency_desc";

export function sortLeaderboard(
  entries: LeaderboardEntry[],
  sortBy: LeaderboardSortKey,
): Array<LeaderboardEntry & { rank: number }> {
  const sorted = [...entries].sort((a, b) => {
    if (sortBy === "career_score_desc") {
      return b.careerScore - a.careerScore || b.xp - a.xp;
    }
    if (sortBy === "consistency_desc") {
      return b.consistency - a.consistency || b.xp - a.xp;
    }
    return b.xp - a.xp || b.consistency - a.consistency;
  });
  return sorted.map((item, idx) => ({ ...item, rank: idx + 1 }));
}

export interface AchievementItem {
  id: string;
  title: string;
  description: string;
  category: "Achievements" | "Credentials" | "Badges";
  tier: "Bronze" | "Silver" | "Gold" | "Platinum";
  xpReward: number;
  earned: boolean;
  inProgress?: boolean;
  color: "purple" | "blue" | "emerald" | "amber" | "indigo" | "violet";
  iconKey: "star" | "trophy" | "code" | "chart" | "crown" | "grad" | "mic" | "check" | "medal" | "shield";
}

export function summarizeAchievements(items: AchievementItem[]) {
  const earned = items.filter((i) => i.earned);
  const inProgress = items.filter((i) => !i.earned && i.inProgress);
  const locked = items.filter((i) => !i.earned && !i.inProgress);
  const earnedXp = earned.reduce((acc, i) => acc + i.xpReward, 0);
  const pct = items.length ? Math.round((earned.length / items.length) * 100) : 0;

  const tiers = (["Bronze", "Silver", "Gold", "Platinum"] as const).map((tier) => {
    const inTier = items.filter((i) => i.tier === tier);
    const earnedInTier = inTier.filter((i) => i.earned).length;
    return {
      tier,
      earned: earnedInTier,
      total: inTier.length,
    };
  });

  return {
    earnedCount: earned.length,
    inProgressCount: inProgress.length,
    lockedCount: locked.length,
    totalCount: items.length,
    earnedXp,
    unlockedPct: pct,
    tiers,
  };
}

"use client";
/* Achievement badges are fetched from backend API with offline luxury fallbacks */
import { contentService } from "@/services/content.service";
import {
  Award, TrendingUp, FileText, Mic, Brain, Zap, Star, Target,
  GraduationCap, Crown, Shield, CheckCircle2,
  type LucideIcon,
} from "lucide-react";
import type { ContentItem } from "@/types";

export type AchievementTier = "Bronze" | "Silver" | "Gold" | "Platinum";

export interface Badge extends Omit<ContentItem, "id"> {
  /**
   * Numeric id from the API or stable string slug for default catalog.
   */
  id: number | string;
  name: string;
  description: string;
  /** Emoji key or slug resolved to a lucide icon via `getBadgeIcon`. */
  icon: string;
  xpReward: number;
  category: string;
  earned: boolean;
  progress: number;
  tier?: AchievementTier;
  unlockHint?: string;
  credentialCode?: string;
}

// Icon mapping for badges
const iconMap: Record<string, LucideIcon> = {
  "🎯": Target,
  "⭐": Star,
  "🔥": Zap,
  "🏆": Award,
  "🎤": Mic,
  "📚": Brain,
  "📄": FileText,
  "🥇": TrendingUp,
  "⚡": Zap,
  "🎓": GraduationCap,
  "👑": Crown,
  "🛡️": Shield,
  "✅": CheckCircle2,
};

// Default badges library with Tiers, 50-mark final tests, speaking milestones & credentials
export const allBadges: Badge[] = [
  // ── Bronze Tier: Foundational Milestones ──
  {
    id: "first-quiz",
    name: "First Steps",
    description: "Complete your first assessment quiz",
    icon: "🎯",
    xpReward: 50,
    category: "Getting Started",
    tier: "Bronze",
    unlockHint: "Take any foundational diagnostic assessment",
    earned: true,
    progress: 100,
  },
  {
    id: "first-resume",
    name: "Resume Architect",
    description: "Build and analyze your first resume draft",
    icon: "📄",
    xpReward: 50,
    category: "Resume",
    tier: "Bronze",
    unlockHint: "Create a resume using the Resume Builder",
    earned: true,
    progress: 100,
  },
  {
    id: "streak-7",
    name: "Week Warrior",
    description: "Maintain a continuous 7-day learning streak",
    icon: "🔥",
    xpReward: 150,
    category: "Consistency",
    tier: "Bronze",
    unlockHint: "Log in and complete at least one activity daily for 7 days",
    earned: true,
    progress: 100,
  },

  // ── Silver Tier: Practitioner & Speaking Milestones ──
  {
    id: "interview-5",
    name: "Interview Ready",
    description: "Complete 5 mock interviews with Sphere",
    icon: "🎤",
    xpReward: 250,
    category: "Interview Prep",
    tier: "Silver",
    unlockHint: "Complete 5 live voice rehearsals in Interview Studio",
    earned: true,
    progress: 100,
  },
  {
    id: "fluency-pioneer",
    name: "Fluency Pioneer",
    description: "Record 10+ minutes of evaluated speech in Live Speaking",
    icon: "🎤",
    xpReward: 200,
    category: "Speaking Milestones",
    tier: "Silver",
    unlockHint: "Engage in evaluated conversational practice in Voice Practice",
    earned: false,
    progress: 60,
  },
  {
    id: "aptitude-100",
    name: "Aptitude Ace",
    description: "Answer 100 aptitude questions correctly",
    icon: "🎯",
    xpReward: 300,
    category: "Aptitude",
    tier: "Silver",
    unlockHint: "Practice quantitative and logical aptitude in Aptitude Prep",
    earned: false,
    progress: 45,
  },
  {
    id: "fast-learner",
    name: "Fast Learner",
    description: "Complete 3 distinct challenges in one day",
    icon: "⚡",
    xpReward: 150,
    category: "Speed",
    tier: "Silver",
    unlockHint: "Finish 3 exercises across skills, aptitude, and voice in 24 hours",
    earned: false,
    progress: 66,
  },

  // ── Gold Tier: 50-Mark Final Tests & Executive Badges ──
  {
    id: "skill-mastery-50",
    name: "50-Mark Benchmark Master",
    description: "Score 80%+ on the comprehensive 50-question final assessment",
    icon: "🎓",
    xpReward: 350,
    category: "50-Mark Final Tests",
    tier: "Gold",
    unlockHint: "Clear the 50-mark final technical assessment with 80%+ score",
    credentialCode: "CERT-50M-MST",
    earned: false,
    progress: 30,
  },
  {
    id: "algorithms-50",
    name: "Algorithms 50/50 Perfectionist",
    description: "Clear full 50-question algorithmic benchmark without errors",
    icon: "⭐",
    xpReward: 400,
    category: "50-Mark Final Tests",
    tier: "Gold",
    unlockHint: "Score 100% on the 50-question Algorithms Final Benchmark",
    credentialCode: "CERT-ALG-50",
    earned: false,
    progress: 0,
  },
  {
    id: "pronunciation-master",
    name: "Grammar & Verbal Master",
    description: "Complete a 5-minute speaking session with zero grammar flaws",
    icon: "🏆",
    xpReward: 250,
    category: "Speaking Milestones",
    tier: "Gold",
    unlockHint: "Complete a 5-minute voice scenario with 0 grammar flags",
    earned: false,
    progress: 0,
  },
  {
    id: "streak-30",
    name: "Monthly Master",
    description: "Maintain a flawless 30-day learning streak",
    icon: "🏆",
    xpReward: 500,
    category: "Consistency",
    tier: "Gold",
    unlockHint: "Keep your daily learning streak active for 30 consecutive days",
    earned: false,
    progress: 23,
  },
  {
    id: "resume-score-90",
    name: "ATS 90+ Pro",
    description: "Achieve an elite 90+ ATS resume optimization score",
    icon: "📄",
    xpReward: 200,
    category: "Resume",
    tier: "Gold",
    unlockHint: "Score 90 or above on the ATS Check analyzer",
    earned: false,
    progress: 85,
  },

  // ── Platinum Tier: Executive Credentials ──
  {
    id: "system-architect-cred",
    name: "System Architect Credential",
    description: "Demonstrate enterprise architecture, caching, and database mastery",
    icon: "👑",
    xpReward: 500,
    category: "Earned Credentials",
    tier: "Platinum",
    unlockHint: "Complete System Design scenario evaluations and 50-mark test",
    credentialCode: "CRED-SYS-ARCH",
    earned: false,
    progress: 0,
  },
  {
    id: "leaderboard-top-10",
    name: "Top 10 Leaderboard",
    description: "Reach the top 10 on the global XP Leaderboard",
    icon: "🥇",
    xpReward: 500,
    category: "Leadership",
    tier: "Platinum",
    unlockHint: "Climb into the top 10 rankings on the global XP Leaderboard",
    earned: false,
    progress: 0,
  },
];

// Get icon component for a badge
export const getBadgeIcon = (iconName: string): LucideIcon => iconMap[iconName] ?? Award;

// Fetch badges from API with fallback
export const fetchBadges = async (): Promise<Badge[]> => {
  try {
    const res = await contentService.getAchievements();
    type ApiBadge = {
      id: string | number;
      title: string;
      description: string;
      category: string;
      icon: string | null;
      xpReward: number;
      earned: boolean;
      progress: number;
      tier?: AchievementTier;
      unlockHint?: string;
    };
    const data = (res.data?.data ?? (res as unknown)) as ApiBadge[];
    const list = Array.isArray(data) ? data : [];
    if (!list.length) return allBadges;

    return list.map((badge) => {
      // Find fallback metadata like tier or unlockHint if not present from backend
      const fallback = allBadges.find((b) => String(b.id) === String(badge.id) || b.name === badge.title);
      return {
        id: badge.id,
        name: badge.title,
        description: badge.description,
        icon: badge.icon ?? fallback?.icon ?? "🏆",
        xpReward: badge.xpReward,
        category: badge.category || fallback?.category || "General",
        earned: Boolean(badge.earned),
        progress: typeof badge.progress === "number" ? badge.progress : badge.earned ? 100 : 0,
        tier: badge.tier || fallback?.tier || "Bronze",
        unlockHint: badge.unlockHint || fallback?.unlockHint,
        credentialCode: fallback?.credentialCode,
      };
    });
  } catch {
    return allBadges;
  }
};

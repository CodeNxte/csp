"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AchievementItem, CareerScorePillars, LeaderboardEntry } from "@/lib/career-metrics";

export interface ActivityRecord {
  id: string;
  title: string;
  timeAgo: string;
  type: "completed" | "started" | "badge";
  href: string;
}

export interface ReferralPeerRecord {
  id: string;
  friendName: string;
  email: string;
  status: "completed" | "pending";
  xpAwarded: number;
  joinedAt: string;
}

export interface NotificationRecord {
  id: string;
  title: string;
  body: string;
  timeAgo: string;
  unread: boolean;
  category: "Score" | "Milestone" | "Interview" | "System";
  href: string;
}

export interface MentorMessage {
  id: string;
  role: "assistant" | "user";
  text: string;
  timestamp: string;
}

export interface AtsScanHistoryItem {
  id: string;
  fileName: string;
  mode: "General" | "Role-Based";
  targetRole: string;
  score: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  createdAt: string;
}

export interface WorkspaceState {
  user: {
    name: string;
    fullName: string;
    email: string;
    username: string;
    targetRole: string;
    plan: "Free" | "Starter" | "Pro" | "Pro Annual";
    xp: number;
    streakDays: number;
    consistency: number;
    level: string;
    skills: Array<{ name: string; level: "Beginner" | "Intermediate" | "Advanced"; verified?: boolean; score?: number }>;
    location: string;
    bio: string;
    githubUrl: string;
    linkedinUrl: string;
    selectedVoice: string;
  };
  pillars: CareerScorePillars;
  overviewCareerScore: number;
  lastRecalculatedLabel: string;
  assessmentsCompleted: number;
  referralCode: string;
  totalInvited: number;
  pendingClaims: number;
  completedReferrals: number;
  referralXpEarned: number;
  claimedPeerCode: string | null;
  referredPeers: ReferralPeerRecord[];
  leaderboard: LeaderboardEntry[];
  achievements: AchievementItem[];
  activities: ActivityRecord[];
  notifications: NotificationRecord[];
  mentorMessages: MentorMessage[];
  atsHistory: AtsScanHistoryItem[];
  savedRoles: string[];
  completedChallenges: number[];
  sidebarOpenMobile: boolean;

  // Actions
  setSidebarOpenMobile: (open: boolean) => void;
  recalculateScore: () => void;
  updatePillar: (key: keyof CareerScorePillars, score: number) => void;
  claimReferralCode: (code: string) => { ok: boolean; message: string };
  addSkill: (name: string, level: "Beginner" | "Intermediate" | "Advanced") => void;
  removeSkill: (name: string) => void;
  updateProfile: (patch: Partial<WorkspaceState["user"]>) => void;
  addAtsScan: (scan: AtsScanHistoryItem) => void;
  addMentorMessage: (userText: string) => void;
  toggleSavedRole: (roleTitle: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  completeDailyChallenge: (day: number) => void;
  addActivity: (item: Omit<ActivityRecord, "id">) => void;
}

const INITIAL_LEADERBOARD: LeaderboardEntry[] = [
  { id: 1, name: "Abarna", role: "Frontend developer", level: "Champion", xp: 3505, consistency: 25, careerScore: 29, avatarBg: "linear-gradient(135deg,#60A5FA,#818CF8)", initials: "AB" },
  { id: 2, name: "SURESH S", role: "Full Stack Developer", level: "Hustler", xp: 1090, consistency: 100, careerScore: 27, isCurrentUser: true, avatarBg: "linear-gradient(135deg,#3B82F6,#6366F1)", initials: "SS" },
  { id: 3, name: "Rabiyathul Basiriya A", role: "Developer", level: "Hustler", xp: 845, consistency: 100, careerScore: 27, avatarBg: "linear-gradient(135deg,#A855F7,#EC4899)", initials: "RB" },
  { id: 4, name: "Rohit", role: "Full stack dev · Beginner", level: "Beginner", xp: 365, consistency: 27, careerScore: 44, avatarBg: "linear-gradient(135deg,#38BDF8,#3B82F6)", initials: "RO" },
  { id: 5, name: "Keerthana", role: "Html and c · Beginner", level: "Beginner", xp: 90, consistency: 100, careerScore: 38, avatarBg: "linear-gradient(135deg,#818CF8,#A855F7)", initials: "KE" },
  { id: 6, name: "Aarthi", role: "Full stack developer · Beginner", level: "Beginner", xp: 85, consistency: 100, careerScore: 52, avatarBg: "linear-gradient(135deg,#6366F1,#D946EF)", initials: "AA" },
  { id: 7, name: "Easwari", role: "HTML · Beginner", level: "Beginner", xp: 85, consistency: 100, careerScore: 34, avatarBg: "linear-gradient(135deg,#3B82F6,#8B5CF6)", initials: "EA" },
  { id: 8, name: "OLAMIDE BEWAJI", role: "Customer Service Representative · Beginner", level: "Beginner", xp: 85, consistency: 100, careerScore: 49, avatarBg: "linear-gradient(135deg,#10B981,#3B82F6)", initials: "OB" },
  { id: 9, name: "B. Harshavarthiny", role: "Software Engineer · Beginner", level: "Beginner", xp: 10, consistency: 100, careerScore: 31, avatarBg: "linear-gradient(135deg,#F59E0B,#EC4899)", initials: "BH" },
  { id: 10, name: "KAVIYA S", role: "Software Engineer · Beginner", level: "Beginner", xp: 10, consistency: 100, careerScore: 28, avatarBg: "linear-gradient(135deg,#6366F1,#38BDF8)", initials: "KS" },
  { id: 11, name: "Hariharan M", role: "Software Engineer · Beginner", level: "Beginner", xp: 10, consistency: 100, careerScore: 33, avatarBg: "linear-gradient(135deg,#2563EB,#7C3AED)", initials: "HM" },
  { id: 12, name: "Sandhiya Sd", role: "Software Engineer · Beginner", level: "Beginner", xp: 10, consistency: 100, careerScore: 25, avatarBg: "linear-gradient(135deg,#8B5CF6,#EC4899)", initials: "SD" },
  { id: 13, name: "Dhivyabharathi", role: "Software Engineer · Beginner", level: "Beginner", xp: 10, consistency: 100, careerScore: 26, avatarBg: "linear-gradient(135deg,#0EA5E9,#6366F1)", initials: "DB" },
];

const SHOWCASE_SEED: AchievementItem[] = [
  { id: "quick-learner", title: "Quick Learner", description: "Completed your first timed baseline assessment with verified accuracy.", category: "Achievements", tier: "Bronze", xpReward: 50, earned: true, color: "purple", iconKey: "star" },
  { id: "top-performer", title: "Top Performer", description: "Reached Top 3 in the Global Cohort XP Rankings.", category: "Credentials", tier: "Silver", xpReward: 50, earned: true, color: "amber", iconKey: "crown" },
  { id: "skill-master", title: "Skill Master", description: "Scored 88% on your Dual-Mode Resume ATS Diagnostic scan.", category: "Badges", tier: "Bronze", xpReward: 25, earned: true, color: "blue", iconKey: "trophy" },
  { id: "code-craft", title: "Full-Stack Pioneer", description: "Mapped your baseline skills and target role roadmap in Skill Engine.", category: "Credentials", tier: "Bronze", xpReward: 25, earned: true, color: "emerald", iconKey: "code" },
  { id: "streak-builder", title: "Momentum Builder", description: "Maintain a 7-day active study and interview practice streak.", category: "Achievements", tier: "Bronze", xpReward: 100, earned: false, inProgress: true, color: "indigo", iconKey: "chart" },
  { id: "voice-fluency", title: "Fluency Pioneer", description: "Complete 5 Speaking Mock scenarios above 80% phonetic clarity.", category: "Credentials", tier: "Silver", xpReward: 150, earned: false, inProgress: true, color: "violet", iconKey: "mic" },
  { id: "aptitude-ace", title: "Aptitude Strategist", description: "Solve 100 Quantitative, Logical, and Verbal aptitude problems.", category: "Badges", tier: "Bronze", xpReward: 120, earned: false, inProgress: true, color: "blue", iconKey: "grad" },
  { id: "verified-check", title: "ATS 90+ Certified", description: "Achieve 90% or higher parser match on a Role-Based JD scan.", category: "Credentials", tier: "Bronze", xpReward: 150, earned: false, color: "emerald", iconKey: "check" },
  { id: "medal-sprint", title: "Speed Drill Sprinter", description: "Finish all 10 Speed Drill pronunciation levels with 90%+ accuracy.", category: "Achievements", tier: "Bronze", xpReward: 180, earned: false, color: "amber", iconKey: "medal" },
  { id: "shield-star", title: "Interview Finisher", description: "Complete a full 15-minute AI Mock Interview loop.", category: "Badges", tier: "Bronze", xpReward: 200, earned: false, color: "blue", iconKey: "shield" },
  // Remaining locked foundational milestones to match the 64-credential catalog
  ...Array.from({ length: 54 }, (_, idx) => ({
    id: `milestone-${idx + 11}`,
    title: [
      "SQL Query Architect",
      "React Performance Pro",
      "System Design Specialist",
      "API Security Auditor",
      "Behavioral STAR Master",
      "Vocabulary Level 10",
      "Daily Challenge 30-Day",
      "Peer Mentor Advocate",
      "Cloud Readiness Cert",
    ][idx % 9] + (idx >= 9 ? ` Tier ${Math.floor(idx / 9) + 1}` : ""),
    description: "Complete verified simulations, 50-mark exams, and speech drills to unlock this credential.",
    category: (["Achievements", "Credentials", "Badges"] as const)[idx % 3],
    tier: "Bronze" as const,
    xpReward: 75 + (idx % 4) * 25,
    earned: false,
    color: (["purple", "blue", "emerald", "amber", "indigo", "violet"] as const)[idx % 6],
    iconKey: (["star", "trophy", "code", "chart", "crown", "grad", "mic", "check", "medal", "shield"] as const)[idx % 10],
  })),
];

export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set, get) => ({
      user: {
        name: "Suresh",
        fullName: "Suresh S",
        email: "suresh@careersphere.ai",
        username: "suresh_dev",
        targetRole: "Full Stack Developer",
        plan: "Free",
        xp: 1090,
        streakDays: 2,
        consistency: 100,
        level: "Hustler",
        skills: [
          { name: "React", level: "Advanced", verified: true, score: 88 },
          { name: "TypeScript", level: "Intermediate", verified: true, score: 82 },
          { name: "Node.js", level: "Intermediate", verified: true, score: 79 },
          { name: "PostgreSQL", level: "Intermediate", verified: false, score: 62 },
          { name: "System Design", level: "Beginner", verified: false, score: 45 },
          { name: "Docker & CI/CD", level: "Beginner", verified: false, score: 38 },
        ],
        location: "Chennai, India",
        bio: "Full Stack Developer focused on scalable Next.js, TypeScript, and AI-powered web systems.",
        githubUrl: "https://github.com/suresh-dev",
        linkedinUrl: "https://linkedin.com/in/suresh-dev",
        selectedVoice: "Kore (Clear & Balanced)",
      },
      // Matches CareerScore™ reference screen exact numbers (27/100: Skill 0%, ATS 88%, Comm 76%, Aptitude 0%)
      pillars: {
        skill: 0,
        ats: 88,
        communication: 76,
        aptitude: 0,
      },
      overviewCareerScore: 86,
      lastRecalculatedLabel: "just now",
      assessmentsCompleted: 0,
      referralCode: "CS-30A2B5DD",
      totalInvited: 1,
      pendingClaims: 1,
      completedReferrals: 0,
      referralXpEarned: 0,
      claimedPeerCode: null,
      referredPeers: [],
      leaderboard: INITIAL_LEADERBOARD,
      achievements: SHOWCASE_SEED,
      activities: [
        { id: "act-1", title: "Completed: JavaScript Basics", timeAgo: "2h ago", type: "completed", href: "/skills" },
        { id: "act-2", title: "Started: Data Structures", timeAgo: "4h ago", type: "started", href: "/aptitude" },
        { id: "act-3", title: "Earned: Skill Master Badge", timeAgo: "1d ago", type: "badge", href: "/achievements" },
      ],
      notifications: [
        {
          id: "notif-1",
          title: "CareerScore™ Diagnostic Ready",
          body: "Your Resume ATS Score hit 88% (Strong). Complete a Skill Engine assessment to boost your overall score fastest.",
          timeAgo: "12m ago",
          unread: true,
          category: "Score",
          href: "/career-score",
        },
        {
          id: "notif-2",
          title: "Global Leaderboard Rank #2!",
          body: "You climbed to #2 of 13 participants with 1,090 XP and 100% consistency.",
          timeAgo: "2h ago",
          unread: true,
          category: "Milestone",
          href: "/leaderboard",
        },
        {
          id: "notif-3",
          title: "Daily Challenge Day 4 Unlocked",
          body: "Complete today's 5-minute full-stack & aptitude sprint to keep your streak alive.",
          timeAgo: "1d ago",
          unread: false,
          category: "Interview",
          href: "/daily-challenge",
        },
      ],
      mentorMessages: [
        {
          id: "m-1",
          role: "assistant",
          text: "Hi Suresh! I'm Sphere, your AI Career Mentor grounded in your Full Stack Developer profile. Your Resume ATS (88%) and Communication (76%) are already strong—completing your Stage 1 Skill Engine test is the fastest way to jump your CareerScore™ next. Want a 7-day sprint plan or mock interview warm-up?",
          timestamp: "Just now",
        },
      ],
      atsHistory: [
        {
          id: "ats-1",
          fileName: "Suresh_FullStack_2026.pdf",
          mode: "Role-Based",
          targetRole: "Full Stack Developer",
          score: 88,
          matchedKeywords: ["React", "Next.js", "TypeScript", "PostgreSQL", "REST API", "Tailwind CSS"],
          missingKeywords: ["Redis Caching", "CI/CD Pipelines", "GraphQL"],
          createdAt: "Today, 11:20 AM",
        },
        {
          id: "ats-2",
          fileName: "Suresh_Resume_v1.docx",
          mode: "General",
          targetRole: "Full Stack Developer",
          score: 79,
          matchedKeywords: ["JavaScript", "React", "Node.js", "Git"],
          missingKeywords: ["Quantified Impact Metrics", "System Design", "Testing"],
          createdAt: "2 days ago",
        },
      ],
      savedRoles: ["Full Stack Developer", "Frontend Developer"],
      completedChallenges: [1, 2, 3],
      sidebarOpenMobile: false,

      setSidebarOpenMobile: (open) => set({ sidebarOpenMobile: open }),

      recalculateScore: () =>
        set((state) => ({
          lastRecalculatedLabel: "just now",
          user: { ...state.user, consistency: Math.min(100, state.user.consistency) },
        })),

      updatePillar: (key, score) =>
        set((state) => {
          const clamped = Math.max(0, Math.min(100, Math.round(score)));
          const nextPillars = { ...state.pillars, [key]: clamped };
          const newXp = state.user.xp + 50;
          return {
            pillars: nextPillars,
            assessmentsCompleted: state.assessmentsCompleted + 1,
            lastRecalculatedLabel: "just now",
            user: { ...state.user, xp: newXp },
            leaderboard: state.leaderboard.map((row) =>
              row.isCurrentUser ? { ...row, xp: newXp } : row,
            ),
          };
        }),

      claimReferralCode: (rawCode) => {
        const cleaned = rawCode.trim().toUpperCase();
        const state = get();
        if (!cleaned || cleaned.length < 5) {
          return { ok: false, message: "Enter a valid peer referral code (e.g., CS-9F4K2A1B)." };
        }
        if (cleaned === state.referralCode) {
          return { ok: false, message: "You cannot claim your own referral code." };
        }
        if (state.claimedPeerCode) {
          return { ok: false, message: `You already claimed code ${state.claimedPeerCode}.` };
        }
        const newPeer: ReferralPeerRecord = {
          id: `ref-${Date.now()}`,
          friendName: `Peer (${cleaned})`,
          email: "pe***@careersphere.ai",
          status: "completed",
          xpAwarded: 100,
          joinedAt: "Just now",
        };
        const nextXp = state.user.xp + 100;
        set({
          claimedPeerCode: cleaned,
          completedReferrals: state.completedReferrals + 1,
          referralXpEarned: state.referralXpEarned + 100,
          pendingClaims: Math.max(0, state.pendingClaims - 1),
          referredPeers: [newPeer, ...state.referredPeers],
          user: { ...state.user, xp: nextXp },
          leaderboard: state.leaderboard.map((row) =>
            row.isCurrentUser ? { ...row, xp: nextXp } : row,
          ),
          activities: [
            {
              id: `act-${Date.now()}`,
              title: `Claimed Referral Bonus (+100 XP)`,
              timeAgo: "Just now",
              type: "badge",
              href: "/refer",
            },
            ...state.activities.slice(0, 5),
          ],
        });
        return { ok: true, message: "Referral code applied! +100 XP added to your account." };
      },

      addSkill: (name, level) =>
        set((state) => {
          const trimmed = name.trim();
          if (!trimmed) return state;
          if (state.user.skills.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) {
            return state;
          }
          return {
            user: {
              ...state.user,
              skills: [...state.user.skills, { name: trimmed, level, verified: false, score: 0 }],
            },
          };
        }),

      removeSkill: (name) =>
        set((state) => ({
          user: {
            ...state.user,
            skills: state.user.skills.filter((s) => s.name !== name),
          },
        })),

      updateProfile: (patch) =>
        set((state) => ({
          user: { ...state.user, ...patch },
        })),

      addAtsScan: (scan) =>
        set((state) => {
          const bestAts = Math.max(state.pillars.ats, scan.score);
          return {
            atsHistory: [scan, ...state.atsHistory],
            pillars: { ...state.pillars, ats: bestAts },
            activities: [
              {
                id: `act-${Date.now()}`,
                title: `ATS Scan: ${scan.fileName} (${scan.score}%)`,
                timeAgo: "Just now",
                type: "completed",
                href: "/ats-check",
              },
              ...state.activities.slice(0, 5),
            ],
          };
        }),

      addMentorMessage: (userText) =>
        set((state) => {
          const q = userText.toLowerCase();
          let reply =
            `Based on your ${state.user.targetRole} track, I recommend tackling a 30-mark Skill Engine quiz first, then running a 15-minute AI Mock Interview to raise both technical depth and communication delivery.`;
          if (q.includes("resume") || q.includes("ats")) {
            reply =
              `Your latest Resume ATS score is ${state.pillars.ats}%. To push past 92%, weave quantified outcomes (latency %, throughput, user counts) into your project bullets and include missing keywords like Redis Caching and CI/CD Pipelines.`;
          } else if (q.includes("interview") || q.includes("mock")) {
            reply =
              "For Full Stack interviews, lead with a 45-second STAR overview, then dive into architecture trade-offs (caching, indexing, error handling). Launch Interview Studio whenever you want a live timed loop.";
          } else if (q.includes("score") || q.includes("plan") || q.includes("sprint")) {
            reply =
              "7-Day CareerScore™ Sprint: Days 1–2 complete 2 Skill Engine topic tests (50% weight leverage), Days 3–4 run 2 Aptitude sets (Quantitative + Logical), Day 5 polish resume keywords, Days 6–7 complete a Mock Interview + Speaking Drill.";
          }
          const nowLabel = "Just now";
          return {
            mentorMessages: [
              ...state.mentorMessages,
              { id: `u-${Date.now()}`, role: "user", text: userText, timestamp: nowLabel },
              { id: `a-${Date.now() + 1}`, role: "assistant", text: reply, timestamp: nowLabel },
            ],
          };
        }),

      toggleSavedRole: (roleTitle) =>
        set((state) => ({
          savedRoles: state.savedRoles.includes(roleTitle)
            ? state.savedRoles.filter((r) => r !== roleTitle)
            : [...state.savedRoles, roleTitle],
        })),

      markNotificationRead: (id) =>
        set((state) => ({
          notifications: state.notifications.map((n) => (n.id === id ? { ...n, unread: false } : n)),
        })),

      markAllNotificationsRead: () =>
        set((state) => ({
          notifications: state.notifications.map((n) => ({ ...n, unread: false })),
        })),

      completeDailyChallenge: (day) =>
        set((state) => {
          if (state.completedChallenges.includes(day)) return state;
          const nextXp = state.user.xp + 75;
          return {
            completedChallenges: [...state.completedChallenges, day],
            user: { ...state.user, xp: nextXp, streakDays: state.user.streakDays + 1 },
            leaderboard: state.leaderboard.map((row) =>
              row.isCurrentUser ? { ...row, xp: nextXp } : row,
            ),
            activities: [
              {
                id: `act-${Date.now()}`,
                title: `Completed: Daily Challenge Day ${day} (+75 XP)`,
                timeAgo: "Just now",
                type: "completed",
                href: "/daily-challenge",
              },
              ...state.activities.slice(0, 5),
            ],
          };
        }),

      addActivity: (item) =>
        set((state) => ({
          activities: [{ ...item, id: `act-${Date.now()}` }, ...state.activities.slice(0, 5)],
        })),
    }),
    {
      name: "careersphere-workspace-v3",
      partialize: (state) => ({
        user: state.user,
        pillars: state.pillars,
        assessmentsCompleted: state.assessmentsCompleted,
        completedReferrals: state.completedReferrals,
        referralXpEarned: state.referralXpEarned,
        claimedPeerCode: state.claimedPeerCode,
        referredPeers: state.referredPeers,
        activities: state.activities,
        notifications: state.notifications,
        atsHistory: state.atsHistory,
        savedRoles: state.savedRoles,
        completedChallenges: state.completedChallenges,
      }),
    },
  ),
);

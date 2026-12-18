"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Brain,
  CheckCircle2,
  Compass,
  Crown,
  FileCheck2,
  Flame,
  Gauge,
  Mic,
  Sparkles,
  Target,
  TrendingUp,
  Video,
  Zap,
} from "lucide-react";
import toast from "react-hot-toast";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { CircularProgress, LinearProgress } from "@/components/ui/Progress";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { Modal } from "@/components/ui/Modal";
import { GirlStudentIllustration } from "@/components/ui/GirlStudentIllustration";
import { useAuthStore } from "@/stores/auth-store";
import { activityService, gamifyService, performanceService } from "@/services/api";

interface PillarItem {
  key: string;
  label: string;
  score: number;
  weight?: number;
  weightLabel?: string;
  href: string;
  actionLabel: string;
}

interface PerfData {
  careerScore: number;
  overallScore: number;
  skillScore: number;
  atsScore: number;
  communicationScore: number;
  aptitudeScore: number;
  consistencyScore: number;
  status: string | { label: string; tone?: string; summary?: string };
  pillars?: PillarItem[];
  highestLeverage?: {
    key: string;
    label: string;
    score: number;
    href: string;
    actionLabel: string;
    recommendation?: string;
    detail?: string;
  };
}

interface ProgressData {
  xp: number;
  level: number;
  streak: number;
  consistencyScore?: number;
  levelProgress?: {
    level: number;
    percent: number;
    intoLevel: number;
    needed: number;
  };
}

interface HistoryItem {
  id: number | string;
  kind: string;
  title: string;
  detail: string;
  score: number | null;
  created_at: string;
}

interface BadgeItem {
  id: string;
  title: string;
  description: string;
  category: string;
  xpReward: number;
  earned: boolean;
}

interface PerfStatistics {
  performance?: {
    overallScore: number;
    weeklyHistory: number[];
    testsCompleted: number;
    challengesDone: number;
    totalXp: number;
    bestStreak: number;
  };
  summary?: {
    totalTests: number;
    completedTests: number;
    averageScore: number;
    accuracy: number;
  };
  interviews?: { completedMock: number; completedResume: number };
  skills?: { totalTests: number; completedTests: number };
}

const QUICK_PILLS = [
  { label: "Skill Engine", href: "/skills", icon: BookOpen, tone: "bg-[#EAF3FF] text-[#3185F6]" },
  { label: "Aptitude Drills", href: "/aptitude", icon: Brain, tone: "bg-[#F0EBFF] text-[#7138E8]" },
  { label: "Resume & ATS", href: "/ats-check", icon: FileCheck2, tone: "bg-[#FBEAFF] text-[#B832C9]" },
  { label: "Interview Studio", href: "/studio", icon: Video, tone: "bg-[#16B981]/12 text-[#0F8C61]" },
];

export function DashboardOverview() {
  const { user } = useAuthStore();
  const [perf, setPerf] = useState<PerfData | null>(null);
  const [progress, setProgress] = useState<ProgressData | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [badges, setBadges] = useState<BadgeItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [fullHistory, setFullHistory] = useState<HistoryItem[]>([]);
  const [loadingFullHistory, setLoadingFullHistory] = useState(false);

  const [statsModalOpen, setStatsModalOpen] = useState(false);
  const [statsData, setStatsData] = useState<PerfStatistics | null>(null);
  const [loadingStats, setLoadingStats] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      performanceService.getSummary().catch(() => null),
      gamifyService.getProgress().catch(() => null),
      activityService.getHistory(6).catch(() => null),
      gamifyService.getBadges().catch(() => null),
    ]).then(([p, g, h, b]) => {
      if (!active) return;
      if (p) setPerf(p as unknown as PerfData);
      if (g) setProgress(g as unknown as ProgressData);
      if (h && Array.isArray((h as { items?: unknown }).items)) {
        setHistory((h as { items: HistoryItem[] }).items.slice(0, 5));
      }
      if (b && Array.isArray((b as { badges?: unknown }).badges)) {
        setBadges((b as { badges: BadgeItem[] }).badges);
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleRecalculate = async () => {
    try {
      const next = (await performanceService.recalculate()) as unknown as PerfData;
      setPerf(next);
      toast.success("CareerScore refreshed with your latest assessments.");
    } catch {
      toast.error("Could not refresh CareerScore.");
    }
  };

  const handleOpenFullHistory = async () => {
    setHistoryModalOpen(true);
    setLoadingFullHistory(true);
    try {
      const res = (await activityService.getHistory(40)) as { items?: HistoryItem[] };
      setFullHistory(Array.isArray(res.items) ? res.items : history);
    } catch {
      setFullHistory(history);
    } finally {
      setLoadingFullHistory(false);
    }
  };

  const handleOpenStats = async () => {
    setStatsModalOpen(true);
    setLoadingStats(true);
    try {
      const res = (await performanceService.getStats()) as unknown as PerfStatistics;
      setStatsData(res);
    } catch {
      toast.error("Could not load detailed statistics.");
    } finally {
      setLoadingStats(false);
    }
  };

  if (loading) {
    return (
      <PageWrapper title="Overview" subtitle="Loading your personalized readiness workspace...">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <LoadingSkeleton className="h-56 lg:col-span-8" />
          <LoadingSkeleton className="h-56 lg:col-span-4" />
          <LoadingSkeleton className="h-64 lg:col-span-5" />
          <LoadingSkeleton className="h-64 lg:col-span-4" />
          <LoadingSkeleton className="h-64 lg:col-span-3" />
        </div>
      </PageWrapper>
    );
  }

  const firstName = user?.name?.split(" ")[0] || "Learner";
  const careerScore = perf?.careerScore ?? perf?.overallScore ?? 0;
  const statusLabel =
    typeof perf?.status === "string"
      ? perf.status
      : perf?.status?.label || "Progressing";
  const pillars: PillarItem[] = perf?.pillars ?? [
    { key: "skill", label: "Skill Mastery", score: perf?.skillScore ?? 0, weightLabel: "50% Weight", href: "/skills", actionLabel: "Open Skill Engine" },
    { key: "ats", label: "Resume & ATS", score: perf?.atsScore ?? 0, weightLabel: "16.7% Weight", href: "/ats-check", actionLabel: "Scan Resume" },
    { key: "communication", label: "Communication & Voice", score: perf?.communicationScore ?? 0, weightLabel: "16.7% Weight", href: "/voice", actionLabel: "Practice Voice" },
    { key: "aptitude", label: "Aptitude & Logic", score: perf?.aptitudeScore ?? 0, weightLabel: "16.7% Weight", href: "/aptitude", actionLabel: "Start Drill" },
  ];

  const xp = Number(progress?.xp ?? user?.xp ?? 0);
  const streak = Number(progress?.streak ?? user?.streak ?? 0);
  const consistency = Number(progress?.consistencyScore ?? perf?.consistencyScore ?? 84);
  const level = progress?.levelProgress?.level ?? progress?.level ?? 1;
  const levelPct = progress?.levelProgress?.percent ?? 40;
  const earnedBadges = badges.filter((b) => b.earned);
  const nextBadge = badges.find((b) => !b.earned);
  const leverage = perf?.highestLeverage;

  return (
    <PageWrapper
      title="Overview"
      subtitle="Your unified command center for skills, ATS readiness, interviews, and daily momentum."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleOpenStats}>
            <BarChart3 className="h-3.5 w-3.5 text-[#7138E8]" />
            <span>Trends</span>
          </Button>
          <Button variant="outline" size="sm" onClick={handleRecalculate}>
            <Gauge className="h-3.5 w-3.5 text-[#3185F6]" />
            <span>Sync Score</span>
          </Button>
          <Link
            href="/daily-challenge"
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-gradient px-4 h-9 text-xs font-semibold text-white shadow-soft whitespace-nowrap shrink-0"
          >
            <Zap className="h-3.5 w-3.5" />
            <span>Daily Challenge</span>
          </Link>
        </div>
      }
    >
      {/* Quick Navigation Pills */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        {QUICK_PILLS.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="group flex items-center justify-between gap-2 sm:gap-3 rounded-[16px] border border-[#E1E5F5] bg-white px-3 py-2.5 sm:px-4 sm:py-3 shadow-card hover:border-[#3185F6]/45 hover:-translate-y-0.5 transition-all"
            >
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <div className={`h-8 w-8 sm:h-9 sm:w-9 rounded-xl flex items-center justify-center shrink-0 ${item.tone}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <span className="text-xs sm:text-sm font-bold text-[#111B55] leading-tight">{item.label}</span>
              </div>
              <ArrowRight className="hidden sm:block h-4 w-4 text-[#68739B] group-hover:text-[#3185F6] group-hover:translate-x-0.5 transition-all shrink-0" />
            </Link>
          );
        })}
      </div>

      {/* Row 1: Hero Greeting + CareerScore Gauge */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-8 relative overflow-hidden" padding="lg">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="blue">
                  <Target className="h-3 w-3" />
                  <span>{user?.target_role || "Full Stack Developer"}</span>
                </Badge>
                <Badge tone="purple">Level {level}</Badge>
              </div>
              <div>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#111B55] tracking-tight">
                  Welcome back, {firstName}
                </h2>
                <p className="text-sm text-[#68739B] mt-2 leading-relaxed">
                  You are tracking at <span className="font-bold text-[#111B55]">{careerScore}% readiness</span> for your target role.{" "}
                  {leverage
                    ? `Your fastest score lift right now is ${leverage.label} (${leverage.score}%).`
                    : "Keep your streak active with a quick assessment or mock interview."}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/skills"
                  className="inline-flex items-center gap-2 rounded-full bg-brand-gradient px-5 h-10 text-sm font-semibold text-white shadow-soft whitespace-nowrap shrink-0"
                >
                  <span>Continue Learning</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/career-score"
                  className="inline-flex items-center gap-2 rounded-full border border-[#E1E5F5] bg-white px-5 h-10 text-sm font-semibold text-[#111B55] hover:border-[#3185F6]/50 hover:bg-[#F5F6FF] whitespace-nowrap shrink-0"
                >
                  <span>View Progress</span>
                </Link>
              </div>
            </div>

            <div className="md:col-span-5 flex justify-center">
              <GirlStudentIllustration
                variant="hero"
                alt="Candidate career preparation workspace"
                className="max-w-[290px]"
              />
            </div>
          </div>
        </Card>

        <Card className="lg:col-span-4 flex flex-col justify-between" padding="md">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#68739B]">CareerScore</p>
              <h3 className="text-lg font-extrabold text-[#111B55] mt-0.5">Readiness Index</h3>
            </div>
            <Badge tone={careerScore >= 75 ? "success" : careerScore >= 55 ? "blue" : "warning"}>
              {statusLabel}
            </Badge>
          </div>

          <div className="my-4 flex flex-col items-center justify-center">
            <CircularProgress
              value={careerScore}
              size={146}
              strokeWidth={12}
              label={`${careerScore}%`}
              sublabel="Overall Score"
            />
          </div>

          <Link
            href="/career-score"
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#EAF3FF] text-[#3185F6] hover:bg-[#dcebff] h-10 px-4 text-xs font-bold transition-colors whitespace-nowrap"
          >
            <span>Open Full Breakdown</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Card>
      </div>

      {/* Row 2: Learning Progress (5 cols) + Your Statistics (4 cols) + Upgrade Pro (3 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5" padding="md">
          <CardHeader
            title="Learning Progress"
            subtitle="Weighted readiness across all 4 career pillars"
            action={
              <Link href="/career-score" className="text-xs font-bold text-[#3185F6] hover:underline whitespace-nowrap">
                Details
              </Link>
            }
          />
          <div className="space-y-4">
            {pillars.map((pillar) => (
              <div key={pillar.key} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                  <Link href={pillar.href} className="font-semibold text-[#111B55] hover:text-[#3185F6] transition-colors truncate">
                    {pillar.label}
                  </Link>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] font-medium text-[#68739B]">
                      ({pillar.weightLabel ? pillar.weightLabel.replace(" Weight", "") : `${pillar.weight ?? 0}%`})
                    </span>
                    <span className="font-extrabold text-[#111B55] tabular-nums">{pillar.score}%</span>
                  </div>
                </div>
                <LinearProgress
                  value={pillar.score}
                  color={pillar.score >= 75 ? "success" : pillar.score >= 55 ? "gradient" : "warning"}
                />
              </div>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-4 flex flex-col justify-between" padding="md">
          <CardHeader
            title="Your Statistics"
            subtitle="Live XP, momentum, and consistency"
            action={
              <button
                type="button"
                onClick={handleOpenStats}
                className="text-xs font-bold text-[#7138E8] hover:underline whitespace-nowrap cursor-pointer"
              >
                Trends
              </button>
            }
          />
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-[#EAF3FF]/85 border border-[#3185F6]/15 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#3185F6]">
                <Zap className="h-3.5 w-3.5" />
                <span>Total XP</span>
              </div>
              <p className="text-xl font-extrabold text-[#111B55] mt-1 tabular-nums">{xp.toLocaleString()}</p>
            </div>
            <div className="rounded-2xl bg-[#FBEAFF]/80 border border-[#D94FEA]/15 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#B832C9]">
                <Flame className="h-3.5 w-3.5" />
                <span>Active Streak</span>
              </div>
              <p className="text-xl font-extrabold text-[#111B55] mt-1 tabular-nums">{streak} Days</p>
            </div>
            <div className="rounded-2xl bg-[#F0EBFF]/80 border border-[#7138E8]/15 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#7138E8]">
                <TrendingUp className="h-3.5 w-3.5" />
                <span>Consistency</span>
              </div>
              <p className="text-xl font-extrabold text-[#111B55] mt-1 tabular-nums">{consistency}%</p>
            </div>
            <div className="rounded-2xl bg-[#16B981]/10 border border-[#16B981]/20 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F8C61]">
                <Award className="h-3.5 w-3.5" />
                <span>Badges</span>
              </div>
              <p className="text-xl font-extrabold text-[#111B55] mt-1 tabular-nums">
                {earnedBadges.length}/{badges.length || 8}
              </p>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-[#E1E5F5] space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-[#111B55]">Level {level} Progress</span>
              <span className="text-[#7138E8] tabular-nums">{levelPct}%</span>
            </div>
            <LinearProgress value={levelPct} height="sm" />
          </div>
        </Card>

        <Card tint="lavender" className="lg:col-span-3 flex flex-col justify-between" padding="md">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <Badge tone="purple">
                <Crown className="h-3 w-3" />
                <span>{user?.planId && user.planId !== "free" ? "Pro Active" : "Pro Access"}</span>
              </Badge>
            </div>
            <div className="h-28 rounded-2xl overflow-hidden border border-[#E1E5F5] bg-white">
              <img
                src="/illustrations/upgrade-rocket.jpg"
                alt="Accelerate career preparation with Pro"
                className="h-full w-full object-cover"
              />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#111B55]">Unlock Unlimited Mock Panels</h3>
              <p className="text-xs text-[#68739B] mt-1">
                Invite 3 friends for 1 free month of Pro or upgrade your workspace anytime.
              </p>
            </div>
          </div>
          <div className="mt-4 flex flex-col gap-2">
            <Link
              href="/refer"
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-brand-gradient text-white h-9 px-4 text-xs font-semibold shadow-soft whitespace-nowrap"
            >
              <span>Refer & Earn Pro</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/settings?tab=billing"
              className="w-full inline-flex items-center justify-center rounded-full border border-[#E1E5F5] bg-white text-[#111B55] h-9 px-4 text-xs font-semibold hover:border-[#7138E8]/40 whitespace-nowrap"
            >
              Compare Plans
            </Link>
          </div>
        </Card>
      </div>

      {/* Row 3: Recommended for You + Recent Activities + Achievements */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-4 flex flex-col justify-between" padding="md">
          <div>
            <CardHeader
              title="Recommended for You"
              subtitle="Highest-impact actions based on your diagnostics"
              icon={<Sparkles className="h-4 w-4" />}
            />
            <div className="space-y-3">
              {leverage && (
                <Link
                  href={leverage.href}
                  className="block rounded-2xl border border-[#3185F6]/25 bg-[#EAF3FF]/65 p-4 hover:border-[#3185F6] transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#3185F6]">
                      Priority Pillar
                    </span>
                    <Badge tone="blue">{leverage.score}%</Badge>
                  </div>
                  <p className="text-sm font-bold text-[#111B55] mt-1">{leverage.actionLabel}</p>
                  <p className="text-xs text-[#68739B] mt-1 line-clamp-2">{leverage.recommendation}</p>
                </Link>
              )}
              <Link
                href="/voice"
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#E1E5F5] bg-[#F5F6FF]/70 p-3.5 hover:border-[#7138E8]/40 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-9 w-9 rounded-xl bg-[#F0EBFF] text-[#7138E8] flex items-center justify-center shrink-0">
                    <Mic className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#111B55] truncate">2-Min Voice Clarity Drill</p>
                    <p className="text-xs text-[#68739B] truncate">Boost Fluency & WPM pacing</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-[#68739B] shrink-0" />
              </Link>
              <Link
                href="/mentor"
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#E1E5F5] bg-[#F5F6FF]/70 p-3.5 hover:border-[#3185F6]/40 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-9 w-9 rounded-xl bg-[#EAF3FF] text-[#3185F6] flex items-center justify-center shrink-0">
                    <Compass className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#111B55] truncate">Ask Sphere AI Mentor</p>
                    <p className="text-xs text-[#68739B] truncate">Get a 7-day study sprint</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-[#68739B] shrink-0" />
              </Link>
            </div>
          </div>
        </Card>

        <Card className="lg:col-span-4" padding="md">
          <CardHeader
            title="Recent Activities"
            subtitle="Your latest tests, scans, and drills"
            action={
              <button
                type="button"
                onClick={handleOpenFullHistory}
                className="text-xs font-bold text-[#3185F6] hover:underline whitespace-nowrap cursor-pointer"
              >
                View All
              </button>
            }
          />
          {history.length === 0 ? (
            <p className="text-sm text-[#68739B] py-8 text-center">
              Complete your first drill or resume scan to populate your timeline.
            </p>
          ) : (
            <div className="space-y-2.5">
              {history.map((item) => (
                <div
                  key={`${item.kind}-${item.id}`}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-[#E1E5F5] bg-[#F5F6FF]/55 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-[#111B55] truncate">{item.title}</p>
                    <p className="text-xs text-[#68739B] truncate mt-0.5">{item.detail}</p>
                  </div>
                  {item.score != null && (
                    <Badge tone={item.score >= 75 ? "success" : "blue"}>{item.score}%</Badge>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-4 flex flex-col justify-between" padding="md">
          <div>
            <CardHeader
              title="Achievements"
              subtitle={`${earnedBadges.length} unlocked badges`}
              action={
                <Link href="/achievements" className="text-xs font-bold text-[#3185F6] hover:underline whitespace-nowrap">
                  View All
                </Link>
              }
            />
            <div className="space-y-2.5">
              {earnedBadges.slice(0, 3).map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#16B981]/25 bg-[#16B981]/8 px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CheckCircle2 className="h-4 w-4 text-[#16B981] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-[#111B55] truncate">{b.title}</p>
                      <p className="text-[11px] text-[#68739B] truncate">{b.category}</p>
                    </div>
                  </div>
                  <Badge tone="success">+{b.xpReward} XP</Badge>
                </div>
              ))}
              {nextBadge && (
                <div className="rounded-2xl border border-dashed border-[#E1E5F5] bg-[#F5F6FF]/70 px-3.5 py-2.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#7138E8]">Next Up</p>
                  <p className="text-xs font-bold text-[#111B55] mt-0.5">{nextBadge.title}</p>
                  <p className="text-[11px] text-[#68739B] line-clamp-1">{nextBadge.description}</p>
                </div>
              )}
            </div>
          </div>
          <Link
            href="/leaderboard"
            className="mt-4 w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-[#F0EBFF] text-[#7138E8] hover:bg-[#e7deff] h-9 px-4 text-xs font-bold transition-colors whitespace-nowrap"
          >
            <span>Check Cohort Leaderboard</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Card>
      </div>

      {/* Full Activity Timeline Modal */}
      <Modal
        open={historyModalOpen}
        onClose={() => setHistoryModalOpen(false)}
        title="Full Activity Log"
        subtitle="Your recent assessments, ATS scans, voice sessions, and skill checks"
        maxWidth="max-w-2xl"
      >
        {loadingFullHistory ? (
          <LoadingSkeleton className="h-56" />
        ) : fullHistory.length === 0 ? (
          <p className="text-sm text-[#68739B] py-8 text-center">No activity logged yet.</p>
        ) : (
          <div className="space-y-2.5 max-h-[60vh] overflow-y-auto pr-1">
            {fullHistory.map((item) => (
              <div
                key={`${item.kind}-${item.id}`}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#E1E5F5] bg-[#F5F6FF]/65 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#111B55] truncate">{item.title}</p>
                  <p className="text-xs text-[#68739B] truncate">
                    {item.detail} · {new Date(item.created_at).toLocaleDateString()}
                  </p>
                </div>
                {item.score != null && (
                  <Badge tone={item.score >= 75 ? "success" : "blue"}>{item.score}%</Badge>
                )}
              </div>
            ))}
          </div>
        )}
      </Modal>

      {/* Performance Statistics Trend Modal */}
      <Modal
        open={statsModalOpen}
        onClose={() => setStatsModalOpen(false)}
        title="CareerScore & Readiness Trends"
        subtitle="Cross-module activity totals and 12-week trajectory"
        maxWidth="max-w-2xl"
      >
        {loadingStats ? (
          <LoadingSkeleton className="h-64" />
        ) : statsData ? (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-2xl bg-[#EAF3FF]/75 p-3">
                <p className="text-xs text-[#68739B]">Assessments</p>
                <p className="text-xl font-extrabold text-[#111B55] tabular-nums">{statsData.performance?.testsCompleted ?? 0}</p>
              </div>
              <div className="rounded-2xl bg-[#F0EBFF]/75 p-3">
                <p className="text-xs text-[#68739B]">Avg Accuracy</p>
                <p className="text-xl font-extrabold text-[#111B55] tabular-nums">{statsData.summary?.accuracy ?? 0}%</p>
              </div>
              <div className="rounded-2xl bg-[#16B981]/10 p-3">
                <p className="text-xs text-[#68739B]">Interviews</p>
                <p className="text-xl font-extrabold text-[#111B55] tabular-nums">
                  {(statsData.interviews?.completedMock ?? 0) + (statsData.interviews?.completedResume ?? 0)}
                </p>
              </div>
              <div className="rounded-2xl bg-[#FBEAFF]/75 p-3">
                <p className="text-xs text-[#68739B]">Best Streak</p>
                <p className="text-xl font-extrabold text-[#111B55] tabular-nums">{statsData.performance?.bestStreak ?? 0}d</p>
              </div>
            </div>

            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={(statsData.performance?.weeklyHistory || []).map((val, idx) => ({
                    week: `W${idx + 1}`,
                    score: val,
                  }))}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E1E5F5" />
                  <XAxis dataKey="week" tick={{ fontSize: 11, fill: "#68739B" }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "#68739B" }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="score" stroke="#3185F6" fill="#EAF3FF" strokeWidth={2.5} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        ) : (
          <p className="text-sm text-[#68739B] py-8 text-center">No statistics available yet.</p>
        )}
      </Modal>
    </PageWrapper>
  );
}

export default DashboardOverview;

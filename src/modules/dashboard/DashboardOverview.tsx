"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BarChart3,
  Bot,
  CheckCircle2,
  Clock,
  Crown,
  Flame,
  GraduationCap,
  Play,
  RefreshCw,
  Shield,
  Sparkles,
  Star,
  Trophy,
  UserCircle,
  Zap,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { CircularProgress, LinearProgress, type RingVariant } from "@/components/ui/Progress";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { Modal } from "@/components/ui/Modal";
import { IconContainer } from "@/components/ui/IconContainer";
import { StaggerGrid, StaggerItem, FadeInUp } from "@/components/ui/MotionPrimitives";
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
  levelNumber?: number;
  level: number | string;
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

const RING_VARIANTS: RingVariant[] = ["blue", "indigo", "purple", "pink"];

function timeAgo(iso: string): string {
  const diff = Math.max(0, Date.now() - new Date(iso).getTime());
  const mins = Math.floor(diff / 60_000);
  if (mins < 60) return `${Math.max(1, mins)}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function DashboardOverview() {
  const { user } = useAuthStore();
  const [perf, setPerf] = useState<PerfData | null>(null);
  const [progress, setProgress] = useState<ProgressData | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [badges, setBadges] = useState<BadgeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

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
        setHistory((h as { items: HistoryItem[] }).items.slice(0, 4));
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
    setSyncing(true);
    try {
      const next = (await performanceService.recalculate()) as unknown as PerfData;
      setPerf(next);
      toast.success("CareerScore refreshed with your latest assessments.");
    } catch {
      toast.error("Could not refresh CareerScore.");
    } finally {
      setSyncing(false);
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
      <PageWrapper title="Overview" hideHeader>
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <LoadingSkeleton className="h-14 rounded-full" />
            <LoadingSkeleton className="h-14 rounded-full" />
            <LoadingSkeleton className="h-14 rounded-full" />
            <LoadingSkeleton className="h-14 rounded-full" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <LoadingSkeleton className="h-64 lg:col-span-9 rounded-[24px]" />
            <LoadingSkeleton className="h-64 lg:col-span-3 rounded-[24px]" />
            <LoadingSkeleton className="h-56 lg:col-span-5 rounded-[22px]" />
            <LoadingSkeleton className="h-56 lg:col-span-4 rounded-[22px]" />
            <LoadingSkeleton className="h-56 lg:col-span-3 rounded-[22px]" />
          </div>
        </div>
      </PageWrapper>
    );
  }

  const firstName = user?.name?.split(" ")[0] || "Learner";
  const careerScore = perf?.careerScore ?? perf?.overallScore ?? 0;
  const statusLabel =
    typeof perf?.status === "string" ? perf.status : perf?.status?.label || "Progressing";

  const pillars: PillarItem[] = perf?.pillars ?? [
    { key: "skill", label: "Skills", score: perf?.skillScore ?? 0, href: "/skills", actionLabel: "Open Skill Engine" },
    { key: "ats", label: "Resume ATS", score: perf?.atsScore ?? 0, href: "/ats-check", actionLabel: "Scan Resume" },
    { key: "aptitude", label: "Aptitude", score: perf?.aptitudeScore ?? 0, href: "/aptitude", actionLabel: "Start Drill" },
    { key: "communication", label: "Interview", score: perf?.communicationScore ?? 0, href: "/voice", actionLabel: "Practice Voice" },
  ];

  const shortPillarLabel = (p: PillarItem) => {
    if (p.key === "skill") return "Skills";
    if (p.key === "ats") return "Resume";
    if (p.key === "aptitude") return "Aptitude";
    if (p.key === "communication") return "Interview";
    return p.label.split(" ")[0];
  };

  const xp = Number(progress?.xp ?? user?.xp ?? 0);
  const streak = Number(progress?.streak ?? user?.streak ?? 0);
  const consistency = Number(progress?.consistencyScore ?? perf?.consistencyScore ?? 84);
  const level = Number(progress?.levelNumber ?? progress?.levelProgress?.level ?? 1);
  const levelPct = progress?.levelProgress?.percent ?? 40;
  const earnedBadges = badges.filter((b) => b.earned);
  const displayBadges = [...earnedBadges, ...badges.filter((b) => !b.earned)].slice(0, 3);
  const leverage = perf?.highestLeverage;

  return (
    <PageWrapper title="Overview" hideHeader className="space-y-5">
      {/* Row 0: 4 Reference Quick-Access Pill Cards */}
      <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3" stagger={0.045}>
        <StaggerItem>
          <Link
            href="/career-score"
            className="group flex items-center justify-between gap-2.5 rounded-full bg-brand-gradient px-4 py-3 text-white shadow-cta hover:brightness-105 hover:-translate-y-0.5 transition-all"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-9 w-9 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center shrink-0">
                <BarChart3 className="h-4.5 w-4.5 text-white" />
              </div>
              <span className="text-[13px] font-extrabold whitespace-nowrap">Analytics Hub</span>
            </div>
            <ArrowRight className="h-4 w-4 text-white/90 group-hover:translate-x-1 transition-transform shrink-0" />
          </Link>
        </StaggerItem>

        <StaggerItem>
          <Link
            href="/skills"
            className="group flex items-center justify-between gap-3 rounded-full border border-white bg-white/85 backdrop-blur-md px-5 py-3.5 text-[#111B55] shadow-card hover:border-[#3185F6]/45 hover:-translate-y-0.5 transition-all"
          >
            <div className="flex items-center gap-3 min-w-0">
              <IconContainer tone="gradient-blue" size="sm" shape="rounded">
                <GraduationCap className="h-4 w-4" />
              </IconContainer>
              <span className="text-sm font-extrabold truncate">Skill Engine</span>
            </div>
            <ArrowRight className="h-4 w-4 text-[#111B55]/70 group-hover:text-[#3185F6] group-hover:translate-x-1 transition-all shrink-0" />
          </Link>
        </StaggerItem>

        <StaggerItem>
          <Link
            href="/mentor"
            className="group flex items-center justify-between gap-3 rounded-full border border-white bg-gradient-to-r from-[#F3EDFF]/92 to-[#FBEAFF]/88 backdrop-blur-md px-5 py-3.5 text-[#111B55] shadow-card hover:border-[#7138E8]/45 hover:-translate-y-0.5 transition-all"
          >
            <div className="flex items-center gap-3 min-w-0">
              <IconContainer tone="gradient-purple" size="sm" shape="rounded">
                <Bot className="h-4 w-4" />
              </IconContainer>
              <span className="text-sm font-extrabold truncate">AI Mentor</span>
            </div>
            <ArrowRight className="h-4 w-4 text-[#111B55]/70 group-hover:text-[#7138E8] group-hover:translate-x-1 transition-all shrink-0" />
          </Link>
        </StaggerItem>

        <StaggerItem>
          <Link
            href="/settings"
            className="group flex items-center justify-between gap-3 rounded-full border border-white bg-white/85 backdrop-blur-md px-5 py-3.5 text-[#111B55] shadow-card hover:border-[#3185F6]/45 hover:-translate-y-0.5 transition-all"
          >
            <div className="flex items-center gap-3 min-w-0">
              <IconContainer tone="blue" size="sm" shape="circle">
                <UserCircle className="h-5 w-5" />
              </IconContainer>
              <span className="text-sm font-extrabold truncate">Profile</span>
            </div>
            <ArrowRight className="h-4 w-4 text-[#111B55]/70 group-hover:text-[#3185F6] group-hover:translate-x-1 transition-all shrink-0" />
          </Link>
        </StaggerItem>
      </StaggerGrid>

      {/* Row 1: Hero Welcome Banner (9 cols) + Your Career Score (3 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-x-4 gap-y-5 items-stretch">
        <FadeInUp className="lg:col-span-9">
          <div className="relative h-full min-h-[248px] overflow-hidden rounded-[24px] border border-white/95 shadow-card bg-gradient-to-r from-[#E6EEFF] via-[#EFE7FF] to-[#F7E5FF] p-6 sm:p-7 flex flex-col justify-center">
            <img
              src="/illustrations/hero-student.jpg"
              alt="Learner preparing with CareerSphereAI"
              className="pointer-events-none select-none absolute inset-0 h-full w-full object-cover object-[85%_center]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[#F2EDFF]/90 sm:bg-transparent sm:bg-[linear-gradient(90deg,rgba(238,242,255,0.97)_0%,rgba(240,235,255,0.93)_44%,rgba(242,235,255,0.45)_62%,rgba(242,235,255,0)_78%)]"
            />

            <div className="relative z-10 max-w-[460px] space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3.5 py-1 text-xs font-extrabold text-[#7138E8] shadow-xs">
                  <span>Welcome back, {firstName}</span>
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF3FF]/95 px-3 py-1 text-[11px] font-bold text-[#3185F6]">
                  {typeof user?.target_role === "string" && user.target_role ? user.target_role : "Full Stack Developer"} · Lv.{level}
                </span>
              </div>

              <div className="space-y-2">
                <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-[#111B55] tracking-tight leading-[1.08]">
                  Learn • Grow • Achieve
                </h1>
                <p className="text-sm sm:text-base text-[#475280] leading-relaxed">
                  Your AI-powered learning partner for a brighter career future.{" "}
                  {leverage
                    ? `Fastest lift: ${leverage.label} (${leverage.score}%).`
                    : "Keep your streak alive with a quick drill or resume scan."}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/skills"
                  className="inline-flex items-center gap-2 rounded-full bg-brand-gradient px-6 h-11 text-sm font-bold text-white shadow-cta hover:brightness-105 hover:-translate-y-0.5 transition-all whitespace-nowrap shrink-0"
                >
                  <span>Continue Learning</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/career-score"
                  className="inline-flex items-center gap-2 rounded-full bg-white/95 border border-white px-5 h-11 text-sm font-bold text-[#111B55] shadow-card hover:bg-white transition-all whitespace-nowrap shrink-0"
                >
                  <Play className="h-3.5 w-3.5 fill-[#3185F6] text-[#3185F6]" />
                  <span>View Progress</span>
                </Link>
              </div>
            </div>
          </div>
        </FadeInUp>

        <FadeInUp delay={0.08} className="lg:col-span-3">
          <Card
            tint="glass"
            padding="md"
            className="h-full flex flex-col items-center justify-between text-center"
          >
            <div className="w-full flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Trophy className="h-4.5 w-4.5 text-[#F59E0B] shrink-0" />
                <h2 className="text-[15px] font-extrabold text-[#111B55] whitespace-nowrap">
                  Career Score
                </h2>
              </div>
              <button
                type="button"
                onClick={handleRecalculate}
                title="Refresh CareerScore"
                aria-label="Refresh CareerScore"
                className="h-7 w-7 rounded-full border border-[#E1E5F5] bg-white text-[#68739B] hover:text-[#3185F6] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
              </button>
            </div>

            <div className="my-3 flex flex-col items-center justify-center">
              <CircularProgress
                value={careerScore}
                size={138}
                strokeWidth={11}
                label={`${careerScore}`}
                sublabel="/100"
                variant="gradient"
              />
              <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#16B981]/15 text-[#0F8C61] px-3 py-0.5 text-[11px] font-extrabold">
                {statusLabel}
              </span>
            </div>

            <Link
              href="/career-score"
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#F0EBFF] to-[#FBEAFF] border border-[#7138E8]/15 text-[#7138E8] hover:brightness-95 h-9 px-3 text-xs font-extrabold transition-all whitespace-nowrap"
            >
              <Star className="h-3.5 w-3.5 fill-[#7138E8]" />
              <span>Full Breakdown</span>
            </Link>
          </Card>
        </FadeInUp>
      </div>

      {/* Row 2: Learning Progress (5 cols) + Your Stats (4 cols) + Upgrade to Pro (3 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-x-4 gap-y-5 items-stretch">
        <Card tint="glass" className="lg:col-span-5 flex flex-col justify-between" padding="md">
          <div>
            <CardHeader
              title="Learning Progress"
              icon={<BarChart3 className="h-4 w-4" />}
              action={
                <Link
                  href="/career-score"
                  className="inline-flex items-center gap-1 rounded-full border border-[#E1E5F5] bg-white px-3 py-1 text-xs font-bold text-[#111B55] hover:border-[#3185F6]/50 whitespace-nowrap"
                >
                  <span>View Details</span>
                </Link>
              }
            />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
              {pillars.slice(0, 4).map((pillar, idx) => (
                <Link
                  key={pillar.key}
                  href={pillar.href}
                  className="group flex flex-col items-center gap-2 rounded-2xl p-2 hover:bg-[#F5F6FF]/85 transition-colors"
                >
                  <CircularProgress
                    value={pillar.score}
                    size={84}
                    strokeWidth={7}
                    label={`${pillar.score}%`}
                    variant={RING_VARIANTS[idx % RING_VARIANTS.length]}
                    compact
                  />
                  <span className="text-xs font-bold text-[#111B55] group-hover:text-[#3185F6] transition-colors truncate">
                    {shortPillarLabel(pillar)}
                  </span>
                </Link>
              ))}
            </div>
          </div>

          <div className="mt-3 pt-2.5 border-t border-[#E1E5F5]/70 flex items-center justify-between gap-2 text-[11px] font-bold">
            <span className="text-[#475280] truncate">
              Mean Readiness:{" "}
              <span className="text-[#111B55] tabular-nums">
                {Math.round(
                  pillars.slice(0, 4).reduce((sum, p) => sum + p.score, 0) /
                    Math.max(1, pillars.slice(0, 4).length),
                )}
                %
              </span>
            </span>
            {leverage && (
              <Link
                href={leverage.href}
                className="text-[#3185F6] hover:underline whitespace-nowrap shrink-0"
              >
                Focus: {leverage.label.split(" ")[0]} →
              </Link>
            )}
          </div>
        </Card>

        <Card tint="glass" className="lg:col-span-4 flex flex-col justify-between" padding="md">
          <CardHeader
            title="Your Stats"
            icon={<Star className="h-4 w-4 text-[#7138E8]" />}
            action={
              <button
                type="button"
                onClick={handleOpenStats}
                className="inline-flex items-center gap-1 rounded-full border border-[#E1E5F5] bg-white px-3 py-1 text-xs font-bold text-[#7138E8] hover:border-[#7138E8]/50 whitespace-nowrap cursor-pointer"
              >
                <span>Trends</span>
              </button>
            }
          />
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 gap-2.5">
            <div className="rounded-2xl bg-gradient-to-b from-[#EAF3FF] to-[#F5F9FF] border border-white p-3 text-center flex flex-col items-center gap-1.5">
              <IconContainer tone="blue" size="sm">
                <Zap className="h-4 w-4" />
              </IconContainer>
              <p className="text-lg font-extrabold text-[#111B55] tabular-nums leading-none">
                {xp.toLocaleString()}
              </p>
              <p className="text-[11px] font-semibold text-[#68739B]">Total XP</p>
            </div>
            <div className="rounded-2xl bg-gradient-to-b from-[#F0EBFF] to-[#F8F5FF] border border-white p-3 text-center flex flex-col items-center gap-1.5">
              <IconContainer tone="purple" size="sm">
                <CheckCircle2 className="h-4 w-4" />
              </IconContainer>
              <p className="text-lg font-extrabold text-[#111B55] tabular-nums leading-none">
                {consistency}%
              </p>
              <p className="text-[11px] font-semibold text-[#68739B]">Consistency</p>
            </div>
            <div className="rounded-2xl bg-gradient-to-b from-[#E6FAF3] to-[#F3FCF9] border border-white p-3 text-center flex flex-col items-center gap-1.5">
              <IconContainer tone="success" size="sm">
                <Trophy className="h-4 w-4" />
              </IconContainer>
              <p className="text-lg font-extrabold text-[#111B55] tabular-nums leading-none">
                {earnedBadges.length}/{badges.length || 8}
              </p>
              <p className="text-[11px] font-semibold text-[#68739B]">Badges</p>
            </div>
            <div className="rounded-2xl bg-gradient-to-b from-[#FFF6E5] to-[#FFFAF0] border border-white p-3 text-center flex flex-col items-center gap-1.5">
              <IconContainer tone="warning" size="sm">
                <Flame className="h-4 w-4" />
              </IconContainer>
              <p className="text-lg font-extrabold text-[#111B55] tabular-nums leading-none">
                {streak}d
              </p>
              <p className="text-[11px] font-semibold text-[#68739B]">Streak</p>
            </div>
          </div>

          <div className="mt-3 pt-2.5 border-t border-[#E1E5F5]/70 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold">
              <span className="text-[#475280]">Level {level} Progress</span>
              <span className="text-[#7138E8] tabular-nums">{levelPct}%</span>
            </div>
            <LinearProgress value={levelPct} height="sm" />
          </div>
        </Card>

        {/* Vibrant Upgrade to Pro Banner matching Reference 1 */}
        <div className="lg:col-span-3 relative overflow-hidden rounded-[22px] bg-brand-gradient p-5 text-white shadow-soft-lg flex flex-col justify-between min-h-[210px]">
          <img
            src="/illustrations/upgrade-rocket.jpg"
            alt="Upgrade rocket illustration"
            className="pointer-events-none select-none absolute -right-4 -bottom-4 h-40 w-40 object-cover rounded-2xl opacity-90 mix-blend-lighten"
          />
          <div className="relative z-10 space-y-2 max-w-[180px]">
            <div className="flex items-center gap-2">
              <Crown className="h-5 w-5 text-[#FDE68A] shrink-0" />
              <h3 className="text-lg font-extrabold leading-tight text-white">
                {user?.planId && user.planId !== "free" ? "Pro Plan Active" : "Upgrade to Pro Plan"}
              </h3>
            </div>
            <p className="text-xs text-white/90 leading-relaxed">
              Unlock more features and accelerate your career.
            </p>
          </div>
          <div className="relative z-10 pt-4 flex flex-wrap gap-2">
            <Link
              href="/settings?tab=billing"
              className="inline-flex items-center gap-1.5 rounded-full bg-white text-[#111B55] px-4 h-9 text-xs font-extrabold shadow-sm hover:bg-white/95 transition-colors whitespace-nowrap"
            >
              <span>Upgrade Now</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/refer"
              className="inline-flex items-center gap-1 rounded-full bg-white/18 text-white border border-white/30 px-3 h-9 text-[11px] font-bold hover:bg-white/25 transition-colors whitespace-nowrap"
            >
              <span>Earn Free</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Row 3: Recommended for You + Recent Activities + Achievements */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-x-4 gap-y-5 items-stretch">
        {/* Recommended for You */}
        <Card tint="glass" className="lg:col-span-4 flex flex-col justify-between" padding="md">
          <div>
            <CardHeader
              title="Recommended for You"
              icon={<Sparkles className="h-4 w-4 text-[#7138E8]" />}
              action={
                <Link
                  href={leverage?.href || "/skills"}
                  className="text-xs font-bold text-[#3185F6] hover:underline whitespace-nowrap"
                >
                  View All →
                </Link>
              }
            />
            <div className="flex flex-col sm:flex-row gap-3.5 items-start sm:items-center">
              <img
                src="/illustrations/course-fullstack.jpg"
                alt="Recommended career module"
                className="w-full sm:w-32 h-24 rounded-2xl object-cover border border-white shadow-xs shrink-0"
              />
              <div className="space-y-2 min-w-0 flex-1">
                <span className="inline-flex rounded-full bg-[#EAF3FF] px-2.5 py-0.5 text-[10px] font-extrabold text-[#3185F6] uppercase">
                  {leverage ? `Priority · ${leverage.score}%` : "Top Pick"}
                </span>
                <h3 className="text-sm font-extrabold text-[#111B55] leading-snug line-clamp-2">
                  {leverage?.actionLabel || `${user?.target_role || "Full Stack"} Skill Roadmap`}
                </h3>
                <p className="text-xs text-[#68739B] line-clamp-1">
                  {leverage?.recommendation || "Close your top gap to raise CareerScore."}
                </p>
                <Link
                  href={leverage?.href || "/skills"}
                  className="inline-flex items-center gap-1.5 rounded-full bg-brand-gradient text-white px-4 h-8 text-xs font-bold shadow-soft hover:brightness-105 transition-all"
                >
                  <span>Start Now</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[#E1E5F5]/70 flex flex-wrap gap-2">
            <Link
              href="/daily-challenge"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF3FF] text-[#3185F6] px-3 py-1.5 text-[11px] font-bold hover:brightness-95"
            >
              <Zap className="h-3 w-3" />
              Daily Challenge
            </Link>
            <Link
              href="/voice"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#F0EBFF] text-[#7138E8] px-3 py-1.5 text-[11px] font-bold hover:brightness-95"
            >
              Voice Drill
            </Link>
            <Link
              href="/mentor"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#FBEAFF] text-[#B832C9] px-3 py-1.5 text-[11px] font-bold hover:brightness-95"
            >
              Ask AI Mentor
            </Link>
          </div>
        </Card>

        {/* Recent Activities */}
        <Card tint="glass" className="lg:col-span-4 flex flex-col justify-between" padding="md">
          <div>
            <CardHeader
              title="Recent Activities"
              icon={<Clock className="h-4 w-4" />}
              action={
                <button
                  type="button"
                  onClick={handleOpenFullHistory}
                  className="text-xs font-bold text-[#3185F6] hover:underline whitespace-nowrap cursor-pointer"
                >
                  View All →
                </button>
              }
            />
            {history.length === 0 ? (
              <p className="text-sm text-[#68739B] py-8 text-center">
                Complete your first drill or resume scan to populate your timeline.
              </p>
            ) : (
              <div className="space-y-2.5">
                {history.slice(0, 3).map((item, idx) => (
                  <div
                    key={`${item.kind}-${item.id}`}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[#E1E5F5]/80 bg-white/85 px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <IconContainer
                        tone={idx === 0 ? "success" : idx === 1 ? "purple" : "gold"}
                        size="sm"
                        shape="circle"
                      >
                        {idx === 0 ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : idx === 1 ? (
                          <Play className="h-3.5 w-3.5 fill-current" />
                        ) : (
                          <Trophy className="h-4 w-4" />
                        )}
                      </IconContainer>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-[13px] font-bold text-[#111B55] truncate">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-[#68739B] truncate">{item.detail}</p>
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold text-[#68739B] tabular-nums shrink-0">
                      {item.score != null ? `${item.score}%` : timeAgo(item.created_at)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleOpenFullHistory}
            className="mt-4 w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-[#EAF3FF] text-[#3185F6] hover:bg-[#dcebff] h-9 px-4 text-xs font-extrabold transition-colors whitespace-nowrap cursor-pointer"
          >
            <Clock className="h-3.5 w-3.5" />
            <span>Open Full Activity Log</span>
          </button>
        </Card>

        {/* Achievements matching Reference 1 badge tiles */}
        <Card tint="glass" className="lg:col-span-4 flex flex-col justify-between" padding="md">
          <div>
            <CardHeader
              title="Achievements"
              icon={<Trophy className="h-4 w-4 text-[#F59E0B]" />}
              action={
                <Link
                  href="/achievements"
                  className="text-xs font-bold text-[#3185F6] hover:underline whitespace-nowrap"
                >
                  View All →
                </Link>
              }
            />
            <div className="grid grid-cols-3 gap-2.5">
              {displayBadges.map((b, idx) => (
                <Link
                  key={b.id}
                  href="/achievements"
                  className={`rounded-2xl border p-3 text-center flex flex-col items-center gap-2 transition-all hover:-translate-y-0.5 ${
                    b.earned
                      ? idx === 1
                        ? "bg-gradient-to-b from-[#FFF8E7] to-[#FFFFFF] border-[#F59E0B]/25 shadow-xs"
                        : idx === 0
                          ? "bg-gradient-to-b from-[#F3EDFF] to-[#FFFFFF] border-[#7138E8]/20 shadow-xs"
                          : "bg-gradient-to-b from-[#EAF3FF] to-[#FFFFFF] border-[#3185F6]/20 shadow-xs"
                      : "bg-[#F5F6FF]/70 border-dashed border-[#E1E5F5] opacity-75"
                  }`}
                >
                  <IconContainer
                    tone={b.earned ? (idx === 1 ? "gold" : idx === 0 ? "gradient-purple" : "gradient-blue") : "blue"}
                    size="lg"
                    shape="rounded"
                  >
                    {idx === 1 ? (
                      <Crown className="h-6 w-6" />
                    ) : idx === 0 ? (
                      <Star className="h-6 w-6" />
                    ) : (
                      <Shield className="h-6 w-6" />
                    )}
                  </IconContainer>
                  <div className="min-w-0 w-full">
                    <p className="text-[11px] font-extrabold text-[#111B55] leading-tight line-clamp-2">{b.title}</p>
                    <p className="text-[10px] font-bold text-[#7138E8] tabular-nums mt-0.5">
                      +{b.xpReward} XP
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <Link
            href="/leaderboard"
            className="mt-4 w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-[#F0EBFF] text-[#7138E8] hover:bg-[#e7deff] h-9 px-4 text-xs font-extrabold transition-colors whitespace-nowrap"
          >
            <Award className="h-3.5 w-3.5" />
            <span>View Cohort Leaderboard</span>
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
              <div className="rounded-2xl bg-[#EAF3FF]/85 p-3">
                <p className="text-xs text-[#68739B]">Assessments</p>
                <p className="text-xl font-extrabold text-[#111B55] tabular-nums">
                  {statsData.performance?.testsCompleted ?? 0}
                </p>
              </div>
              <div className="rounded-2xl bg-[#F0EBFF]/85 p-3">
                <p className="text-xs text-[#68739B]">Avg Accuracy</p>
                <p className="text-xl font-extrabold text-[#111B55] tabular-nums">
                  {statsData.summary?.accuracy ?? 0}%
                </p>
              </div>
              <div className="rounded-2xl bg-[#16B981]/10 p-3">
                <p className="text-xs text-[#68739B]">Interviews</p>
                <p className="text-xl font-extrabold text-[#111B55] tabular-nums">
                  {(statsData.interviews?.completedMock ?? 0) + (statsData.interviews?.completedResume ?? 0)}
                </p>
              </div>
              <div className="rounded-2xl bg-[#FBEAFF]/85 p-3">
                <p className="text-xs text-[#68739B]">Best Streak</p>
                <p className="text-xl font-extrabold text-[#111B55] tabular-nums">
                  {statsData.performance?.bestStreak ?? 0}d
                </p>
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

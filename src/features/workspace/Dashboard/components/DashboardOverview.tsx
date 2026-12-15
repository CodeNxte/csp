"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Bot,
  Brain,
  Briefcase,
  CheckCircle2,
  ChevronRight,
  Clock,
  Crown,
  FileText,
  Flame,
  GraduationCap,
  Layers,
  Mic,
  Play,
  Sparkles,
  Star,
  TrendingUp,
  Trophy,
  UserSquare2,
  Video,
} from "lucide-react";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Button } from "@/components/ui/Button";
import { Dropdown } from "@/components/ui/Dropdown";
import { EmptyState } from "@/components/ui/EmptyState";
import { ProfileNudge } from "@/features/workspace/Dashboard/components/ProfileNudge";
import { DataState } from "@/components/shared/DataState";
import { AdSlot } from "@/components/ads/AdSlot";
import {
  DASHBOARD_PERFORMANCE_KEY,
  fetchPerformanceOverview,
} from "@/features/workspace/Dashboard/components/dashboardQueryKeys";
import {
  fetchBadges,
  getBadgeIcon,
  type Badge as AchievementBadge,
} from "@/features/workspace/AchievementsPage/components/badgesData";
import { useAuthStore } from "@/stores/auth-store";
import { useGamifyStore } from "@/stores/gamify-store";
import { useWorkingTime } from "@/hooks/useWorkingTime";
import { gamifyService, type LeaderboardPayload } from "@/services/gamify.service";
import userActivityService from "@/services/userActivity.service";
import { formatDate, timeAgo } from "@/lib/formatDate";
import { cn } from "@/lib/cn";

const LazyActivityHistoryModal = dynamic(
  () => import("./ActivityHistoryModal").then((m) => m.ActivityHistoryModal),
  { ssr: false },
);

interface DashboardPerformance {
  resumeScore?: number;
  resumeTrend?: number | null;
  skillScore?: number;
  skillTrend?: number | null;
  aptitudeScore?: number;
  aptitudeTrend?: number | null;
  communicationScore?: number;
  overallScore?: number;
  overallTrend?: number | null;
  testsCompleted?: number;
  challengesDone?: number;
  weeklyHistory?: number[] | null;
  [key: string]: unknown;
}

interface UserActivityItem {
  id?: number | string;
  type?: string;
  detail?: string;
  created_at?: string | number | Date;
  timestamp?: string | number | Date;
}

function DashboardSkeleton() {
  return (
    <PageWrapper compactHeader>
      <div className="space-y-4 animate-pulse" role="status" aria-label="Loading Dashboard">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="h-[54px] rounded-2xl bg-gradient-to-r from-[#2563EB]/30 via-[#6366F1]/30 to-[#A855F7]/30" />
          <div className="h-[54px] rounded-2xl border border-white/90 bg-white/85 backdrop-blur-md" />
          <div className="h-[54px] rounded-2xl border border-purple-100 bg-purple-50/80 backdrop-blur-md" />
          <div className="h-[54px] rounded-2xl border border-white/90 bg-white/85 backdrop-blur-md" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 h-[246px] rounded-[22px] border border-white/90 bg-gradient-to-br from-[#EFF4FF]/90 via-[#F3EFFF]/90 to-[#EDE9FE]/90 backdrop-blur-md" />
          <div className="lg:col-span-4 h-[246px] rounded-[22px] border border-white/90 bg-white/85 backdrop-blur-md" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 h-[200px] rounded-[20px] border border-white/90 bg-white/85 backdrop-blur-md" />
          <div className="lg:col-span-4 h-[200px] rounded-[20px] border border-white/90 bg-white/85 backdrop-blur-md" />
          <div className="lg:col-span-3 h-[200px] rounded-[20px] bg-gradient-to-br from-[#2563EB]/30 via-[#6D28D9]/30 to-[#A855F7]/30" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-4 h-[190px] rounded-[20px] border border-white/90 bg-white/85 backdrop-blur-md" />
          <div className="lg:col-span-4 h-[190px] rounded-[20px] border border-white/90 bg-white/85 backdrop-blur-md" />
          <div className="lg:col-span-4 h-[190px] rounded-[20px] border border-white/90 bg-white/85 backdrop-blur-md" />
        </div>
      </div>
    </PageWrapper>
  );
}

function CircularRing({
  value,
  size = 76,
  strokeWidth = 6.5,
  gradientId,
  fromColor,
  toColor,
}: {
  value: number;
  size?: number;
  strokeWidth?: number;
  gradientId: string;
  fromColor: string;
  toColor: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(value || 0)));
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={fromColor} />
            <stop offset="100%" stopColor={toColor} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(224,231,255,0.8)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <span className="absolute text-sm font-extrabold text-[#11183F] tabular-nums">{clamped}%</span>
    </div>
  );
}

function CareerScoreRing({ value }: { value: number }) {
  const clamped = Math.max(0, Math.min(100, Math.round(value || 0)));
  const size = 128;
  const strokeWidth = 11;
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative inline-flex items-center justify-center rounded-full bg-white/85 shadow-[0_8px_22px_rgba(99,102,241,0.12)]"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <defs>
          <linearGradient id="dash-cs-ring" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3B82F6" />
            <stop offset="52%" stopColor="#6366F1" />
            <stop offset="100%" stopColor="#D946EF" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(224,231,255,0.85)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="url(#dash-cs-ring)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute flex flex-col items-center leading-none">
        <span className="text-[32px] font-extrabold text-[#11183F] tabular-nums">{clamped}</span>
        <span className="mt-0.5 text-xs font-semibold text-[#64748B]">/100</span>
      </div>
    </div>
  );
}

export default function DashboardOverview() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const { xp, level } = useGamifyStore();
  const { localElapsed } = useWorkingTime();

  const [progressModule, setProgressModule] = useState<string>("all");
  const [statsWindow, setStatsWindow] = useState<"week" | "month" | "all">("month");
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [mountNow] = useState(() => Date.now());

  const { data, isLoading, isError, refetch } = useQuery<DashboardPerformance>({
    queryKey: DASHBOARD_PERFORMANCE_KEY,
    queryFn: fetchPerformanceOverview as unknown as () => Promise<DashboardPerformance>,
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    placeholderData: (previousData) => previousData,
  });

  const { data: leaderboardData } = useQuery<LeaderboardPayload>({
    queryKey: ["dashboard-leaderboard-rank"],
    queryFn: () => gamifyService.getLeaderboard(1),
    staleTime: 2 * 60_000,
    retry: 1,
  });

  const {
    data: fullHistory = [],
    isLoading: loadingHistory,
    isError: isHistoryError,
    refetch: refetchHistory,
  } = useQuery<UserActivityItem[]>({
    queryKey: ["user-activities", 100],
    queryFn: async () => {
      const res = await userActivityService.getActivities(100);
      const payload = (res.data?.data ?? res.data ?? res) as unknown;
      const list = Array.isArray(payload)
        ? payload
        : payload && typeof payload === "object"
          ? ((payload as { activities?: unknown; data?: unknown }).activities ||
              (payload as { data?: unknown }).data ||
              [])
          : [];
      return Array.isArray(list) ? (list as UserActivityItem[]) : [];
    },
    enabled: historyModalOpen,
    staleTime: 60_000,
    retry: 1,
  });

  const getActivityIcon = (type?: string) => {
    if (type?.includes("resume") || type?.includes("ats")) return FileText;
    if (type?.includes("skill")) return Brain;
    if (type?.includes("voice") || type?.includes("speech")) return Mic;
    if (type?.includes("aptitude")) return Briefcase;
    return Flame;
  };

  const { data: recentActivities = [] } = useQuery<UserActivityItem[]>({
    queryKey: ["user-activities", 12],
    queryFn: async () => {
      const res = await userActivityService.getActivities(12);
      const payload = (res.data?.data ?? res.data ?? res) as unknown;
      const list = Array.isArray(payload)
        ? payload
        : payload && typeof payload === "object"
          ? ((payload as { activities?: unknown; data?: unknown }).activities ||
              (payload as { data?: unknown }).data ||
              [])
          : [];
      return Array.isArray(list) ? (list as UserActivityItem[]) : [];
    },
    staleTime: 60_000,
    retry: 1,
  });

  const { data: badges = [] } = useQuery<AchievementBadge[]>({
    queryKey: ["dashboard-badges"],
    queryFn: fetchBadges,
    staleTime: 2 * 60_000,
    retry: 1,
  });

  const skillScore = Math.round(data?.skillScore ?? 0);
  const aptitudeScore = Math.round(data?.aptitudeScore ?? 0);
  const resumeScore = Math.round(data?.resumeScore ?? 0);
  const interviewScore = Math.round(data?.communicationScore ?? 0);
  const overallScore = Math.round(data?.overallScore ?? 0);
  const overallTrend = typeof data?.overallTrend === "number" ? data.overallTrend : null;
  const testsCompleted = data?.testsCompleted ?? 0;
  const challengesDone = data?.challengesDone ?? 0;

  const firstName = user?.name?.trim().split(/\s+/)[0] || "Learner";
  const targetRole =
    (user?.target_role as string | undefined)?.trim() ||
    (user?.targetRole as string | undefined)?.trim() ||
    "Full-Stack Engineer";

  const isProPlan =
    user?.planId === "pro" || user?.planId === "pro_annual" || user?.planId === "enterprise";

  const earnedBadges = useMemo(() => badges.filter((b) => b.earned), [badges]);
  const showcaseBadges = useMemo(() => {
    if (earnedBadges.length >= 3) return earnedBadges.slice(0, 3);
    const remaining = badges.filter((b) => !b.earned).slice(0, 3 - earnedBadges.length);
    return [...earnedBadges, ...remaining].slice(0, 3);
  }, [badges, earnedBadges]);

  const recommendation = useMemo(() => {
    const pillars = [
      {
        title: `Master ${targetRole} Track`,
        trackLabel: "Skill Engine",
        cta: skillScore > 0 ? "Continue Learning" : "Start Track",
        href: "/skills",
        score: skillScore,
        icon: Brain,
      },
      {
        title: "Optimize Resume for ATS Parsers",
        trackLabel: "Resume ATS",
        cta: "Scan Resume",
        href: "/ats-check",
        score: resumeScore,
        icon: FileText,
      },
      {
        title: "Aptitude & SQL Speed Drills",
        trackLabel: "Aptitude Practice",
        cta: "Practice Now",
        href: "/aptitude",
        score: aptitudeScore,
        icon: Sparkles,
      },
      {
        title: "AI Mock & Voice Interview Studio",
        trackLabel: "Interview Studio",
        cta: "Start Session",
        href: "/studio",
        score: interviewScore,
        icon: Video,
      },
    ];
    return [...pillars].sort((a, b) => a.score - b.score)[0];
  }, [aptitudeScore, interviewScore, resumeScore, skillScore, targetRole]);

  const filteredActivitiesCount = useMemo(() => {
    if (statsWindow === "all") return testsCompleted + challengesDone;
    const days = statsWindow === "week" ? 7 : 30;
    const cutoff = mountNow - days * 86_400_000;
    const windowed = recentActivities.filter((act) => {
      const t = new Date(act.created_at || act.timestamp || 0).getTime();
      return !Number.isNaN(t) && t >= cutoff;
    }).length;
    return windowed > 0 ? windowed : testsCompleted + challengesDone;
  }, [challengesDone, mountNow, recentActivities, statsWindow, testsCompleted]);

  const studyTimeLabel = useMemo(() => {
    const mins = Math.max(0, Math.round((localElapsed || 0) / 60));
    if (mins >= 60) {
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      return m > 0 ? `${h}h ${m}m` : `${h}h`;
    }
    return `${mins}m`;
  }, [localElapsed]);

  const rankSummaryLabel = useMemo(() => {
    const rank = leaderboardData?.me?.rank;
    const total = leaderboardData?.leaderboard?.length;
    if (rank && total && total > 1) {
      const pct = Math.max(1, Math.round((rank / total) * 100));
      return pct <= 50 ? `Top ${pct}% · Rank #${rank}` : `Rank #${rank} · ${level}`;
    }
    if (rank) return `Rank #${rank} · ${level}`;
    return `${level} · ${xp.toLocaleString()} XP`;
  }, [leaderboardData, level, xp]);

  if (isLoading && !data) {
    return <DashboardSkeleton />;
  }

  if (isError) {
    return (
      <PageWrapper
        title="Overview"
        breadcrumbs={[{ label: "Overview" }]}
        showBreadcrumbHome
      >
        <DataState
          isError
          errorTitle="Could not load your dashboard"
          onRetry={() => refetch()}
          loader="section"
          loaderLabel="Loading dashboard…"
        />
      </PageWrapper>
    );
  }

  const RecIcon = recommendation.icon;

  return (
    <PageWrapper compactHeader>
      <div className="space-y-4">
        {/* ── 1. Four Large Quick-Navigation Pill Buttons ── */}
        <nav
          aria-label="Overview quick navigation"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5"
        >
          <Link
            href="/career-score"
            className="group flex items-center justify-between gap-3 rounded-2xl bg-[linear-gradient(105deg,#2563EB_0%,#6366F1_55%,#C026D3_100%)] px-4 py-3 min-h-[54px] text-white shadow-[0_8px_22px_rgba(99,102,241,0.26)] transition-all hover:opacity-95 hover:-translate-y-0.5"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/20 border border-white/25 text-white">
                <BarChart3 className="h-[18px] w-[18px]" aria-hidden />
              </span>
              <span className="truncate text-sm font-bold tracking-tight">Analytical Dashboard</span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-white/90 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>

          <Link
            href="/skills"
            className="group flex items-center justify-between gap-3 rounded-2xl border border-white/90 bg-white/90 backdrop-blur-md px-4 py-3 min-h-[54px] text-[#11183F] shadow-[0_8px_24px_rgba(99,102,241,0.06)] transition-all hover:border-indigo-200 hover:-translate-y-0.5"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 border border-indigo-100 text-[#2563EB]">
                <GraduationCap className="h-[18px] w-[18px]" aria-hidden />
              </span>
              <span className="truncate text-sm font-bold tracking-tight">Skill Tracks</span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-[#475569] group-hover:text-[#2563EB] transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>

          <Link
            href="/mentor"
            className="group flex items-center justify-between gap-3 rounded-2xl border border-purple-200/80 bg-gradient-to-r from-[#F3EFFF]/95 via-[#EDE9FE]/90 to-[#E8E5FF]/90 backdrop-blur-md px-4 py-3 min-h-[54px] text-[#11183F] shadow-[0_8px_24px_rgba(139,92,246,0.08)] transition-all hover:border-purple-300 hover:-translate-y-0.5"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/85 border border-purple-200/70 text-[#6D28D9] shadow-2xs">
                <Bot className="h-[18px] w-[18px]" aria-hidden />
              </span>
              <span className="truncate text-sm font-bold tracking-tight">AI Mentor</span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-[#6D28D9] transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>

          <Link
            href="/settings?tab=profile"
            className="group flex items-center justify-between gap-3 rounded-2xl border border-white/90 bg-white/90 backdrop-blur-md px-4 py-3 min-h-[54px] text-[#11183F] shadow-[0_8px_24px_rgba(99,102,241,0.06)] transition-all hover:border-indigo-200 hover:-translate-y-0.5"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 border border-blue-100 text-[#2563EB]">
                <UserSquare2 className="h-[18px] w-[18px]" aria-hidden />
              </span>
              <span className="truncate text-sm font-bold tracking-tight">Profile</span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-[#475569] group-hover:text-[#2563EB] transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </nav>

        {/* ── 2. Welcome Hero (8 Cols) + Your Career Score Card (4 Cols) ── */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Welcome Hero */}
          <div className="lg:col-span-8 relative overflow-hidden rounded-[22px] border border-white/90 bg-gradient-to-r from-[#EFF4FF]/95 via-[#F3EFFF]/90 to-[#EDE9FE]/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.08)] flex items-center min-h-[240px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/illustrations/hero-student.jpg"
              alt=""
              aria-hidden
              className="pointer-events-none hidden sm:block absolute inset-0 h-full w-full object-cover object-right select-none"
            />
            <div className="pointer-events-none hidden sm:block absolute inset-y-0 left-0 w-[62%] bg-gradient-to-r from-[#EFF4FF] via-[#F3EFFF]/92 to-transparent" />

            <div className="relative z-10 p-6 sm:p-7 max-w-lg space-y-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-200/80 bg-white/90 px-3.5 py-1 text-xs font-bold text-[#6D28D9] shadow-2xs">
                Welcome Back, {firstName}! <Sparkles className="h-3.5 w-3.5 text-[#8B5CF6]" aria-hidden />
              </span>

              <h1 className="text-2xl sm:text-[31px] font-extrabold tracking-tight text-[#11183F] leading-tight">
                Learn <span className="text-[#4F46E5]">•</span> Grow{" "}
                <span className="text-[#8B5CF6]">•</span> Achieve
              </h1>

              <p className="text-xs sm:text-sm text-[#475569] leading-relaxed max-w-sm">
                Your AI-powered learning partner for a brighter career future. Target role:{" "}
                <span className="font-semibold text-[#1E1B4B]">{targetRole}</span>.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button
                  type="button"
                  pill
                  variant="gradient"
                  size="md"
                  onClick={() => router.push(recommendation.href)}
                >
                  Continue Learning <ArrowRight className="h-4 w-4" aria-hidden />
                </Button>
                <Button
                  type="button"
                  pill
                  variant="secondary"
                  size="md"
                  onClick={() => router.push("/career-score")}
                >
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-50 text-[#2563EB]">
                    <Play className="h-2.5 w-2.5 fill-current" aria-hidden />
                  </span>
                  View Progress
                </Button>
              </div>
            </div>
          </div>

          {/* Your Career Score Card */}
          <div className="lg:col-span-4 rounded-[22px] border border-white/90 bg-white/90 backdrop-blur-md p-5 sm:p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)] flex flex-col items-center justify-between text-center min-w-0">
            <div className="flex items-center justify-center gap-2">
              <Trophy className="h-5 w-5 text-[#F59E0B] shrink-0" aria-hidden />
              <h2 className="text-base font-extrabold text-[#11183F]">Your Career Score</h2>
            </div>

            <Link
              href="/career-score"
              className="my-2.5 block rounded-full transition-transform hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
              aria-label={`Your Career Score is ${overallScore} out of 100. View detailed breakdown.`}
            >
              <CareerScoreRing value={overallScore} />
            </Link>

            <div className="space-y-2 w-full flex flex-col items-center">
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-[11px] font-bold border",
                  overallTrend !== null && overallTrend > 0
                    ? "bg-emerald-50 border-emerald-100 text-[#16A34A]"
                    : overallTrend !== null && overallTrend < 0
                      ? "bg-rose-50 border-rose-100 text-[#DC2626]"
                      : "bg-emerald-50/80 border-emerald-100 text-[#16A34A]",
                )}
              >
                <TrendingUp className="h-3 w-3" aria-hidden />
                {overallTrend !== null && overallTrend !== 0
                  ? `${overallTrend > 0 ? "+" : ""}${overallTrend}% this month`
                  : overallScore >= 70
                    ? "Strong readiness"
                    : "Active baseline"}
              </span>

              <Link
                href="/leaderboard"
                className="inline-flex items-center gap-1.5 rounded-full border border-indigo-100/90 bg-gradient-to-r from-indigo-50/90 via-purple-50/90 to-indigo-50/90 px-4 py-1 text-xs font-bold text-[#4F46E5] hover:border-indigo-200 transition-colors max-w-full truncate"
              >
                <Star className="h-3.5 w-3.5 fill-current text-[#6D28D9] shrink-0" aria-hidden />
                <span className="truncate">{rankSummaryLabel}</span>
              </Link>
            </div>
          </div>
        </section>

        <ProfileNudge />

        {/* ── 3. Middle Row: Learning Progress (5 Cols) + Your Stats (4 Cols) + Upgrade to Pro (3 Cols) ── */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Learning Progress (4 Circular Rings) */}
          <div className="lg:col-span-5 rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)] flex flex-col justify-between min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#2563EB] to-[#6366F1] text-white">
                  <BarChart3 className="h-4 w-4" aria-hidden />
                </span>
                <h2 className="text-sm sm:text-base font-extrabold text-[#11183F] truncate">
                  Learning Progress
                </h2>
              </div>

              <Dropdown
                size="sm"
                align="right"
                value={progressModule}
                onChange={(val) => {
                  setProgressModule(val);
                  if (val !== "all") router.push(val);
                }}
                options={[
                  { value: "all", label: "View Details" },
                  { value: "/career-score", label: "CareerScore™ Hub" },
                  { value: "/skills", label: "Skill Engine" },
                  { value: "/ats-check", label: "Resume ATS" },
                  { value: "/aptitude", label: "Aptitude Practice" },
                  { value: "/studio", label: "Interview Studio" },
                ]}
                ariaLabel="View module progress details"
              />
            </div>

            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { label: "Skills", value: skillScore, href: "/skills", from: "#2563EB", to: "#6D28D9", id: "ov-lp-skill" },
                { label: "Resume", value: resumeScore, href: "/ats-check", from: "#3B82F6", to: "#6366F1", id: "ov-lp-resume" },
                { label: "Aptitude", value: aptitudeScore, href: "/aptitude", from: "#6366F1", to: "#8B5CF6", id: "ov-lp-apt" },
                { label: "Interview", value: interviewScore, href: "/studio", from: "#6D28D9", to: "#D946EF", id: "ov-lp-int" },
              ].map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  className="group flex flex-col items-center rounded-2xl border border-indigo-100/70 bg-indigo-50/35 px-2 py-3 hover:border-indigo-200 hover:bg-white transition-all"
                >
                  <CircularRing
                    value={item.value}
                    size={72}
                    strokeWidth={6.5}
                    gradientId={item.id}
                    fromColor={item.from}
                    toColor={item.to}
                  />
                  <span className="mt-2 text-xs font-bold text-[#1E1B4B] group-hover:text-[#2563EB] transition-colors text-center">
                    {item.label}
                  </span>
                </Link>
              ))}
            </div>
          </div>

          {/* Your Stats (4 Pastel Stat Tiles) */}
          <div className="lg:col-span-4 rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)] flex flex-col justify-between min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-[#4F46E5]">
                  <Star className="h-4 w-4 fill-current" aria-hidden />
                </span>
                <h2 className="text-sm sm:text-base font-extrabold text-[#11183F] truncate">
                  Your Stats
                </h2>
              </div>

              <Dropdown
                size="sm"
                align="right"
                value={statsWindow}
                onChange={(v) => setStatsWindow(v as "week" | "month" | "all")}
                options={[
                  { value: "week", label: "This Week" },
                  { value: "month", label: "This Month" },
                  { value: "all", label: "All Time" },
                ]}
                ariaLabel="Filter stats timeframe"
              />
            </div>

            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="flex flex-col items-center justify-center rounded-2xl border border-blue-100/80 bg-[#EFF6FF]/90 px-2 py-3 text-center">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#3B82F6] to-[#2563EB] text-white shadow-xs">
                  <Layers className="h-4 w-4" aria-hidden />
                </span>
                <span className="mt-2 text-lg font-extrabold text-[#11183F] tabular-nums leading-none">
                  {testsCompleted}
                </span>
                <span className="mt-1 text-[11px] font-semibold text-[#475569]">Tests</span>
              </div>

              <div className="flex flex-col items-center justify-center rounded-2xl border border-purple-100/80 bg-[#F5F3FF]/90 px-2 py-3 text-center">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#8B5CF6] to-[#6D28D9] text-white shadow-xs">
                  <CheckCircle2 className="h-4 w-4" aria-hidden />
                </span>
                <span className="mt-2 text-lg font-extrabold text-[#11183F] tabular-nums leading-none">
                  {filteredActivitiesCount}
                </span>
                <span className="mt-1 text-[11px] font-semibold text-[#475569]">Practice</span>
              </div>

              <div className="flex flex-col items-center justify-center rounded-2xl border border-emerald-100/80 bg-[#ECFDF5]/90 px-2 py-3 text-center">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#10B981] to-[#16A34A] text-white shadow-xs">
                  <Trophy className="h-4 w-4" aria-hidden />
                </span>
                <span className="mt-2 text-lg font-extrabold text-[#11183F] tabular-nums leading-none">
                  {earnedBadges.length}
                </span>
                <span className="mt-1 text-[11px] font-semibold text-[#475569]">Badges</span>
              </div>

              <div className="flex flex-col items-center justify-center rounded-2xl border border-amber-100/80 bg-[#FFFBEB]/90 px-2 py-3 text-center">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#F59E0B] to-[#EA580C] text-white shadow-xs">
                  <Flame className="h-4 w-4" aria-hidden />
                </span>
                <span className="mt-2 text-lg font-extrabold text-[#11183F] tabular-nums leading-none">
                  {studyTimeLabel}
                </span>
                <span className="mt-1 text-[11px] font-semibold text-[#475569]">Study Time</span>
              </div>
            </div>
          </div>

          {/* Upgrade to Pro Plan Card */}
          <div className="lg:col-span-3 relative overflow-hidden rounded-[20px] bg-gradient-to-br from-[#2563EB] via-[#6D28D9] to-[#A855F7] p-5 text-white shadow-[0_12px_32px_rgba(109,40,217,0.28)] flex flex-col justify-between min-w-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/illustrations/upgrade-rocket.jpg"
              alt=""
              aria-hidden
              className="pointer-events-none absolute -right-1 bottom-0 h-full w-36 object-cover object-center opacity-90 [mask-image:linear-gradient(to_right,transparent,black_38%)] select-none"
            />

            <div className="relative z-10 max-w-[190px] space-y-2">
              <div className="flex items-start gap-2">
                <Crown className="h-5 w-5 text-[#FBBF24] shrink-0 mt-0.5" aria-hidden />
                <h3 className="text-base font-extrabold leading-snug">
                  {isProPlan ? "Pro Plan Active" : "Upgrade to Pro Plan"}
                </h3>
              </div>
              <p className="text-xs text-white/90 leading-relaxed">
                {isProPlan
                  ? `${xp.toLocaleString()} XP · Unlimited AI interviews & ATS tools unlocked.`
                  : "Unlock more features and accelerate your career."}
              </p>
            </div>

            <div className="relative z-10 mt-4">
              <Link
                href="/settings?tab=billing"
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-[#11183F] shadow-md hover:bg-indigo-50 transition-colors"
              >
                {isProPlan ? "Manage Plan" : "Upgrade Now"}
                <ArrowRight className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden />
              </Link>
            </div>
          </div>
        </section>

        {/* ── 4. Bottom Row: Recommended for You + Recent Activities + Achievements ── */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Recommended for You */}
          <div className="lg:col-span-4 rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)] flex flex-col justify-between min-w-0">
            <div>
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-indigo-100/70">
                <div className="flex items-center gap-2 min-w-0">
                  <Sparkles className="h-4 w-4 text-[#6D28D9] shrink-0" aria-hidden />
                  <h2 className="text-sm sm:text-base font-extrabold text-[#11183F] truncate">
                    Recommended for You
                  </h2>
                </div>
                <Link
                  href="/skills"
                  className="inline-flex items-center gap-0.5 text-xs font-bold text-[#4F46E5] hover:text-[#2563EB] shrink-0"
                >
                  View All <ChevronRight className="h-3.5 w-3.5" aria-hidden />
                </Link>
              </div>

              <div className="mt-4 flex items-center gap-3.5">
                <Link
                  href={recommendation.href}
                  className="relative flex h-24 w-28 shrink-0 flex-col items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-[#1E1B4B] via-[#312E81] to-[#2563EB] p-2.5 text-white shadow-md hover:scale-[1.02] transition-transform"
                  aria-label={recommendation.title}
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 border border-white/20 backdrop-blur-xs">
                    <RecIcon className="h-5 w-5 text-white" aria-hidden />
                  </div>
                  <span className="mt-1.5 text-[10px] font-bold tracking-wide text-indigo-100 truncate max-w-full">
                    {recommendation.trackLabel}
                  </span>
                </Link>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <h3 className="text-sm font-extrabold text-[#11183F] leading-snug line-clamp-2">
                    {recommendation.title}
                  </h3>
                  <p className="flex items-center gap-1 text-xs text-[#64748B] truncate">
                    <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B] shrink-0" aria-hidden />
                    <span className="font-bold text-[#11183F]">{recommendation.score}%</span>
                    <span className="truncate">readiness · {targetRole}</span>
                  </p>
                  <div className="pt-1 flex items-center justify-between gap-2">
                    <Button
                      type="button"
                      pill
                      variant="gradient"
                      size="xs"
                      onClick={() => router.push(recommendation.href)}
                    >
                      {recommendation.cta} <ArrowRight className="h-3 w-3" aria-hidden />
                    </Button>
                    <Link
                      href={recommendation.href}
                      aria-label={`Open ${recommendation.title}`}
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-[#4F46E5] hover:bg-indigo-100 transition-colors"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Activities */}
          <div className="lg:col-span-4 rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)] flex flex-col justify-between min-w-0">
            <div>
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-indigo-100/70">
                <div className="flex items-center gap-2 min-w-0">
                  <Clock className="h-4 w-4 text-[#2563EB] shrink-0" aria-hidden />
                  <h2 className="text-sm sm:text-base font-extrabold text-[#11183F] truncate">
                    Recent Activities
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setHistoryModalOpen(true)}
                  className="inline-flex items-center gap-0.5 text-xs font-bold text-[#4F46E5] hover:text-[#2563EB] cursor-pointer shrink-0"
                >
                  View All <ChevronRight className="h-3.5 w-3.5" aria-hidden />
                </button>
              </div>

              <div className="mt-3.5">
                {recentActivities.length === 0 ? (
                  <EmptyState
                    compact
                    icon={BookOpen}
                    title="No activity recorded yet"
                    description="Complete a skill quiz, ATS scan, or mock interview to build your timeline."
                  />
                ) : (
                  <ul className="divide-y divide-indigo-100/60">
                    {recentActivities.slice(0, 3).map((act, idx) => {
                      const iconBadge =
                        idx === 0
                          ? "bg-emerald-100/90 text-[#16A34A]"
                          : idx === 1
                            ? "bg-purple-100/90 text-[#6D28D9]"
                            : "bg-amber-100/90 text-[#D97706]";
                      const Icon = idx === 0 ? CheckCircle2 : idx === 1 ? Play : Trophy;
                      return (
                        <li
                          key={act.id ?? idx}
                          className="flex items-center justify-between gap-2.5 py-2.5 first:pt-1 last:pb-1"
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={cn(
                                "flex h-7 w-7 shrink-0 items-center justify-center rounded-full",
                                iconBadge,
                              )}
                            >
                              <Icon className="h-3.5 w-3.5" aria-hidden />
                            </span>
                            <span className="truncate text-xs font-semibold text-[#11183F]">
                              {act.detail || act.type || "Completed session"}
                            </span>
                          </span>
                          <span className="shrink-0 text-[11px] font-medium text-[#64748B]">
                            {timeAgo(act.created_at || act.timestamp)}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </div>

          {/* Achievements */}
          <div className="lg:col-span-4 rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)] flex flex-col justify-between min-w-0">
            <div>
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-indigo-100/70">
                <div className="flex items-center gap-2 min-w-0">
                  <Trophy className="h-4 w-4 text-[#F59E0B] shrink-0" aria-hidden />
                  <h2 className="text-sm sm:text-base font-extrabold text-[#11183F] truncate">
                    Achievements
                  </h2>
                </div>
                <Link
                  href="/achievements"
                  className="inline-flex items-center gap-0.5 text-xs font-bold text-[#4F46E5] hover:text-[#2563EB] shrink-0"
                >
                  View All <ChevronRight className="h-3.5 w-3.5" aria-hidden />
                </Link>
              </div>

              <div className="mt-3.5">
                {showcaseBadges.length === 0 ? (
                  <EmptyState
                    compact
                    icon={Award}
                    title="No credentials yet"
                    description="Complete milestones and mock sessions to unlock badges."
                  />
                ) : (
                  <div className="grid grid-cols-3 gap-2.5">
                    {showcaseBadges.map((b, idx) => {
                      const BadgeIcon = getBadgeIcon(b.icon);
                      const cardGradient =
                        idx === 0
                          ? "from-[#F5F3FF] to-[#EDE9FE]/90 border-purple-100"
                          : idx === 1
                            ? "from-[#FFFBEB] to-[#FEF3C7]/90 border-amber-100"
                            : "from-[#EFF6FF] to-[#DBEAFE]/90 border-blue-100";
                      const shieldColor =
                        idx === 0
                          ? "from-[#8B5CF6] to-[#6D28D9]"
                          : idx === 1
                            ? "from-[#F59E0B] to-[#D97706]"
                            : "from-[#3B82F6] to-[#2563EB]";
                      return (
                        <Link
                          key={b.id}
                          href="/achievements"
                          className={cn(
                            "flex flex-col items-center justify-center rounded-2xl border bg-gradient-to-b px-2 py-3 text-center transition-all hover:-translate-y-0.5 shadow-2xs",
                            cardGradient,
                            !b.earned && "opacity-80",
                          )}
                        >
                          <span
                            className={cn(
                              "flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-sm",
                              shieldColor,
                            )}
                          >
                            <BadgeIcon className="h-[18px] w-[18px]" aria-hidden />
                          </span>
                          <span className="mt-2 text-[11px] font-bold text-[#11183F] truncate w-full">
                            {b.name}
                          </span>
                          <span className="text-[10px] font-extrabold text-[#4F46E5]">
                            +{b.xpReward} XP
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Non-intrusive Ad Strip for free tier */}
        <AdSlot variant="inline-strip" slotId="dashboard-inline-strip" />
      </div>

      <LazyActivityHistoryModal
        isOpen={historyModalOpen}
        onClose={() => setHistoryModalOpen(false)}
        loadingHistory={loadingHistory}
        isHistoryError={isHistoryError}
        refetchHistory={refetchHistory}
        fullHistory={fullHistory}
        getIconForType={getActivityIcon}
        timeAgo={(d) => timeAgo(d)}
        formatDate={(d) => formatDate(d)}
      />
    </PageWrapper>
  );
}

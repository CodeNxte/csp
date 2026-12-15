"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import type { ReactNode } from "react";
import {
  Shield,
  Target,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  ArrowRight,
  Share2,
  Star,
  FileText,
  Calendar,
  Flame,
  Crown,
  GraduationCap,
  type LucideIcon,
} from "lucide-react";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { GlobalLoader } from "@/components/shared/GlobalLoader";
import ScoreBreakdownCard from "@/features/workspace/CareerScorePage/components/ScoreBreakdownCard";
import { breakdownList } from "@/features/workspace/CareerScorePage/components/scoreData";
import performanceService from "@/services/performance.service";
import { gamifyService, type LeaderboardPayload } from "@/services/gamify.service";
import { computeLeaderboardRankings, type RankableUser } from "@/lib/ranking";
import { useGamifyStore } from "@/stores/gamify-store";
import { useAuthStore } from "@/stores/auth-store";
import { timeAgo } from "@/lib/formatDate";
import { cn } from "@/lib/cn";

const ShareCardModal = dynamic(
  () =>
    import("@/features/workspace/CareerScorePage/components/ShareCardModal").then(
      (m) => m.ShareCardModal,
    ),
  { ssr: false, loading: () => null },
);

const TM: ReactNode = (
  <sup className="text-xs font-semibold tracking-normal ml-0.5 align-super opacity-80">™</sup>
);

interface PerfData {
  overallScore?: number;
  skillScore?: number;
  resumeScore?: number;
  communicationScore?: number;
  aptitudeScore?: number;
  weeklyHistory?: number[] | null;
  strengths?: Array<string | { label?: string; score?: number | null }> | null;
  weaknesses?: Array<string | { label?: string; score?: number | null }> | null;
  testsCompleted?: number;
  challengesDone?: number;
  bestStreak?: number;
  updated_at?: string;
  updatedAt?: string;
}

const DIMENSION_KEYS = [
  "skillScore",
  "resumeScore",
  "communicationScore",
  "aptitudeScore",
] as const;

type DimensionKey = (typeof DIMENSION_KEYS)[number];

export interface ScoredDimension {
  key: DimensionKey;
  label: string;
  value: number;
  weight: string;
  path: string;
  icon: LucideIcon;
  color: string;
}

export interface Highlight {
  label: string;
  score: number | null;
}

function num(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function normalizeHighlights(raw: PerfData["strengths"]): Highlight[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((s) =>
      typeof s === "string"
        ? { label: s, score: null }
        : { label: String(s.label ?? "").trim(), score: typeof s.score === "number" ? s.score : null },
    )
    .filter((h) => h.label.length > 0);
}

function routeForPillar(label: string): string {
  const l = label.toLowerCase();
  if (l.includes("resume") || l.includes("ats")) return "/resume";
  if (l.includes("aptitude")) return "/aptitude";
  if (l.includes("communication") || l.includes("voice") || l.includes("speaking")) return "/voice";
  return "/skills";
}

function gradeFor(score: number): { label: string; color: string; pill: string; needsAlert?: boolean } {
  if (score >= 80) {
    return {
      label: "Excellent",
      color: "text-[#16A34A]",
      pill: "border border-[#BBF7D0] bg-[#ECFDF5] text-[#16A34A]",
    };
  }
  if (score >= 65) {
    return {
      label: "Strong",
      color: "text-[#2563EB]",
      pill: "border border-[#C7D9FF] bg-[#EFF6FF] text-[#2563EB]",
    };
  }
  if (score >= 50) {
    return {
      label: "Developing",
      color: "text-[#D97706]",
      pill: "border border-[#FDE68A] bg-[#FFFBEB] text-[#D97706]",
      needsAlert: true,
    };
  }
  return {
    label: "Needs Focus",
    color: "text-[#DC2626]",
    pill: "border border-[#FECACA] bg-[#FEE2E2]/80 text-[#DC2626]",
    needsAlert: true,
  };
}

function interpretationFor(score: number, best: ScoredDimension | null, worst: ScoredDimension | null): string {
  const focus =
    worst && worst.value < 70
      ? ` ${worst.label} (${worst.value}%) has the highest leverage right now — lifting it boosts your CareerScore fastest.`
      : "";
  const anchor = best && best.value >= 50 ? ` ${best.label} (${best.value}%) is currently your strongest pillar.` : "";
  if (score >= 80) {
    return `Industry-ready execution with strong consistency across all 4 core pillars.${anchor}`;
  }
  if (score >= 65) {
    return `Solid technical and professional baseline. One or two targeted drills will move you into the top tier.${focus}`;
  }
  if (score >= 50) {
    return `Steady momentum across core competencies. Target your lowest pillar first for rapid gains.${focus}`;
  }
  return `Early baseline captured. Complete a skill assessment, resume scan, or speaking scenario to lift your score.${focus}`;
}

export default function CareerScorePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [recalculating, setRecalculating] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [leaderboardData, setLeaderboardData] = useState<LeaderboardPayload | null>(null);
  const [leaderboardRankLoading, setLeaderboardRankLoading] = useState(false);
  const liveStreak = useGamifyStore((s) => s.streak);
  const user = useAuthStore((s) => s.user);

  const go = (path: string) => router.push(path);

  const { data: perfData, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["career-score"],
    queryFn: async () => {
      const res = await performanceService.getPerformance();
      return ((res as Record<string, unknown>)?.data ?? res) as PerfData;
    },
    staleTime: 1000 * 60 * 2,
    gcTime: 1000 * 60 * 10,
    retry: 1,
  });

  const [animatedScore, setAnimatedScore] = useState(0);
  const [animatedBars, setAnimatedBars] = useState<number[]>(Array(4).fill(0));

  const handleRecalculate = async () => {
    if (recalculating) return;
    setRecalculating(true);
    try {
      await performanceService.recalculate();
      toast.success("CareerScore recalculated using 4-pillar formula");
      await queryClient.invalidateQueries({ queryKey: ["career-score"] });
    } catch {
      toast.error("Could not recalculate right now. Please try again.");
    } finally {
      setRecalculating(false);
    }
  };

  useEffect(() => {
    if (!perfData) return;
    const targetOverall = Math.min(100, Math.max(0, Math.round(num(perfData.overallScore))));
    let current = 0;
    const interval = setInterval(() => {
      if (current >= targetOverall) {
        setAnimatedScore(targetOverall);
        clearInterval(interval);
        return;
      }
      current = Math.min(targetOverall, current + Math.max(1, Math.ceil((targetOverall - current) / 8)));
      setAnimatedScore(current);
      if (current >= targetOverall) clearInterval(interval);
    }, 18);

    const breakdownValues = DIMENSION_KEYS.map((k) => num(perfData[k]));
    const timeouts = breakdownValues.map((val, i) =>
      setTimeout(() => {
        setAnimatedBars((prev) => {
          const next = [...prev];
          next[i] = val;
          return next;
        });
      }, 150 + i * 70),
    );

    return () => {
      clearInterval(interval);
      timeouts.forEach(clearTimeout);
    };
  }, [perfData]);

  useEffect(() => {
    let cancelled = false;
    async function fetchLeaderboard() {
      setLeaderboardRankLoading(true);
      try {
        const data = await gamifyService.getLeaderboard();
        if (!cancelled) setLeaderboardData(data ?? null);
      } catch {
        if (!cancelled) setLeaderboardData(null);
      } finally {
        if (!cancelled) setLeaderboardRankLoading(false);
      }
    }
    fetchLeaderboard();
    return () => {
      cancelled = true;
    };
  }, []);

  const computedRank = useMemo(() => {
    if (!leaderboardData?.leaderboard || !user?.id) return null;
    const rankable: RankableUser[] = leaderboardData.leaderboard.map((e) => ({
      userId: e.userId,
      name: e.name,
      xpScore: e.xpScore ?? e.xp ?? 0,
      careerScore: e.careerScore ?? 0,
      consistency: e.consistency ?? 0,
    }));
    const ranked = computeLeaderboardRankings(rankable);
    return ranked.find((r) => String(r.userId) === String(user?.id)) ?? null;
  }, [leaderboardData, user]);

  const derived = useMemo(() => {
    if (!perfData) return null;
    const dimensions: ScoredDimension[] = breakdownList.map((item, i) => ({
      key: DIMENSION_KEYS[i],
      label: item.label,
      value: num(perfData[DIMENSION_KEYS[i]]),
      weight: item.weight,
      path: item.path,
      icon: item.icon,
      color: item.color,
    }));
    const ranked = [...dimensions].sort((a, b) => a.value - b.value);
    const best = [...dimensions].sort((a, b) => b.value - a.value)[0] ?? null;
    const worst = ranked[0] ?? null;
    const overallScore = num(perfData.overallScore);
    const strengths = normalizeHighlights(perfData.strengths);
    const weaknesses = normalizeHighlights(perfData.weaknesses);
    const activityCount = num(perfData.testsCompleted) + num(perfData.challengesDone);
    const streakDays = liveStreak ?? num(perfData.bestStreak);
    const updatedRaw = perfData.updated_at ?? perfData.updatedAt ?? null;
    const updatedLabel = updatedRaw ? timeAgo(updatedRaw) : null;

    return {
      dimensions,
      best,
      worst,
      overallScore,
      grade: gradeFor(overallScore),
      strengths,
      weaknesses,
      activityCount,
      streakDays,
      updatedLabel,
      interpretation: interpretationFor(overallScore, best, worst),
    };
  }, [perfData, liveStreak]);

  const isProfileIncomplete = isError && (error as { code?: string })?.code === "PROFILE_INCOMPLETE";

  if (isProfileIncomplete) {
    return (
      <PageWrapper
        title={
          <span className="inline-flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[linear-gradient(135deg,#8B5CF6,#6D28D9)] text-white shadow-sm">
              <Star className="h-4 w-4 fill-current" aria-hidden />
            </span>
            <span>CareerScore{TM}</span>
          </span>
        }
        subtitle="Verified 4-pillar readiness metric across Skill, Resume ATS, Communication, and Aptitude."
        breadcrumbs={[{ label: "Career Development", href: "/dashboard" }, { label: "Career Score" }]}
        showBreadcrumbHome
      >
        <div className="mx-auto max-w-xl rounded-[20px] border border-[#E2E8F0] bg-[#FFFFFF] p-8 sm:p-10 text-center shadow-card">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#EEF4FF] text-[#2563EB]">
            <Shield className="h-6 w-6" />
          </div>
          <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-[#EEF4FF] px-3 py-1 text-xs font-bold text-[#2563EB]">
            Profile Completion Required
          </span>
          <h2 className="text-xl font-bold tracking-tight text-[#11183F] sm:text-2xl">
            Complete your profile to unlock CareerScore{TM}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#64748B]">
            Add your target role and current skills to calibrate your 4-pillar CareerScore benchmark.
          </p>
          <div className="mt-6 flex justify-center">
            <Button
              pill
              variant="gradient"
              onClick={() => router.push("/settings?tab=profile")}
            >
              Complete profile <ArrowRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        </div>
      </PageWrapper>
    );
  }

  if (isLoading && !perfData) {
    return <GlobalLoader variant="page" label="Calculating your CareerScore™" />;
  }

  if (isError && !isProfileIncomplete) {
    return (
      <PageWrapper
        title={
          <span className="inline-flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[linear-gradient(135deg,#8B5CF6,#6D28D9)] text-white shadow-sm">
              <Star className="h-4 w-4 fill-current" aria-hidden />
            </span>
            <span>CareerScore{TM}</span>
          </span>
        }
        breadcrumbs={[{ label: "Career Development", href: "/dashboard" }, { label: "Career Score" }]}
        showBreadcrumbHome
      >
        <div className="mx-auto max-w-xl rounded-[20px] border border-[#E2E8F0] bg-[#FFFFFF] p-8 sm:p-10 text-center shadow-card">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#FEF2F2] text-[#DC2626]">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-bold tracking-tight text-[#11183F] sm:text-2xl">
            Could not load your CareerScore
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#64748B]">
            We had trouble reading your performance snapshot. Please retry to load your latest metrics.
          </p>
          <div className="mt-6 flex justify-center">
            <Button
              pill
              variant="gradient"
              onClick={() => refetch()}
            >
              <RefreshCw className="h-4 w-4 mr-1.5" /> Try again
            </Button>
          </div>
        </div>
      </PageWrapper>
    );
  }

  if (!derived) return null;
  const {
    dimensions,
    overallScore,
    worst,
    grade,
    strengths,
    weaknesses,
    activityCount,
    streakDays,
    updatedLabel,
    interpretation,
  } = derived;

  const ringRadius = 54;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const clampedScore = Math.min(100, Math.max(0, animatedScore));
  const ringOffset = ringCircumference * (1 - clampedScore / 100);
  const highlightPhrase =
    worst && worst.value < 70 && overallScore < 80
      ? `${worst.label} (${worst.value}%)`
      : null;

  const findScoreForLabel = (label: string, explicitScore: number | null): number => {
    if (typeof explicitScore === "number") return Math.round(explicitScore);
    const l = label.toLowerCase();
    const matched = dimensions.find((d) => {
      const dl = d.label.toLowerCase();
      return dl === l || dl.includes(l) || l.includes(dl.replace(" score", ""));
    });
    return matched ? Math.round(matched.value) : 0;
  };

  return (
    <PageWrapper
      title={
        <span className="inline-flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[linear-gradient(135deg,#8B5CF6,#6D28D9)] text-white shadow-[0_3px_10px_rgba(109,40,217,0.28)]">
            <Star className="h-4 w-4 fill-current" aria-hidden />
          </span>
          <span>CareerScore{TM}</span>
        </span>
      }
      subtitle={
        <>
          50% Skill Score + 50% Core Pillars (Resume ATS + Communication + Aptitude)
          {updatedLabel ? <span className="text-[#64748B]"> · Updated {updatedLabel}</span> : null}
        </>
      }
      breadcrumbs={[{ label: "Career Development", href: "/dashboard" }, { label: "Career Score" }]}
      showBreadcrumbHome
      actions={
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            pill
            variant="secondary"
            size="sm"
            onClick={() => setShareModalOpen(true)}
          >
            <Share2 className="h-3.5 w-3.5 text-[#2563EB]" />
            Share Card
          </Button>
          <Button
            type="button"
            pill
            variant="gradient"
            size="sm"
            onClick={handleRecalculate}
            disabled={recalculating}
          >
            <RefreshCw className={cn("h-3.5 w-3.5", recalculating && "animate-spin")} />
            {recalculating ? "Recalculating…" : "Recalculate"}
          </Button>
        </div>
      }
    >
      {/* Hero 2-Card Bento Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left: Soft Icy-Blue/Lavender Score Gauge Card */}
        <div className="lg:col-span-6 relative overflow-hidden rounded-[20px] border border-[#C7D9FF]/90 bg-[linear-gradient(135deg,#EFF6FF_0%,#EEF2FF_52%,#F3EFFF_100%)] p-5 sm:p-6 shadow-[0_6px_22px_rgba(37,99,235,0.08)] flex items-center min-w-0">
          {/* Subtle ascending trend watermark on right edge */}
          <svg
            aria-hidden
            viewBox="0 0 180 120"
            className="pointer-events-none absolute right-3 bottom-0 h-28 w-44 text-[#93C5FD]/45"
            fill="none"
          >
            <rect x="28" y="84" width="16" height="36" rx="4" fill="currentColor" opacity="0.45" />
            <rect x="54" y="68" width="16" height="52" rx="4" fill="currentColor" opacity="0.55" />
            <rect x="80" y="52" width="16" height="68" rx="4" fill="currentColor" opacity="0.7" />
            <rect x="106" y="34" width="16" height="86" rx="4" fill="currentColor" opacity="0.85" />
            <path
              d="M20 74 Q74 52 126 16 M112 14 L128 15 L125 31"
              stroke="currentColor"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          <div className="relative z-10 flex flex-col sm:flex-row items-center gap-5 sm:gap-7 w-full">
            {/* Multi-stop gradient radial ring */}
            <div className="relative flex h-[132px] w-[132px] shrink-0 items-center justify-center rounded-full bg-white/75 shadow-[0_6px_18px_rgba(37,99,235,0.10)]">
              <svg className="h-[132px] w-[132px] -rotate-90" viewBox="0 0 132 132" aria-hidden>
                <defs>
                  <linearGradient id="careerScoreGaugeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#2563EB" />
                    <stop offset="55%" stopColor="#6D28D9" />
                    <stop offset="100%" stopColor="#D946EF" />
                  </linearGradient>
                </defs>
                <circle
                  cx="66"
                  cy="66"
                  r={ringRadius}
                  fill="none"
                  stroke="#DDE6FC"
                  strokeWidth="12"
                />
                <circle
                  cx="66"
                  cy="66"
                  r={ringRadius}
                  fill="none"
                  stroke="url(#careerScoreGaugeGrad)"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-[stroke-dashoffset] duration-700 ease-out"
                />
              </svg>
              <span className="absolute text-3xl font-extrabold tracking-tight tabular-nums text-[#11183F]">
                {animatedScore}%
              </span>
            </div>

            <div className="text-center sm:text-left min-w-0">
              <p className="text-sm font-extrabold text-[#11183F]">
                CareerScore{TM}
              </p>
              <p className="mt-1 flex items-baseline justify-center sm:justify-start gap-1">
                <span className="text-[42px] sm:text-[46px] font-extrabold leading-none tracking-tight tabular-nums text-[#11183F]">
                  {animatedScore}
                </span>
                <span className="text-xl font-bold text-[#94A3B8]">/100</span>
              </p>
              <span
                className={cn(
                  "mt-2.5 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold",
                  grade.pill,
                )}
              >
                {grade.needsAlert ? (
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden />
                )}
                {grade.label}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Crisp White Diagnostic Summary Card */}
        <div className="lg:col-span-6 rounded-[20px] border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-[0_4px_18px_rgba(30,64,175,0.05)] flex flex-col justify-between min-w-0">
          <div>
            <div className="flex items-center gap-2.5 pb-2.5 border-b border-[#E2E8F0]">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#DDD0FF] bg-[#F3EFFF] text-[#6D28D9]">
                <FileText className="h-4 w-4" aria-hidden />
              </div>
              <h2 className="text-sm sm:text-base font-extrabold text-[#11183F]">
                Diagnostic Summary
              </h2>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-[#475569] break-words">
              {highlightPhrase && interpretation.includes(highlightPhrase) ? (
                <>
                  {interpretation.split(highlightPhrase)[0]}
                  <strong className="font-bold text-[#11183F]">{highlightPhrase}</strong>
                  {interpretation.split(highlightPhrase)[1]}
                </>
              ) : (
                interpretation
              )}
            </p>
          </div>

          <div className="mt-4 pt-3.5 border-t border-[#F1F5F9] flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs text-[#475569]">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-[#6D28D9] shrink-0" aria-hidden />
              <span>
                Evaluated <strong className="font-semibold text-[#11183F]">{updatedLabel || "just now"}</strong>
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0" aria-hidden />
              <span>
                <strong className="font-semibold text-[#11183F]">{activityCount}</strong> assessments completed
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Flame className="h-4 w-4 text-[#F59E0B] shrink-0" aria-hidden />
              <span>
                <strong className="font-semibold text-[#11183F]">{streakDays}d</strong> practice streak
              </span>
            </span>
          </div>
        </div>
      </section>

      {/* Full-Width Highest-Leverage Action Banner */}
      {worst && worst.value < 80 && (
        <section className="relative overflow-hidden rounded-[18px] border border-[#DDD0FF] bg-[linear-gradient(105deg,#F3EFFF_0%,#EEF4FF_55%,#EDE9FE_100%)] px-4 sm:px-5 py-3.5 shadow-[0_4px_16px_rgba(109,40,217,0.07)]">
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-3.5">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#DDD0FF] bg-white text-[#7C3AED] shadow-sm">
                <Crown className="h-5 w-5" aria-hidden />
              </div>
              <div className="min-w-0">
                <p className="text-sm sm:text-[15px] font-extrabold text-[#11183F]">
                  Highest-leverage next action:{" "}
                  <span className="text-[#2563EB]">
                    {worst.label} ({worst.value}%)
                  </span>
                </p>
                <p className="mt-0.5 text-xs text-[#475569]">
                  Focus on {worst.label} ({worst.weight}) to raise your weighted CareerScore{TM} fastest.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0 md:pr-10">
              <Button
                type="button"
                pill
                variant="gradient"
                size="sm"
                onClick={() => go(worst.path)}
              >
                Improve {worst.label.replace(" Score", "")} <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Button>
              <Button
                type="button"
                pill
                variant="secondary"
                size="sm"
                onClick={() => {
                  document.getElementById("diagnostic-breakdown")?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                Learn More <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Button>
            </div>
          </div>

          {/* Decorative mortarboard vector accent */}
          <GraduationCap
            aria-hidden
            className="pointer-events-none hidden lg:block absolute right-3 top-1/2 -translate-y-1/2 h-16 w-16 -rotate-12 text-[#7C3AED]/20"
          />
        </section>
      )}

      {/* Unified 4-Pillar Diagnostic Breakdown (4 Columns) */}
      <ScoreBreakdownCard
        breakdownList={derived.dimensions}
        animatedBars={animatedBars}
        onNavigate={go}
      />

      {/* Strengths + Priority Focus Areas */}
      <div className="grid auto-rows-fr grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex h-full flex-col justify-between rounded-[18px] border border-[#E2E8F0] bg-[#FFFFFF] p-4 sm:p-5 shadow-[0_2px_12px_rgba(30,64,175,0.05)] transition-all duration-200 hover:border-[#C7D9FF] hover:shadow-[0_8px_22px_rgba(37,99,235,0.09)] min-w-0">
          <div>
            <div className="flex items-center gap-2.5 pb-3 border-b border-[#E2E8F0]">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#ECFDF5] text-[#16A34A]">
                <CheckCircle2 className="h-4 w-4" aria-hidden />
              </div>
              <h2 className="text-sm font-extrabold text-[#11183F]">Verified Strengths (70%+)</h2>
              <span className="ml-auto text-xs font-bold text-[#6D28D9]">
                {strengths.length} of 4 strong
              </span>
            </div>
            <div className="mt-3.5">
              {strengths.length === 0 ? (
                <EmptyState
                  compact
                  icon={Target}
                  title="No standout pillar strengths yet"
                  description="Score 70% or higher in any pillar to unlock a verified strength badge."
                />
              ) : (
                <ul className="space-y-2.5">
                  {strengths.map((s, i) => {
                    const pct = findScoreForLabel(s.label, s.score);
                    return (
                      <li
                        key={`${s.label}-${i}`}
                        className="flex flex-wrap sm:flex-nowrap items-center gap-3 py-1.5"
                      >
                        <div className="flex items-center gap-2 min-w-[140px] sm:w-44 shrink-0">
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A34A]" aria-hidden />
                          <span className="truncate text-xs sm:text-sm font-semibold text-[#11183F]">
                            {s.label}
                          </span>
                        </div>
                        <div className="h-2.5 flex-1 min-w-[80px] overflow-hidden rounded-full bg-[#EEF2FF]">
                          <div
                            className="h-full rounded-full bg-[linear-gradient(90deg,#2563EB_0%,#6D28D9_70%,#8B5CF6_100%)] transition-all duration-700"
                            style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                          />
                        </div>
                        <span className="w-10 shrink-0 text-right text-xs font-extrabold tabular-nums text-[#11183F]">
                          {pct}%
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>

        <div className="flex h-full flex-col justify-between rounded-[18px] border border-[#E2E8F0] bg-[#FFFFFF] p-4 sm:p-5 shadow-[0_2px_12px_rgba(30,64,175,0.05)] transition-all duration-200 hover:border-[#C7D9FF] hover:shadow-[0_8px_22px_rgba(37,99,235,0.09)] min-w-0">
          <div>
            <div className="flex items-center gap-2.5 pb-3 border-b border-[#E2E8F0]">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FFFBEB] text-[#F59E0B]">
                <AlertTriangle className="h-4 w-4" aria-hidden />
              </div>
              <h2 className="text-sm font-extrabold text-[#11183F]">Priority Focus Areas (&lt; 70%)</h2>
              <span className="ml-auto text-xs font-bold text-[#6D28D9]">
                {weaknesses.length} to improve
              </span>
            </div>
            <div className="mt-3.5">
              {weaknesses.length === 0 ? (
                <EmptyState
                  compact
                  icon={CheckCircle2}
                  title="All 4 pillars are strong"
                  description="You scored 70%+ across every pillar. Maintain cadence with periodic drills."
                />
              ) : (
                <ul className="space-y-2.5">
                  {weaknesses.map((w, i) => {
                    const pct = findScoreForLabel(w.label, w.score);
                    const path = routeForPillar(w.label);
                    return (
                      <li
                        key={`${w.label}-${i}`}
                        className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 py-1.5"
                      >
                        <div className="flex items-center gap-2 min-w-[125px] sm:w-36 shrink-0">
                          <AlertCircle className="h-4 w-4 shrink-0 text-[#DC2626]" aria-hidden />
                          <span className="truncate text-xs sm:text-sm font-semibold text-[#11183F]">
                            {w.label}
                          </span>
                        </div>
                        <div className="h-2.5 flex-1 min-w-[60px] overflow-hidden rounded-full bg-[#F1F5F9]">
                          <div
                            className="h-full rounded-full bg-[linear-gradient(90deg,#2563EB_0%,#8B5CF6_100%)] transition-all duration-700"
                            style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                          />
                        </div>
                        <span className="w-9 shrink-0 text-right text-xs font-extrabold tabular-nums text-[#11183F]">
                          {pct}%
                        </span>
                        <button
                          type="button"
                          onClick={() => go(path)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#DDD0FF] bg-[#F3EFFF] px-3.5 py-1 text-xs font-semibold text-[#6D28D9] transition-all hover:border-[#6D28D9] hover:bg-[#6D28D9] hover:text-white cursor-pointer"
                          aria-label={`Improve ${w.label}`}
                        >
                          Practice <ArrowRight className="h-3 w-3" aria-hidden />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>

      <ShareCardModal
        isOpen={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        score={overallScore}
        skillScore={derived.dimensions.find((d) => d.key === "skillScore")?.value ?? 0}
        userName={user?.name || "Sphere"}
        userAvatar={typeof user?.profile_image === "string" ? user.profile_image : null}
        targetRole={
          typeof (user as Record<string, unknown>)?.target_role === "string"
            ? ((user as Record<string, unknown>).target_role as string)
            : "Full-Stack Software Engineer"
        }
        percentile={
          derived.grade.label === "Elite Performer"
            ? "Top 5%"
            : derived.grade.label === "Career Ready"
              ? "Top 20%"
              : derived.grade.label === "Developing"
                ? "Top 40%"
                : "Top 70%"
        }
        careerScore={overallScore}
        careerScorePercentage={overallScore}
        consistencyPercentage={
          leaderboardData?.me?.consistency ?? computedRank?.consistencyPercentage ?? 0
        }
        leaderboardRank={computedRank?.rank ?? leaderboardData?.me?.rank ?? null}
        rankLoading={leaderboardRankLoading}
        rankLabel="Global Rank"
        variant="career-score"
      />
    </PageWrapper>
  );
}

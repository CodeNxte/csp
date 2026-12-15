"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { PageWrapper } from "@/components/layout/PageWrapper";
import {
  Award,
  Zap,
  Flame,
  Star,
  Filter,
  Trophy,
  ShieldCheck,
  Lock,
  BarChart3,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Code2,
  Mic,
  GraduationCap,
  Crown,
  TrendingUp,
  Target,
  FileText,
  Brain,
  type LucideIcon,
} from "lucide-react";
import {
  allBadges,
  fetchBadges,
  getBadgeIcon,
  type Badge,
  type AchievementTier,
} from "@/features/workspace/AchievementsPage/components/badgesData";
import { BadgeCard } from "@/features/workspace/AchievementsPage/components/BadgeCard";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Dropdown, type DropdownOption } from "@/components/ui/Dropdown";
import { GlobalLoader } from "@/components/shared/GlobalLoader";
import { DataState } from "@/components/shared/DataState";
import { cn } from "@/lib/cn";
import {
  gamifyService,
  type LeaderboardEntry,
  type LeaderboardPayload,
} from "@/services/gamify.service";
import toast from "react-hot-toast";

/** Dispatch this event from anywhere to trigger an achievements refresh. */
export function triggerAchievementsRefresh() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("achievements:refresh"));
  }
}

type FilterCategory = "all" | "50-mark" | "speaking" | "credentials" | "earned" | "locked";
type AnalyticsView = "tier-progress" | "earned-summary";

const FILTER_TABS: { id: FilterCategory; label: string }[] = [
  { id: "all", label: "All" },
  { id: "50-mark", label: "50-Mark Tests" },
  { id: "speaking", label: "Speaking" },
  { id: "credentials", label: "Credentials" },
  { id: "earned", label: "Earned" },
  { id: "locked", label: "Locked" },
];

const ANALYTICS_VIEW_OPTIONS: ReadonlyArray<DropdownOption<AnalyticsView>> = [
  { value: "tier-progress", label: "Tier Progress" },
  { value: "earned-summary", label: "Earned Summary" },
];

function AchievementsHeaderIllustration() {
  return (
    <svg
      viewBox="0 0 210 92"
      className="pointer-events-none select-none h-20 w-44 sm:h-24 sm:w-52 shrink-0"
      fill="none"
      aria-hidden
    >
      <defs>
        <linearGradient id="achTrophyGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <linearGradient id="achRibbon" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#6D28D9" />
        </linearGradient>
      </defs>
      {/* Sparkles */}
      <path d="M22 28 L25 34 L31 37 L25 40 L22 46 L19 40 L13 37 L19 34 Z" fill="#FBBF24" />
      <path d="M148 16 L150 20 L154 22 L150 24 L148 28 L146 24 L142 22 L146 20 Z" fill="#C084FC" />
      <circle cx="38" cy="18" r="3" fill="#2563EB" opacity="0.45" />
      <circle cx="196" cy="28" r="3" fill="#F59E0B" opacity="0.65" />

      {/* Laurel Wreaths */}
      <path
        d="M54 78 C36 66 30 46 42 26 C40 42 46 58 60 70 Z"
        fill="#8B5CF6"
        opacity="0.72"
      />
      <path
        d="M114 78 C132 66 138 46 126 26 C128 42 122 58 108 70 Z"
        fill="#8B5CF6"
        opacity="0.72"
      />

      {/* Center Trophy */}
      <ellipse cx="84" cy="84" rx="26" ry="5" fill="#6D28D9" opacity="0.14" />
      <path d="M62 18 H106 L100 44 C98 52 92 56 84 56 C76 56 70 52 68 44 Z" fill="url(#achTrophyGold)" />
      <path d="M62 24 C50 24 50 38 64 41" stroke="#F59E0B" strokeWidth="4" strokeLinecap="round" />
      <path d="M106 24 C118 24 118 38 104 41" stroke="#F59E0B" strokeWidth="4" strokeLinecap="round" />
      <path d="M84 26 L86.5 31.5 L92.5 32.3 L88 36.5 L89.2 42.5 L84 39.5 L78.8 42.5 L80 36.5 L75.5 32.3 L81.5 31.5 Z" fill="#FEF3C7" />
      <rect x="78" y="55" width="12" height="12" fill="#D97706" />
      <rect x="66" y="66" width="36" height="10" rx="3" fill="#B45309" />

      {/* Rolled Certificate Scroll */}
      <g transform="rotate(14 166 56)">
        <rect x="136" y="42" width="56" height="22" rx="10" fill="#FFFFFF" stroke="#DDD0FF" strokeWidth="2" />
        <ellipse cx="140" cy="53" rx="4" ry="10" fill="#EDE9FE" />
        <rect x="158" y="41" width="10" height="24" rx="2" fill="url(#achRibbon)" />
        <path d="M160 63 L156 77 L163 72 L170 77 L166 63 Z" fill="#6D28D9" />
      </g>
    </svg>
  );
}

function AchievementGiftIllustration() {
  return (
    <svg
      viewBox="0 0 112 104"
      className="pointer-events-none select-none h-24 w-28 shrink-0"
      fill="none"
      aria-hidden
    >
      <defs>
        <linearGradient id="xpGiftBody" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E0E7FF" />
        </linearGradient>
        <linearGradient id="xpGiftRibbon" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#6D28D9" />
        </linearGradient>
      </defs>
      <path d="M18 32 L20 37 L25 39 L20 41 L18 46 L16 41 L11 39 L16 37 Z" fill="#A855F7" opacity="0.7" />
      <circle cx="96" cy="24" r="3" fill="#60A5FA" opacity="0.8" />
      <circle cx="16" cy="72" r="2.5" fill="#F59E0B" opacity="0.7" />
      <ellipse cx="60" cy="92" rx="34" ry="6" fill="#6D28D9" opacity="0.14" />
      <rect x="30" y="42" width="60" height="46" rx="8" fill="url(#xpGiftBody)" stroke="#DDD0FF" strokeWidth="1.5" />
      <rect x="26" y="32" width="68" height="14" rx="5" fill="#FFFFFF" stroke="#C7D9FF" strokeWidth="1.5" />
      <rect x="54" y="32" width="12" height="56" rx="2" fill="url(#xpGiftRibbon)" />
      <rect x="30" y="56" width="60" height="9" fill="url(#xpGiftRibbon)" opacity="0.9" />
      <path d="M60 32 C49 18 35 22 43 32 Z" fill="#8B5CF6" stroke="#6D28D9" strokeWidth="1.2" />
      <path d="M60 32 C71 18 85 22 77 32 Z" fill="#A855F7" stroke="#6D28D9" strokeWidth="1.2" />
      <circle cx="60" cy="31" r="5" fill="#6D28D9" />
    </svg>
  );
}

function TierMedal({ variant }: { variant: "bronze" | "silver" | "gold" | "platinum" }) {
  const palette = {
    bronze: {
      outer: "#F59E0B",
      inner: "#D97706",
      bg: "#FFFBEB",
      Icon: Star,
    },
    silver: {
      outer: "#94A3B8",
      inner: "#2563EB",
      bg: "#EFF6FF",
      Icon: Award,
    },
    gold: {
      outer: "#FBBF24",
      inner: "#D97706",
      bg: "#FEF3C7",
      Icon: Trophy,
    },
    platinum: {
      outer: "#A855F7",
      inner: "#6D28D9",
      bg: "#F3EFFF",
      Icon: Crown,
    },
  }[variant];

  const Icon = palette.Icon;

  return (
    <div className="relative flex h-12 w-12 shrink-0 items-center justify-center">
      <svg viewBox="0 0 48 48" className="h-12 w-12" fill="none" aria-hidden>
        <path
          d="M12 36 C7 29 7 18 14 11 C12 19 13 27 17 34"
          stroke={palette.outer}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M36 36 C41 29 41 18 34 11 C36 19 35 27 31 34"
          stroke={palette.outer}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="24" cy="24" r="14" fill={palette.bg} stroke={palette.outer} strokeWidth="2.5" />
        <circle cx="24" cy="24" r="10.5" fill={palette.inner} />
      </svg>
      <Icon className="absolute h-[18px] w-[18px] text-white" aria-hidden />
    </div>
  );
}

const SHIELD_PALETTES = [
  { from: "#8B5CF6", to: "#6D28D9", border: "#DDD0FF" },
  { from: "#3B82F6", to: "#1D4ED8", border: "#C7D9FF" },
  { from: "#10B981", to: "#059669", border: "#A7F3D0" },
  { from: "#7C3AED", to: "#4F46E5", border: "#C4B5FD" },
  { from: "#F59E0B", to: "#D97706", border: "#FDE68A" },
  { from: "#2563EB", to: "#6366F1", border: "#BFDBFE" },
  { from: "#A855F7", to: "#D946EF", border: "#F5D0FE" },
  { from: "#16A34A", to: "#15803D", border: "#BBF7D0" },
  { from: "#F97316", to: "#EA580C", border: "#FED7AA" },
  { from: "#3B82F6", to: "#2563EB", border: "#C7D9FF" },
];

const SHOWCASE_ICONS: LucideIcon[] = [
  Star,
  Trophy,
  Code2,
  TrendingUp,
  Crown,
  GraduationCap,
  Mic,
  CheckCircle2,
  Award,
  Target,
  FileText,
  Brain,
];

function ShieldEmblem({
  badge,
  index,
  onClick,
}: {
  badge: Badge;
  index: number;
  onClick: () => void;
}) {
  const palette = SHIELD_PALETTES[index % SHIELD_PALETTES.length];
  const Icon = SHOWCASE_ICONS[index % SHOWCASE_ICONS.length];
  const gradId = `shieldGrad-${index}`;

  return (
    <button
      type="button"
      onClick={onClick}
      title={`${badge.name} (${badge.earned ? "Earned" : "Locked"} · +${badge.xpReward} XP)`}
      className={cn(
        "group relative flex shrink-0 flex-col items-center gap-1.5 rounded-2xl p-2 transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]",
        badge.earned ? "hover:-translate-y-1" : "opacity-80 hover:opacity-100 hover:-translate-y-0.5",
      )}
    >
      <div className="relative flex h-[74px] w-[66px] items-center justify-center drop-shadow-[0_6px_12px_rgba(37,99,235,0.16)]">
        <svg viewBox="0 0 66 74" className="h-full w-full" fill="none" aria-hidden>
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={palette.from} />
              <stop offset="100%" stopColor={palette.to} />
            </linearGradient>
          </defs>
          <path
            d="M33 3 L60 13 V34 C60 52 46 65 33 71 C20 65 6 52 6 34 V13 L33 3 Z"
            fill="#FFFFFF"
            stroke={palette.border}
            strokeWidth="2.5"
          />
          <path
            d="M33 8 L55 16.5 V34 C55 49 43 60 33 65 C23 60 11 49 11 34 V16.5 L33 8 Z"
            fill={`url(#${gradId})`}
          />
          <path
            d="M33 8 L55 16.5 V34 C55 42 51 49 45 55 L21 12.5 Z"
            fill="#FFFFFF"
            opacity="0.14"
          />
        </svg>

        <Icon className="relative z-10 h-6 w-6 text-white drop-shadow-xs" aria-hidden />

        {badge.earned ? (
          <span className="absolute -bottom-0.5 right-0.5 z-20 flex h-5 w-5 items-center justify-center rounded-full bg-[#16A34A] text-white ring-2 ring-white">
            <CheckCircle2 className="h-3 w-3" aria-hidden />
          </span>
        ) : (
          <span className="absolute -bottom-0.5 right-0.5 z-20 flex h-5 w-5 items-center justify-center rounded-full bg-white text-[#64748B] border border-[#E2E8F0] shadow-2xs">
            <Lock className="h-2.5 w-2.5" aria-hidden />
          </span>
        )}
      </div>

      <span className="max-w-[78px] truncate text-[10px] font-bold text-[#475569] group-hover:text-[#11183F]">
        {badge.name}
      </span>
    </button>
  );
}

export default function AchievementsPage() {
  const [badges, setBadges] = useState<Badge[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [myRank, setMyRank] = useState<number | null>(null);
  const [streakDays, setStreakDays] = useState(0);
  const [xpTotal, setXpTotal] = useState(0);
  const [highestConsistencyRate, setHighestConsistencyRate] = useState(0);
  const [activeFilter, setActiveFilter] = useState<FilterCategory>("all");
  const [analyticsView, setAnalyticsView] = useState<AnalyticsView>("tier-progress");
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [selectedBadge, setSelectedBadge] = useState<Badge | null>(null);
  const carouselRef = useRef<HTMLDivElement>(null);

  const refresh = useCallback(() => {
    setLoading(true);
    setLoadError(false);
    setRetryKey((k) => k + 1);
  }, []);

  useEffect(() => {
    const handler = () => refresh();
    window.addEventListener("achievements:refresh", handler);
    return () => window.removeEventListener("achievements:refresh", handler);
  }, [refresh]);

  useEffect(() => {
    let active = true;

    gamifyService
      .checkAchievements()
      .catch(() => undefined)
      .then(() => fetchBadges())
      .then((data) => {
        if (active) {
          setBadges(data);
        }
      })
      .catch(() => {
        if (active) {
          setBadges(allBadges);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    gamifyService
      .getProgress()
      .then((state) => {
        if (active && state) {
          setStreakDays(state.streak || 0);
          setXpTotal(state.xp || 0);
        }
      })
      .catch((err) => {
        console.error("Failed to load gamification state:", err);
        if (active) setLoadError(true);
      });

    gamifyService
      .getLeaderboard()
      .then((data: LeaderboardPayload) => {
        const rows = data?.leaderboard || [];
        if (active) {
          setLeaderboard(rows);
          setMyRank(data?.me?.rank ?? null);
          setHighestConsistencyRate(
            data?.me?.highestConsistencyRate ?? data?.me?.consistency ?? 0,
          );
        }
      })
      .catch((err) => console.error("Failed to load leaderboard:", err));

    return () => {
      active = false;
    };
  }, [retryKey]);

  const earned = useMemo(
    () => (badges || []).filter((b) => b.earned).length,
    [badges],
  );
  const inProgress = useMemo(
    () => (badges || []).filter((b) => !b.earned && b.progress > 0).length,
    [badges],
  );
  const locked = useMemo(
    () => (badges || []).filter((b) => !b.earned && !b.progress).length,
    [badges],
  );

  const totalCount = earned + inProgress + locked;
  const earnedPercent = totalCount > 0 ? Math.round((earned / totalCount) * 100) : 0;

  const totalXP = useMemo(
    () =>
      (badges || [])
        .filter((b) => b.earned)
        .reduce((sum, b) => sum + (b.xpReward || 0), 0) || xpTotal,
    [badges, xpTotal],
  );

  const tierStats = useMemo(() => {
    const list = badges || [];
    const getTierCount = (t: AchievementTier) => ({
      total: list.filter((b) => b.tier === t).length,
      earned: list.filter((b) => b.tier === t && b.earned).length,
    });

    return {
      bronze: getTierCount("Bronze"),
      silver: getTierCount("Silver"),
      gold: getTierCount("Gold"),
      platinum: getTierCount("Platinum"),
    };
  }, [badges]);

  const filteredBadges = useMemo(() => {
    const list = badges || [];
    switch (activeFilter) {
      case "50-mark":
        return list.filter(
          (b) =>
            b.category.toLowerCase().includes("50-mark") ||
            b.name.includes("50") ||
            b.description.includes("50"),
        );
      case "speaking":
        return list.filter(
          (b) =>
            b.category.toLowerCase().includes("speaking") ||
            b.icon === "🎤" ||
            b.name.toLowerCase().includes("fluency") ||
            b.name.toLowerCase().includes("interview"),
        );
      case "credentials":
        return list.filter(
          (b) =>
            b.category.toLowerCase().includes("credential") ||
            b.tier === "Platinum" ||
            b.tier === "Gold",
        );
      case "earned":
        return list.filter((b) => b.earned);
      case "locked":
        return list.filter((b) => !b.earned);
      case "all":
      default:
        return list;
    }
  }, [badges, activeFilter]);

  const scrollCarousel = (dir: "left" | "right") => {
    if (!carouselRef.current) return;
    const offset = dir === "left" ? -360 : 360;
    carouselRef.current.scrollBy({ left: offset, behavior: "smooth" });
  };

  if (loading) {
    return (
      <PageWrapper>
        <GlobalLoader variant="page" label="Loading achievements and credentials…" />
      </PageWrapper>
    );
  }

  if (loadError && !badges?.length) {
    return (
      <PageWrapper>
        <DataState
          isError
          errorTitle="Could not load achievements"
          onRetry={refresh}
        >
          {() => null}
        </DataState>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper
      title={
        <span className="inline-flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#FDE68A] bg-[#FFFBEB] text-[#F59E0B]">
            <Trophy className="h-[18px] w-[18px]" aria-hidden />
          </span>
          <span>Achievements &amp; Credentials</span>
        </span>
      }
      subtitle="Track your verified milestones, 50-mark benchmark tests, and speech credentials."
      breadcrumbs={[
        { label: "Progress", href: "/leaderboard" },
        { label: "Achievements & Credentials" },
      ]}
      showBreadcrumbHome
      actions={
        <div className="hidden lg:block -my-5 -mr-1">
          <AchievementsHeaderIllustration />
        </div>
      }
    >
      <div className="space-y-4">
        {/* ── 1. Top 4 Horizontal KPI Cards ── */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 items-stretch">
          {/* Card 1: Streak & Leaderboard Launcher */}
          <button
            type="button"
            onClick={() => setShowLeaderboard(true)}
            className="group relative overflow-hidden rounded-[18px] border border-[#C7D9FF]/80 bg-[linear-gradient(135deg,#FFFFFF_0%,#F3EFFF_100%)] p-4 shadow-[0_2px_12px_rgba(37,99,235,0.05)] flex items-center gap-3.5 text-left transition-all hover:border-[#8B5CF6] hover:shadow-card cursor-pointer"
          >
            <svg
              aria-hidden
              viewBox="0 0 90 60"
              className="pointer-events-none absolute right-2 bottom-0 h-14 w-20 text-[#8B5CF6]/25"
              fill="none"
            >
              <rect x="20" y="36" width="10" height="24" rx="3" fill="currentColor" />
              <rect x="35" y="26" width="10" height="34" rx="3" fill="currentColor" />
              <rect x="50" y="16" width="10" height="44" rx="3" fill="currentColor" />
              <path d="M56 10 L68 4 M61 4 H68 V11" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,#A855F7,#6D28D9)] text-white shadow-sm">
              <Flame className="h-5 w-5" aria-hidden />
            </span>
            <div className="relative z-10 min-w-0">
              <p className="text-xs font-bold text-[#11183F]">{streakDays} Day Streak</p>
              <p className="text-lg font-extrabold tracking-tight text-[#11183F] group-hover:text-[#6D28D9] transition-colors">
                Leaderboard
              </p>
            </div>
          </button>

          {/* Card 2: Credentials Earned */}
          <div className="rounded-[18px] border border-[#C7D9FF]/70 bg-[linear-gradient(135deg,#FFFFFF_0%,#EFF6FF_100%)] p-4 shadow-[0_2px_12px_rgba(37,99,235,0.04)] flex items-center gap-3.5 min-w-0">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-white shadow-sm">
              <ShieldCheck className="h-5 w-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#11183F]">Credentials Earned</p>
              <p className="text-2xl font-extrabold leading-tight text-[#11183F] tabular-nums">
                {earned}
              </p>
              <p className="truncate text-[11px] font-medium text-[#64748B]">
                {earnedPercent}% of total credentials unlocked
              </p>
            </div>
          </div>

          {/* Card 3: In-Progress Milestones */}
          <div className="rounded-[18px] border border-[#DDD0FF]/80 bg-[linear-gradient(135deg,#FFFFFF_0%,#F5F0FF_100%)] p-4 shadow-[0_2px_12px_rgba(109,40,217,0.04)] flex items-center gap-3.5 min-w-0">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#7C3AED] text-white shadow-sm">
              <Award className="h-5 w-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#11183F]">In-Progress Milestones</p>
              <p className="text-2xl font-extrabold leading-tight text-[#11183F] tabular-nums">
                {inProgress}
              </p>
              <p className="truncate text-[11px] font-medium text-[#64748B]">
                Active assessments &amp; speech tracks
              </p>
            </div>
          </div>

          {/* Card 4: Locked Achievements */}
          <div className="rounded-[18px] border border-[#BBF7D0]/90 bg-[linear-gradient(135deg,#FFFFFF_0%,#ECFDF5_100%)] p-4 shadow-[0_2px_12px_rgba(22,163,74,0.04)] flex items-center gap-3.5 min-w-0">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#16A34A] text-white shadow-sm">
              <Lock className="h-5 w-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#11183F]">Locked Achievements</p>
              <p className="text-2xl font-extrabold leading-tight text-[#11183F] tabular-nums">
                {locked}
              </p>
              <p className="truncate text-[11px] font-medium text-[#64748B]">
                Complete simulations to unlock
              </p>
            </div>
          </div>
        </section>

        {/* ── 2. Split Row: Achievement XP (4 Cols) + Career Progress Analytics & Tiers (8 Cols) ── */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Left 4 Cols: Achievement XP Card */}
          <div className="lg:col-span-4 relative overflow-hidden rounded-[20px] border border-[#C7D9FF]/90 bg-[linear-gradient(135deg,#EFF6FF_0%,#EEF2FF_52%,#F3EFFF_100%)] p-5 shadow-[0_6px_22px_rgba(37,99,235,0.08)] flex flex-col justify-between min-w-0">
            <div className="relative z-10 flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg border border-[#DDD0FF] bg-white text-[#6D28D9] shadow-2xs">
                <Star className="h-3.5 w-3.5 fill-current" aria-hidden />
              </span>
              <h2 className="text-sm font-extrabold text-[#11183F]">Achievement XP</h2>
            </div>

            <div className="relative z-10 mt-4 flex items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="text-4xl sm:text-[42px] font-extrabold leading-none tracking-tight text-[#11183F] tabular-nums">
                  {totalXP.toLocaleString()}
                </p>
                <p className="mt-2.5 text-xs font-medium text-[#475569]">
                  Earned from verified credentials
                </p>
              </div>
              <AchievementGiftIllustration />
            </div>
          </div>

          {/* Right 8 Cols: Career Progress Analytics & Milestone Tier Progression */}
          <div className="lg:col-span-8 rounded-[20px] border border-[#E2E8F0] bg-white p-4 sm:p-5 shadow-[0_4px_18px_rgba(30,64,175,0.05)] flex flex-col justify-between min-w-0">
            <div>
              {/* Card Header */}
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg border border-[#C7D9FF] bg-[#EFF6FF] text-[#2563EB]">
                    <BarChart3 className="h-3.5 w-3.5" aria-hidden />
                  </span>
                  <h2 className="text-sm sm:text-base font-extrabold text-[#11183F]">
                    Career Progress Analytics
                  </h2>
                </div>

                <Dropdown<AnalyticsView>
                  value={analyticsView}
                  onChange={setAnalyticsView}
                  options={ANALYTICS_VIEW_OPTIONS}
                  size="sm"
                  align="right"
                  ariaLabel="Career progress analytics view"
                />
              </div>

              {/* Rank Info Bar + Twin KPIs */}
              <div className="mt-3 flex flex-col xl:flex-row xl:items-center gap-3">
                <div className="flex-1 rounded-[12px] border border-[#FDE68A]/75 bg-[linear-gradient(90deg,#FFFBEB_0%,#FAFBFF_70%)] px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-[#475569] min-w-0">
                  <Trophy className="h-4 w-4 text-[#F59E0B] shrink-0" aria-hidden />
                  <p className="truncate">
                    {myRank ? (
                      <>
                        Global Rank <strong className="font-extrabold text-[#11183F]">#{myRank}</strong> ·{" "}
                      </>
                    ) : null}
                    Earn credentials to climb from Bronze to Platinum Executive status.
                  </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <div className="flex items-center gap-2.5 rounded-[12px] border border-[#E2E8F0] bg-[#FAFBFF] px-3.5 py-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FFFBEB] text-[#F59E0B]">
                      <Star className="h-3.5 w-3.5 fill-current" aria-hidden />
                    </span>
                    <div>
                      <p className="text-[10px] font-bold text-[#64748B]">Total XP</p>
                      <p className="text-base font-extrabold leading-tight text-[#11183F] tabular-nums">
                        {totalXP.toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 rounded-[12px] border border-[#E2E8F0] bg-[#FAFBFF] px-3.5 py-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#ECFDF5] text-[#16A34A]">
                      <CheckCircle2 className="h-4 w-4" aria-hidden />
                    </span>
                    <div>
                      <p className="text-[10px] font-bold text-[#64748B]">Consistency</p>
                      <p className="text-base font-extrabold leading-tight text-[#11183F] tabular-nums">
                        {highestConsistencyRate}%
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Milestone Tier Progression (4 Connected Tiers) or Earned Summary */}
            <div className="mt-4">
              <div className="flex items-center gap-2 mb-2.5">
                <BarChart3 className="h-4 w-4 text-[#2563EB]" aria-hidden />
                <h3 className="text-xs sm:text-sm font-extrabold text-[#11183F]">
                  {analyticsView === "tier-progress"
                    ? "Milestone Tier Progression"
                    : "Earned Credentials Breakdown"}
                </h3>
              </div>

              {analyticsView === "tier-progress" ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 items-stretch">
                  {[
                    {
                      key: "bronze",
                      label: "Bronze Tier",
                      badge: "Foundational",
                      badgeCls: "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]",
                      cardCls: "border-[#FDE68A]/80 bg-[linear-gradient(135deg,#FFFFFF_0%,#FFFBEB_100%)]",
                      barCls: "bg-[#F59E0B]",
                      trackCls: "bg-[#FEF3C7]",
                      desc: "Initial quizzes, first resume draft, and foundational streak habits.",
                      stats: tierStats.bronze,
                      variant: "bronze" as const,
                    },
                    {
                      key: "silver",
                      label: "Silver Tier",
                      badge: "Practitioner",
                      badgeCls: "border-[#C7D9FF] bg-[#EFF6FF] text-[#2563EB]",
                      cardCls: "border-[#C7D9FF]/80 bg-[linear-gradient(135deg,#FFFFFF_0%,#EFF6FF_100%)]",
                      barCls: "bg-[#2563EB]",
                      trackCls: "bg-[#DBEAFE]",
                      desc: "Mock interviews, speaking fluency pioneer, and 100 aptitude problems.",
                      stats: tierStats.silver,
                      variant: "silver" as const,
                    },
                    {
                      key: "gold",
                      label: "Gold Tier",
                      badge: "50-Mark Mastery",
                      badgeCls: "border-[#FDE68A] bg-[#FEF3C7] text-[#B45309]",
                      cardCls: "border-[#FDE68A]/80 bg-[linear-gradient(135deg,#FFFFFF_0%,#FFFBEB_100%)]",
                      barCls: "bg-[#D97706]",
                      trackCls: "bg-[#FEF3C7]",
                      desc: "50-mark final tests, 30-day streak, flawless grammar, and ATS 90+.",
                      stats: tierStats.gold,
                      variant: "gold" as const,
                    },
                    {
                      key: "platinum",
                      label: "Platinum Tier",
                      badge: "Executive",
                      badgeCls: "border-[#DDD0FF] bg-[#F3EFFF] text-[#6D28D9]",
                      cardCls: "border-[#DDD0FF]/80 bg-[linear-gradient(135deg,#FFFFFF_0%,#F5F0FF_100%)]",
                      barCls: "bg-[linear-gradient(90deg,#6D28D9,#D946EF)]",
                      trackCls: "bg-[#EDE9FE]",
                      desc: "System architecture credentials and global top 10 leaderboard ranks.",
                      stats: tierStats.platinum,
                      variant: "platinum" as const,
                    },
                  ].map((t, idx, arr) => {
                    const pct =
                      t.stats.total > 0 ? Math.round((t.stats.earned / t.stats.total) * 100) : 0;
                    return (
                      <div key={t.key} className="relative flex flex-col">
                        <div
                          className={cn(
                            "flex h-full flex-col justify-between rounded-[14px] border p-3 shadow-2xs",
                            t.cardCls,
                          )}
                        >
                          <div>
                            <div className="flex items-center gap-2.5">
                              <TierMedal variant={t.variant} />
                              <div className="min-w-0 flex-1">
                                <p className="text-[11px] font-bold text-[#1E293B] truncate">
                                  {t.label}
                                </p>
                                <p className="text-sm font-extrabold text-[#11183F] tabular-nums">
                                  {t.stats.earned}/{t.stats.total}
                                </p>
                                <div className={cn("mt-1 h-1.5 w-full overflow-hidden rounded-full", t.trackCls)}>
                                  <div
                                    className={cn("h-full rounded-full transition-all duration-500", t.barCls)}
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                            </div>

                            <div className="mt-2 flex justify-center">
                              <span
                                className={cn(
                                  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold",
                                  t.badgeCls,
                                )}
                              >
                                {t.badge}
                              </span>
                            </div>
                          </div>

                          <p className="mt-2 text-center text-[10px] leading-snug text-[#64748B]">
                            {t.desc}
                          </p>
                        </div>

                        {idx < arr.length - 1 && (
                          <ArrowRight
                            aria-hidden
                            className="pointer-events-none hidden xl:block absolute -right-2.5 top-1/2 -translate-y-1/2 z-10 h-3.5 w-3.5 text-[#94A3B8]"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-[14px] border border-[#E2E8F0] bg-[#FAFBFF] p-3">
                    <p className="text-[11px] font-bold text-[#64748B]">Total Catalog</p>
                    <p className="mt-1 text-xl font-extrabold text-[#11183F] tabular-nums">{totalCount}</p>
                  </div>
                  <div className="rounded-[14px] border border-[#C7D9FF] bg-[#EFF6FF] p-3">
                    <p className="text-[11px] font-bold text-[#2563EB]">Unlocked</p>
                    <p className="mt-1 text-xl font-extrabold text-[#11183F] tabular-nums">{earned}</p>
                  </div>
                  <div className="rounded-[14px] border border-[#DDD0FF] bg-[#F3EFFF] p-3">
                    <p className="text-[11px] font-bold text-[#6D28D9]">In Progress</p>
                    <p className="mt-1 text-xl font-extrabold text-[#11183F] tabular-nums">{inProgress}</p>
                  </div>
                  <div className="rounded-[14px] border border-[#E2E8F0] bg-[#FAFBFF] p-3">
                    <p className="text-[11px] font-bold text-[#64748B]">Unlock Rate</p>
                    <p className="mt-1 text-xl font-extrabold text-[#16A34A] tabular-nums">{earnedPercent}%</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ── 3. Milestone & Credential Showcase ── */}
        <section className="rounded-[20px] border border-[#E2E8F0] bg-white p-4 sm:p-5 shadow-[0_4px_18px_rgba(30,64,175,0.05)] space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#DDD0FF] bg-[#F3EFFF] text-[#6D28D9]">
                <Star className="h-4 w-4 fill-current" aria-hidden />
              </span>
              <div className="min-w-0">
                <h2 className="text-base font-extrabold text-[#11183F]">
                  Milestone &amp; Credential Showcase
                </h2>
                <p className="text-xs text-[#64748B]">
                  Displaying {filteredBadges.length} milestone badges and credential achievements
                </p>
              </div>
            </div>

            {/* Rounded Filter Pill Bar */}
            <div
              role="tablist"
              aria-label="Filter milestone badges"
              className="flex flex-wrap items-center gap-1 rounded-full border border-[#E2E8F0] bg-[#FAFBFF] p-1 self-start lg:self-auto"
            >
              {FILTER_TABS.map((tab) => {
                const isActive = activeFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveFilter(tab.id)}
                    className={cn(
                      "rounded-full px-3.5 py-1 text-xs font-bold transition-all cursor-pointer",
                      isActive
                        ? "bg-[linear-gradient(105deg,#2563EB_0%,#6D28D9_55%,#D946EF_100%)] text-white shadow-xs"
                        : "text-[#475569] hover:text-[#11183F] hover:bg-white",
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredBadges.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E2E8F0] p-10 text-center bg-[#FAFBFF]">
              <Filter className="h-7 w-7 text-[#94A3B8] mx-auto mb-2" aria-hidden />
              <p className="text-sm font-bold text-[#11183F]">No achievements match this filter</p>
              <p className="text-xs text-[#64748B] mt-0.5">
                Switch filters above to view other milestone credentials.
              </p>
            </div>
          ) : (
            <div className="relative flex items-center gap-2 rounded-[16px] border border-[#EEF2FF] bg-[#FAFBFF]/75 px-2 py-2.5">
              <button
                type="button"
                onClick={() => scrollCarousel("left")}
                aria-label="Previous badges"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[#475569] shadow-2xs transition-colors hover:border-[#C7D9FF] hover:text-[#2563EB] cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden />
              </button>

              <div
                ref={carouselRef}
                className="flex flex-1 items-center gap-3 sm:gap-4 overflow-x-auto scroll-smooth py-1 px-1"
              >
                {filteredBadges.map((badge, idx) => (
                  <ShieldEmblem
                    key={badge.id}
                    badge={badge}
                    index={idx}
                    onClick={() => setSelectedBadge(badge)}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={() => scrollCarousel("right")}
                aria-label="Next badges"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[#475569] shadow-2xs transition-colors hover:border-[#C7D9FF] hover:text-[#2563EB] cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" aria-hidden />
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Badge Inspector Modal when clicking any shield emblem */}
      <Modal
        open={Boolean(selectedBadge)}
        onClose={() => setSelectedBadge(null)}
        title={selectedBadge?.name || "Credential Details"}
        size="sm"
      >
        {selectedBadge && (
          <div className="pt-1">
            <BadgeCard
              badge={selectedBadge}
              icon={getBadgeIcon(selectedBadge.icon)}
            />
          </div>
        )}
      </Modal>

      {/* Global Leaderboard Modal */}
      <Modal
        open={showLeaderboard}
        onClose={() => setShowLeaderboard(false)}
        title="Global Career Leaderboard"
        size="md"
      >
        <div className="space-y-2.5 py-2">
          {leaderboard.length === 0 && (
            <p className="py-6 text-center text-sm text-[#64748B]">
              Leaderboard is loading or empty - complete activities to climb!
            </p>
          )}
          {leaderboard.slice(0, 15).map((userRow) => {
            const isMe = myRank !== null && userRow.rank === myRank;
            return (
              <div
                key={userRow.userId}
                className={`flex items-center gap-3.5 rounded-xl border p-3.5 transition-all ${
                  isMe
                    ? "border-[#2563EB]/40 bg-[#2563EB]/5 shadow-xs ring-1 ring-[#2563EB]/30"
                    : "border-[#E2E8F0] bg-white hover:border-[#C7D9FF] hover:bg-[#FAFBFF]"
                }`}
              >
                <span
                  className={`w-7 text-center text-sm font-bold ${
                    userRow.rank === 1
                      ? "text-amber-600"
                      : userRow.rank === 2
                        ? "text-[#64748B]"
                        : userRow.rank === 3
                          ? "text-[#1D4ED8]"
                          : "text-[#94A3B8]"
                  }`}
                >
                  {userRow.rank === 1
                    ? "🥇"
                    : userRow.rank === 2
                      ? "🥈"
                      : userRow.rank === 3
                        ? "🥉"
                        : `#${userRow.rank}`}
                </span>

                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] to-[#6D28D9] text-xs font-bold text-white shadow-2xs">
                  {(userRow.name || "?").charAt(0).toUpperCase()}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-[#11183F]">
                    {userRow.name}{" "}
                    {isMe && (
                      <span className="ml-1 text-[10px] font-bold uppercase bg-[#2563EB]/10 text-[#2563EB] px-2 py-0.5 rounded-full">
                        You
                      </span>
                    )}
                  </p>
                  <p className="text-[11px] text-[#64748B] font-medium">
                    {userRow.level} · {userRow.streak}d streak
                  </p>
                </div>

                <div className="shrink-0 text-right">
                  <p className="text-sm font-bold text-[#11183F] tabular-nums">
                    {userRow.xp.toLocaleString()}
                  </p>
                  <p className="text-[10px] font-semibold text-[#94A3B8] uppercase">
                    XP
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="border-t border-[#F1F5F9] pt-4 text-center">
          <Button
            pill
            gradient
            className="w-full justify-center gap-2 text-sm font-bold"
            onClick={() => {
              setShowLeaderboard(false);
              toast.success("Keep completing challenges to climb the ranks!");
            }}
          >
            <Zap className="h-4 w-4" /> Continue Practicing
          </Button>
        </div>
      </Modal>
    </PageWrapper>
  );
}

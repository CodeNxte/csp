"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Trophy,
  Crown,
  Star,
  Share2,
  BarChart3,
  Rocket,
  Check,
  ArrowRight,
  ArrowUpDown,
} from "lucide-react";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Dropdown, type DropdownOption } from "@/components/ui/Dropdown";
import { EmptyState } from "@/components/ui/EmptyState";
import { GlobalLoader } from "@/components/shared/GlobalLoader";
import { cn } from "@/lib/cn";
import { useAuthStore } from "@/stores/auth-store";
import {
  gamifyService,
  type LeaderboardEntry,
  type LeaderboardPayload,
} from "@/services/gamify.service";
import dynamic from "next/dynamic";

const ShareCardModal = dynamic(
  () =>
    import("@/modules/career-score/ShareCardModal").then(
      (m) => m.ShareCardModal,
    ),
  { ssr: false, loading: () => null },
);

type SortOption = "xp" | "careerScore" | "consistency";

const SORT_OPTIONS: ReadonlyArray<DropdownOption<SortOption>> = [
  { value: "xp", label: "Sorted by: XP (Desc)" },
  { value: "careerScore", label: "Sorted by: CareerScore (Desc)" },
  { value: "consistency", label: "Sorted by: Consistency (Desc)" },
];

function LeaderboardPodiumIllustration() {
  return (
    <svg
      viewBox="0 0 180 96"
      className="pointer-events-none select-none h-20 w-36 sm:h-24 sm:w-44 shrink-0"
      fill="none"
      aria-hidden
    >
      <defs>
        <linearGradient id="lbTrophyGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="55%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <linearGradient id="lbPodiumFront" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#4F46E5" />
        </linearGradient>
        <linearGradient id="lbPodiumSide" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#A78BFA" />
          <stop offset="100%" stopColor="#6D28D9" />
        </linearGradient>
      </defs>

      {/* Soft sparkles & laurel accents */}
      <circle cx="24" cy="30" r="3" fill="#C084FC" opacity="0.6" />
      <circle cx="154" cy="24" r="3" fill="#F59E0B" opacity="0.65" />
      <path d="M36 16 L38 21 L43 23 L38 25 L36 30 L34 25 L29 23 L34 21 Z" fill="#FBBF24" opacity="0.85" />
      <path
        d="M52 72 C38 62 34 44 44 28 C41 42 46 56 56 64 Z"
        fill="#A78BFA"
        opacity="0.55"
      />
      <path
        d="M128 72 C142 62 146 44 136 28 C139 42 134 56 124 64 Z"
        fill="#A78BFA"
        opacity="0.55"
      />

      {/* 3-Step Podium */}
      <rect x="44" y="64" width="28" height="28" rx="4" fill="url(#lbPodiumSide)" opacity="0.85" />
      <rect x="108" y="68" width="28" height="24" rx="4" fill="url(#lbPodiumSide)" opacity="0.75" />
      <rect x="72" y="52" width="36" height="40" rx="5" fill="url(#lbPodiumFront)" />
      <text x="58" y="82" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="800" opacity="0.9">
        2
      </text>
      <text x="90" y="76" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="800">
        1
      </text>
      <text x="122" y="84" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="800" opacity="0.9">
        3
      </text>

      {/* Trophy Cup */}
      <path d="M74 14 H106 L102 32 C100 38 95 41 90 41 C85 41 80 38 78 32 Z" fill="url(#lbTrophyGold)" />
      <path d="M74 18 C66 18 65 28 73 30" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
      <path d="M106 18 C114 18 115 28 107 30" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
      <rect x="86" y="40" width="8" height="7" fill="#D97706" />
      <rect x="78" y="46" width="24" height="6" rx="2" fill="#B45309" />
    </svg>
  );
}

function LaurelRankBadge({ rank }: { rank: number }) {
  const color =
    rank === 1 ? "#D97706" : rank === 2 ? "#64748B" : "#B45309";
  const bg =
    rank === 1 ? "#FFFBEB" : rank === 2 ? "#F8FAFC" : "#FEF3C7";

  return (
    <div className="relative flex h-10 w-10 shrink-0 items-center justify-center">
      <svg viewBox="0 0 40 40" className="h-10 w-10" fill="none" aria-hidden>
        <circle cx="20" cy="20" r="14" fill={bg} />
        <path
          d="M11 28 C7 22 7 14 13 9 C11 15 11 21 15 26"
          stroke={color}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M29 28 C33 22 33 14 27 9 C29 15 29 21 25 26"
          stroke={color}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M9 17 L6 15 M9 22 L6 21 M31 17 L34 15 M31 22 L34 21"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
      <span
        className="absolute text-sm font-extrabold tabular-nums"
        style={{ color }}
      >
        {rank}
      </span>
    </div>
  );
}

function TopPerformerHorizontalCard({
  entry,
  rank,
  currentUserId,
}: {
  entry: LeaderboardEntry;
  rank: number;
  currentUserId?: number;
}) {
  const isYou = entry.userId === currentUserId;
  const levelLabel = entry.level || "Beginner";

  return (
    <div
      className={cn(
        "flex items-center justify-between gap-3 rounded-[16px] border p-3.5 sm:p-4 transition-all duration-200 min-w-0",
        isYou
          ? "border-[1.5px] border-[#8B5CF6] bg-[linear-gradient(135deg,#FFFFFF_0%,#F5F0FF_100%)] shadow-[0_6px_18px_rgba(109,40,217,0.12)]"
          : "border-[#E2E8F0] bg-[#FAFBFF]/75 hover:border-[#C7D9FF] hover:bg-white hover:shadow-card",
      )}
    >
      {/* Left: Laurel Rank + Avatar + Name / Role / Level Pill */}
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <LaurelRankBadge rank={rank} />

        <div className="shrink-0">
          <Avatar name={entry.name} src={entry.avatar} size="md" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <p className="truncate text-sm font-extrabold text-[#11183F]">{entry.name}</p>
            {isYou && (
              <span className="shrink-0 rounded-full bg-[#2563EB] px-2 py-0.5 text-[10px] font-bold text-white shadow-2xs">
                You
              </span>
            )}
          </div>
          <p className="truncate text-[11px] font-medium text-[#64748B]">
            {entry.targetRole || "Software Engineer"}
          </p>
          <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[linear-gradient(105deg,#6D28D9_0%,#8B5CF6_65%,#C084FC_100%)] px-2.5 py-0.5 text-[10px] font-bold text-white shadow-2xs">
            <Star className="h-2.5 w-2.5 fill-current" aria-hidden />
            {levelLabel}
          </span>
        </div>
      </div>

      {/* Right: Total XP & Consistency / CareerScore Chip */}
      <div className="shrink-0 text-right space-y-1">
        <p className="text-sm sm:text-base font-extrabold text-[#11183F] tabular-nums">
          {(entry.xp || 0).toLocaleString()} XP
        </p>
        <div className="inline-flex items-center justify-end rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[10px] font-bold text-[#475569] tabular-nums">
          {entry.consistency ?? 0}% · {entry.careerScore ?? 0}/100 CS
        </div>
      </div>
    </div>
  );
}

export default function Leaderboard() {
  const { user } = useAuthStore();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [me, setMe] = useState<LeaderboardPayload["me"]>(null);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>("xp");

  useEffect(() => {
    let cancelled = false;
    async function fetchData() {
      try {
        setLoading(true);
        setLoadError(false);
        const data = ((await gamifyService.getLeaderboard()) || {}) as Partial<LeaderboardPayload>;
        if (cancelled) return;
        setEntries(Array.isArray(data.leaderboard) ? data.leaderboard : []);
        setMe(data.me || null);
        setTotal(data.total || 0);
      } catch (err) {
        if (!cancelled) {
          console.error("Error loading leaderboard:", err);
          setLoadError(true);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchData();
    return () => {
      cancelled = true;
    };
  }, [retryKey]);

  const top3 = entries.slice(0, 3);
  const remaining = useMemo(() => {
    const base = entries.length > 3 ? entries.slice(3) : [];
    if (sortBy === "xp") return base;
    return [...base].sort((a, b) => {
      if (sortBy === "careerScore") {
        return (b.careerScore ?? 0) - (a.careerScore ?? 0);
      }
      return (b.consistency ?? 0) - (a.consistency ?? 0);
    });
  }, [entries, sortBy]);

  const stats = useMemo(() => {
    if (!entries.length) return { avgXp: 0, maxXp: 0 };
    const xps = entries.map((e) => e.xp || 0);
    return {
      avgXp: Math.round(xps.reduce((a, b) => a + b, 0) / xps.length),
      maxXp: Math.max(...xps),
    };
  }, [entries]);

  const consistencyPct = me ? (me.highestConsistencyRate ?? me.consistency ?? 0) : null;
  const totalDisplayed = total > 0 ? total : entries.length;

  return (
    <>
      <PageWrapper
        title={
          <span className="inline-flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#FDE68A] bg-[#FFFBEB] text-[#F59E0B]">
              <Trophy className="h-[18px] w-[18px]" aria-hidden />
            </span>
            <span>Leaderboard</span>
          </span>
        }
        subtitle="Rankings by XP - evaluate your standing against global candidates."
        breadcrumbs={[{ label: "Progress", href: "/achievements" }, { label: "Leaderboard" }]}
        showBreadcrumbHome
        actions={
          <div className="flex items-center gap-4">
            <Button
              type="button"
              pill
              variant="secondary"
              size="sm"
              onClick={() => setShareModalOpen(true)}
            >
              <Share2 className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden />
              Share Card
            </Button>
            <div className="hidden lg:block -my-5 -mr-1">
              <LeaderboardPodiumIllustration />
            </div>
          </div>
        }
      >
        <div className="space-y-4">
          {/* ── 1. Global Cohort Rankings Container ── */}
          <section className="rounded-[20px] border border-[#E2E8F0] bg-[#FFFFFF]/90 p-4 sm:p-5 shadow-[0_4px_20px_rgba(30,64,175,0.05)]">
            <div className="flex items-center gap-2 mb-3.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg border border-[#DDD0FF] bg-[#F3EFFF] text-[#6D28D9]">
                <Star className="h-3.5 w-3.5 fill-current" aria-hidden />
              </span>
              <h2 className="text-sm sm:text-base font-extrabold text-[#11183F]">
                Global Cohort Rankings
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 items-stretch">
              {/* Card 1: Your Rank */}
              <div className="rounded-[16px] border border-[#E2E8F0] bg-white p-4 shadow-2xs flex items-center gap-3.5 min-w-0 hover:border-[#C7D9FF] transition-colors">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,#8B5CF6,#6D28D9)] text-white shadow-sm">
                  <Trophy className="h-5 w-5" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#11183F]">Your Rank</p>
                  <p className="text-2xl font-extrabold leading-tight text-[#11183F] tabular-nums">
                    {me ? `#${me.rank}` : "-"}
                  </p>
                  <p className="truncate text-[11px] font-medium text-[#64748B]">
                    of {totalDisplayed} participants
                  </p>
                </div>
              </div>

              {/* Card 2: Average XP */}
              <div className="rounded-[16px] border border-[#E2E8F0] bg-white p-4 shadow-2xs flex items-center gap-3.5 min-w-0 hover:border-[#C7D9FF] transition-colors">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-white shadow-sm">
                  <BarChart3 className="h-5 w-5" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#11183F]">Average XP</p>
                  <p className="text-2xl font-extrabold leading-tight text-[#11183F] tabular-nums">
                    {stats.avgXp.toLocaleString()}
                  </p>
                  <p className="truncate text-[11px] font-medium text-[#64748B]">cohort benchmark</p>
                </div>
              </div>

              {/* Card 3: Peak XP */}
              <div className="rounded-[16px] border border-[#E2E8F0] bg-white p-4 shadow-2xs flex items-center gap-3.5 min-w-0 hover:border-[#C7D9FF] transition-colors">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,#7C3AED,#C084FC)] text-white shadow-sm">
                  <Rocket className="h-5 w-5" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#11183F]">Peak XP</p>
                  <p className="text-2xl font-extrabold leading-tight text-[#11183F] tabular-nums">
                    {stats.maxXp.toLocaleString()}
                  </p>
                  <p className="truncate text-[11px] font-medium text-[#64748B]">leader score</p>
                </div>
              </div>

              {/* Card 4: Consistency */}
              <div className="rounded-[16px] border border-[#E2E8F0] bg-white p-4 shadow-2xs flex items-center gap-3.5 min-w-0 hover:border-[#C7D9FF] transition-colors">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#16A34A] text-white shadow-sm">
                  <Check className="h-5 w-5 stroke-[2.75]" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#11183F]">Consistency</p>
                  <p className="text-2xl font-extrabold leading-tight text-[#11183F] tabular-nums">
                    {consistencyPct !== null ? `${consistencyPct}%` : "-"}
                  </p>
                  <p className="truncate text-[11px] font-medium text-[#64748B]">
                    peak daily activity rate
                  </p>
                </div>
              </div>

              {/* Card 5: Current Level Gradient Card */}
              <div className="relative overflow-hidden rounded-[16px] bg-[linear-gradient(115deg,#2563EB_0%,#6D28D9_55%,#D946EF_100%)] p-4 text-white shadow-[0_8px_22px_rgba(109,40,217,0.26)] flex flex-col justify-between min-w-0">
                <svg
                  aria-hidden
                  viewBox="0 0 110 70"
                  className="pointer-events-none absolute right-2 bottom-0 h-16 w-24 text-white/20"
                  fill="none"
                >
                  <rect x="26" y="42" width="12" height="28" rx="3" fill="currentColor" />
                  <rect x="44" y="30" width="12" height="40" rx="3" fill="currentColor" />
                  <rect x="62" y="18" width="12" height="52" rx="3" fill="currentColor" />
                  <path
                    d="M22 32 Q48 18 76 6"
                    stroke="currentColor"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                </svg>

                <div className="relative z-10 flex items-center gap-1.5">
                  <Crown className="h-4 w-4 text-[#FBBF24] shrink-0" aria-hidden />
                  <span className="text-xs font-bold text-white/95 truncate">Current Level</span>
                </div>
                <div className="relative z-10 mt-1.5">
                  <p className="truncate text-xl sm:text-2xl font-extrabold tracking-tight">
                    {me?.level || "Beginner"}
                  </p>
                  <p className="mt-0.5 text-[11px] font-semibold text-white/85 tabular-nums">
                    {(me?.xp ?? user?.xp ?? 0).toLocaleString()} total XP
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* ── 2. Top Performers Section ── */}
          {top3.length > 0 && (
            <section className="rounded-[20px] border border-[#E2E8F0] bg-white p-4 sm:p-5 shadow-[0_4px_20px_rgba(30,64,175,0.05)] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#DDD0FF] bg-[#F3EFFF] text-[#6D28D9]">
                    <Star className="h-4 w-4 fill-current" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-base font-extrabold text-[#11183F]">Top Performers</h2>
                    <p className="text-xs text-[#64748B]">
                      Highest ranking candidates based on verified cumulative XP
                    </p>
                  </div>
                </div>

                <Button
                  type="button"
                  pill
                  variant="secondary"
                  size="xs"
                  onClick={() => {
                    document
                      .getElementById("global-rankings")
                      ?.scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  View Full Rankings <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </Button>
              </div>

              <div
                className={cn(
                  "grid gap-3.5 items-stretch",
                  top3.length === 3
                    ? "grid-cols-1 lg:grid-cols-3"
                    : top3.length === 2
                      ? "grid-cols-1 md:grid-cols-2"
                      : "grid-cols-1 max-w-md",
                )}
              >
                {top3.map((entry, idx) => (
                  <TopPerformerHorizontalCard
                    key={entry.userId}
                    entry={entry}
                    rank={entry.rank || idx + 1}
                    currentUserId={user?.id}
                  />
                ))}
              </div>
            </section>
          )}

          {/* ── 3. Global Rankings Table (Rank 4+) ── */}
          <section
            id="global-rankings"
            className="rounded-[20px] border border-[#E2E8F0] bg-white p-4 sm:p-5 shadow-[0_4px_20px_rgba(30,64,175,0.05)] overflow-hidden"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-[#E2E8F0]">
              <div className="flex items-start gap-2.5 min-w-0">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#C7D9FF] bg-[#EFF6FF] text-[#2563EB]">
                  <BarChart3 className="h-4 w-4" aria-hidden />
                </span>
                <div className="min-w-0">
                  <h2 className="text-base font-extrabold text-[#11183F]">Global Rankings</h2>
                  <p className="text-xs text-[#64748B]">
                    {totalDisplayed > 0
                      ? `${totalDisplayed} participants ranked by XP`
                      : "Ranked participants"}
                  </p>
                </div>
              </div>

              <Dropdown<SortOption>
                value={sortBy}
                onChange={setSortBy}
                options={SORT_OPTIONS}
                size="sm"
                align="right"
                prefixIcon={ArrowUpDown}
                ariaLabel="Sort Global Rankings"
                className="self-start sm:self-auto"
              />
            </div>

            {loading ? (
              <div className="py-12">
                <GlobalLoader variant="section" label="Loading global rankings…" />
              </div>
            ) : loadError ? (
              <div className="p-8">
                <EmptyState
                  icon={Trophy}
                  title="Could not load rankings"
                  description="Check your network connection and retry."
                  action={
                    <Button
                      type="button"
                      pill
                      variant="gradient"
                      size="sm"
                      onClick={() => setRetryKey((k) => k + 1)}
                    >
                      Retry
                    </Button>
                  }
                />
              </div>
            ) : entries.length === 0 ? (
              <div className="p-8">
                <EmptyState
                  icon={Trophy}
                  title="No rankings available"
                  description="Take assessments and complete interview rehearsals to climb the ranks!"
                />
              </div>
            ) : remaining.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#64748B]">
                Top performers are featured above. Complete more exercises to expand the leaderboard!
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] text-[11px] font-bold text-[#64748B]">
                      <th className="py-3 px-3 w-14">#</th>
                      <th className="py-3 px-3">User</th>
                      <th className="py-3 px-3">Role</th>
                      <th className="py-3 px-3 w-48 sm:w-56">Progress</th>
                      <th className="py-3 px-3 text-right w-24">XP</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9] text-xs sm:text-[13px]">
                    {remaining.map((entry, index) => {
                      const isYou = entry.userId === user?.id;
                      const rankNum = entry.rank || index + 4;
                      const progressPct = Math.min(100, Math.max(0, entry.consistency ?? 0));

                      return (
                        <tr
                          key={entry.userId}
                          className={cn(
                            "transition-colors",
                            isYou
                              ? "bg-[#EFF6FF]/85 hover:bg-[#EFF6FF]"
                              : "hover:bg-[#FAFBFF]",
                          )}
                        >
                          <td
                            className={cn(
                              "py-2.5 px-3 font-bold tabular-nums",
                              isYou ? "text-[#2563EB]" : "text-[#64748B]",
                            )}
                          >
                            #{rankNum}
                          </td>

                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <Avatar name={entry.name} src={entry.avatar} size="xs" />
                              <span
                                className={cn(
                                  "truncate font-bold max-w-[180px]",
                                  isYou ? "text-[#2563EB]" : "text-[#11183F]",
                                )}
                              >
                                {entry.name}
                              </span>
                              {isYou && (
                                <span className="shrink-0 rounded-full bg-[#2563EB] px-2 py-0.5 text-[10px] font-bold text-white">
                                  You
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="py-2.5 px-3 text-[#475569] font-medium">
                            <span className="truncate block max-w-[260px]">
                              {entry.targetRole || "Software Engineer"} · {entry.level || "Beginner"}
                            </span>
                          </td>

                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-3">
                              <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#EEF2FF]">
                                <div
                                  className="h-full rounded-full bg-[linear-gradient(90deg,#2563EB_0%,#6D28D9_75%,#8B5CF6_100%)] transition-all duration-500"
                                  style={{ width: `${progressPct}%` }}
                                />
                              </div>
                              <span className="w-9 shrink-0 text-right font-bold tabular-nums text-[#475569]">
                                {progressPct}%
                              </span>
                            </div>
                          </td>

                          <td
                            className={cn(
                              "py-2.5 px-3 text-right font-extrabold tabular-nums whitespace-nowrap",
                              isYou ? "text-[#2563EB]" : "text-[#1D4ED8]",
                            )}
                          >
                            {(entry.xp || 0).toLocaleString()} XP
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </PageWrapper>

      <ShareCardModal
        isOpen={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        score={me?.careerScore ?? 0}
        careerScore={me?.careerScore ?? 0}
        careerScorePercentage={me?.careerScorePercentage ?? me?.careerScore ?? 0}
        consistencyPercentage={me?.consistency ?? 0}
        leaderboardRank={me?.rank ?? null}
        rankLoading={loading}
        rankLabel="Global Rank"
        userName={user?.name || "CareerSphereAI Candidate"}
        userAvatar={typeof user?.profile_image === "string" ? user.profile_image : null}
        targetRole={
          typeof user?.target_role === "string" ? user.target_role : "Software Engineer"
        }
      />
    </>
  );
}

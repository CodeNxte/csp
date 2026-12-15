"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BarChart3,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flame,
  Lock,
  ShieldCheck,
  Star,
  Trophy,
} from "lucide-react";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Dropdown } from "@/components/ui/Dropdown";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import {
  GiftCoinsArtwork,
  RisingBarsWatermark,
  ShieldMedalIcon,
  TrophyScrollArtwork,
} from "@/components/ui/ReferenceIllustrations";
import { summarizeAchievements, type AchievementItem } from "@/lib/career-metrics";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { cn } from "@/lib/cn";

const ICON_SYMBOLS: Record<AchievementItem["iconKey"], string> = {
  star: "★",
  trophy: "🏆",
  code: "</>",
  chart: "↗",
  crown: "♛",
  grad: "🎓",
  mic: "🎙",
  check: "✓",
  medal: "✪",
  shield: "❖",
};

const TIER_META = [
  {
    tier: "Bronze" as const,
    badge: "Foundational",
    badgeClass: "bg-[#FEF3C7] text-[#B45309]",
    medalBg: "from-[#F59E0B] to-[#B45309]",
    desc: "Initial quizzes, first resume draft, and foundational streak habits.",
  },
  {
    tier: "Silver" as const,
    badge: "Practitioner",
    badgeClass: "bg-[#E0F2FE] text-[#0369A1]",
    medalBg: "from-[#94A3B8] to-[#475569]",
    desc: "Mock interviews, speaking fluency pioneer, and 100 aptitude problems.",
  },
  {
    tier: "Gold" as const,
    badge: "50-Mark Mastery",
    badgeClass: "bg-[#FEF3C7] text-[#B45309]",
    medalBg: "from-[#FDE047] to-[#D97706]",
    desc: "50-mark final tests, 30-day streak, flawless grammar, and ATS 90+.",
  },
  {
    tier: "Platinum" as const,
    badge: "Executive",
    badgeClass: "bg-[#F3E8FF] text-[#6D28D9]",
    medalBg: "from-[#A855F7] to-[#4F46E5]",
    desc: "System architecture credentials and global top 10 leaderboard ranks.",
  },
];

export default function AchievementsPage() {
  const user = useWorkspaceStore((s) => s.user);
  const achievements = useWorkspaceStore((s) => s.achievements);

  const [filterTab, setFilterTab] = useState<"All" | "Achievements" | "Credentials" | "Badges">(
    "All",
  );
  const [analyticsMode, setAnalyticsMode] = useState("tier");
  const [selectedBadge, setSelectedBadge] = useState<AchievementItem | null>(null);
  const carouselRef = useRef<HTMLDivElement>(null);

  const summary = summarizeAchievements(achievements);

  const filteredItems =
    filterTab === "All"
      ? achievements
      : achievements.filter((item) => item.category === filterTab);

  const scrollCarousel = (dir: "left" | "right") => {
    if (!carouselRef.current) return;
    carouselRef.current.scrollBy({ left: dir === "left" ? -340 : 340, behavior: "smooth" });
  };

  return (
    <PageWrapper
      breadcrumbs={[
        { label: "Progress", href: "/leaderboard" },
        { label: "Achievements & Credentials" },
      ]}
      title={
        <span className="inline-flex items-center gap-2.5">
          <Trophy className="h-7 w-7 text-[#F59E0B]" />
          <span>Achievements &amp; Credentials</span>
        </span>
      }
      subtitle="Track your verified milestones, 50-mark benchmark tests, and speech credentials."
      headerArtwork={<TrophyScrollArtwork className="h-32 w-60" />}
    >
      {/* Row 1: 4-Card Top KPI Strip */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href="/leaderboard"
          className="cs-frosted-card relative overflow-hidden flex items-center gap-3.5 p-4 transition hover:-translate-y-0.5 hover:shadow-card-hover"
        >
          <RisingBarsWatermark className="absolute right-2 bottom-1 h-16 w-20 opacity-85" />
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#A855F7] to-[#6366F1] text-white shadow-sm ring-4 ring-[#F3E8FF]">
            <Flame className="h-5 w-5" />
          </span>
          <div className="relative z-10">
            <p className="text-xs font-bold text-[#4B5578]">{user.streakDays} Day Streak</p>
            <p className="text-[17px] font-extrabold text-[#11183F]">Leaderboard</p>
          </div>
        </Link>

        <div className="cs-frosted-card flex items-center gap-3.5 p-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#38BDF8] to-[#2563EB] text-white shadow-sm ring-4 ring-[#E0F2FE]">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs font-bold text-[#4B5578]">Credentials Earned</p>
            <p className="cs-tabular text-[26px] font-extrabold text-[#11183F] leading-tight">
              {summary.earnedCount}
            </p>
            <p className="text-[11px] font-semibold text-[#6B7599]">
              {summary.unlockedPct}% of total credentials unlocked
            </p>
          </div>
        </div>

        <div className="cs-frosted-card flex items-center gap-3.5 p-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#8B5CF6] to-[#6D28D9] text-white shadow-sm ring-4 ring-[#EDE9FE]">
            <Award className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs font-bold text-[#4B5578]">In-Progress Milestones</p>
            <p className="cs-tabular text-[26px] font-extrabold text-[#11183F] leading-tight">
              {summary.inProgressCount}
            </p>
            <p className="text-[11px] font-semibold text-[#6B7599]">
              Active assessments &amp; speech tracks
            </p>
          </div>
        </div>

        <div className="cs-frosted-card flex items-center gap-3.5 p-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#34D399] to-[#059669] text-white shadow-sm ring-4 ring-[#D1FAE5]">
            <Lock className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs font-bold text-[#4B5578]">Locked Achievements</p>
            <p className="cs-tabular text-[26px] font-extrabold text-[#11183F] leading-tight">
              {summary.lockedCount}
            </p>
            <p className="text-[11px] font-semibold text-[#6B7599]">
              Complete simulations to unlock
            </p>
          </div>
        </div>
      </div>

      {/* Row 2: Split 4/8 Achievement XP & Career Progress Analytics */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-stretch">
        {/* Left 4 cols: Achievement XP Card */}
        <section className="cs-hero-card relative overflow-hidden lg:col-span-4 flex items-center justify-between gap-3 p-6">
          <div className="relative z-10">
            <p className="flex items-center gap-1.5 text-[15px] font-extrabold text-[#11183F]">
              <Star className="h-4 w-4 fill-[#7C3AED] text-[#7C3AED]" />
              <span>Achievement XP</span>
            </p>
            <p className="cs-tabular mt-4 text-[50px] font-extrabold text-[#11183F] leading-none">
              {summary.earnedXp}
            </p>
            <p className="mt-2.5 text-xs font-semibold text-[#4B5578]">
              Earned from verified credentials
            </p>
          </div>

          <div className="shrink-0">
            <GiftCoinsArtwork className="h-32 w-40" />
          </div>
        </section>

        {/* Right 8 cols: Career Progress Analytics & Milestone Tier Progression */}
        <section className="cs-frosted-card lg:col-span-8 p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-[16px] font-extrabold text-[#11183F]">
              <BarChart3 className="h-4 w-4 text-[#6366F1]" />
              <span>Career Progress Analytics</span>
            </h2>
            <Dropdown
              value={analyticsMode}
              onChange={setAnalyticsMode}
              ariaLabel="Career progress view"
              options={[
                { value: "tier", label: "Tier Progress" },
                { value: "xp", label: "XP Breakdown" },
              ]}
            />
          </div>

          {/* Rank banner + Total XP & Consistency */}
          <div className="grid grid-cols-1 gap-3 xl:grid-cols-12 items-center">
            <div className="xl:col-span-7 flex items-center gap-2.5 rounded-2xl border border-[#EEF1FA] bg-[#F8FAFF] px-4 py-3 text-xs font-semibold text-[#11183F]">
              <Trophy className="h-5 w-5 shrink-0 text-[#F59E0B]" />
              <span>
                <strong>Global Rank #2</strong> · Earn credentials to climb from Bronze to Platinum
                Executive status.
              </span>
            </div>

            <div className="xl:col-span-5 grid grid-cols-2 gap-2.5">
              <div className="flex items-center gap-2.5 rounded-2xl border border-[#EEF1FA] bg-white px-3.5 py-2.5">
                <Star className="h-5 w-5 fill-[#F59E0B] text-[#F59E0B] shrink-0" />
                <div>
                  <p className="text-[10.5px] font-semibold text-[#6B7599]">Total XP</p>
                  <p className="cs-tabular text-[17px] font-extrabold text-[#11183F] leading-none">
                    {analyticsMode === "tier" ? summary.earnedXp : user.xp.toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 rounded-2xl border border-[#EEF1FA] bg-white px-3.5 py-2.5">
                <CheckCircle2 className="h-5 w-5 text-[#10B981] shrink-0" />
                <div>
                  <p className="text-[10.5px] font-semibold text-[#6B7599]">Consistency</p>
                  <p className="cs-tabular text-[17px] font-extrabold text-[#11183F] leading-none">
                    {user.consistency}%
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Milestone Tier Progression */}
          <div>
            <h3 className="flex items-center gap-2 text-xs font-extrabold text-[#11183F] mb-3">
              <BarChart3 className="h-3.5 w-3.5 text-[#6366F1]" />
              <span>Milestone Tier Progression</span>
            </h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {TIER_META.map((tm, idx) => {
                const counts = summary.tiers.find((t) => t.tier === tm.tier) ?? {
                  earned: 0,
                  total: 0,
                };
                return (
                  <div key={tm.tier} className="relative flex items-center">
                    <div className="flex h-full w-full flex-col justify-between rounded-2xl border border-[#E8ECFA] bg-white/95 p-3.5">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={cn(
                            "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-white text-sm font-extrabold shadow-sm",
                            tm.medalBg,
                          )}
                        >
                          ★
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-[#11183F]">{tm.tier} Tier</p>
                          <p className="cs-tabular text-xs font-extrabold text-[#4F46E5]">
                            {counts.earned}/{counts.total}
                          </p>
                        </div>
                      </div>

                      <span
                        className={cn(
                          "mt-2.5 inline-flex self-start rounded-full px-2.5 py-0.5 text-[10.5px] font-bold",
                          tm.badgeClass,
                        )}
                      >
                        {tm.badge}
                      </span>

                      <p className="mt-2 text-[11px] font-medium leading-snug text-[#5B6488]">
                        {tm.desc}
                      </p>
                    </div>

                    {idx < TIER_META.length - 1 && (
                      <ArrowRight
                        className="hidden xl:block h-3.5 w-3.5 shrink-0 text-[#8B5CF6] -mr-2 ml-0.5 z-10"
                        aria-hidden
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Row 3: Milestone & Credential Showcase Horizontal Carousel */}
      <section className="cs-frosted-card p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-5">
          <div>
            <h2 className="flex items-center gap-2 text-[16px] font-extrabold text-[#11183F]">
              <Star className="h-4 w-4 fill-[#7C3AED] text-[#7C3AED]" />
              <span>Milestone &amp; Credential Showcase</span>
            </h2>
            <p className="text-xs font-medium text-[#5B6488]">
              Displaying {filteredItems.length} milestone badges and credential achievements
            </p>
          </div>

          {/* Pill Filter Bar */}
          <div className="flex flex-wrap items-center gap-1 rounded-full border border-[#E8ECFA] bg-[#F7F9FF] p-1">
            {(["All", "Achievements", "Credentials", "Badges"] as const).map((tab) => {
              const active = filterTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilterTab(tab)}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-xs font-bold transition whitespace-nowrap",
                    active
                      ? "bg-gradient-to-r from-[#3B82F6] via-[#6366F1] to-[#A855F7] text-white shadow-sm"
                      : "text-[#4B5578] hover:text-[#11183F]",
                  )}
                >
                  {tab}
                </button>
              );
            })}
          </div>
        </div>

        <div className="relative flex items-center gap-2">
          <button
            type="button"
            onClick={() => scrollCarousel("left")}
            aria-label="Scroll credentials left"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E4E9F7] bg-white text-[#11183F] shadow-sm transition hover:bg-[#F5F7FF]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div
            ref={carouselRef}
            className="cs-scrollbar-hide flex flex-1 items-center justify-between gap-4 overflow-x-auto py-2 px-2"
          >
            {filteredItems.slice(0, 14).map((item) => (
              <button
                key={item.id}
                type="button"
                title={`${item.title} · +${item.xpReward} XP`}
                aria-label={`${item.title} (${item.earned ? "Earned" : "Locked"})`}
                onClick={() => setSelectedBadge(item)}
                className="group flex shrink-0 flex-col items-center rounded-2xl p-2 transition hover:-translate-y-1.5 hover:bg-[#F5F7FF]"
              >
                <ShieldMedalIcon
                  color={item.color}
                  symbol={ICON_SYMBOLS[item.iconKey]}
                  locked={false}
                  size="lg"
                />
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => scrollCarousel("right")}
            aria-label="Scroll credentials right"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E4E9F7] bg-white text-[#11183F] shadow-sm transition hover:bg-[#F5F7FF]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* Badge Detail Inspector Modal */}
      <Modal
        open={Boolean(selectedBadge)}
        onClose={() => setSelectedBadge(null)}
        title={selectedBadge?.title}
        subtitle={
          selectedBadge
            ? `${selectedBadge.tier} Tier · ${selectedBadge.category} · +${selectedBadge.xpReward} XP`
            : undefined
        }
      >
        {selectedBadge && (
          <div className="flex flex-col items-center text-center">
            <ShieldMedalIcon
              color={selectedBadge.color}
              symbol={ICON_SYMBOLS[selectedBadge.iconKey]}
              locked={!selectedBadge.earned}
              size="lg"
            />
            <span
              className={cn(
                "mt-3 rounded-full px-3 py-1 text-xs font-bold",
                selectedBadge.earned
                  ? "bg-[#E6F9F0] text-[#059669]"
                  : selectedBadge.inProgress
                    ? "bg-[#F3EEFF] text-[#6D28D9]"
                    : "bg-[#F1F5F9] text-[#4B5578]",
              )}
            >
              {selectedBadge.earned
                ? "Verified Credential Earned"
                : selectedBadge.inProgress
                  ? "In Progress"
                  : "Locked Milestone"}
            </span>
            <p className="mt-3 text-sm font-medium leading-relaxed text-[#4B5578]">
              {selectedBadge.description}
            </p>
            <div className="mt-5 flex items-center gap-2.5">
              <Button variant="secondary" size="sm" onClick={() => setSelectedBadge(null)}>
                Close
              </Button>
              <Link href="/skills" onClick={() => setSelectedBadge(null)}>
                <Button variant="gradient" size="sm">
                  Practice Now
                </Button>
              </Link>
            </div>
          </div>
        )}
      </Modal>
    </PageWrapper>
  );
}

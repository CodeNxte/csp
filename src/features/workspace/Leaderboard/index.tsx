"use client";

import { useState } from "react";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Crown,
  Rocket,
  Share2,
  Star,
  Trophy,
} from "lucide-react";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Button } from "@/components/ui/Button";
import { Dropdown } from "@/components/ui/Dropdown";
import { RisingBarsWatermark, TrophyPodiumArtwork } from "@/components/ui/ReferenceIllustrations";
import { ShareCardModal } from "@/components/shared/ShareCardModal";
import { sortLeaderboard, type LeaderboardSortKey } from "@/lib/career-metrics";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { cn } from "@/lib/cn";

export default function Leaderboard() {
  const user = useWorkspaceStore((s) => s.user);
  const entries = useWorkspaceStore((s) => s.leaderboard);
  const [sortBy, setSortBy] = useState<LeaderboardSortKey>("xp_desc");
  const [shareOpen, setShareOpen] = useState(false);

  const ranked = sortLeaderboard(entries, sortBy);
  const topThree = ranked.slice(0, 3);
  const restRows = ranked.slice(3);

  const currentUserRow = ranked.find((r) => r.isCurrentUser) ?? ranked[1];
  const avgXp = Math.round(ranked.reduce((sum, r) => sum + r.xp, 0) / Math.max(1, ranked.length));
  const peakXp = Math.max(...ranked.map((r) => r.xp));

  return (
    <PageWrapper
      breadcrumbs={[
        { label: "Progress", href: "/achievements" },
        { label: "Leaderboard" },
      ]}
      title={
        <span className="inline-flex items-center gap-2.5">
          <Trophy className="h-7 w-7 text-[#F59E0B]" />
          <span>Leaderboard</span>
        </span>
      }
      subtitle="Rankings by XP - evaluate your standing against global candidates."
      actions={
        <Button
          variant="secondary"
          onClick={() => setShareOpen(true)}
          className="xl:mr-52"
        >
          <Share2 className="h-4 w-4 text-[#4F46E5]" />
          <span>Share Card</span>
        </Button>
      }
      headerArtwork={<TrophyPodiumArtwork className="h-32 w-56" />}
    >
      {/* Row 1: Global Cohort Rankings 5-Card Strip */}
      <section className="cs-frosted-card p-5">
        <h2 className="flex items-center gap-2 text-[15.5px] font-extrabold text-[#11183F] mb-3.5">
          <Star className="h-4 w-4 fill-[#7C3AED] text-[#7C3AED]" />
          <span>Global Cohort Rankings</span>
        </h2>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
          {/* Your Rank */}
          <div className="flex items-center gap-3.5 rounded-2xl border border-[#EEF1FA] bg-white/95 p-4 shadow-xs">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#6366F1] to-[#8B5CF6] text-white shadow-sm">
              <Trophy className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[11.5px] font-bold text-[#4B5578]">Your Rank</p>
              <p className="cs-tabular text-[24px] font-extrabold text-[#11183F] leading-tight">
                #{currentUserRow?.rank ?? 2}
              </p>
              <p className="text-[11px] font-semibold text-[#6B7599]">
                of {ranked.length} participants
              </p>
            </div>
          </div>

          {/* Average XP */}
          <div className="flex items-center gap-3.5 rounded-2xl border border-[#EEF1FA] bg-white/95 p-4 shadow-xs">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#38BDF8] to-[#2563EB] text-white shadow-sm">
              <BarChart3 className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[11.5px] font-bold text-[#4B5578]">Average XP</p>
              <p className="cs-tabular text-[24px] font-extrabold text-[#11183F] leading-tight">
                {avgXp.toLocaleString()}
              </p>
              <p className="text-[11px] font-semibold text-[#6B7599]">cohort benchmark</p>
            </div>
          </div>

          {/* Peak XP */}
          <div className="flex items-center gap-3.5 rounded-2xl border border-[#EEF1FA] bg-white/95 p-4 shadow-xs">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#7C3AED] to-[#A855F7] text-white shadow-sm">
              <Rocket className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[11.5px] font-bold text-[#4B5578]">Peak XP</p>
              <p className="cs-tabular text-[24px] font-extrabold text-[#11183F] leading-tight">
                {peakXp.toLocaleString()}
              </p>
              <p className="text-[11px] font-semibold text-[#6B7599]">leader score</p>
            </div>
          </div>

          {/* Consistency */}
          <div className="flex items-center gap-3.5 rounded-2xl border border-[#EEF1FA] bg-white/95 p-4 shadow-xs">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#34D399] to-[#10B981] text-white shadow-sm">
              <CheckCircle2 className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[11.5px] font-bold text-[#4B5578]">Consistency</p>
              <p className="cs-tabular text-[24px] font-extrabold text-[#11183F] leading-tight">
                {user.consistency}%
              </p>
              <p className="text-[11px] font-semibold text-[#6B7599]">peak daily activity rate</p>
            </div>
          </div>

          {/* Current Level Gradient Spotlight */}
          <div className="cs-spotlight-card relative overflow-hidden flex flex-col justify-between p-4 text-white">
            <RisingBarsWatermark light className="absolute right-1 bottom-0 h-20 w-24" />
            <p className="relative z-10 flex items-center gap-1.5 text-xs font-bold text-white/90">
              <Crown className="h-4 w-4 fill-[#FDE047] text-[#FDE047]" />
              <span>Current Level</span>
            </p>
            <div className="relative z-10 mt-1">
              <p className="text-[22px] font-extrabold leading-tight">{user.level}</p>
              <p className="cs-tabular text-xs font-semibold text-white/85">
                {user.xp.toLocaleString()} total XP
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Row 2: Top Performers 3 Horizontal Cards */}
      <section className="cs-frosted-card p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-4">
          <div>
            <h2 className="flex items-center gap-2 text-[15.5px] font-extrabold text-[#11183F]">
              <Star className="h-4 w-4 fill-[#7C3AED] text-[#7C3AED]" />
              <span>Top Performers</span>
            </h2>
            <p className="text-xs font-medium text-[#5B6488]">
              Highest ranking candidates based on verified cumulative XP
            </p>
          </div>
          <a
            href="#global-rankings"
            className="cs-btn-white inline-flex h-9 items-center gap-1.5 px-4 text-xs font-bold self-start sm:self-auto"
          >
            <span>View Full Rankings</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>

        <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-3">
          {topThree.map((person, index) => {
            const medalColors = [
              "text-[#D97706] bg-[#FEF3C7] border-[#FDE68A]",
              "text-[#4F46E5] bg-[#EEF2FF] border-[#C7D2FE]",
              "text-[#C2410C] bg-[#FFEDD5] border-[#FED7AA]",
            ];
            return (
              <div
                key={person.id}
                className={cn(
                  "flex items-center justify-between gap-2.5 rounded-2xl border px-3.5 py-3.5 transition",
                  person.isCurrentUser
                    ? "border-[#B794F6] bg-gradient-to-r from-[#F6F4FF] via-[#F9F5FF] to-[#FFFFFF] shadow-[0_6px_22px_rgba(139,92,246,0.12)]"
                    : "border-[#E8ECFA] bg-white/95 hover:border-[#D4CCFF]",
                )}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={cn(
                      "cs-tabular flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-extrabold",
                      medalColors[index],
                    )}
                  >
                    {person.rank}
                  </span>

                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold text-white shadow-sm"
                    style={{ background: person.avatarBg }}
                  >
                    {person.initials}
                  </span>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1">
                      <p className="text-[13px] font-extrabold leading-tight text-[#11183F]">
                        {person.name}
                      </p>
                      {person.isCurrentUser && (
                        <span className="rounded-full bg-[#3B82F6] px-1.5 py-0.5 text-[9.5px] font-bold text-white">
                          You
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] font-medium leading-tight text-[#5B6488]">
                      {person.role}
                    </p>
                    <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#6366F1] to-[#A855F7] px-2.5 py-0.5 text-[10px] font-bold text-white">
                      <Star className="h-2.5 w-2.5 fill-current" />
                      <span>{person.level}</span>
                    </span>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p className="cs-tabular text-[14px] font-extrabold text-[#11183F] whitespace-nowrap">
                    {person.xp.toLocaleString()} XP
                  </p>
                  <p className="cs-tabular mt-1 inline-block rounded-lg bg-[#F1F5FF] px-2 py-0.5 text-[10px] font-bold text-[#374166] whitespace-nowrap">
                    {person.consistency}% · {person.careerScore}/100 CS
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Row 3: Global Rankings Table */}
      <section id="global-rankings" className="cs-frosted-card p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-[#EEF1FA]">
          <div>
            <h2 className="flex items-center gap-2 text-[15.5px] font-extrabold text-[#11183F]">
              <BarChart3 className="h-4 w-4 text-[#4F46E5]" />
              <span>Global Rankings</span>
            </h2>
            <p className="text-xs font-medium text-[#5B6488]">
              {ranked.length} participants ranked by{" "}
              {sortBy === "xp_desc"
                ? "XP"
                : sortBy === "career_score_desc"
                  ? "CareerScore™"
                  : "Consistency"}
            </p>
          </div>

          <Dropdown
            prefix="Sorted by:"
            value={sortBy}
            onChange={(val) => setSortBy(val as LeaderboardSortKey)}
            ariaLabel="Sort leaderboard"
            options={[
              { value: "xp_desc", label: "XP (Desc)" },
              { value: "career_score_desc", label: "CareerScore™ (Desc)" },
              { value: "consistency_desc", label: "Consistency (Desc)" },
            ]}
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#EEF1FA] text-[11px] font-bold text-[#6B7599]">
                <th className="py-3 pl-2 pr-3 w-16">#</th>
                <th className="py-3 px-3">User</th>
                <th className="py-3 px-3">Role</th>
                <th className="py-3 px-3 w-64">Progress</th>
                <th className="py-3 pl-3 pr-2 text-right w-28">XP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F4FC]">
              {restRows.map((row) => (
                <tr
                  key={row.id}
                  className={cn(
                    "transition hover:bg-[#F7F9FF]",
                    row.isCurrentUser && "bg-[#F4F0FF]/70",
                  )}
                >
                  <td className="cs-tabular py-3 pl-2 pr-3 font-extrabold text-[#11183F]">
                    #{row.rank}
                  </td>
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold text-white"
                        style={{ background: row.avatarBg }}
                      >
                        {row.initials}
                      </span>
                      <span className="font-bold text-[#11183F]">{row.name}</span>
                    </div>
                  </td>
                  <td className="py-3 px-3 font-medium text-[#4B5578]">{row.role}</td>
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-3">
                      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#EEF1FA]">
                        <div
                          className="cs-progress-bar h-full rounded-full"
                          style={{ width: `${row.consistency}%` }}
                        />
                      </div>
                      <span className="cs-tabular w-10 text-right font-bold text-[#11183F]">
                        {row.consistency}%
                      </span>
                    </div>
                  </td>
                  <td className="cs-tabular py-3 pl-3 pr-2 text-right font-extrabold text-[#4F46E5]">
                    {row.xp.toLocaleString()} XP
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <ShareCardModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        name={user.fullName}
        role={user.targetRole}
        score={currentUserRow?.careerScore ?? 27}
        xp={user.xp}
        rank={currentUserRow?.rank ?? 2}
        level={user.level}
      />
    </PageWrapper>
  );
}

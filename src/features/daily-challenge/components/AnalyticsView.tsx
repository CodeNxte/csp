"use client";

import { useEffect, useState } from "react";
import { CalendarCheck, Flame, Target, Trophy } from "lucide-react";
import { GlobalLoader } from "@/components/shared/GlobalLoader";
import { AdSlot } from "@/components/ads/AdSlot";
import { ProgressBar } from "@/components/ui/Progress";
import { getJSON, type ChallengeAnalytics } from "../types";

export function AnalyticsView() {
  const [data, setData] = useState<ChallengeAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    getJSON<ChallengeAnalytics>(`/api/daily-challenge/analytics`)
      .then((d) => {
        if (alive) {
          setData(d);
          setLoading(false);
        }
      })
      .catch(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  if (loading || !data) return <GlobalLoader variant="section" label="Loading analytics…" />;

  return (
    <div className="space-y-5 fade-in">
      {/* 4-Column KPI Strip with 1 Signature Gradient Spotlight */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-white/90 bg-white/90 backdrop-blur-md p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)] flex items-center gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-100/80 text-[#2563EB]">
            <CalendarCheck className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#475569]">Completed</p>
            <p className="mt-0.5 text-2xl font-extrabold text-[#0F172A] tabular-nums">
              {data.totalCompleted}/{data.totalDays}
            </p>
            <p className="text-[11px] text-[#64748B]">+{data.totalXp} XP earned</p>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#2563EB] via-[#6D28D9] to-[#C026D3] p-5 text-white shadow-[0_10px_28px_rgba(99,102,241,0.28)] flex items-center gap-4">
          <span className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm text-white">
            <Flame className="h-5 w-5" />
          </span>
          <div className="relative z-10 min-w-0">
            <p className="text-xs font-semibold text-white/85">Day Streak</p>
            <p className="mt-0.5 text-2xl font-extrabold text-white tabular-nums">{data.streak}</p>
            <p className="text-[11px] text-white/80">Consecutive challenges</p>
          </div>
          <svg
            aria-hidden="true"
            viewBox="0 0 80 48"
            className="pointer-events-none absolute -bottom-1 right-2 h-14 w-24 text-white/15"
            fill="currentColor"
          >
            <rect x="6" y="30" width="10" height="18" rx="3" />
            <rect x="22" y="22" width="10" height="26" rx="3" />
            <rect x="38" y="14" width="10" height="34" rx="3" />
            <rect x="54" y="6" width="10" height="42" rx="3" />
          </svg>
        </div>

        <div className="rounded-2xl border border-white/90 bg-white/90 backdrop-blur-md p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)] flex items-center gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-purple-100/80 text-[#6D28D9]">
            <Target className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#475569]">Average Score</p>
            <p className="mt-0.5 text-2xl font-extrabold text-[#0F172A] tabular-nums">{data.avgScore}%</p>
            <p className="text-[11px] text-[#64748B]">Accuracy benchmark</p>
          </div>
        </div>

        <div className="rounded-2xl border border-white/90 bg-white/90 backdrop-blur-md p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)] flex items-center gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-100/80 text-[#16A34A]">
            <Trophy className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#475569]">Best Score</p>
            <p className="mt-0.5 text-2xl font-extrabold text-[#0F172A] tabular-nums">{data.bestScore}%</p>
            <p className="text-[11px] text-[#64748B]">Peak cycle result</p>
          </div>
        </div>
      </div>

      {/* Permitted Inline Ad Strip on Analytics view */}
      <AdSlot variant="inline-strip" slotId="analytics-inline-strip" />

      <div className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
        <div className="flex items-center justify-between border-b border-indigo-100/70 pb-3 mb-4">
          <h3 className="text-sm font-extrabold text-[#0F172A]">Recent Challenge Completions</h3>
          <span className="rounded-full bg-indigo-50 px-3 py-0.5 text-xs font-semibold text-indigo-600">
            {data.byDay.length} Logged
          </span>
        </div>
        {data.byDay.length === 0 ? (
          <div className="rounded-2xl border border-indigo-100/70 bg-indigo-50/50 py-10 text-center">
            <p className="text-xs font-bold text-[#0F172A]">No completions yet</p>
            <p className="mt-1 text-xs text-[#64748B]">
              Finish Day 1 to populate your analytical progression.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {data.byDay.slice(-10).reverse().map((r) => (
              <div
                key={r.day}
                className="flex items-center gap-4 text-xs p-3.5 rounded-2xl border border-indigo-100/70 bg-indigo-50/30"
              >
                <span className="w-16 font-extrabold text-[#0F172A]">Day {r.day}</span>
                <div className="flex-1 min-w-0">
                  <ProgressBar value={Math.min(100, r.score)} size="sm" color="accent" />
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums ${
                    r.score >= 70 ? "bg-emerald-100/80 text-emerald-700" : "bg-indigo-50 text-[#2563EB]"
                  }`}
                >
                  {r.score}%
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

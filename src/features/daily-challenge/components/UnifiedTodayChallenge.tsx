"use client";

import { useEffect, useState } from "react";
import { CalendarCheck, Clock, Trophy } from "lucide-react";
import { GlobalLoader } from "@/components/shared/GlobalLoader";
import { getJSON, type StatusData, type WinnersData } from "../types";
import { TodayChallenge } from "./TodayChallenge";
import { Card, CardContent } from "@/components/ui/Card";
import { cn } from "@/lib/cn";
import { getChallengeDayFromDate } from "../schedule";

function formatDuration(sec: number) {
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m ${s}s`;
}

export function UnifiedTodayChallenge() {
  const [started, setStarted] = useState(false);
  const [status, setStatus] = useState<StatusData | null>(null);
  const [loading, setLoading] = useState(false);
  const [winners, setWinners] = useState<WinnersData | null>(null);
  const [winnersLoading, setWinnersLoading] = useState(false);

  // Compute schedule state during render (pure computation, no effect needed)
  const schedule = getChallengeDayFromDate(new Date());

  // Fetch yesterday's winners when in the active schedule period
  useEffect(() => {
    if (schedule.state !== "active") return;
    const targetDay = Math.max(1, (schedule.day ?? 1) - 1);
    let alive = true;
    void (async () => {
      setWinnersLoading(true);
      try {
        const data = await getJSON<WinnersData>(`/api/daily-challenge/winners?day=${targetDay}`);
        if (alive) setWinners(data);
      } catch {
        // Winners are optional - silently ignore
      } finally {
        if (alive) setWinnersLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [schedule]);

  const handleStart = async () => {
    setLoading(true);
    try {
      const data = await getJSON<StatusData>(`/api/daily-challenge/status`);
      setStatus(data);
    } catch {
      // Errors are surfaced via empty status state
    } finally {
      setLoading(false);
      setStarted(true);
    }
  };

  const isNotStarted = schedule.state === "not-started";
  const isComplete = schedule.state === "complete";
  const isActive = schedule.state === "active";

  const yesterdayDay = schedule.day ? Math.max(1, schedule.day - 1) : 1;

  return (
    <div className="space-y-6">
      {/* ========================================================================
          NOT YET STARTED - Before December 1 (Pre-Start Practice Mode)
          ======================================================================== */}
      {isNotStarted && !started && (
        <div className="mx-auto max-w-xl rounded-[20px] border border-indigo-100/80 bg-gradient-to-br from-indigo-50/90 via-purple-50/75 to-white/95 backdrop-blur-md p-8 sm:p-10 text-center shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] to-[#6D28D9] text-white shadow-md shadow-indigo-500/20">
            <Clock className="h-7 w-7" />
          </div>
          <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-white/90 border border-indigo-100 px-3.5 py-1 text-xs font-bold text-[#4F46E5]">
            Season Starting Soon
          </span>
          <h2 className="text-xl font-extrabold tracking-tight text-[#0F172A] sm:text-2xl">
            Not Yet Started
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#475569]">
            Daily Challenges begin on <strong className="text-[#0F172A]">December 1</strong>. Come back then to start your 30-day journey (Day 1 = Dec 1 through Day 30 = Dec 30).
          </p>
          {/* Pre-start unlock mode: keep the engine verifiable without crashing. */}
          <div className="mt-6 flex flex-col items-center gap-2">
            <button
              onClick={handleStart}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] px-8 py-3.5 text-sm font-bold text-white shadow-md shadow-indigo-500/25 hover:brightness-105 transition active:scale-[0.99] cursor-pointer"
            >
              <CalendarCheck className="h-4 w-4" />
              Practice in Pre-Start Mode
            </button>
            <p className="text-[11px] text-[#64748B]">Warm up on the next sequential challenge while preparing for December 1.</p>
          </div>
        </div>
      )}

      {/* ========================================================================
          CYCLE COMPLETE - After December 30 (return unlock mode)
          ======================================================================== */}
      {isComplete && !started && (
        <div className="mx-auto max-w-xl rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-8 sm:p-10 text-center shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] to-[#8B5CF6] text-white shadow-md shadow-indigo-500/20">
            <Trophy className="h-7 w-7" />
          </div>
          <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-100/80 px-3.5 py-1 text-xs font-bold text-emerald-700">
            Season Concluded
          </span>
          <h2 className="text-xl font-extrabold tracking-tight text-[#0F172A] sm:text-2xl">
            Challenge Cycle Complete
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#475569]">
            All 30 Daily Challenges (December 1 – 30) have concluded. Check the Analytics Report for your final results.
          </p>
          <div className="mt-6 flex justify-center">
            <button
              onClick={handleStart}
              className="inline-flex items-center gap-2 rounded-full bg-white/90 border border-indigo-200 px-8 py-3.5 text-sm font-bold text-indigo-700 shadow-xs hover:bg-indigo-50 transition active:scale-[0.99] cursor-pointer"
            >
              <CalendarCheck className="h-4 w-4" />
              Keep Practicing
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================
          ACTIVE - December 1 to 30: Start Gate or Active Challenge
          ======================================================================== */}
      {isActive && !started && (
        <div className="mx-auto max-w-xl rounded-[20px] border border-indigo-100/80 bg-gradient-to-br from-indigo-50/90 via-purple-50/75 to-white/95 backdrop-blur-md p-8 sm:p-10 text-center shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] via-[#6D28D9] to-[#C026D3] text-white shadow-lg shadow-indigo-500/25">
            <CalendarCheck className="h-8 w-8 text-white" />
          </div>
          <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-white/90 border border-indigo-100 px-3.5 py-1 text-xs font-bold text-[#4F46E5]">
            Day {schedule.day} of 30 Available Now
          </span>
          <h2 className="text-2xl font-extrabold tracking-tight text-[#0F172A]">
            Ready for Today&apos;s Challenge?
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#475569]">
            Today&apos;s technical challenge is ready. Once you begin, your live timer starts for speed leaderboard ranking.
          </p>
          <div className="mt-6 flex justify-center">
            <button
              onClick={handleStart}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] px-8 py-3.5 text-sm font-bold text-white shadow-md shadow-indigo-500/25 hover:brightness-105 transition active:scale-[0.99] cursor-pointer"
            >
              <CalendarCheck className="h-4 w-4" />
              Participate in Today&apos;s Challenge
            </button>
          </div>
        </div>
      )}

      {started && (
        <div>
          {loading || !status ? (
            <GlobalLoader variant="section" label="Loading today's challenge…" />
          ) : (
            <TodayChallenge
              initialDay={status.day}
              onOpenProgress={() => {}}
              started={true}
              onStart={handleStart}
            />
          )}
        </div>
      )}

      {/* ========================================================================
          YESTERDAY'S WINNERS - Top 10 Leaderboard (Active schedule only)
          ======================================================================== */}
      {isActive && winners && (
        <Card className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 pb-3 border-b border-indigo-100/70">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] to-[#6366F1] text-white shadow-sm">
                  <Trophy className="h-4 w-4" />
                </div>
                <h3 className="text-base font-bold text-[#1E1B4B]">Yesterday&apos;s Winners &middot; Top 10</h3>
              </div>
              <span className="text-[11px] font-semibold text-[#4F46E5] bg-indigo-50 px-3 py-1 rounded-full border border-indigo-100">
                Day {yesterdayDay} &middot; Finalized at 12:00 PM
              </span>
            </div>

            {winnersLoading ? (
              <div className="h-40 flex items-center justify-center">
                <GlobalLoader variant="section" label="Loading winners…" />
              </div>
            ) : (
              <div className="overflow-x-auto max-h-[520px]">
                {winners.winners.length === 0 ? (
                  <div className="rounded-2xl border border-indigo-100/70 bg-indigo-50/40 py-12 text-center">
                    <Trophy className="mx-auto h-10 w-10 text-indigo-300 mb-3" />
                    <p className="text-sm font-bold text-[#1E1B4B]">No winners evaluated yet</p>
                    <p className="mt-1 text-xs text-[#64748B] max-w-xs mx-auto">
                      Rankings finalize automatically at 12:00 PM the following day. Solve today&apos;s challenge to claim the crown!
                    </p>
                  </div>
                ) : (
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-indigo-100/70 text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                        <th className="pb-3 pr-4 w-12">Rank</th>
                        <th className="pb-3 pr-4">Candidate</th>
                        <th className="pb-3 pr-4 text-right">Score</th>
                        <th className="pb-3 pr-4 text-right">Time</th>
                        <th className="pb-3 pr-4 text-right">Submitted</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-indigo-100/50">
                      {winners.winners.map((w) => (
                        <tr key={w.userId} className="group hover:bg-indigo-50/40 transition-colors">
                          <td className="py-3 pr-4">
                            <span
                              className={cn(
                                "inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold",
                                w.rank === 1
                                  ? "bg-gradient-to-br from-[#2563EB] to-[#6366F1] text-white shadow-sm"
                                  : w.rank === 2
                                  ? "bg-indigo-100 text-[#4F46E5] border border-indigo-200"
                                  : w.rank === 3
                                  ? "bg-purple-100 text-[#6D28D9] border border-purple-200"
                                  : "bg-indigo-50/80 text-[#475569] border border-indigo-100",
                              )}
                            >
                              #{w.rank}
                            </span>
                          </td>
                          <td className="py-3 pr-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-[#4F46E5] font-bold text-xs border border-indigo-100">
                                {w.profile_image ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img src={w.profile_image} alt={w.name} className="h-full w-full rounded-full object-cover" />
                                ) : (
                                  w.name.charAt(0)
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-[#1E1B4B] truncate">{w.name}</p>
                                <p className="text-[11px] text-[#64748B] truncate">@{w.username}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 pr-4 text-right">
                            <span className="text-sm font-bold text-[#2563EB] tabular-nums">{w.score}</span>
                          </td>
                          <td className="py-3 pr-4 text-right">
                            <span className="text-xs text-[#475569] font-medium tabular-nums">{formatDuration(w.timeTakenSeconds)}</span>
                          </td>
                          <td className="py-3 pr-4 text-right">
                            <span className="text-xs text-[#64748B]">
                              {new Date(w.submittedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

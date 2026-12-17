"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Flame,
  Lock,
  Play,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import toast from "react-hot-toast";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { StatisticCard } from "@/components/ui/StatisticCard";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { apiFetch } from "@/lib/http";

interface DayDef {
  day: number;
  title: string;
  topic: string;
  difficulty: string;
  description: string;
  instructions?: string;
  xpReward: number;
}

interface ChallengeStatus {
  currentDay: number;
  completedDays: number[];
  totalDays: number;
  streak: number;
  dayDefinition: DayDef;
  stats?: { totalXp: number; completedCount: number };
}

interface WinnerRow {
  day: number;
  name: string;
  username?: string;
  timeTakenSeconds?: number;
  xpEarned?: number;
}

export function DailyChallengeContainer() {
  const [status, setStatus] = useState<ChallengeStatus | null>(null);
  const [winners, setWinners] = useState<WinnerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [solutionText, setSolutionText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadDay = async (day?: number) => {
    try {
      const qs = day ? `?day=${day}` : "";
      const [st, win] = await Promise.all([
        apiFetch<ChallengeStatus>(`/api/daily-challenge/status${qs}`),
        apiFetch<{ winners?: WinnerRow[] }>("/api/daily-challenge/winners").catch(() => ({ winners: [] })),
      ]);
      setStatus(st);
      setSelectedDay(day || st.currentDay || 1);
      setWinners(win.winners || []);
    } catch {
      toast.error("Could not load Daily Challenge.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    queueMicrotask(() => {
      void loadDay();
    });
  }, []);

  const handleStart = async () => {
    try {
      await apiFetch("/api/daily-challenge/start", {
        method: "POST",
        body: JSON.stringify({ day: selectedDay }),
      });
      setStartedAt(Date.now());
      toast.success(`Day ${selectedDay} challenge unlocked!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not start challenge.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!solutionText.trim()) return;
    setSubmitting(true);
    try {
      const sec = startedAt ? Math.max(5, Math.round((Date.now() - startedAt) / 1000)) : 45;
      const res = await apiFetch<{ correct?: boolean; xpEarned?: number; message?: string }>(
        "/api/daily-challenge/submit",
        {
          method: "POST",
          body: JSON.stringify({
            day: selectedDay,
            solutionText: solutionText.trim(),
            timeTakenSeconds: sec,
          }),
        },
      );
      toast.success(res.message || `Challenge solved! +${res.xpEarned ?? 60} XP`);
      setSolutionText("");
      setStartedAt(null);
      await loadDay(selectedDay);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Check your answer and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !status) {
    return (
      <PageWrapper title="Daily Challenge" subtitle="Loading 30-day momentum sprint...">
        <LoadingSkeleton className="h-72" />
      </PageWrapper>
    );
  }

  const completedSet = new Set(status.completedDays || []);
  const isCompleted = completedSet.has(selectedDay);
  const def = status.dayDefinition;

  return (
    <PageWrapper
      title="Daily Challenge"
      subtitle="Solve one logic or analytical puzzle per day across the 30-day momentum cycle."
      icon={<Zap className="h-5 w-5" />}
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatisticCard label="Active Day" value={`Day ${status.currentDay} / 30`} subtext="Sequential unlock" icon={<Sparkles className="h-5 w-5" />} tone="blue" />
        <StatisticCard label="Completed Days" value={status.completedDays?.length ?? 0} subtext="30-day cycle progress" icon={<CheckCircle2 className="h-5 w-5" />} tone="success" />
        <StatisticCard label="Challenge Streak" value={`${status.streak ?? 0} Days`} subtext="Daily consistency bonus" icon={<Flame className="h-5 w-5" />} tone="pink" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Active Day Workspace */}
        <Card className="lg:col-span-7 space-y-5" padding="lg">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Badge tone="blue">Day {def?.day ?? selectedDay}</Badge>
              <Badge tone="purple">{def?.topic || "Logic"}</Badge>
              <Badge tone="pink">+{def?.xpReward ?? 100} XP</Badge>
            </div>
            {isCompleted && <Badge tone="success">Solved</Badge>}
          </div>

          <div>
            <h2 className="text-xl font-extrabold text-[#111B55]">{def?.title || `Day ${selectedDay} Puzzle`}</h2>
            <p className="text-sm text-[#68739B] mt-2 leading-relaxed">{def?.description}</p>
            {def?.instructions && (
              <p className="text-xs text-[#68739B] mt-2 rounded-xl bg-[#F5F6FF] border border-[#E1E5F5] p-3">
                {def.instructions}
              </p>
            )}
          </div>

          {isCompleted ? (
            <div className="rounded-2xl border border-[#16B981]/25 bg-[#16B981]/10 p-4 flex items-center gap-3">
              <CheckCircle2 className="h-5 w-5 text-[#16B981] shrink-0" />
              <p className="text-sm font-semibold text-[#0F8C61]">
                You already solved Day {selectedDay}! Advance to the next unlocked day or review recent winners.
              </p>
            </div>
          ) : !startedAt ? (
            <Button onClick={handleStart}>
              <Play className="h-4 w-4" />
              <span>Start Day {selectedDay} Challenge</span>
            </Button>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Your Answer"
                placeholder="Type your final answer or concise reasoning..."
                value={solutionText}
                onChange={(e) => setSolutionText(e.target.value)}
                required
              />
              <Button type="submit" loading={submitting}>
                <span>Submit Solution</span>
              </Button>
            </form>
          )}
        </Card>

        {/* 30-Day Grid & Recent Solvers */}
        <div className="lg:col-span-5 space-y-6">
          <Card padding="md">
            <CardHeader title="30-Day Challenge Map" subtitle="Select any unlocked day" />
            <div className="grid grid-cols-6 gap-2">
              {Array.from({ length: 30 }, (_, i) => i + 1).map((d) => {
                const done = completedSet.has(d);
                const locked = d > status.currentDay && !done;
                const active = d === selectedDay;
                return (
                  <button
                    key={d}
                    type="button"
                    disabled={locked}
                    onClick={() => {
                      setStartedAt(null);
                      loadDay(d);
                    }}
                    className={`h-10 rounded-xl text-xs font-bold flex items-center justify-center border transition-all cursor-pointer tabular-nums ${
                      active
                        ? "bg-brand-gradient text-white border-transparent shadow-sm"
                        : done
                          ? "bg-[#16B981]/12 text-[#0F8C61] border-[#16B981]/30"
                          : locked
                            ? "bg-[#F5F6FF] text-[#68739B]/50 border-[#E1E5F5] cursor-not-allowed"
                            : "bg-white text-[#111B55] border-[#E1E5F5] hover:border-[#3185F6]"
                    }`}
                  >
                    {locked ? <Lock className="h-3.5 w-3.5" /> : d}
                  </button>
                );
              })}
            </div>
          </Card>

          <Card padding="md">
            <CardHeader title="Recent Daily Solvers" icon={<Trophy className="h-4 w-4" />} />
            {winners.length === 0 ? (
              <p className="text-xs text-[#68739B]">Be the first solver in today&apos;s cohort!</p>
            ) : (
              <div className="space-y-2">
                {winners.slice(0, 5).map((w, idx) => (
                  <div
                    key={`${w.day}-${idx}`}
                    className="flex items-center justify-between gap-2 rounded-xl bg-[#F5F6FF] px-3 py-2 text-xs"
                  >
                    <span className="font-bold text-[#111B55]">{w.name}</span>
                    <Badge tone="blue">Day {w.day}</Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </PageWrapper>
  );
}

export default DailyChallengeContainer;

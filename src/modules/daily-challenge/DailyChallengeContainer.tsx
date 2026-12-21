"use client";

import React, { useEffect, useState } from "react";
import {
  BarChart3,
  Calendar,
  CheckCircle2,
  Flame,
  Lock,
  Play,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import toast from "react-hot-toast";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { Tabs } from "@/components/ui/Tabs";
import { StatisticCard } from "@/components/ui/StatisticCard";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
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

interface ProgramResponse {
  program?: { title?: string; description?: string };
  days: DayDef[];
  completedDays: number[];
  totalDays: number;
}

interface ChallengeAnalytics {
  totalCompleted: number;
  totalDays: number;
  avgScore: number;
  bestScore: number;
  streak: number;
  totalXp: number;
  byDay: Array<{ day: number; score: number; correct: number; total: number; durationSec: number }>;
  weekly: Array<{ day: string; score: number }>;
}

export function DailyChallengeContainer() {
  const [tab, setTab] = useState("sprint");
  const [status, setStatus] = useState<ChallengeStatus | null>(null);
  const [winners, setWinners] = useState<WinnerRow[]>([]);
  const [program, setProgram] = useState<ProgramResponse | null>(null);
  const [analytics, setAnalytics] = useState<ChallengeAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [solutionText, setSolutionText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadDay = async (day?: number) => {
    try {
      const qs = day ? `?day=${day}` : "";
      const [st, win, prog, ana] = await Promise.all([
        apiFetch<ChallengeStatus>(`/api/daily-challenge/status${qs}`),
        apiFetch<{ winners?: WinnerRow[] }>("/api/daily-challenge/winners").catch(() => ({ winners: [] })),
        apiFetch<ProgramResponse>("/api/daily-challenge/program").catch(() => null),
        apiFetch<ChallengeAnalytics>("/api/daily-challenge/analytics").catch(() => null),
      ]);
      setStatus(st);
      setSelectedDay(day || st.currentDay || 1);
      setWinners(win.winners || []);
      if (prog) setProgram(prog);
      if (ana) setAnalytics(ana);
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

  const programCols: ColumnDef<DayDef>[] = [
    {
      key: "day",
      header: "Day",
      render: (r) => <span className="font-extrabold text-[#111B55] tabular-nums">Day {r.day}</span>,
    },
    {
      key: "title",
      header: "Challenge Topic",
      render: (r) => (
        <div>
          <p className="font-bold text-[#111B55]">{r.title}</p>
          <p className="text-xs text-[#68739B] line-clamp-1">{r.topic}</p>
        </div>
      ),
    },
    {
      key: "difficulty",
      header: "Difficulty",
      render: (r) => <Badge tone={r.difficulty === "Hard" ? "pink" : r.difficulty === "Easy" ? "success" : "blue"}>{r.difficulty}</Badge>,
    },
    {
      key: "xpReward",
      header: "Reward",
      align: "right",
      render: (r) => <span className="text-xs font-bold text-[#7138E8] tabular-nums">+{r.xpReward} XP</span>,
    },
    {
      key: "action",
      header: "Status",
      align: "right",
      render: (r) => {
        const done = completedSet.has(r.day);
        const locked = r.day > status.currentDay && !done;
        if (done) return <Badge tone="success">Solved</Badge>;
        if (locked) return <Badge tone="neutral">Locked</Badge>;
        return (
          <Button
            size="sm"
            variant="soft"
            onClick={() => {
              setStartedAt(null);
              void loadDay(r.day);
              setTab("sprint");
            }}
          >
            Open Day {r.day}
          </Button>
        );
      },
    },
  ];

  return (
    <PageWrapper
      title="Daily Challenge"
      subtitle="Solve one logic or analytical puzzle per day across the 30-day momentum cycle."
      icon={<Zap className="h-5 w-5" />}
      actions={
        <Tabs
          tabs={[
            { id: "sprint", label: "Active Sprint", icon: <Zap className="h-3.5 w-3.5" /> },
            { id: "program", label: "30-Day Program", icon: <Calendar className="h-3.5 w-3.5" /> },
            { id: "analytics", label: "Analytics", icon: <BarChart3 className="h-3.5 w-3.5" /> },
          ]}
          activeId={tab}
          onChange={setTab}
        />
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-3.5 gap-y-4">
        <StatisticCard label="Active Day" value={`Day ${status.currentDay} / 30`} subtext="Sequential unlock" icon={<Sparkles className="h-5 w-5" />} tone="blue" />
        <StatisticCard label="Completed Days" value={status.completedDays?.length ?? 0} subtext="30-day cycle progress" icon={<CheckCircle2 className="h-5 w-5" />} tone="success" />
        <StatisticCard label="Challenge Streak" value={`${status.streak ?? 0} Days`} subtext="Daily consistency bonus" icon={<Flame className="h-5 w-5" />} tone="pink" />
        <StatisticCard label="Challenge XP" value={`${analytics?.totalXp ?? status.stats?.totalXp ?? 0} XP`} subtext={`Avg ${analytics?.avgScore ?? 0}%`} icon={<Trophy className="h-5 w-5" />} tone="purple" />
      </div>

      {tab === "sprint" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-x-4 gap-y-5 items-stretch">
          <Card className="lg:col-span-7 flex flex-col justify-between space-y-5" padding="lg">
            <div className="space-y-5">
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
            </div>

            <div className="pt-4 border-t border-[#E1E5F5] flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#68739B]">
                Cycle Progress:{" "}
                <strong className="text-[#111B55] tabular-nums">
                  {status.completedDays?.length ?? 0}/{status.totalDays || 30} days solved
                </strong>
              </span>
              <span className="font-bold text-[#3185F6] tabular-nums">
                Active Day {selectedDay} · +{def?.xpReward ?? 100} XP
              </span>
            </div>
          </Card>

          <div className="lg:col-span-5 space-y-4 flex flex-col justify-between">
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
      )}

      {tab === "program" && (
        <Card padding="md">
          <CardHeader
            title={program?.program?.title || "30-Day Daily Challenge Curriculum"}
            subtitle={program?.program?.description || "Complete structured reasoning and technical puzzles sequentially."}
          />
          <DataTable
            columns={programCols}
            rows={program?.days || []}
            keyExtractor={(r) => r.day}
            emptyMessage="Daily challenge curriculum is currently syncing."
          />
        </Card>
      )}

      {tab === "analytics" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-x-4 gap-y-5 items-stretch">
          <Card className="lg:col-span-7 h-full flex flex-col justify-between" padding="md">
            <CardHeader title="Recent 7 Completed Challenges" subtitle="Accuracy & score progression" />
            {(analytics?.weekly?.length ?? 0) > 0 ? (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics?.weekly || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E1E5F5" />
                    <XAxis dataKey="day" tick={{ fontSize: 12, fill: "#68739B" }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: "#68739B" }} />
                    <Tooltip />
                    <Bar dataKey="score" fill="#3185F6" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-sm text-[#68739B] py-12 text-center">Complete your first daily challenge to chart your progress.</p>
            )}
          </Card>

          <Card className="lg:col-span-5" padding="md">
            <CardHeader title="Completed Log" subtitle={`${analytics?.totalCompleted ?? 0} of 30 days solved`} />
            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {(analytics?.byDay || []).length === 0 ? (
                <p className="text-xs text-[#68739B] py-8 text-center">No completed days recorded yet.</p>
              ) : (
                (analytics?.byDay || []).map((row) => (
                  <div key={row.day} className="flex items-center justify-between rounded-xl border border-[#E1E5F5] bg-[#F5F6FF]/60 px-3.5 py-2.5 text-xs">
                    <div>
                      <p className="font-bold text-[#111B55]">Day {row.day}</p>
                      <p className="text-[#68739B]">{row.correct}/{row.total} correct · {row.durationSec}s</p>
                    </div>
                    <Badge tone={row.score >= 70 ? "success" : "blue"}>{row.score}%</Badge>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      )}
    </PageWrapper>
  );
}

export default DailyChallengeContainer;

"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Award,
  BookOpen,
  Brain,
  CheckCircle2,
  Clock,
  Eye,
  Play,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Dropdown } from "@/components/ui/Dropdown";
import { Input } from "@/components/ui/Input";
import { StatisticCard } from "@/components/ui/StatisticCard";
import { LinearProgress } from "@/components/ui/Progress";
import { Tabs } from "@/components/ui/Tabs";
import { Modal } from "@/components/ui/Modal";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { apiFetch } from "@/lib/http";
import { AptitudeTopicsTab } from "@/modules/aptitude/AptitudeTopicsTab";
import { AptitudeLeaderboardTab } from "@/modules/aptitude/AptitudeLeaderboardTab";

interface AptitudeConfig {
  questionsPerMixedTest: number;
  questionsPerIndividualTest: number;
  difficulties?: Array<{ id: string; label: string; available: number }>;
  categories: Array<{
    id: string;
    name: string;
    topics: Array<{ id: number; name: string; subtopics: string[] }>;
  }>;
}

interface AptitudeAnalytics {
  completedTests: number;
  averageScore: number;
  bestScore: number;
  accuracy: number;
  speedMetrics?: { paceRating: string; avgSecondsPerQuestion: number };
  categoryBreakdown: Array<{ category: string; testsCompleted: number; accuracy: number; questions: number }>;
}

interface HistoryRow {
  id: number;
  name: string;
  topic: string;
  difficulty: string;
  score: number;
  accuracy: number;
  questions: number;
  correct: number;
  wrong: number;
  status: string;
  mode: string | null;
  canReview: boolean;
  createdAt: string;
}

interface QuestionItem {
  id: number;
  question: string;
  options: Record<string, string> | string[];
  topic?: string;
  difficulty?: string;
}

interface QuestionResultRow {
  id: number;
  question: string;
  selectedAnswer: string | null;
  correctAnswer: string;
  isCorrect: boolean;
  explanation?: string;
}

interface GradedResult {
  score: number;
  accuracy: number;
  correct: number;
  wrong: number;
  totalQuestions: number;
  xpEarned?: number;
  paceRating?: string;
  questionResults?: QuestionResultRow[];
}

interface AttemptReviewResponse {
  attempt: {
    id: number;
    name: string;
    topic: string;
    difficulty: string;
    createdAt: string;
  };
  summary: {
    totalQuestions: number;
    correctAnswers: number;
    wrongAnswers: number;
    score: number;
    accuracy: number;
    timeTakenSec: number;
    passed: boolean;
  };
  questionResults: QuestionResultRow[];
}

export function AptitudePage() {
  const [config, setConfig] = useState<AptitudeConfig | null>(null);
  const [analytics, setAnalytics] = useState<AptitudeAnalytics | null>(null);
  const [historyRows, setHistoryRows] = useState<HistoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("practice");

  // Practice setup
  const [mode, setMode] = useState<"MIXED" | "INDIVIDUAL">("MIXED");
  const [category, setCategory] = useState("Quantitative Aptitude");
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [selectedSubtopics, setSelectedSubtopics] = useState<string[]>([]);
  const [difficulty, setDifficulty] = useState("medium");
  const [timeMode, setTimeMode] = useState<"untimed" | "s30" | "s60">("untimed");
  const [starting, setStarting] = useState(false);

  // History filter + review modal
  const [historyFilter, setHistoryFilter] = useState("");
  const [historyModeFilter, setHistoryModeFilter] = useState("ALL");
  const [reviewModal, setReviewModal] = useState<AttemptReviewResponse | null>(null);
  const [loadingReview, setLoadingReview] = useState(false);

  // Active test state
  const [testId, setTestId] = useState<number | null>(null);
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [startedAt, setStartedAt] = useState<number>(0);
  const [timeLimitSec, setTimeLimitSec] = useState<number>(0);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<GradedResult | null>(null);
  const [resultFilter, setResultFilter] = useState<"all" | "wrong">("all");
  const autoSubmittedRef = useRef(false);

  const loadAll = async () => {
    try {
      const [cfg, ana, hist] = await Promise.all([
        apiFetch<AptitudeConfig>("/api/aptitude/practice"),
        apiFetch<AptitudeAnalytics>("/api/aptitude/analytics"),
        apiFetch<{ history: HistoryRow[] }>("/api/aptitude/history?limit=40").catch(() => ({ history: [] })),
      ]);
      setConfig(cfg);
      setAnalytics(ana);
      setHistoryRows(hist.history || []);
    } catch {
      toast.error("Could not load Aptitude Practice module.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    queueMicrotask(() => {
      void loadAll();
    });
  }, []);

  const handleSubmitRef = useRef<() => Promise<void>>(async () => {});

  const handleStart = async (override?: { mode?: "MIXED" | "INDIVIDUAL"; category?: string; topics?: string[] }) => {
    const useMode = override?.mode ?? mode;
    const useCategory = override?.category ?? category;
    const useTopics = override?.topics ?? selectedTopics;
    setStarting(true);
    setResult(null);
    setAnswers({});
    setQIdx(0);
    autoSubmittedRef.current = false;
    try {
      const res = await apiFetch<{
        testId: number;
        questions: QuestionItem[];
        timeLimitSec?: number;
      }>("/api/aptitude/practice", {
        method: "POST",
        body: JSON.stringify({
          mode: useMode,
          category: useMode === "INDIVIDUAL" ? useCategory : undefined,
          topics: useMode === "INDIVIDUAL" && useTopics.length > 0 ? useTopics : undefined,
          subtopics: useMode === "INDIVIDUAL" && selectedSubtopics.length > 0 ? selectedSubtopics : undefined,
          difficulty,
          timeMode,
        }),
      });
      setTestId(res.testId);
      setQuestions(res.questions || []);
      setStartedAt(Date.now());
      const limit = Number(res.timeLimitSec || 0);
      setTimeLimitSec(limit);
      setSecondsLeft(limit > 0 ? limit : null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not start test.");
    } finally {
      setStarting(false);
    }
  };

  const handleSubmit = async () => {
    if (!testId || submitting) return;
    setSubmitting(true);
    try {
      const elapsedSec = Math.max(10, Math.round((Date.now() - startedAt) / 1000));
      const payloadAnswers = questions.map((q) => ({
        questionId: q.id,
        selectedAnswer: answers[q.id] ?? null,
      }));
      const res = await apiFetch<GradedResult>(`/api/aptitude/tests/${testId}/submit`, {
        method: "POST",
        body: JSON.stringify({ answers: payloadAnswers, timeTakenSec: elapsedSec }),
      });
      setResult(res);
      setResultFilter("all");
      setTestId(null);
      setSecondsLeft(null);
      toast.success(`Graded: ${res.score}% (+${res.xpEarned ?? 0} XP)`);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not submit test.");
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    handleSubmitRef.current = handleSubmit;
  });

  useEffect(() => {
    if (!testId || secondsLeft === null) return;
    if (secondsLeft <= 0) {
      if (!autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        toast("Time limit reached — submitting your answers.");
        void handleSubmitRef.current();
      }
      return;
    }
    const timer = setInterval(() => {
      setSecondsLeft((s) => (s !== null ? Math.max(0, s - 1) : null));
    }, 1000);
    return () => clearInterval(timer);
  }, [testId, secondsLeft]);

  const handleOpenAttemptReview = async (id: number) => {
    setLoadingReview(true);
    try {
      const res = await apiFetch<AttemptReviewResponse>(`/api/aptitude/attempts/${id}`);
      setReviewModal(res);
    } catch {
      toast.error("Could not load detailed review for this attempt.");
    } finally {
      setLoadingReview(false);
    }
  };

  const toggleTopic = (tName: string) => {
    setSelectedTopics((prev) =>
      prev.includes(tName) ? prev.filter((x) => x !== tName) : [...prev, tName],
    );
  };

  const toggleSubtopic = (sub: string) => {
    setSelectedSubtopics((prev) =>
      prev.includes(sub) ? prev.filter((x) => x !== sub) : [...prev, sub],
    );
  };

  const filteredHistory = useMemo(() => {
    const q = historyFilter.trim().toLowerCase();
    return historyRows.filter((row) => {
      const modeOk = historyModeFilter === "ALL" || (row.mode || "").toUpperCase() === historyModeFilter;
      const qOk = !q || row.name.toLowerCase().includes(q) || row.topic.toLowerCase().includes(q);
      return modeOk && qOk;
    });
  }, [historyRows, historyFilter, historyModeFilter]);

  if (loading) {
    return (
      <PageWrapper title="Aptitude & Logical Drills" subtitle="Loading quantitative, logical, and verbal practice sets...">
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-3.5 gap-y-4">
            <LoadingSkeleton className="h-28" />
            <LoadingSkeleton className="h-28" />
            <LoadingSkeleton className="h-28" />
            <LoadingSkeleton className="h-28" />
          </div>
          <LoadingSkeleton className="h-80" />
        </div>
      </PageWrapper>
    );
  }

  // Active test runner view
  if (testId && questions.length > 0) {
    const q = questions[qIdx];
    const opts: Array<{ key: string; label: string }> = Array.isArray(q.options)
      ? q.options.map((o, idx) => ({ key: String.fromCharCode(65 + idx), label: String(o) }))
      : Object.entries(q.options || {}).map(([k, v]) => ({ key: k, label: String(v) }));
    const timerDisplay =
      secondsLeft !== null
        ? `${String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:${String(secondsLeft % 60).padStart(2, "0")}`
        : null;

    return (
      <PageWrapper
        title="Active Aptitude Sprint"
        subtitle={`Question ${qIdx + 1} of ${questions.length} · ${q.topic || "General"}`}
        actions={
          <div className="flex items-center gap-2">
            {timerDisplay && (
              <Badge tone={(secondsLeft ?? 999) < 60 ? "error" : "blue"}>
                <Clock className="h-3.5 w-3.5" /> {timerDisplay}
              </Badge>
            )}
            <Button variant="danger" size="sm" onClick={() => { setTestId(null); setSecondsLeft(null); }}>
              Exit Test
            </Button>
          </div>
        }
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-x-4 gap-y-5 items-start">
          <Card padding="lg" className="lg:col-span-8 space-y-6">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Badge tone="blue">{q.topic || "Aptitude"}</Badge>
                {q.difficulty && <Badge tone="purple">{q.difficulty}</Badge>}
              </div>
              <span className="text-xs font-bold text-[#68739B] tabular-nums">
                {Object.keys(answers).length}/{questions.length} answered
              </span>
            </div>
            <LinearProgress value={((qIdx + 1) / questions.length) * 100} height="sm" />
            <h2 className="text-lg font-bold text-[#111B55] leading-relaxed">{q.question}</h2>

            <div className="grid grid-cols-1 gap-3">
              {opts.map((opt) => {
                const chosen = answers[q.id] === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt.key }))}
                    className={`w-full text-left rounded-2xl border px-4 py-3.5 text-sm flex items-center gap-3 transition-all cursor-pointer ${
                      chosen
                        ? "border-[#3185F6] bg-[#EAF3FF] font-semibold text-[#111B55]"
                        : "border-[#E1E5F5] bg-white hover:bg-[#F5F6FF] text-[#111B55]"
                    }`}
                  >
                    <span
                      className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                        chosen ? "bg-[#3185F6] text-white" : "bg-[#F5F6FF] text-[#68739B]"
                      }`}
                    >
                      {opt.key}
                    </span>
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-[#E1E5F5]">
              <Button variant="outline" disabled={qIdx === 0} onClick={() => setQIdx((i) => Math.max(0, i - 1))}>
                Previous
              </Button>
              <div className="flex items-center gap-2">
                {qIdx < questions.length - 1 ? (
                  <Button onClick={() => setQIdx((i) => i + 1)}>Next Question</Button>
                ) : (
                  <Button loading={submitting} onClick={handleSubmit}>
                    Submit &amp; Grade
                  </Button>
                )}
              </div>
            </div>
          </Card>

          <Card padding="md" className="lg:col-span-4 space-y-4">
            <CardHeader
              title="Question Palette"
              subtitle={timeLimitSec > 0 ? `Timed budget: ${Math.round(timeLimitSec / 60)} min` : "Untimed self-paced mode"}
            />
            <div className="grid grid-cols-5 gap-2">
              {questions.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setQIdx(idx)}
                  className={`h-9 rounded-xl text-xs font-bold transition-all cursor-pointer tabular-nums ${
                    idx === qIdx
                      ? "bg-brand-gradient text-white shadow-sm"
                      : answers[item.id]
                        ? "bg-[#16B981]/15 text-[#0F8C61] border border-[#16B981]/30"
                        : "bg-[#F5F6FF] text-[#68739B] border border-[#E1E5F5]"
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
            <Button fullWidth loading={submitting} onClick={handleSubmit}>
              Finish &amp; Submit Early
            </Button>
          </Card>
        </div>
      </PageWrapper>
    );
  }

  const activeCategoryObj = config?.categories.find((c) => c.name === category);
  const availableSubtopics = activeCategoryObj?.topics
    .filter((t) => selectedTopics.length === 0 || selectedTopics.includes(t.name))
    .flatMap((t) => t.subtopics || [])
    .slice(0, 14) ?? [];

  const historyCols: ColumnDef<HistoryRow>[] = [
    {
      key: "name",
      header: "Assessment",
      render: (r) => (
        <div>
          <p className="font-bold text-[#111B55]">{r.name}</p>
          <p className="text-[11px] text-[#68739B]">{r.difficulty} · {r.mode || "MIXED"}</p>
        </div>
      ),
    },
    {
      key: "questions",
      header: "Result",
      align: "center",
      render: (r) => <span className="text-xs text-[#68739B] tabular-nums">{r.correct}/{r.questions}</span>,
    },
    {
      key: "score",
      header: "Score",
      align: "right",
      render: (r) => <Badge tone={r.score >= 75 ? "success" : "blue"}>{r.score}%</Badge>,
    },
    {
      key: "createdAt",
      header: "Date",
      align: "right",
      render: (r) => <span className="text-xs text-[#68739B]">{new Date(r.createdAt).toLocaleDateString()}</span>,
    },
    {
      key: "review",
      header: "",
      align: "right",
      render: (r) => (
        <Button
          size="sm"
          variant="soft"
          disabled={loadingReview}
          onClick={() => handleOpenAttemptReview(r.id)}
        >
          <Eye className="h-3.5 w-3.5" />
          <span>Review</span>
        </Button>
      ),
    },
  ];

  const visibleResults = (result?.questionResults || []).filter((qr) =>
    resultFilter === "wrong" ? !qr.isCorrect : true,
  );

  return (
    <PageWrapper
      title="Aptitude & Placement Drills"
      subtitle="Build speed and accuracy across Quantitative Aptitude, Logical Reasoning, and Verbal Ability."
      icon={<Brain className="h-5 w-5" />}
      actions={
        <Tabs
          tabs={[
            { id: "practice", label: "Practice Setup", icon: <Play className="h-3.5 w-3.5" /> },
            { id: "topics", label: "Topics Explorer", icon: <BookOpen className="h-3.5 w-3.5" /> },
            { id: "analytics", label: "Analytics & History", icon: <TrendingUp className="h-3.5 w-3.5" /> },
            { id: "leaderboard", label: "Leaderboard", icon: <Trophy className="h-3.5 w-3.5" /> },
          ]}
          activeId={tab}
          onChange={setTab}
        />
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-3.5 gap-y-4">
        <StatisticCard label="Tests Completed" value={analytics?.completedTests ?? 0} subtext="Server-graded sprints" icon={<Target className="h-5 w-5" />} tone="blue" />
        <StatisticCard label="Average Accuracy" value={`${analytics?.accuracy ?? 0}%`} subtext="Attempted questions" icon={<TrendingUp className="h-5 w-5" />} tone="purple" />
        <StatisticCard label="Best Score" value={`${analytics?.bestScore ?? 0}%`} subtext="Personal record" icon={<Award className="h-5 w-5" />} tone="success" />
        <StatisticCard label="Pace Rating" value={analytics?.speedMetrics?.paceRating ?? "Optimal"} subtext={`${analytics?.speedMetrics?.avgSecondsPerQuestion ?? 0}s / question`} icon={<Clock className="h-5 w-5" />} tone="pink" />
      </div>

      {result && (
        <Card tint="lavender" padding="md" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-2xl bg-brand-gradient text-white flex items-center justify-center">
                <Sparkles className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-[#111B55]">
                  Latest Sprint Score: {result.score}% ({result.correct}/{result.totalQuestions} correct)
                </h2>
                <p className="text-xs text-[#68739B]">
                  Accuracy {result.accuracy}% · +{result.xpEarned ?? 0} XP awarded
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant={resultFilter === "all" ? "primary" : "outline"}
                onClick={() => setResultFilter("all")}
              >
                All ({result.questionResults?.length ?? 0})
              </Button>
              <Button
                size="sm"
                variant={resultFilter === "wrong" ? "primary" : "outline"}
                onClick={() => setResultFilter("wrong")}
              >
                Mistakes ({(result.questionResults || []).filter((q) => !q.isCorrect).length})
              </Button>
              <Button size="sm" variant="outline" onClick={() => setResult(null)}>
                Dismiss
              </Button>
            </div>
          </div>
          {visibleResults.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 max-h-96 overflow-y-auto pr-1">
              {visibleResults.map((qr, i) => (
                <div key={`${qr.id}-${i}`} className="rounded-xl border border-[#E1E5F5] bg-white p-3.5 text-xs space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-bold text-[#111B55]">{i + 1}. {qr.question}</span>
                    {qr.isCorrect ? (
                      <CheckCircle2 className="h-4 w-4 text-[#16B981] shrink-0" />
                    ) : (
                      <XCircle className="h-4 w-4 text-[#EF476F] shrink-0" />
                    )}
                  </div>
                  <p className="text-[#68739B]">
                    Your answer: <span className="font-semibold text-[#111B55]">{qr.selectedAnswer || "Skipped"}</span> · Correct:{" "}
                    <span className="font-semibold text-[#16B981]">{qr.correctAnswer}</span>
                  </p>
                  {qr.explanation && (
                    <p className="rounded-lg bg-[#F5F6FF] px-2.5 py-1.5 text-[#68739B]">{qr.explanation}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {tab === "practice" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-x-4 gap-y-5 items-stretch">
          <Card className="lg:col-span-7 flex flex-col justify-between space-y-5" padding="md">
            <CardHeader
              title="Configure Your Aptitude Sprint"
              subtitle="Choose Mixed Placement Simulation (50 questions) or multi-topic Individual Drill (30 questions)."
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setMode("MIXED")}
                className={`rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                  mode === "MIXED"
                    ? "border-[#3185F6] bg-[#EAF3FF]/75"
                    : "border-[#E1E5F5] bg-white hover:bg-[#F5F6FF]"
                }`}
              >
                <Badge tone="blue">{config?.questionsPerMixedTest ?? 50} Questions</Badge>
                <p className="text-sm font-extrabold text-[#111B55] mt-2">Mixed Placement Mode</p>
                <p className="text-xs text-[#68739B] mt-1">Balanced Quant + Logical + Verbal simulation</p>
              </button>
              <button
                type="button"
                onClick={() => setMode("INDIVIDUAL")}
                className={`rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                  mode === "INDIVIDUAL"
                    ? "border-[#7138E8] bg-[#F0EBFF]/75"
                    : "border-[#E1E5F5] bg-white hover:bg-[#F5F6FF]"
                }`}
              >
                <Badge tone="purple">{config?.questionsPerIndividualTest ?? 30} Questions</Badge>
                <p className="text-sm font-extrabold text-[#111B55] mt-2">Individual Topic Mode</p>
                <p className="text-xs text-[#68739B] mt-1">Multi-topic &amp; subtopic focused drill</p>
              </button>
            </div>

            {mode === "INDIVIDUAL" && (
              <div className="space-y-4">
                <Dropdown
                  label="Category"
                  value={category}
                  onChange={(v) => {
                    setCategory(v);
                    setSelectedTopics([]);
                    setSelectedSubtopics([]);
                  }}
                  options={(config?.categories || []).map((c) => ({ value: c.name, label: c.name }))}
                />

                {activeCategoryObj && activeCategoryObj.topics.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#111B55]">Select Topics (leave empty for all)</span>
                      {selectedTopics.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setSelectedTopics([])}
                          className="text-[#3185F6] font-semibold cursor-pointer"
                        >
                          Clear ({selectedTopics.length})
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {activeCategoryObj.topics.map((t) => {
                        const active = selectedTopics.includes(t.name);
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => toggleTopic(t.name)}
                            className={`rounded-full px-3 py-1 text-xs font-semibold border transition-all cursor-pointer ${
                              active
                                ? "bg-brand-gradient text-white border-transparent"
                                : "bg-[#F5F6FF] text-[#68739B] border-[#E1E5F5] hover:border-[#3185F6]"
                            }`}
                          >
                            {t.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {availableSubtopics.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-xs font-bold text-[#68739B]">Optional Subtopic Focus</span>
                    <div className="flex flex-wrap gap-1.5">
                      {availableSubtopics.map((sub) => {
                        const active = selectedSubtopics.includes(sub);
                        return (
                          <button
                            key={sub}
                            type="button"
                            onClick={() => toggleSubtopic(sub)}
                            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold border cursor-pointer ${
                              active
                                ? "bg-[#7138E8] text-white border-transparent"
                                : "bg-white text-[#68739B] border-[#E1E5F5]"
                            }`}
                          >
                            {sub}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Dropdown
                label="Difficulty"
                value={difficulty}
                onChange={setDifficulty}
                options={(config?.difficulties || [
                  { id: "easy", label: "Easy", available: 0 },
                  { id: "medium", label: "Medium", available: 0 },
                  { id: "hard", label: "Hard", available: 0 },
                  { id: "mixed", label: "Mixed", available: 0 },
                ]).map((d) => ({
                  value: d.id,
                  label: d.available > 0 ? `${d.label} (${d.available} Qs)` : d.label,
                }))}
              />
              <Dropdown
                label="Timer Pace"
                value={timeMode}
                onChange={(v) => setTimeMode(v as "untimed" | "s30" | "s60")}
                options={[
                  { value: "untimed", label: "Untimed Practice" },
                  { value: "s60", label: "60s / question (Countdown)" },
                  { value: "s30", label: "30s / question (Speed Sprint)" },
                ]}
              />
            </div>

            <Button size="lg" loading={starting} onClick={() => handleStart()}>
              <Play className="h-4 w-4" />
              <span>Start {mode === "MIXED" ? "50-Question" : "30-Question"} Sprint</span>
            </Button>
          </Card>

          <Card className="lg:col-span-5 flex flex-col justify-between space-y-4" padding="md">
            <div>
              <CardHeader title="Category Mastery" subtitle="Accuracy across your completed aptitude domains" />
              <div className="space-y-4">
                {(analytics?.categoryBreakdown || []).map((cat) => (
                  <div key={cat.category} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs sm:text-sm">
                      <span className="font-bold text-[#111B55]">{cat.category}</span>
                      <span className="font-extrabold text-[#3185F6] tabular-nums">{cat.accuracy}%</span>
                    </div>
                    <LinearProgress value={cat.accuracy} />
                    <p className="text-[11px] text-[#68739B]">{cat.questions} questions graded</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-[#E1E5F5] grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl bg-[#EAF3FF]/75 border border-[#3185F6]/15 p-3">
                <p className="text-[11px] font-semibold text-[#68739B]">Mean Score</p>
                <p className="text-base font-extrabold text-[#111B55] tabular-nums mt-0.5">
                  {analytics?.averageScore ?? 0}%
                </p>
              </div>
              <div className="rounded-xl bg-[#F0EBFF]/75 border border-[#7138E8]/15 p-3">
                <p className="text-[11px] font-semibold text-[#68739B]">Target Pace</p>
                <p className="text-base font-extrabold text-[#111B55] tabular-nums mt-0.5">
                  {analytics?.speedMetrics?.avgSecondsPerQuestion ?? 0}s / Q
                </p>
              </div>
            </div>
          </Card>
        </div>
      )}

      {tab === "topics" && (
        <AptitudeTopicsTab
          onPracticeTopic={(catName, topicName) => {
            setMode("INDIVIDUAL");
            setCategory(catName);
            setSelectedTopics([topicName]);
            setTab("practice");
            void handleStart({ mode: "INDIVIDUAL", category: catName, topics: [topicName] });
          }}
        />
      )}

      {tab === "analytics" && (
        <Card padding="md" className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <CardHeader title="Aptitude Attempt History" subtitle="Click Review on any past sprint for full explanations" />
            <div className="flex flex-wrap items-center gap-2">
              <div className="w-56">
                <Input
                  placeholder="Filter topic or test..."
                  value={historyFilter}
                  onChange={(e) => setHistoryFilter(e.target.value)}
                />
              </div>
              {(["ALL", "MIXED", "INDIVIDUAL"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setHistoryModeFilter(m)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    historyModeFilter === m
                      ? "bg-brand-gradient text-white"
                      : "bg-[#F5F6FF] text-[#68739B] border border-[#E1E5F5]"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
          <DataTable
            columns={historyCols}
            rows={filteredHistory}
            keyExtractor={(r) => r.id}
            emptyMessage="Complete an aptitude sprint to view your attempt history."
          />
        </Card>
      )}

      {tab === "leaderboard" && <AptitudeLeaderboardTab />}

      <Modal
        open={Boolean(reviewModal)}
        onClose={() => setReviewModal(null)}
        title={reviewModal?.attempt.name || "Attempt Review"}
        subtitle={
          reviewModal
            ? `Score ${reviewModal.summary.score}% · ${reviewModal.summary.correctAnswers}/${reviewModal.summary.totalQuestions} correct`
            : ""
        }
        maxWidth="max-w-3xl"
      >
        {reviewModal && (
          <div className="space-y-3 max-h-[65vh] overflow-y-auto pr-1">
            {reviewModal.questionResults.length === 0 ? (
              <p className="text-sm text-[#68739B] text-center py-6">
                Question-by-question answers were not stored for this legacy attempt.
              </p>
            ) : (
              reviewModal.questionResults.map((qr, idx) => (
                <div key={`${qr.id}-${idx}`} className="rounded-xl border border-[#E1E5F5] bg-[#F5F6FF]/45 p-3.5 text-xs space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-bold text-[#111B55]">{idx + 1}. {qr.question}</span>
                    {qr.isCorrect ? (
                      <CheckCircle2 className="h-4 w-4 text-[#16B981] shrink-0" />
                    ) : (
                      <XCircle className="h-4 w-4 text-[#EF476F] shrink-0" />
                    )}
                  </div>
                  <p className="text-[#68739B]">
                    Your answer: <span className="font-semibold text-[#111B55]">{qr.selectedAnswer || "Skipped"}</span> · Correct:{" "}
                    <span className="font-semibold text-[#16B981]">{qr.correctAnswer}</span>
                  </p>
                  {qr.explanation && (
                    <p className="rounded-lg bg-white border border-[#E1E5F5] px-2.5 py-1.5 text-[#68739B]">{qr.explanation}</p>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </Modal>
    </PageWrapper>
  );
}

export default AptitudePage;

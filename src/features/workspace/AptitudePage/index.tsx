"use client";

import React, { useEffect, useState } from "react";
import {
  Award,
  Brain,
  CheckCircle2,
  Clock,
  Play,
  Sparkles,
  Target,
  TrendingUp,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Dropdown } from "@/components/ui/Dropdown";
import { StatisticCard } from "@/components/ui/StatisticCard";
import { LinearProgress } from "@/components/ui/Progress";
import { Tabs } from "@/components/ui/Tabs";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { apiFetch } from "@/lib/http";

interface AptitudeConfig {
  questionsPerMixedTest: number;
  questionsPerIndividualTest: number;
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
  recentTests: Array<{
    id: number;
    name: string;
    score: number;
    accuracy: number;
    questions: number;
    correct: number;
    status: string;
    created_at: string;
  }>;
}

interface QuestionItem {
  id: number;
  question: string;
  options: Record<string, string> | string[];
  topic?: string;
  difficulty?: string;
}

interface GradedResult {
  score: number;
  accuracy: number;
  correct: number;
  wrong: number;
  totalQuestions: number;
  xpEarned: number;
  paceRating?: string;
  questionResults?: Array<{
    id: number;
    question: string;
    selectedAnswer: string | null;
    correctAnswer: string;
    isCorrect: boolean;
    explanation?: string;
  }>;
}

export function AptitudePage() {
  const [config, setConfig] = useState<AptitudeConfig | null>(null);
  const [analytics, setAnalytics] = useState<AptitudeAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("practice");

  // Practice setup
  const [mode, setMode] = useState<"MIXED" | "INDIVIDUAL">("MIXED");
  const [category, setCategory] = useState("Quantitative Aptitude");
  const [selectedTopic, setSelectedTopic] = useState("");
  const [difficulty, setDifficulty] = useState("medium");
  const [timeMode, setTimeMode] = useState<"untimed" | "s30" | "s60">("untimed");
  const [starting, setStarting] = useState(false);

  // Active test state
  const [testId, setTestId] = useState<number | null>(null);
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [startedAt, setStartedAt] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<GradedResult | null>(null);

  const loadAll = async () => {
    try {
      const [cfg, ana] = await Promise.all([
        apiFetch<AptitudeConfig>("/api/aptitude/practice"),
        apiFetch<AptitudeAnalytics>("/api/aptitude/analytics"),
      ]);
      setConfig(cfg);
      setAnalytics(ana);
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

  const handleStart = async () => {
    setStarting(true);
    setResult(null);
    setAnswers({});
    setQIdx(0);
    try {
      const res = await apiFetch<{ testId: number; questions: QuestionItem[] }>("/api/aptitude/practice", {
        method: "POST",
        body: JSON.stringify({
          mode,
          category: mode === "INDIVIDUAL" ? category : undefined,
          topics: mode === "INDIVIDUAL" && selectedTopic ? [selectedTopic] : undefined,
          difficulty,
          timeMode,
        }),
      });
      setTestId(res.testId);
      setQuestions(res.questions || []);
      setStartedAt(Date.now());
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not start test.");
    } finally {
      setStarting(false);
    }
  };

  const handleSubmit = async () => {
    if (!testId) return;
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
      setTestId(null);
      toast.success(`Graded: ${res.score}% (+${res.xpEarned ?? 0} XP)`);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not submit test.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <PageWrapper title="Aptitude & Logical Drills" subtitle="Loading quantitative, logical, and verbal practice sets...">
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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

    return (
      <PageWrapper
        title="Active Aptitude Sprint"
        subtitle={`Question ${qIdx + 1} of ${questions.length} · ${q.topic || "General"}`}
        actions={
          <Button variant="danger" size="sm" onClick={() => setTestId(null)}>
            Exit Test
          </Button>
        }
      >
        <Card padding="lg" className="space-y-6">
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
      </PageWrapper>
    );
  }

  const activeCategoryObj = config?.categories.find((c) => c.name === category);
  const topicOptions = [
    { value: "", label: "All Topics in Category" },
    ...(activeCategoryObj?.topics || []).map((t) => ({ value: t.name, label: t.name })),
  ];

  const historyCols: ColumnDef<AptitudeAnalytics["recentTests"][number]>[] = [
    {
      key: "name",
      header: "Assessment",
      render: (r) => <span className="font-bold text-[#111B55]">{r.name}</span>,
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
      key: "created_at",
      header: "Date",
      align: "right",
      render: (r) => <span className="text-xs text-[#68739B]">{new Date(r.created_at).toLocaleDateString()}</span>,
    },
  ];

  return (
    <PageWrapper
      title="Aptitude & Placement Drills"
      subtitle="Build speed and accuracy across Quantitative Aptitude, Logical Reasoning, and Verbal Ability."
      icon={<Brain className="h-5 w-5" />}
      actions={
        <Tabs
          tabs={[
            { id: "practice", label: "Practice Setup" },
            { id: "analytics", label: "Analytics & History" },
          ]}
          activeId={tab}
          onChange={setTab}
        />
      }
    >
      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
                  Accuracy {result.accuracy}% · +{result.xpEarned} XP awarded
                </p>
              </div>
            </div>
            <Button size="sm" variant="outline" onClick={() => setResult(null)}>
              Dismiss
            </Button>
          </div>
          {result.questionResults && result.questionResults.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
              {result.questionResults.slice(0, 4).map((qr) => (
                <div key={qr.id} className="rounded-xl border border-[#E1E5F5] bg-white p-3.5 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#111B55] line-clamp-1">{qr.question}</span>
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
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {tab === "practice" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-7 space-y-5" padding="md">
            <CardHeader
              title="Configure Your Aptitude Sprint"
              subtitle="Choose Mixed Placement Simulation (50 questions) or Focused Topic Drill (30 questions)."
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
                <Badge tone="blue">50 Questions</Badge>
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
                <Badge tone="purple">30 Questions</Badge>
                <p className="text-sm font-extrabold text-[#111B55] mt-2">Individual Topic Mode</p>
                <p className="text-xs text-[#68739B] mt-1">Target one category or weak subtopic</p>
              </button>
            </div>

            {mode === "INDIVIDUAL" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Dropdown
                  label="Category"
                  value={category}
                  onChange={(v) => {
                    setCategory(v);
                    setSelectedTopic("");
                  }}
                  options={(config?.categories || []).map((c) => ({ value: c.name, label: c.name }))}
                />
                <Dropdown
                  label="Topic"
                  value={selectedTopic}
                  onChange={setSelectedTopic}
                  options={topicOptions}
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Dropdown
                label="Difficulty"
                value={difficulty}
                onChange={setDifficulty}
                options={[
                  { value: "easy", label: "Easy" },
                  { value: "medium", label: "Medium" },
                  { value: "hard", label: "Hard" },
                  { value: "mixed", label: "Mixed" },
                ]}
              />
              <Dropdown
                label="Timer Pace"
                value={timeMode}
                onChange={(v) => setTimeMode(v as "untimed" | "s30" | "s60")}
                options={[
                  { value: "untimed", label: "Untimed Practice" },
                  { value: "s60", label: "60s / question" },
                  { value: "s30", label: "30s / question (Speed)" },
                ]}
              />
            </div>

            <Button size="lg" loading={starting} onClick={handleStart}>
              <Play className="h-4 w-4" />
              <span>Start {mode === "MIXED" ? "50-Question" : "30-Question"} Sprint</span>
            </Button>
          </Card>

          <Card className="lg:col-span-5 space-y-4" padding="md">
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
          </Card>
        </div>
      ) : (
        <Card padding="md">
          <CardHeader title="Recent Aptitude Attempts" subtitle="Server-graded assessment log" />
          <DataTable
            columns={historyCols}
            rows={analytics?.recentTests || []}
            keyExtractor={(r) => r.id}
            emptyMessage="Complete an aptitude sprint to view your attempt history."
          />
        </Card>
      )}
    </PageWrapper>
  );
}

export default AptitudePage;

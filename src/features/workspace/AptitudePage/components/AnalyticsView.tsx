"use client";
import { useMemo } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  BarChart3,
  BrainCircuit,
  CheckCircle2,
  Clock,
  History,
  Layers,
  Target,
  TrendingUp,
  Trophy,
  Zap,
} from 'lucide-react';
import { GlobalLoader } from '@/components/shared/GlobalLoader';
import { DataState } from '@/components/shared/DataState';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { CircularProgress, ProgressBar } from '@/components/ui/Progress';
import { EmptyState } from '@/components/ui/EmptyState';
import { AdSlot } from '@/components/ads/AdSlot';
import { cn } from '@/lib/cn';
import type { LucideIcon } from 'lucide-react';
import type { useAptitude } from '@/hooks/useAptitude';

type AptitudeApi = ReturnType<typeof useAptitude>;

interface AnalyticsViewProps {
  apt: AptitudeApi;
}

interface StatTileProps {
  label: string;
  value: string | number;
  sub?: string;
  icon: LucideIcon;
  tone?: 'accent' | 'success' | 'warning' | 'danger';
}

interface AnalyticsTopicRow {
  topic: string;
  category?: string | null;
  questionsAttempted: number;
  correct: number;
  incorrect: number;
  accuracy: number;
  bestScore: number;
  lastAttempt?: string | null;
}

interface AnalyticsTrendRow {
  test: string;
  value: number;
}

interface AnalyticsCategoryRow {
  category: string;
  testsCompleted: number;
  questions: number;
  correct: number;
  wrong: number;
  unanswered: number;
  accuracy: number;
}

interface AnalyticsRecentTestRow {
  id: number;
  name: string;
  topic: string | null;
  difficulty: string | null;
  score: number | null;
  accuracy: number | null;
  questions: number | null;
  correct: number | null;
  wrong: number | null;
  duration: number;
  status: string;
  created_at: string;
}

interface SpeedMetricsPayload {
  totalDurationMinutes: number;
  avgDurationMinutes: number;
  avgSecondsPerQuestion: number;
  paceRating: string;
}

interface AptitudeAnalyticsPayload {
  totalTests: number;
  completedTests: number;
  averageScore: number;
  bestScore: number;
  totalQuestions: number;
  attemptedQuestions: number;
  correctAnswers: number;
  wrongAnswers: number;
  unansweredQuestions: number;
  accuracy: number;
  lastAttempt: string | null;
  speedMetrics?: SpeedMetricsPayload;
  topicPerformance: AnalyticsTopicRow[];
  categoryBreakdown: AnalyticsCategoryRow[];
  performanceTrend: AnalyticsTrendRow[];
  recentTests: AnalyticsRecentTestRow[];
}

function toAnalytics(raw: Record<string, unknown> | null): AptitudeAnalyticsPayload {
  const src = raw ?? {};
  const num = (v: unknown) => Number(v) || 0;
  const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
  const lastAttempt = typeof src.lastAttempt === 'string' && src.lastAttempt ? src.lastAttempt : null;
  const speedObj = src.speedMetrics && typeof src.speedMetrics === 'object' ? (src.speedMetrics as Record<string, unknown>) : null;
  return {
    totalTests: num(src.totalTests),
    completedTests: num(src.completedTests),
    averageScore: num(src.averageScore),
    bestScore: num(src.bestScore),
    totalQuestions: num(src.totalQuestions),
    attemptedQuestions: num(src.attemptedQuestions),
    correctAnswers: num(src.correctAnswers),
    wrongAnswers: num(src.wrongAnswers),
    unansweredQuestions: num(src.unansweredQuestions),
    accuracy: num(src.accuracy),
    lastAttempt,
    speedMetrics: speedObj
      ? {
          totalDurationMinutes: num(speedObj.totalDurationMinutes),
          avgDurationMinutes: num(speedObj.avgDurationMinutes),
          avgSecondsPerQuestion: num(speedObj.avgSecondsPerQuestion),
          paceRating: String(speedObj.paceRating || 'Optimal'),
        }
      : undefined,
    topicPerformance: arr<AnalyticsTopicRow>(src.topicPerformance),
    categoryBreakdown: arr<AnalyticsCategoryRow>(src.categoryBreakdown),
    performanceTrend: arr<AnalyticsTrendRow>(src.performanceTrend),
    recentTests: arr<AnalyticsRecentTestRow>(src.recentTests),
  };
}

function textFor(pct: number) {
  return pct >= 70 ? 'text-emerald-600' : pct >= 40 ? 'text-[#2563EB]' : 'text-rose-600';
}

function StatTile({ label, value, sub, icon: Icon, tone = 'accent' }: StatTileProps) {
  const toneClasses = {
    accent: 'bg-blue-100/80 text-[#2563EB]',
    success: 'bg-emerald-100/80 text-emerald-600',
    warning: 'bg-purple-100/80 text-purple-600',
    danger: 'bg-rose-100/80 text-rose-600',
  }[tone];

  return (
    <Card className="rounded-2xl border border-indigo-100/80 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
      <CardContent className="p-5 flex items-center gap-3.5">
        <span className={cn('w-11 h-11 shrink-0 rounded-full flex items-center justify-center', toneClasses)}>
          <Icon className="w-5 h-5" />
        </span>
        <div className="min-w-0">
          <p className="text-2xl font-extrabold text-[#0F172A] tabular-nums leading-none">{value}</p>
          <p className="text-[11px] uppercase tracking-wider text-[#64748B] font-bold mt-1.5">{label}</p>
          {sub && <p className="text-[11px] text-[#64748B] font-medium mt-0.5 truncate">{sub}</p>}
        </div>
      </CardContent>
    </Card>
  );
}

export default function AnalyticsView({ apt }: AnalyticsViewProps) {
  const { analytics, isLoading, setView, error, fetchAnalytics } = apt;

  const d = useMemo(() => toAnalytics(analytics), [analytics]);

  const topicPerformance = useMemo(
    () => (Array.isArray(d.topicPerformance) ? d.topicPerformance : []),
    [d.topicPerformance],
  );
  const performanceTrend = useMemo(
    () => (Array.isArray(d.performanceTrend) ? d.performanceTrend : []),
    [d.performanceTrend],
  );
  const recentTests = useMemo(
    () => (Array.isArray(d.recentTests) ? d.recentTests : []),
    [d.recentTests],
  );
  const sortedTopics = useMemo(
    () => [...topicPerformance].sort((a, b) => (b.accuracy ?? 0) - (a.accuracy ?? 0)),
    [topicPerformance],
  );
  const categoryBreakdown = useMemo(
    () => (Array.isArray(d.categoryBreakdown) ? d.categoryBreakdown : []),
    [d.categoryBreakdown],
  );

  if (isLoading && !analytics) {
    return <GlobalLoader variant="section" label="Loading analytics…" />;
  }

  if (error && !analytics) {
    return (
      <DataState
        isError
        errorTitle="Could not load analytics"
        errorMessage={error}
        onRetry={() => fetchAnalytics()}
      />
    );
  }

  const hasData = d.completedTests > 0 || topicPerformance.length > 0;
  const completedTests = d.completedTests ?? 0;
  const bestScore = d.bestScore ?? 0;
  const averageScore = d.averageScore ?? 0;
  const accuracy = d.accuracy ?? 0;
  const totalQuestions = d.totalQuestions ?? 0;
  const attemptedQuestions = d.attemptedQuestions ?? 0;
  const correctAnswers = d.correctAnswers ?? 0;
  const wrongAnswers = d.wrongAnswers ?? 0;
  const unanswered = d.unansweredQuestions ?? 0;

  // Strongest = the top topic that clears the 75% accuracy bar; Focus Areas
  // = every topic still below 50% accuracy (repeated mistakes), worst first.
  const strongestTopic = sortedTopics.find((t) => (t.accuracy ?? 0) >= 75) ?? null;
  const focusTopics = [...topicPerformance]
    .filter((t) => (t.accuracy ?? 0) < 50 && (t.questionsAttempted ?? 0) > 0)
    .sort((a, b) => (a.accuracy ?? 0) - (b.accuracy ?? 0))
    .slice(0, 4);

  const activeTests = performanceTrend;
  /** The trend is drawn on a fixed 0-30 mark scale. */
  const TREND_MAX = 30;

  const lastAttemptLabel = d.lastAttempt
    ? new Date(d.lastAttempt).toLocaleDateString(undefined, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : null;

  const answerRate = totalQuestions > 0 ? Math.round((attemptedQuestions / totalQuestions) * 100) : 0;

  if (!hasData) {
    return (
      <div className="space-y-6 fade-in">
        <Card className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
          <CardContent className="p-8">
            <EmptyState
              icon={BrainCircuit}
              title="No aptitude data yet"
              description="Complete your first practice test and this dashboard will fill in with your real scores, topic performance and progress."
              action={
                <Button variant="gradient" onClick={() => setView('practice')}>
                  <Zap className="w-4 h-4 fill-current" /> Start Practice
                </Button>
              }
            />
          </CardContent>
        </Card>
      </div>
    );
  }

  const lowestCategory = [...categoryBreakdown]
    .filter((c) => (c.questions ?? 0) > 0)
    .sort((a, b) => (a.accuracy ?? 0) - (b.accuracy ?? 0))[0] ?? null;

  const recommendedFocusLabel = focusTopics[0]?.topic
    ? `${focusTopics[0].topic} (${focusTopics[0].accuracy ?? 0}% accuracy)`
    : lowestCategory
    ? `${lowestCategory.category} (${lowestCategory.accuracy ?? 0}% accuracy)`
    : 'Timed Mixed Marathon (50 Questions)';

  return (
    <div className="space-y-6 fade-in">
      {/* ── Top 4-Column KPI Summary Strip (3 Frosted + 1 Spotlight Gradient) ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#2563EB] via-[#6D28D9] to-[#C026D3] p-5 text-white shadow-[0_10px_30px_rgba(79,70,229,0.24)] flex items-center gap-3.5">
          <svg
            aria-hidden="true"
            viewBox="0 0 96 48"
            className="pointer-events-none absolute -bottom-1 right-1 h-14 w-24 text-white/15"
            fill="currentColor"
          >
            <rect x="8" y="28" width="12" height="20" rx="3" />
            <rect x="26" y="20" width="12" height="28" rx="3" />
            <rect x="44" y="13" width="12" height="35" rx="3" />
            <rect x="62" y="5" width="12" height="43" rx="3" />
          </svg>
          <span className="w-11 h-11 shrink-0 rounded-full bg-white/20 flex items-center justify-center text-white relative z-10">
            <Trophy className="w-5 h-5" />
          </span>
          <div className="min-w-0 relative z-10">
            <p className="text-2xl font-extrabold tabular-nums leading-none">{averageScore}%</p>
            <p className="text-[11px] uppercase tracking-wider text-white/85 font-bold mt-1.5">Aptitude Pillar</p>
            <p className="text-[11px] text-white/80 font-medium mt-0.5 truncate">Best {bestScore}% · {completedTests} tests</p>
          </div>
        </div>

        <StatTile
          label="Overall Accuracy"
          value={`${accuracy}%`}
          sub={`${correctAnswers} correct of ${attemptedQuestions}`}
          icon={Target}
          tone="accent"
        />

        <StatTile
          label="Problems Solved"
          value={attemptedQuestions}
          sub={`${answerRate}% completion of ${totalQuestions}`}
          icon={CheckCircle2}
          tone="success"
        />

        <StatTile
          label="Avg Speed / Question"
          value={d.speedMetrics?.avgSecondsPerQuestion ? `${d.speedMetrics.avgSecondsPerQuestion}s` : '—'}
          sub={d.speedMetrics?.paceRating ? `Pace: ${d.speedMetrics.paceRating}` : `${completedTests} completed mocks`}
          icon={Clock}
          tone="warning"
        />
      </div>

      {/* ── Recommended Focus Category Spotlight Banner ── */}
      <div className="rounded-[20px] border border-indigo-100/80 bg-gradient-to-br from-indigo-50/90 via-purple-50/75 to-white/95 p-5 sm:p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white shadow-sm shadow-indigo-500/25">
            <Zap className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
              Recommended Focus Area
            </p>
            <h3 className="text-base font-extrabold text-[#0F172A] truncate">
              {recommendedFocusLabel}
            </h3>
            <p className="text-xs text-[#475569] mt-0.5">
              Sharpening your weakest reasoning pattern lifts both speed and your CareerScore Aptitude pillar.
            </p>
          </div>
        </div>
        <Button
          size="sm"
          variant="gradient"
          onClick={() => setView('practice')}
          className="shrink-0 w-full sm:w-auto"
        >
          Practice Now →
        </Button>
      </div>

      {/* ── Headline ── */}
      <div className="relative overflow-hidden rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md p-6 sm:p-7 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
        <div className="relative flex flex-col sm:flex-row items-center gap-6">
          <div className="shrink-0">
            <CircularProgress value={averageScore} size={124} strokeWidth={11} label="Avg Score" />
          </div>
          <div className="flex-1 min-w-0 text-center sm:text-left">
            <h2 className="text-2xl font-extrabold text-[#0F172A] tracking-tight leading-snug">Aptitude Performance Summary</h2>
            <p className="text-sm font-medium text-[#475569] mt-1">
              {completedTests} completed test{completedTests === 1 ? '' : 's'} · {totalQuestions} questions evaluated
              {lastAttemptLabel ? ` · last ${lastAttemptLabel}` : ''}
            </p>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-3.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
                <Trophy className="w-3.5 h-3.5" /> Best {bestScore}%
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#2563EB]">
                <Target className="w-3.5 h-3.5" /> {accuracy}% accuracy
              </span>
              {strongestTopic && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100/80 px-3 py-1 text-xs font-bold text-emerald-700 max-w-[240px]">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Strong: {strongestTopic.topic}</span>
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Counters ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <StatTile
          label="Completed Tests"
          value={completedTests}
          sub={d.totalTests > completedTests ? `${d.totalTests} started` : undefined}
          icon={CheckCircle2}
          tone="success"
        />
        <StatTile label="Best Score" value={`${bestScore}%`} icon={Award} tone="accent" />
        <StatTile
          label="Questions Answered"
          value={attemptedQuestions}
          sub={`${answerRate}% of ${totalQuestions} shown`}
          icon={Activity}
          tone="warning"
        />
        <StatTile
          label="Unanswered"
          value={unanswered}
          sub={`${wrongAnswers} answered incorrectly`}
          icon={unanswered > 0 ? AlertTriangle : CheckCircle2}
          tone={unanswered > 0 ? 'danger' : 'success'}
        />
      </div>

      {/* ── Speed & Pacing Telemetry ── */}
      {d.speedMetrics && d.speedMetrics.avgSecondsPerQuestion > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <StatTile
            label="Average Pace"
            value={`${d.speedMetrics.avgSecondsPerQuestion}s`}
            sub="per question"
            icon={Clock}
            tone="accent"
          />
          <StatTile
            label="Pacing Cadence"
            value={d.speedMetrics.paceRating}
            sub="interview benchmark"
            icon={Activity}
            tone="success"
          />
          <StatTile
            label="Total Practice Time"
            value={`${d.speedMetrics.totalDurationMinutes} min`}
            sub="cumulative time"
            icon={Clock}
            tone="accent"
          />
          <StatTile
            label="Average Test Time"
            value={`${d.speedMetrics.avgDurationMinutes} min`}
            sub="per session"
            icon={History}
            tone="accent"
          />
        </div>
      )}

      {/* ── Top Inline Ad Strip ── */}
      <AdSlot variant="inline-strip" slotId="analytics-top-strip" />

      {/* ── Trend + accuracy split ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)] lg:col-span-2">
          <CardHeader className="p-6 border-b border-indigo-100/70">
            <CardTitle className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
              <TrendingUp className="w-5 h-5 text-[#4F46E5]" /> Performance Trend
              <span className="text-xs text-[#64748B] font-normal">marks per test · out of 30</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {activeTests.length === 0 ? (
              <EmptyState
                compact
                icon={TrendingUp}
                title="No trend data yet"
                description="Each bar appears here once you complete a 30-question (Individual Topic) practice test."
              />
            ) : (
              <>
                <div className="flex gap-2">
                  {/* Fixed 0-30 y-axis with gridlines every 10 marks */}
                  <div className="relative h-36 w-7 shrink-0">
                    {[30, 20, 10, 0].map((v, i) => (
                      <span
                        key={`axis-${v}`}
                        className="absolute right-0 -translate-y-1/2 text-[10px] font-mono font-semibold text-[#64748B] leading-none"
                        style={{ top: `${(i / 3) * 100}%` }}
                      >
                        {v}
                      </span>
                    ))}
                  </div>
                  <div className="relative h-36 flex-1">
                    {[0, 1, 2, 3].map((i) => (
                      <div
                        key={`grid-${i}`}
                        className="absolute inset-x-0 border-t border-dashed border-indigo-100"
                        style={{ top: `${(i / 3) * 100}%` }}
                      />
                    ))}
                    <div className="relative flex h-full items-end gap-2">
                      {activeTests.map((t) => {
                        const v = t.value ?? 0;
                        const height = (v / TREND_MAX) * 100;
                        const isLatest = t === activeTests[activeTests.length - 1];
                        return (
                          <div key={t.test} className="flex h-full flex-1 flex-col justify-end group min-w-0">
                            <span
                              className={cn(
                                'mb-1 text-center text-[10px] font-bold tabular-nums',
                                v > 0 ? 'text-[#475569] group-hover:text-[#0F172A]' : 'text-transparent',
                              )}
                            >
                              {v}
                            </span>
                            <div
                              className={cn(
                                'w-full rounded-t-lg transition-all duration-500',
                                v === 0
                                  ? 'bg-indigo-100/60'
                                  : 'bg-gradient-to-t from-[#2563EB] via-[#6366F1] to-[#A855F7]',
                                isLatest && v > 0 && 'ring-2 ring-indigo-300',
                              )}
                              style={{ height: `${Math.max(height, v > 0 ? 4 : 1)}%` }}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
                {/* Test labels under each bar */}
                <div className="flex gap-2 pl-9 mt-1.5">
                  {activeTests.map((t) => (
                    <span key={`label-${t.test}`} className="flex-1 min-w-0 truncate text-center text-[10px] text-[#64748B] font-medium">
                      {t.test}
                    </span>
                  ))}
                </div>
                <p className="text-xs text-[#64748B] mt-3 font-medium">
                  Each bar shows the marks you scored on a completed 30-question Individual Topic test.
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <div className="flex flex-col gap-5">
          <Card className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
            <CardHeader className="p-6 border-b border-indigo-100/70">
              <CardTitle className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
                <BarChart3 className="w-5 h-5 text-[#4F46E5]" /> Answer Breakdown
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              {totalQuestions === 0 ? (
                <EmptyState compact icon={BarChart3} title="No answers yet" />
              ) : (
                <>
                  {[
                    { label: 'Correct', value: correctAnswers, cls: 'bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7]' },
                    { label: 'Incorrect', value: wrongAnswers, cls: 'bg-rose-500' },
                    { label: 'Unanswered', value: unanswered, cls: 'bg-slate-400' },
                  ].map((row) => {
                    const pct = totalQuestions > 0 ? Math.round((row.value / totalQuestions) * 100) : 0;
                    return (
                      <div key={row.label} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span className="text-[#0F172A]">{row.label}</span>
                          <span className="text-[#64748B] font-mono tabular-nums">
                            {row.value} · {pct}%
                          </span>
                        </div>
                        <div className="h-2.5 w-full rounded-full bg-indigo-100/70 overflow-hidden">
                          <div className={cn('h-full rounded-full transition-all duration-700', row.cls)} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </>
              )}
            </CardContent>
          </Card>
          <AdSlot variant="sidebar-box" slotId="analytics-secondary-box" className="max-w-none w-full" />
        </div>
      </div>

      {/* ── Category Test Breakdown ── */}
      <Card className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
        <CardHeader className="p-6 border-b border-indigo-100/70">
          <CardTitle className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
            <Layers className="w-5 h-5 text-[#4F46E5]" /> Category Test Breakdown
            <span className="text-xs text-[#64748B] font-normal">how you perform across each section</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          {categoryBreakdown.length === 0 ? (
            <EmptyState
              compact
              icon={Layers}
              title="No category data yet"
              description="Section accuracy is recorded every time you complete a test."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {categoryBreakdown.map((c) => {
                const pct = c.accuracy ?? 0;
                const hasQuestions = (c.questions ?? 0) > 0;
                return (
                  <div key={c.category} className="rounded-2xl border border-indigo-100/80 bg-white/85 p-4 shadow-xs">
                    <div className="flex items-center justify-between gap-3 mb-2.5">
                      <span className="text-sm font-bold text-[#0F172A] truncate">{c.category}</span>
                      <span className="shrink-0 inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-600 tabular-nums">
                        {c.testsCompleted} test{c.testsCompleted === 1 ? '' : 's'}
                      </span>
                    </div>
                    <ProgressBar value={hasQuestions ? pct : 0} size="sm" color="accent" />
                    <div className="flex items-center justify-between mt-2 text-[11px] font-semibold tabular-nums">
                      <span className="text-[#64748B]">
                        {hasQuestions ? `${c.correct}/${c.questions} correct` : 'No questions yet'}
                      </span>
                      <span className={cn('font-mono font-bold', hasQuestions ? textFor(pct) : 'text-slate-400')}>
                        {hasQuestions ? `${pct}%` : '—'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Topic performance ── */}
      <Card className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
        <CardHeader className="p-6 border-b border-indigo-100/70">
          <CardTitle className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
            <Target className="w-5 h-5 text-[#4F46E5]" /> Individual Topic Performance
            <span className="text-xs text-[#64748B] font-normal">from your completed tests</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          {sortedTopics.length === 0 ? (
            <EmptyState
              compact
              icon={Target}
              title="No topic data yet"
              description="Topic accuracy is recorded once you complete a test."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {sortedTopics.map((t) => {
                const pct = t.accuracy ?? 0;
                return (
                  <div key={t.topic} className="rounded-2xl border border-indigo-100/80 bg-white/85 p-4">
                    <div className="flex items-center justify-between gap-3 mb-2">
                      <span className="text-sm font-bold text-[#0F172A] truncate">{t.topic}</span>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-xs text-[#64748B] font-semibold tabular-nums">
                          {t.correct}/{t.questionsAttempted}
                        </span>
                        <span className={cn('text-xs font-mono font-bold tabular-nums w-10 text-right', textFor(pct))}>
                          {pct}%
                        </span>
                      </div>
                    </div>
                    <ProgressBar value={pct} size="sm" color="accent" />
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Strengths / focus ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="rounded-[20px] border border-emerald-200/80 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
          <CardHeader className="p-6 border-b border-emerald-100/70">
            <CardTitle className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" /> Verified Strongest Topic
              <span className="text-xs text-[#64748B] font-normal">75%+ accuracy</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {strongestTopic ? (
              <>
                <p className="text-xl font-extrabold text-[#0F172A] truncate">{strongestTopic.topic}</p>
                <div className="flex items-center gap-3 mt-2.5">
                  <ProgressBar value={strongestTopic.accuracy ?? 0} size="sm" color="accent" className="flex-1" />
                  <span className="text-sm font-mono font-bold text-emerald-600 tabular-nums">
                    {strongestTopic.accuracy ?? 0}%
                  </span>
                </div>
                <p className="text-xs text-[#475569] mt-2 font-medium">
                  {strongestTopic.correct}/{strongestTopic.questionsAttempted} correct · best {strongestTopic.bestScore ?? 0}%
                </p>
              </>
            ) : (
              <div>
                <p className="text-sm font-bold text-[#0F172A]">
                  {sortedTopics[0] ? `${sortedTopics[0].accuracy ?? 0}% best so far` : 'No topics recorded yet'}
                </p>
                <p className="text-xs text-[#64748B] mt-1.5 font-medium leading-relaxed">
                  No topic has crossed 75% accuracy yet. Keep drilling your best areas to lock in a signature strength.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-[20px] border border-rose-200/80 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
          <CardHeader className="p-6 border-b border-rose-100/70">
            <CardTitle className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
              <AlertTriangle className="w-5 h-5 text-rose-500" /> Priority Focus Areas
              <span className="text-xs text-[#64748B] font-normal">below 50% accuracy</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {focusTopics.length > 0 ? (
              <div className="space-y-3.5">
                {focusTopics.map((t) => {
                  const pct = t.accuracy ?? 0;
                  return (
                    <div key={t.topic}>
                      <div className="flex items-center justify-between gap-3 mb-1.5">
                        <span className="text-sm font-bold text-[#0F172A] truncate">{t.topic}</span>
                        <span className="rounded-full bg-rose-100/80 px-2.5 py-0.5 text-[11px] font-bold text-rose-600 tabular-nums shrink-0">
                          {pct}%
                        </span>
                      </div>
                      <ProgressBar value={pct} size="sm" color="accent" className="flex-1" />
                      <p className="text-[11px] text-[#64748B] mt-1 font-medium">
                        {t.incorrect} answered incorrectly out of {t.questionsAttempted} · repeated mistake pattern
                      </p>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-[#64748B] font-medium leading-relaxed">
                {sortedTopics.length === 0
                  ? 'Complete a test to reveal the topics that need your attention.'
                  : 'No topic is below 50% right now - solid balance. Keep pushing every topic past 75%.'}
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Recent tests ── */}
      <Card className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
        <CardHeader className="p-6 border-b border-indigo-100/70">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
              <History className="w-5 h-5 text-[#4F46E5]" /> Recent Practice Sessions
            </CardTitle>
            <Button
              variant="ai"
              size="xs"
              onClick={() => setView('history')}
            >
              View all →
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-6">
          {recentTests.length === 0 ? (
            <EmptyState compact icon={History} title="No tests yet" />
          ) : (
            <div className="space-y-2.5">
              {recentTests.slice(0, 8).map((t) => {
                const score = t.score ?? 0;
                const inProgress = t.status !== 'completed';
                return (
                  <div
                    key={t.id}
                    className="flex flex-wrap items-center justify-between gap-3.5 p-4 rounded-2xl border border-indigo-100/80 bg-white/85 hover:border-indigo-200 hover:bg-indigo-50/30 transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-[#0F172A] truncate">{t.name || 'Aptitude Practice'}</p>
                        {inProgress && (
                          <span className="inline-flex items-center rounded-full bg-amber-100/80 px-2.5 py-0.5 text-[10px] font-semibold text-amber-700">
                            In progress
                          </span>
                        )}
                        {t.difficulty && (
                          <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-semibold text-indigo-600 capitalize">
                            {t.difficulty}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#64748B] mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-medium">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3 text-indigo-400" />
                          {t.created_at ? new Date(t.created_at).toLocaleDateString() : '-'}
                        </span>
                        <span>·</span>
                        <span>
                          {t.correct ?? 0}/{t.questions ?? 0} correct
                        </span>
                        {t.duration > 0 && (
                          <>
                            <span>·</span>
                            <span>{t.duration} min</span>
                          </>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <ProgressBar value={score} size="sm" color="accent" className="w-24" />
                      <span className={cn('text-sm font-mono font-bold tabular-nums w-12 text-right', textFor(score))}>
                        {score}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Actions ── */}
      <div className="flex flex-wrap justify-center gap-3.5 pb-4">
        <Button
          variant="gradient"
          onClick={() => setView('practice')}
        >
          <Zap className="w-4 h-4 fill-current" /> Start Practice
        </Button>
        <Button
          variant="secondary"
          onClick={() => setView('history')}
        >
          <History className="w-4 h-4" /> View History
        </Button>
      </div>
    </div>
  );
}

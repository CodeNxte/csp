"use client";
/**
 * Dedicated Aptitude History page.
 *
 * Shows ONLY aptitude practice attempt records: Practice mode (Mixed /
 * Individual Topic-Subtopic), difficulty, topics, score, accuracy %, time
 * taken and date - with a per-attempt "View Report" action that loads the
 * stored answer review from /api/aptitude/attempts/:id.
 */
import { useMemo, useState } from 'react';
import {
  Brain,
  BookOpen,
  Calendar,
  ClipboardList,
  FileText,
  Filter,
  RotateCcw,
  Shuffle,
  Timer,
} from 'lucide-react';
import { CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { DataState } from '@/components/shared/DataState';
import { AdSlot } from '@/components/ads/AdSlot';
import { cn } from '@/lib/cn';
import { aptitudeService } from '@/services/aptitude.service';
import { apiErrorMessage } from '@/lib/http';
import { useQuery } from '@tanstack/react-query';

interface HistoryRow {
  id: number;
  name: string;
  topic: string;
  difficulty: string;
  date: string | Date | null;
  createdAt: string | Date;
  totalQuestions: number;
  timeTaken: number;
  score: number;
  accuracy: number;
  status: string;
  canReview: boolean;
  mode: string | null;
  category: string | null;
  topics: string[];
}

interface QuestionResult {
  questionId: number;
  index: number;
  question: string;
  options?: string[];
  userAnswer: string | null;
  correctAnswer: string | null;
  correctAnswerText: string | null;
  isCorrect: boolean;
  explanation: string | null;
  topic?: string | null;
  wasUnanswered?: boolean;
}

interface AttemptReview {
  attempt: { id: number; name: string; topic: string; difficulty: string; status: string; completedAt: string | null };
  summary: {
    totalQuestions: number;
    attemptedQuestions: number;
    correctAnswers: number;
    wrongAnswers: number;
    unansweredQuestions: number;
    score: number;
    accuracy: number;
    timeTakenSec: number;
    durationMinutes: number;
    passed: boolean;
  };
  questionResults: QuestionResult[];
  canReview: boolean;
}

type ModeFilter = 'ALL' | 'MIXED' | 'INDIVIDUAL';

const HISTORY_LIMIT = 50;

function asRecord(v: unknown): Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

function parseRow(raw: Record<string, unknown>): HistoryRow | null {
  const id = Number(raw.id);
  if (!Number.isFinite(id)) return null;
  const strArray = (value: unknown): string[] =>
    Array.isArray(value) ? value.map((t) => String(t)).filter(Boolean) : [];
  return {
    id,
    name: String(raw.name ?? 'Aptitude Practice'),
    topic: String(raw.topic ?? 'General'),
    difficulty: String(raw.difficulty ?? 'Medium'),
    date: (raw.date ?? null) as string | Date | null,
    createdAt: raw.createdAt as string | Date,
    totalQuestions: Number(raw.totalQuestions ?? raw.questions) || 0,
    timeTaken: Number(raw.timeTaken) || 0,
    score: Number(raw.score) || 0,
    accuracy: Number(raw.accuracy) || 0,
    status: String(raw.status ?? 'completed'),
    canReview: Boolean(raw.canReview),
    mode: typeof raw.mode === 'string' ? raw.mode : null,
    category: typeof raw.category === 'string' ? raw.category : null,
    topics: strArray(raw.topics),
  };
}

const difficultyColor = (difficulty: string): 'green' | 'yellow' | 'red' =>
  difficulty === 'Easy' ? 'green' : difficulty === 'Hard' ? 'red' : 'yellow';

function formatDate(value: string | Date | null | undefined): string {
  if (!value) return '-';
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? '-'
    : d.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
}

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.round(Number(totalSeconds) || 0));
  return `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`;
}

export default function HistoryView() {
  const [modeFilter, setModeFilter] = useState<ModeFilter>('ALL');
  const [openAttemptId, setOpenAttemptId] = useState<number | null>(null);
  const [review, setReview] = useState<AttemptReview | null>(null);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const historyQuery = useQuery({
    queryKey: ['aptitude-history-page', HISTORY_LIMIT],
    queryFn: async () => {
      const res = await aptitudeService.getHistory(HISTORY_LIMIT);
      const payload = asRecord(res?.data?.data ?? (res as unknown));
      const raw = Array.isArray(payload.history) ? payload.history : [];
      return raw.map(parseRow).filter((r): r is HistoryRow => r !== null);
    },
    staleTime: 1000 * 60 * 2,
    gcTime: 1000 * 60 * 10,
    retry: 1,
  });

  const rows = historyQuery.data ?? null;

  const filtered = useMemo(() => {
    if (!rows) return [];
    if (modeFilter === 'ALL') return rows;
    return rows.filter((r) => r.mode === modeFilter);
  }, [rows, modeFilter]);

  const openReview = async (attempt: HistoryRow): Promise<void> => {
    setOpenAttemptId(attempt.id);
    setReview(null);
    setReviewError(null);
    setReviewLoading(true);
    try {
      const data = await aptitudeService.getAttemptReview(attempt.id);
      setReview((data ?? null) as unknown as AttemptReview | null);
    } catch (err) {
      setReviewError(apiErrorMessage(err, 'Could not load the stored report for this attempt.'));
    } finally {
      setReviewLoading(false);
    }
  };

  const closeReview = (): void => {
    setOpenAttemptId(null);
    setReview(null);
    setReviewError(null);
  };

  return (
    <div className="space-y-6 fade-in">
      <div className="rounded-[20px] border border-indigo-100/80 bg-gradient-to-br from-indigo-50/90 via-purple-50/75 to-white/95 p-6 sm:p-7 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white shadow-sm shadow-indigo-500/25">
              <ClipboardList className="w-5 h-5" />
            </span>
            <div>
              <CardTitle className="text-lg font-extrabold text-[#0F172A]">
                Aptitude Practice History
              </CardTitle>
              <p className="text-xs font-medium text-[#475569] mt-0.5">
                Review mode, difficulty, score, accuracy, and detailed telemetry for every practice attempt.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex items-center gap-1 rounded-full bg-white/85 border border-indigo-100 p-1 shadow-xs">
              <Filter className="w-3.5 h-3.5 text-indigo-400 ml-2 mr-1" aria-hidden />
              {(['ALL', 'MIXED', 'INDIVIDUAL'] as ModeFilter[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setModeFilter(m)}
                  className={cn(
                    'text-xs font-bold px-3 py-1.5 rounded-full transition-all cursor-pointer',
                    modeFilter === m
                      ? 'bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white shadow-xs'
                      : 'text-[#475569] hover:text-indigo-700 hover:bg-indigo-50/60',
                  )}
                >
                  {m === 'ALL' ? 'All Modes' : m === 'MIXED' ? 'Mixed' : 'Individual Topic'}
                </button>
              ))}
            </div>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => void historyQuery.refetch()}
              title="Refresh history"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Refresh
            </Button>
          </div>
        </div>
      </div>

      {/* ── Inline Ad Strip ── */}
      <AdSlot variant="inline-strip" slotId="history-inline-strip" />

      <DataState
        isLoading={historyQuery.isLoading}
        isError={historyQuery.isError}
        error={historyQuery.error}
        errorTitle="Could not load aptitude history"
        onRetry={() => void historyQuery.refetch()}
        isEmpty={Boolean(rows) && filtered.length === 0}
        empty={(
          <EmptyState
            icon={Brain}
            title={modeFilter === 'ALL' ? 'No aptitude attempts yet' : 'No attempts for this mode'}
            description="Start an aptitude practice session and every attempt will be recorded here with its report."
          />
        )}
      >
        {() => (
          <div className="space-y-2.5">
            {filtered.map((r) => {
              const isPassed = r.score >= 70;
              const dateText = formatDate(r.date || r.createdAt);
              return (
                <div
                  key={r.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border border-indigo-100/80 bg-white/90 backdrop-blur-md hover:border-indigo-200 hover:bg-indigo-50/25 transition-all shadow-[0_8px_30px_rgba(99,102,241,0.05)]"
                >
                  {/* 1. What test/session attended & 2. Date */}
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={cn(
                        "w-10 h-10 rounded-full flex items-center justify-center shrink-0 font-bold",
                        r.mode === "INDIVIDUAL"
                          ? "bg-purple-100/80 text-purple-600"
                          : "bg-blue-100/80 text-blue-600"
                      )}
                    >
                      {r.mode === "INDIVIDUAL" ? (
                        <BookOpen className="w-5 h-5" />
                      ) : (
                        <Shuffle className="w-5 h-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-[#0F172A] text-sm truncate max-w-[280px] sm:max-w-md">
                          {r.name}
                        </p>
                        <Badge
                          color={r.mode === "INDIVIDUAL" ? "purple" : "blue"}
                          size="xs"
                        >
                          {r.mode === "INDIVIDUAL" ? "Individual Topic" : "Mixed Pool"}
                        </Badge>
                      </div>
                      <p className="text-xs text-[#64748B] mt-1 flex items-center gap-1.5 font-medium">
                        <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                        <span>{dateText}</span>
                      </p>
                    </div>
                  </div>

                  {/* 3. Quick Score / Status Badge & 4. "View Report" Action Button */}
                  <div className="flex items-center gap-3 self-end sm:self-center shrink-0">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full px-3 py-1 text-xs font-bold",
                        isPassed
                          ? "bg-emerald-100/80 text-emerald-700"
                          : r.score >= 50
                          ? "bg-indigo-50 text-indigo-600"
                          : "bg-rose-100/80 text-rose-600"
                      )}
                    >
                      {r.score}%
                    </span>

                    {r.canReview ? (
                      <Button
                        size="sm"
                        variant="ai"
                        onClick={() => void openReview(r)}
                      >
                        <FileText className="w-3.5 h-3.5" />
                        View Report
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled
                      >
                        Completed
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </DataState>

      {/* ── Detailed "View Report" Modal ── */}
      <Modal
        open={openAttemptId !== null}
        onClose={closeReview}
        title={review?.attempt ? `${review.attempt.name} Report` : 'Aptitude Practice Report'}
        size="xl"
      >
        <div className="p-6 space-y-6">
          {reviewLoading && (
            <p className="text-sm font-semibold text-[#64748B] text-center py-10" role="status">
              Loading report…
            </p>
          )}
          {!reviewLoading && reviewError && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-sm font-semibold text-rose-800" role="alert">
              {reviewError}
            </div>
          )}
          {!reviewLoading && !reviewError && review && (
            <div className="space-y-6">
              {/* Report Header Snapshot */}
              <div className="rounded-2xl border border-indigo-100/80 bg-gradient-to-br from-indigo-50/85 via-purple-50/70 to-white p-5 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-lg font-extrabold text-[#0F172A]">
                        {review.attempt.name}
                      </h3>
                      <Badge size="xs" color={difficultyColor(review.attempt.difficulty)}>
                        {review.attempt.difficulty}
                      </Badge>
                    </div>
                    <p className="text-xs text-[#64748B] flex flex-wrap items-center gap-2">
                      <span>Completed {formatDate(review.attempt.completedAt)}</span>
                      <span>•</span>
                      <span>{review.summary.totalQuestions} questions evaluated</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-3xl font-extrabold text-[#2563EB]">
                      {review.summary.score}%
                    </span>
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                      Overall Score
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-4 border-t border-indigo-100/70 text-center">
                  <div className="rounded-xl border border-indigo-100/70 bg-white p-2.5">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-[#64748B]">Accuracy</span>
                    <span className="text-sm font-extrabold text-[#0F172A]">{review.summary.accuracy}%</span>
                  </div>
                  <div className="rounded-xl border border-indigo-100/70 bg-white p-2.5">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-[#64748B]">Correct</span>
                    <span className="text-sm font-extrabold text-emerald-600">{review.summary.correctAnswers}</span>
                  </div>
                  <div className="rounded-xl border border-indigo-100/70 bg-white p-2.5">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-[#64748B]">Wrong</span>
                    <span className="text-sm font-extrabold text-rose-600">{review.summary.wrongAnswers}</span>
                  </div>
                  <div className="rounded-xl border border-indigo-100/70 bg-white p-2.5">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-[#64748B]">Time Taken</span>
                    <span className="text-sm font-extrabold text-[#0F172A]">{formatClock(review.summary.timeTakenSec)}</span>
                  </div>
                </div>
              </div>

              {/* Status and telemetry */}
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#475569]">
                <span className={cn(
                  "inline-flex items-center rounded-full px-3 py-1 text-xs font-bold",
                  review.summary.passed ? "bg-emerald-100/80 text-emerald-700" : "bg-rose-100/80 text-rose-600",
                )}>
                  {review.summary.passed ? 'Passed (≥ 70%)' : 'Needs Practice (< 70%)'}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-xs text-indigo-700">
                  <Timer className="w-3.5 h-3.5 text-indigo-500" /> {formatClock(review.summary.timeTakenSec)}
                </span>
                <span className="text-[#64748B]">{review.summary.unansweredQuestions} unanswered</span>
              </div>

              {/* Question-by-Question Breakdown */}
              {review.questionResults.length === 0 ? (
                <p className="text-xs text-[#64748B] text-center py-6">No stored question previews for this attempt.</p>
              ) : (
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-indigo-600 uppercase tracking-wider">
                    Question-by-Question Review ({review.questionResults.length})
                  </h4>
                  <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                    {review.questionResults.map((q) => (
                      <div key={q.questionId} className="p-4 rounded-2xl border border-indigo-100/80 bg-white/95 shadow-xs space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <p className="text-xs font-bold text-[#0F172A] flex-1 leading-snug">{q.index + 1}. {q.question}</p>
                          <span className={cn(
                            "inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold shrink-0",
                            q.isCorrect
                              ? "bg-emerald-100/80 text-emerald-700"
                              : q.wasUnanswered
                                ? "bg-indigo-50 text-indigo-600"
                                : "bg-rose-100/80 text-rose-600",
                          )}>
                            {q.isCorrect ? 'Correct' : q.wasUnanswered ? 'Skipped' : 'Wrong'}
                          </span>
                        </div>
                        <div className="space-y-1.5 text-xs">
                          {q.userAnswer !== null && (
                            <p className={cn('font-semibold', q.isCorrect ? 'text-emerald-700' : 'text-rose-600')}>
                              Your answer: <span className="font-bold">{q.userAnswer}</span>
                            </p>
                          )}
                          {!q.isCorrect && q.correctAnswerText && (
                            <p className="text-[#2563EB] font-semibold">
                              Correct: <span className="font-bold">{q.correctAnswerText}</span>
                            </p>
                          )}
                          {q.explanation && (
                            <p className="text-[#475569] italic bg-indigo-50/50 p-3 rounded-xl border border-indigo-100/70">{q.explanation}</p>
                          )}
                          {q.topic && (
                            <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-semibold text-indigo-600">
                              {q.topic}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </Modal>

      <p className="text-xs text-[#64748B] font-medium text-center">
        Showing your latest up to {HISTORY_LIMIT} stored aptitude attempts.
      </p>
    </div>
  );
}

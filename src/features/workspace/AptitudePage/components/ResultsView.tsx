"use client";
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Clock,
  Gauge,
  HelpCircle,
  Lightbulb,
  ListChecks,
  RotateCcw,
  Target,
  XCircle,
  Zap,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { CircularProgress, ProgressBar } from '@/components/ui/Progress';
import { EmptyState } from '@/components/ui/EmptyState';
import { cn } from '@/lib/cn';
import type { useAptitude } from '@/hooks/useAptitude';
import type { AptitudeAnswerReview } from '@/stores/aptitude-store';

type AptitudeApi = ReturnType<typeof useAptitude>;

interface QuestionReviewCardProps {
  item: AptitudeAnswerReview;
  index: number;
  defaultOpen: boolean;
}

interface ResultsViewProps {
  apt: AptitudeApi;
  onRetry: () => void;
}

type TopicPerformanceRow = {
  topic: string;
  totalQuestions: number;
  correct: number;
  percentage: number;
};

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'wrong', label: 'Incorrect' },
  { id: 'unanswered', label: 'Unanswered' },
  { id: 'correct', label: 'Correct' },
];

function formatDuration(sec: number) {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  if (s <= 0) return '-';
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function QuestionReviewCard({ item, index, defaultOpen }: QuestionReviewCardProps) {
  const [open, setOpen] = useState(defaultOpen);
  const options = Array.isArray(item.options) ? item.options : [];
  const answered = item.selectedOption !== null && item.selectedOption !== undefined;
  const correctText = String(item.correctAnswerText ?? '').trim();
  const correctKey = String(item.correctOption ?? '').trim();
  const verdict = item.wasUnanswered
    ? { label: 'Unanswered', tone: 'warning', Icon: HelpCircle }
    : item.isCorrect
      ? { label: 'Correct', tone: 'success', Icon: CheckCircle2 }
      : { label: 'Incorrect', tone: 'danger', Icon: XCircle };

  const toneText = {
    success: 'text-emerald-700',
    danger: 'text-rose-600',
    warning: 'text-amber-700',
  }[verdict.tone];

  const toneBorder = {
    success: 'border-emerald-200/80',
    danger: 'border-rose-200/80',
    warning: 'border-amber-200/80',
  }[verdict.tone];

  const toneBg = {
    success: 'bg-emerald-50/40',
    danger: 'bg-rose-50/40',
    warning: 'bg-amber-50/40',
  }[verdict.tone];

  const VerdictIcon = verdict.Icon;

  return (
    <div className={cn('rounded-2xl border overflow-hidden transition-colors shadow-xs', toneBorder, toneBg)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full flex items-start gap-3.5 p-4 text-left hover:bg-white/40 transition-colors cursor-pointer"
      >
        <VerdictIcon className={cn('shrink-0 mt-0.5', toneText)} style={{ width: 20, height: 20 }} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
              Q{index + 1}
            </span>
            <span className={cn('text-[10px] font-bold uppercase tracking-wider', toneText)}>
              {verdict.label}
            </span>
            {item.topic && item.topic !== 'General' && (
              <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-semibold text-indigo-600">
                {item.topic}
              </span>
            )}
            {item.explanation ? (
              <span className="text-[10px] font-medium text-[#64748B] inline-flex items-center gap-1">
                <BookOpen style={{ width: 11, height: 11 }} /> Solution available
              </span>
            ) : null}
          </div>
          <p className="text-sm font-bold text-[#0F172A] leading-snug line-clamp-2">{item.question || '-'}</p>
        </div>
        <ChevronDown
          className={cn('w-4 h-4 text-indigo-400 shrink-0 mt-1 transition-transform duration-200', open && 'rotate-180')}
        />
      </button>

      {open && (
        <div className="px-4 pb-5 space-y-3.5 border-t border-indigo-100/70 pt-3.5 bg-white/85">
          {/* Options with the chosen and correct ones marked */}
          {options.length > 0 && (
            <ul className="space-y-2">
              {options.map((opt, oi) => {
                const letter = String.fromCharCode(65 + oi);
                const isChosen = answered && String(item.selectedOption).trim() === String(opt).trim();
                const isKey = correctText
                  ? correctText === String(opt).trim()
                  : correctKey === letter;
                const chosenWrong = isChosen && !isKey;
                return (
                  <li
                    key={letter}
                    className={cn(
                      'flex items-start gap-3 rounded-xl border px-3.5 py-2 text-xs transition-colors',
                      isKey
                        ? 'border-emerald-200 bg-emerald-50/80 text-emerald-950 font-semibold'
                        : chosenWrong
                          ? 'border-rose-200 bg-rose-50/80 text-rose-950 font-semibold'
                          : 'border-indigo-100/70 bg-white text-[#475569]',
                    )}
                  >
                    <span className="font-bold shrink-0 w-4">{letter}</span>
                    <span className="flex-1 leading-snug break-words">{opt}</span>
                    {isKey && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                    {chosenWrong && <XCircle className="w-4 h-4 text-rose-600 shrink-0" />}
                  </li>
                );
              })}
            </ul>
          )}

          {/* Answer summary */}
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-xl border border-indigo-100/80 bg-white px-3 py-2.5 shadow-xs">
              <dt className="text-[10px] uppercase tracking-wider text-[#64748B] font-bold">Your answer</dt>
              <dd className={cn('mt-0.5 font-bold break-words', answered ? 'text-[#0F172A]' : 'text-amber-700 italic')}>
                {answered ? String(item.selectedOption) : 'Not answered'}
              </dd>
            </div>
            <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/60 px-3 py-2.5 shadow-xs">
              <dt className="text-[10px] uppercase tracking-wider text-emerald-700 font-bold">Correct answer</dt>
              <dd className="mt-0.5 font-bold text-emerald-950 break-words">
                {correctText || correctKey || '-'}
              </dd>
            </div>
          </dl>

          {/* Explanation / how to solve */}
          {item.explanation ? (
            <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-4 shadow-xs">
              <p className="text-[11px] uppercase tracking-wider text-indigo-700 font-bold flex items-center gap-1.5 mb-2">
                <BookOpen className="w-3.5 h-3.5" /> Solution & Reasoning
              </p>
              <p className="text-xs text-[#1E293B] leading-relaxed whitespace-pre-line font-medium">{item.explanation}</p>
            </div>
          ) : (
            <p className="text-xs text-[#64748B] italic leading-relaxed rounded-xl border border-indigo-100/70 bg-white/80 p-3">
              No written explanation is available for this question yet. Review your answer against
              the correct option above.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default function ResultsView({ apt, onRetry }: ResultsViewProps) {
  const router = useRouter();
  const { results, setView, isSubmitting } = apt;
  const [filter, setFilter] = useState('all');

  const answers = useMemo(() => (Array.isArray(results?.answers) ? results.answers : []), [results]);

  const handleBackToHome = () => {
    router.push('/dashboard');
  };

  const filtered = useMemo(
    () =>
      answers
        .map((a, i) => ({ item: a, index: i }))
        .filter(({ item: a }) => {
          if (filter === 'wrong') return !a.isCorrect && !a.wasUnanswered;
          if (filter === 'unanswered') return a.wasUnanswered;
          if (filter === 'correct') return a.isCorrect;
          return true;
        }),
    [answers, filter],
  );

  if (!results) {
    return (
      <EmptyState
        title="No result yet"
        description="Start a practice test to see your score, topic performance and full solutions."
        action={<Button onClick={() => setView('practice')} className="bg-[#2563EB] text-white hover:bg-[#2563EB]"><Zap className="w-4 h-4 mr-1 fill-current" />Start Practice</Button>}
      />
    );
  }

  const {
    total,
    percentage,
    accuracy,
    correctCount,
    wrongCount,
    unansweredCount,
    timeTaken,
    timeLimitSec,
    outOfTime,
    topicPerformance,
    xpEarned,
  } = results;

  const grade =
    percentage >= 80 ? 'Excellent!' : percentage >= 60 ? 'Good Job!' : percentage >= 40 ? 'Keep Practicing' : 'Needs Improvement';
  const gradeColor = percentage >= 60 ? 'text-[#2563EB]' : percentage >= 40 ? 'text-[#2563EB]' : 'text-red-600';

  const topics: TopicPerformanceRow[] = Array.isArray(topicPerformance)
    ? (topicPerformance as TopicPerformanceRow[])
    : [];
  const explainedCount = answers.filter((a) => a.explanation && String(a.explanation).trim()).length;

  const stats = [
    { label: 'Correct', value: correctCount, Icon: CheckCircle2, tone: 'text-emerald-600', bg: 'bg-emerald-100/80' },
    { label: 'Incorrect', value: wrongCount, Icon: XCircle, tone: 'text-rose-600', bg: 'bg-rose-100/80' },
    { label: 'Unanswered', value: unansweredCount, Icon: HelpCircle, tone: 'text-indigo-600', bg: 'bg-indigo-100/80' },
    { label: 'Total Questions', value: total, Icon: ListChecks, tone: 'text-purple-600', bg: 'bg-purple-100/80' },
  ];

  return (
    <div className="space-y-6 fade-in">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-[20px] border border-indigo-100/80 bg-gradient-to-br from-indigo-50/90 via-purple-50/75 to-white/95 p-5 sm:p-7 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
        <div className="relative flex flex-col sm:flex-row items-center gap-6">
          <div className="shrink-0">
            <CircularProgress value={percentage} size={132} strokeWidth={11} label="Score" />
          </div>
          <div className="min-w-0 text-center sm:text-left flex-1">
            <h2 className={cn('text-2xl sm:text-3xl font-extrabold tracking-tight', gradeColor)}>{grade}</h2>
            <p className="text-sm font-medium text-[#475569] mt-1.5">
              <span className="text-[#0F172A] font-extrabold tabular-nums">{correctCount}</span> of{' '}
              <span className="tabular-nums font-semibold">{total}</span> correct · <span className="text-[#2563EB] font-extrabold">{percentage}%</span> overall score
            </p>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-4">
              {Number(xpEarned) > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100/90 px-3 py-1 text-xs font-bold text-indigo-700">
                  <Zap className="w-3.5 h-3.5 fill-current" />+{xpEarned} XP
                </span>
              )}
              {results.mode && (
                <span className="inline-flex items-center gap-1 rounded-full bg-purple-100/80 px-3 py-1 text-xs font-bold text-purple-700 capitalize">
                  Mode: {results.mode === 'topic' ? (results.subtopic || 'Topic') : 'Mixed'}
                </span>
              )}
              {timeLimitSec > 0 ? (
                <span className={cn(
                  "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold",
                  outOfTime ? "bg-rose-100/80 text-rose-700" : "bg-white/90 border border-indigo-100 text-[#475569]",
                )}>
                  <Clock className="w-3.5 h-3.5" />
                  {outOfTime ? 'Time expired' : `${formatDuration(timeTaken)} of ${formatDuration(timeLimitSec)}`}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/90 border border-indigo-100 px-3 py-1 text-xs font-bold text-[#475569]">
                  <Clock className="w-3.5 h-3.5" /> Untimed · {formatDuration(timeTaken)}
                </span>
              )}
              {results.avgSecondsPerQuestion != null && results.avgSecondsPerQuestion > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/90 border border-indigo-100 px-3 py-1 text-xs font-bold text-[#475569]">
                  <Clock className="w-3.5 h-3.5" /> {results.avgSecondsPerQuestion}s/Q ({results.paceRating || 'Optimal'})
                </span>
              )}
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-100/80 px-3 py-1 text-xs font-bold text-blue-700">
                <Gauge className="w-3.5 h-3.5" /> {accuracy}% accuracy
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Counters */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        {stats.map(({ label, value, Icon, tone, bg }) => (
          <Card key={label} className="rounded-2xl border border-indigo-100/80 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
            <CardContent className="p-4 sm:p-5 flex items-center gap-3.5">
              <div className={cn("w-11 h-11 rounded-full flex items-center justify-center shrink-0", bg)}>
                <Icon className={cn('w-5 h-5', tone)} />
              </div>
              <div className="min-w-0">
                <p className="text-xl sm:text-2xl font-extrabold text-[#0F172A] tabular-nums leading-none">{value}</p>
                <p className="text-[11px] text-[#64748B] uppercase tracking-wider font-bold mt-1.5 truncate">{label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Topic performance */}
      <Card className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
        <CardHeader className="p-4 sm:p-6 border-b border-indigo-100/70">
          <CardTitle className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
            <BarChart3 className="w-5 h-5 text-[#4F46E5]" /> Topic Performance
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 sm:p-6">
          {topics.length === 0 ? (
            <EmptyState
              compact
              icon={BarChart3}
              title="No topic data"
              description="This attempt did not record per-topic results."
            />
          ) : (
            <div className="space-y-4">
              {topics.map((t) => (
                <div key={t.topic} className="rounded-2xl border border-indigo-100/80 bg-white/85 p-4">
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <span className="text-sm font-bold text-[#0F172A] truncate">{t.topic}</span>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs text-[#64748B] font-semibold tabular-nums">
                        {t.correct}/{t.totalQuestions} correct
                      </span>
                      <span
                        className={cn(
                          'text-xs font-mono font-bold tabular-nums w-12 text-right',
                          t.percentage >= 70 ? 'text-emerald-600' : t.percentage >= 40 ? 'text-[#2563EB]' : 'text-rose-600',
                        )}
                      >
                        {t.percentage}%
                      </span>
                    </div>
                  </div>
                  <ProgressBar
                    value={t.percentage}
                    size="sm"
                    color="accent"
                  />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Question review */}
      <Card className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
        <CardHeader className="p-4 sm:p-6 border-b border-indigo-100/70">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <CardTitle className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
              <ListChecks className="w-5 h-5 text-[#4F46E5]" /> Detailed Question Review
              <span className="text-xs text-[#64748B] font-normal">
                ({filtered.length} of {answers.length})
              </span>
            </CardTitle>
            <div className="inline-flex flex-wrap gap-1 rounded-full bg-indigo-50/75 border border-indigo-100 p-1">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  aria-pressed={filter === f.id}
                  className={cn(
                    'px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer',
                    filter === f.id
                      ? 'bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white shadow-xs'
                      : 'text-[#475569] hover:text-indigo-700 hover:bg-white/70',
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-4 sm:p-6 space-y-3.5">
          {explainedCount > 0 && (
            <p className="text-xs font-medium text-[#64748B]">
              {explainedCount} of {answers.length} questions include step-by-step written explanations.
            </p>
          )}
          {filtered.length === 0 ? (
            <EmptyState
              compact
              icon={Target}
              title="Nothing in this filter"
              description="Try selecting a different filter above to inspect your questions."
            />
          ) : (
            filtered.map(({ item, index }) => (
              <QuestionReviewCard
                key={item.questionId ?? index}
                item={item}
                index={index}
                defaultOpen={filter === 'wrong' || filter === 'unanswered'}
              />
            ))
          )}
        </CardContent>
      </Card>

      {/* Actionable Insights */}
      {(() => {
        const weakTopics = topics.filter((t) => t.percentage < 60);
        const insights = [
          weakTopics.length > 0
            ? `Targeted revision recommended for ${weakTopics.map((t) => t.topic).join(', ')} to bring topic accuracy up to the 70% proficiency mark.`
            : 'Outstanding performance across all evaluated aptitude topics!',
          results.avgSecondsPerQuestion
            ? `Pacing telemetry indicates ${results.avgSecondsPerQuestion}s per question (${results.paceRating || 'Optimal'}). Keep a steady cadence to maximize review time.`
            : 'Maintain disciplined question pacing to ensure comprehensive question coverage.',
          wrongCount > 0
            ? 'Expand and inspect the question explanations above to clarify core reasoning steps before your next test run.'
            : 'Clean sheet! All attempted questions answered correctly.',
        ];

        return (
          <Card className="rounded-[20px] border border-indigo-100/80 bg-gradient-to-br from-indigo-50/85 via-purple-50/70 to-white/95 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
            <CardContent className="p-6 sm:p-7 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white flex items-center justify-center shadow-sm">
                  <Lightbulb className="h-5 w-5" />
                </div>
                <h3 className="text-base font-extrabold text-[#0F172A]">Actionable Insights & Growth Areas</h3>
              </div>
              <ul className="space-y-2.5 pt-1">
                {insights.map((insight, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-xs text-[#475569] leading-relaxed font-medium">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gradient-to-r from-[#2563EB] to-[#A855F7]" />
                    <span>{insight}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        );
      })()}

      {/* Actions */}
      <div className="flex flex-col sm:flex-row flex-wrap justify-center gap-3 sm:gap-3.5 pb-4">
        <Button
          variant="secondary"
          onClick={() => setView('analytics')}
          className="w-full sm:w-auto"
        >
          <BarChart3 className="w-4 h-4" /> Analytics
        </Button>
        <Button
          variant="secondary"
          onClick={onRetry}
          isLoading={isSubmitting}
          className="w-full sm:w-auto"
        >
          <RotateCcw className="w-4 h-4" /> New Random Set
        </Button>
        <Button
          variant="secondary"
          onClick={handleBackToHome}
          className="w-full sm:w-auto"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Home
        </Button>
        <Button
          variant="gradient"
          onClick={() => setView('practice')}
          className="w-full sm:w-auto"
        >
          <Zap className="w-4 h-4 fill-current" /> Change Settings
        </Button>
      </div>
    </div>
  );
}

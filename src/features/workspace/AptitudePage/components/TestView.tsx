"use client";
import { useRef } from 'react';
import {
  Award,
  ChevronLeft,
  ChevronRight,
  Flag,
  Infinity as InfinityIcon,
  LayoutGrid,
  Timer,
} from 'lucide-react';
import { Badge, type BadgeColor } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/Progress';
import { cn } from '@/lib/cn';
import { useCountdownClock } from '@/hooks/useCountdownClock';
import type { useAptitude } from '@/hooks/useAptitude';

type AptitudeApi = ReturnType<typeof useAptitude>;

interface TestViewProps {
  apt: AptitudeApi;
}

const DIFFICULTY_TONE: Record<string, BadgeColor> = {
  Basic: 'green',
  Intermediate: 'yellow',
  Advanced: 'red',
};

const formatClock = (sec: number): string =>
  `${Math.max(0, Math.floor(sec / 60))}:${String(Math.max(0, Math.floor(sec)) % 60).padStart(2, '0')}`;

interface ClockLeafProps {
  deadlineMs: number;
  onTimeout: () => void;
}

function StatusClock({ deadlineMs, onTimeout }: ClockLeafProps) {
  const { remaining, urgent } = useCountdownClock({ deadlineMs, onTimeout, urgentSecs: 10 });
  if (deadlineMs <= 0) {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500">
        <InfinityIcon className="w-4 h-4" /> Untimed
      </span>
    );
  }
  return (
    <span
      className={cn(
        'font-mono text-xl font-bold tabular-nums transition-colors',
        urgent ? 'text-red-600 animate-pulse' : 'text-[#2563EB]',
      )}
      role="timer"
      aria-live={urgent ? 'assertive' : 'off'}
    >
      {formatClock(remaining)}
    </span>
  );
}

function SidebarClock({ deadlineMs, onTimeout }: ClockLeafProps) {
  const { remaining, urgent } = useCountdownClock({ deadlineMs, onTimeout, urgentSecs: 10 });
  if (deadlineMs <= 0) {
    return (
      <>
        <div className="font-mono text-3xl font-bold text-slate-400 flex items-center justify-center">
          <InfinityIcon className="w-8 h-8" />
        </div>
        <p className="text-xs font-semibold text-slate-500 mt-1.5">Untimed Practice</p>
      </>
    );
  }
  return (
    <>
      <div className={cn('font-mono text-3xl font-extrabold tabular-nums tracking-tight', urgent ? 'text-red-600 animate-pulse' : 'text-[#2563EB]')}>
        {formatClock(remaining)}
      </div>
      <p className="text-xs font-semibold text-slate-500 mt-1.5">Time Remaining</p>
    </>
  );
}

interface QuestionTimerLeafProps {
  deadlineMs: number;
  timePerQuestion: number;
  timedOut: boolean;
  onTimeout: () => void;
}

function QuestionTimerLeaf({ deadlineMs, timePerQuestion, timedOut, onTimeout }: QuestionTimerLeafProps) {
  const { remaining, urgent } = useCountdownClock({ deadlineMs, onTimeout, urgentSecs: 10 });
  const questionProgress = timePerQuestion > 0 ? (remaining / timePerQuestion) * 100 : 100;
  return (
    <Card className={cn(
      'rounded-[20px] border transition-colors backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)]',
      timedOut ? 'border-rose-200 bg-rose-50/80' : 'border-indigo-100/80 bg-white/90',
    )}>
      <CardContent className="p-3.5 sm:px-5 flex items-center justify-between gap-4">
        <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1">
          <Timer className="w-4 h-4 text-[#4F46E5]" />
          <span className="text-[11px] font-bold text-indigo-700 uppercase tracking-wider">
            Question Timer
          </span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-1.5">
            <span
              className={cn(
                'text-xs font-mono font-bold tabular-nums',
                urgent ? 'text-rose-600 animate-pulse' : 'text-[#0F172A]',
              )}
            >
              {remaining}s
            </span>
            <span className="text-xs text-[#64748B] font-medium">/ {timePerQuestion}s</span>
          </div>
          <ProgressBar
            value={questionProgress}
            size="sm"
            color={urgent || timedOut ? 'danger' : 'accent'}
          />
        </div>
        {timedOut && (
          <Badge color="red" size="sm">TIME UP · AUTO-ADVANCING</Badge>
        )}
      </CardContent>
    </Card>
  );
}

export default function TestView({ apt }: TestViewProps) {
  const {
    currentTest,
    currentQuestion,
    currentQuestionIndex,
    selectedAnswers,
    markedForReview,
    isTimedOut,
    progress,
    answeredCount,
    totalQuestions,
    selectAnswer,
    toggleReview,
    submit,
    nextQuestion,
    prevQuestion,
    goToQuestion,
    isSubmitting,
    timerDeadlineMs,
    questionDeadlineMs,
    timePerQuestion,
    questionTimedOut,
    expireTestTimer,
    expireQuestionTimer,
    focusViolations,
  } = apt;

  const takingWrapperRef = useRef<HTMLDivElement>(null);

  if (!currentTest || !currentQuestion) return null;

  const questions = currentTest.questions || [];
  const answered = answeredCount;
  const remaining = totalQuestions - answered;
  const isLast = currentQuestionIndex === totalQuestions - 1;
  const selected = selectedAnswers[currentQuestion.id];
  const allAnswered = answered === totalQuestions;
  const locked = isSubmitting || isTimedOut;
  const missing = questions
    .map((q, i) => (selectedAnswers[q.id] !== undefined ? null : i + 1))
    .filter(Boolean);

  const answerLocked = locked || questionTimedOut;

  return (
    <div ref={takingWrapperRef} className="space-y-4 fade-in">
      {/* Status bar */}
      <Card className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
        <CardContent className="p-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 border border-indigo-100">
              <StatusClock deadlineMs={timerDeadlineMs} onTimeout={expireTestTimer} />
            </span>
            {isTimedOut && <Badge color="red" size="sm">TIME EXPIRED</Badge>}
            {Boolean(currentTest.timeModeLabel) && !isTimedOut && (
              <Badge color="gray" size="sm" className="hidden sm:inline-flex">
                {String(currentTest.timeModeLabel)}
              </Badge>
            )}
            {focusViolations > 0 && (
              <Badge color="yellow" size="sm">
                {focusViolations} focus {focusViolations === 1 ? 'violation' : 'violations'}
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-3 w-full sm:w-auto min-w-0 sm:min-w-[200px]">
            <span className="text-xs text-[#475569] font-mono font-bold tabular-nums whitespace-nowrap">
              {answered}/{totalQuestions} Answered
            </span>
            <ProgressBar value={progress} size="sm" color="accent" className="flex-1 sm:w-36 sm:flex-none" />
          </div>
        </CardContent>
      </Card>

      {/* Per-question timer */}
      <QuestionTimerLeaf
        deadlineMs={questionDeadlineMs}
        timePerQuestion={timePerQuestion}
        timedOut={questionTimedOut}
        onTimeout={expireQuestionTimer}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6 items-start">
        {/* Question Area */}
        <div className="lg:col-span-2 space-y-4 min-w-0">
          <Card className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
            <CardContent className="p-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge color={DIFFICULTY_TONE[currentQuestion.difficulty] || 'gray'} size="sm">
                    {currentQuestion.difficulty}
                  </Badge>
                  {currentQuestion.topic && currentQuestion.topic !== 'General' && (
                    <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-0.5 text-xs font-bold text-indigo-600">
                      {currentQuestion.topic}
                    </span>
                  )}
                  {Boolean(currentTest.mode) && (
                    <span className="inline-flex items-center rounded-full bg-indigo-50/70 px-3 py-0.5 text-xs font-medium text-[#475569]">
                      {currentTest.mode === 'MIXED' ? 'Mixed Mode · 50 Qs' : 'Topic Drill · 30 Qs'}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => toggleReview(currentQuestion.id)}
                  className={cn(
                    'flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all border shrink-0 cursor-pointer',
                    markedForReview[currentQuestion.id]
                      ? 'border-amber-200 bg-amber-50 text-amber-700'
                      : 'border-indigo-100 bg-white/90 text-[#475569] hover:text-indigo-700 hover:bg-indigo-50/70',
                  )}
                >
                  <Flag className="w-3.5 h-3.5" />
                  {markedForReview[currentQuestion.id] ? 'Marked' : 'Mark'}
                </button>
              </div>

              <p className="text-base sm:text-lg font-extrabold text-[#0F172A] mb-6 leading-relaxed break-words min-w-0 whitespace-pre-line">
                {currentQuestion.question}
              </p>

              <div className="space-y-3" role="radiogroup" aria-label="Answer options">
                {currentQuestion.options.map((opt, idx) => {
                  const label = String.fromCharCode(65 + idx);
                  const isSelected = selected === opt;
                  return (
                    <button
                      key={idx}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => selectAnswer(currentQuestion.id, opt)}
                      disabled={answerLocked}
                      className={cn(
                        'w-full text-left p-3.5 sm:p-4 rounded-2xl border transition-all text-sm cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 min-w-0',
                        isSelected
                          ? 'border-2 border-indigo-500 bg-indigo-50/75 text-[#0F172A] font-bold shadow-sm'
                          : 'border-indigo-100/80 bg-white/80 hover:border-indigo-300 hover:bg-indigo-50/35 text-[#1E293B] font-medium',
                      )}
                    >
                      <div className="flex items-start gap-3 sm:gap-3.5 min-w-0">
                        <span
                          className={cn(
                            'w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-colors',
                            isSelected
                              ? 'bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white shadow-xs'
                              : 'border border-indigo-200 bg-white text-[#475569]',
                          )}
                        >
                          {label}
                        </span>
                        <span className="flex-1 leading-snug break-words min-w-0 pt-1">{opt}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Navigation row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <Button
              variant="secondary"
              size="sm"
              onClick={prevQuestion}
              disabled={currentQuestionIndex === 0 || locked}
            >
              <ChevronLeft className="w-4 h-4" /> Previous
            </Button>

            <span className="text-xs text-[#64748B] font-mono font-bold tabular-nums">
              Question {currentQuestionIndex + 1} of {totalQuestions}
            </span>

            {isLast ? (
              <div className="flex flex-col items-end gap-1.5">
                {!allAnswered && (
                  <span className="text-[11px] font-bold text-indigo-600" role="status">
                    {missing.length === 1
                      ? `Question ${missing[0]} unanswered`
                      : `${missing.length} questions unanswered`}
                  </span>
                )}
                <Button
                  size="sm"
                  variant="gradient"
                  onClick={submit}
                  isLoading={isSubmitting}
                  disabled={locked}
                >
                  <Award className="w-4 h-4" /> {isSubmitting ? 'Submitting…' : 'Submit Test'}
                </Button>
              </div>
            ) : (
              <Button
                size="sm"
                variant="gradient"
                onClick={nextQuestion}
                disabled={locked}
              >
                Next <ChevronRight className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4 lg:sticky lg:top-4 min-w-0">
          <Card className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
            <CardContent className="p-6 text-center">
              <SidebarClock deadlineMs={timerDeadlineMs} onTimeout={expireTestTimer} />
            </CardContent>
          </Card>

          <Card className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
            <CardContent className="p-6">
              <ProgressBar value={progress} size="lg" color="accent" className="mb-3" />
              <div className="flex justify-between text-xs text-[#64748B] font-mono font-semibold">
                <span>{answered} answered</span>
                <span>{remaining} left</span>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
            <CardContent className="p-4 sm:p-5">
              <p className="text-xs font-extrabold text-[#0F172A] mb-3 flex items-center gap-1.5">
                <LayoutGrid className="w-4 h-4 text-[#4F46E5]" /> Questions Overview
              </p>
              <div className="grid grid-cols-5 sm:grid-cols-6 lg:grid-cols-5 gap-1.5 max-h-56 sm:max-h-72 overflow-y-auto pr-1">
                {questions.map((q, idx) => {
                  const hasAnswer = selectedAnswers[q.id] !== undefined;
                  const isCurrent = idx === currentQuestionIndex;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => goToQuestion(idx)}
                      disabled={locked}
                      aria-label={`Question ${idx + 1}${hasAnswer ? ', answered' : ''}`}
                      aria-current={isCurrent}
                      className={cn(
                        'text-xs font-mono rounded-xl w-full h-8 flex items-center justify-center transition-all cursor-pointer',
                        isCurrent
                          ? 'bg-gradient-to-br from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white font-bold shadow-sm'
                          : hasAnswer
                            ? 'border border-indigo-200 bg-indigo-50 text-indigo-700 font-bold'
                            : 'border border-indigo-100/80 bg-white/80 text-[#64748B] hover:border-indigo-300 font-medium',
                      )}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, BookOpenCheck, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { CircularProgress, ProgressBar } from '@/components/ui/Progress';
import { cn } from '@/lib/cn';
import toast from 'react-hot-toast';
import { apiErrorMessage } from '@/lib/http';
import { skillEngineService } from '@/services/skillEngine.service';
import { PRACTICE_PASS_SCORE } from '@/lib/testConfig';
import type { SkillTestQuestionView, SkillTestResult, TargetRoleCurriculumCategory } from '@/types';

export interface TargetRolePracticeStart {
  sessionId: number;
  skill: string;
  category: TargetRoleCurriculumCategory;
  role?: string | null;
  questions: SkillTestQuestionView[];
  /** Saved in-flight picks (resume of an unfinished practice session). */
  initialAnswers?: Record<number, number>;
}

export interface TargetRolePracticeProps {
  start: TargetRolePracticeStart;
  /** Parent invalidates the roadmap cache after every graded attempt. */
  onSettled: (result: SkillTestResult) => void;
  /** Retry: parent starts a brand-new practice paper (fresh questions). */
  onRetry: () => void;
  /** Close back to the full curriculum. */
  onClose: () => void;
}

const CATEGORY_LABELS: Record<string, string> = {
  mustHave: 'Must-Have Skills',
  coreTopics: 'Core Role Topics',
  goodToHave: 'Good-to-Have Skills',
};

/**
 * Main Target Role Roadmap practice runner (CORE RULE 2).
 *
 * Local state only - every transition is synchronous, so selection/next/prev
 * run well under 10ms. Untimed by design (no countdown): the practice paper
 * is a benchmark, not a speed test. Submission reuses the shared session
 * submit endpoint; the server grades it on the practice path and never
 * touches official Skill Scores.
 */
export default function TargetRolePractice({ start, onSettled, onRetry, onClose }: TargetRolePracticeProps) {
  // Fresh paper → fresh state: the parent re-keys this component per attempt,
  // so the initializers below run once per mount (resume hydration included).
  const [answers, setAnswers] = useState<Record<number, number>>(() =>
    start.initialAnswers ? { ...start.initialAnswers } : {},
  );
  const [idx, setIdx] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<SkillTestResult | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  /** First-interaction epoch; null until the timer matters (at submit). */
  const startedAt = useRef<number | null>(null);

  const questions = start.questions;
  const answeredCount = Object.keys(answers).length;
  const current = questions[idx];
  const lastIdx = questions.length - 1;

  const selectAnswer = (questionId: number, selected: number): void => {
    // Pure local transition - no network, no query churn.
    setAnswers((prev) => {
      if (prev[questionId] === selected) {
        const next = { ...prev };
        delete next[questionId];
        return next;
      }
      return { ...prev, [questionId]: selected };
    });
  };

  const goNext = (): void => {
    if (idx < lastIdx) {
      setIdx(idx + 1);
      void skillEngineService
        .saveInFlightAnswers(
          start.sessionId,
          questions.filter((q) => answers[q.id] !== undefined).map((q) => ({ questionId: q.id, selected: answers[q.id] })),
        )
        .catch(() => undefined);
    }
  };

  const goPrev = (): void => {
    if (idx > 0) setIdx(idx - 1);
  };

  const submit = async (): Promise<void> => {
    if (submitting) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const started = startedAt.current ?? (startedAt.current = Date.now());
      const timeSpent = Math.max(1, Math.round((Date.now() - started) / 1000));
      const payload = {
        answers: Object.entries(answers).map(([questionId, selected]) => ({
          questionId: Number(questionId),
          selected,
        })),
        timeSpent,
      };
      const res = await skillEngineService.submitTest(start.sessionId, payload);
      setResult(res);
      if (res.pass) {
        toast.success(`Practice passed at ${res.score}% - roadmap topic progressed.`, { duration: 4000 });
      } else {
        toast(
          `Scored ${res.score}% - the benchmark is ${PRACTICE_PASS_SCORE}% to progress this topic. Retake any time.`,
          { duration: 5000 },
        );
      }
      onSettled(res);
    } catch (e) {
      const message = await apiErrorMessage(e);
      setSubmitError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  // ── Result view ──────────────────────────────────────────────────────
  if (result) {
    const score = result.score ?? 0;
    const passed = Boolean(result.pass);
    const update = result.practiceUpdate;
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="space-y-6"
      >
        <div className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md p-6 sm:p-10 text-center shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
          <div className="flex flex-col items-center text-center gap-3">
            <CircularProgress
              value={score}
              color={passed ? 'accent' : 'warning'}
              size={120}
              label="best-of-attempts"
            />
            <div className="flex items-center gap-2 mt-2">
              {passed ? (
                <Badge color="green" className="gap-1 font-semibold"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Benchmark met · topic progressed</Badge>
              ) : (
                <Badge color="yellow" className="gap-1 font-semibold"><RotateCcw className="w-3.5 h-3.5 text-amber-600" /> Below the {PRACTICE_PASS_SCORE}% benchmark</Badge>
              )}
            </div>
            <p className="text-xs text-[#475569] max-w-md mt-1">
              {passed
                ? `"${start.skill}" is marked ${PRACTICE_PASS_SCORE}% complete on the roadmap ledger. Practice scores never replace official Skill Scores.`
                : `Retake this topic any time - each attempt generates fresh questions. Only ${PRACTICE_PASS_SCORE}%+ progresses the roadmap topic.`}
            </p>
            <div className="flex flex-wrap justify-center gap-2 mt-2">
              <Badge color="accent">Correct {result.correct ?? 0}</Badge>
              <Badge color={result.wrong ? 'danger' : 'gray'}>Wrong {result.wrong ?? 0}</Badge>
              <Badge color="gray">Skipped {result.unanswered ?? 0}</Badge>
              {update && (
                <Badge color={update.passed ? 'green' : 'gray'}>
                  Best {update.bestScore}% · {update.attempts} {update.attempts === 1 ? 'attempt' : 'attempts'}
                </Badge>
              )}
            </div>
            <div className="flex flex-wrap justify-center gap-3 mt-4">
              <Button
                size="sm"
                variant="gradient"
                onClick={onRetry}
              >
                <RotateCcw className="w-3.5 h-3.5 mr-1" /> Retake with fresh questions
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={onClose}
              >
                Back to full curriculum
              </Button>
            </div>
          </div>
        </div>

        <div className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
          <div className="flex items-center gap-2 text-sm font-extrabold text-[#0F172A] pb-3 border-b border-indigo-100/70">
            <BookOpenCheck className="w-4 h-4 text-[#4F46E5]" /> Answer review
          </div>
          <div className="space-y-3 mt-4">
            {questions.map((q, i) => {
              const row = (result.review as Array<{
                questionId?: number;
                selected?: number | null;
                isCorrect?: boolean;
                correctAnswer?: number | string;
                selectedText?: string;
                options?: string[];
              }>)?.find((r) => r.questionId === q.id);
              const ok = Boolean(row?.isCorrect);
              const chosen = row?.selected === null || row?.selected === undefined
                ? 'Not answered'
                : row?.selectedText ?? (row?.options && typeof row.selected === 'number' ? row.options[row.selected] : undefined) ?? `Option ${typeof row?.selected === 'number' ? row.selected + 1 : ''}`;
              const correctText = typeof row?.correctAnswer === 'string'
                ? row.correctAnswer
                : q.options?.[row?.correctAnswer as number] ?? `Option ${row?.correctAnswer}`;
              return (
                <div key={q.id} className={cn('rounded-2xl border p-4 transition-colors', ok ? 'border-emerald-200/80 bg-emerald-50/40' : 'border-rose-200/80 bg-rose-50/40')}>
                  <div className="flex items-start gap-2.5">
                    {ok ? <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" /> : <XCircle className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0F172A]">{i + 1}. {q.question}</p>
                      <p className="text-[11px] text-[#64748B] mt-1">Your answer: <span className="text-[#0F172A] font-medium">{chosen}</span></p>
                      {!ok && <p className="text-[11px] text-[#2563EB] font-semibold mt-0.5">Correct: {correctText}</p>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </motion.div>
    );
  }

  // ── Question-taking view ─────────────────────────────────────────────
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-5"
    >
      <div className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md p-6 sm:p-8 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
        <div className="pb-4 border-b border-indigo-100/70">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <Badge color="accent" className="gap-1">Practice · {CATEGORY_LABELS[start.category] ?? start.category}</Badge>
              <h3 className="text-lg font-extrabold text-[#0F172A] mt-2">{start.skill}</h3>
            </div>
            <div className="flex items-center gap-2">
              <Badge color="gray">Untimed · {questions.length} questions</Badge>
              <Badge color={answeredCount === questions.length ? 'green' : 'gray'}>
                {answeredCount}/{questions.length} answered
              </Badge>
            </div>
          </div>
          <ProgressBar value={((idx + 1) / questions.length) * 100} size="xs" color="accent" className="mt-3" label="Practice progress" />
        </div>

        <div className="pt-5">
          {current && (
            <>
              <p className="text-[11px] uppercase tracking-wider text-[#64748B] font-bold">
                Question {idx + 1} of {questions.length} · {current.difficulty ?? 'Mixed'}
              </p>
              <p className="text-base sm:text-lg font-extrabold text-[#0F172A] mt-1 leading-snug">{current.question}</p>
              <div className="grid gap-2.5 mt-5">
                {(current.options ?? []).map((opt, oi) => {
                  const chosen = answers[current.id] === oi;
                  return (
                    <button
                      key={oi}
                      type="button"
                      onClick={() => selectAnswer(current.id, oi)}
                      className={cn(
                        'group text-left rounded-2xl border px-4 py-3.5 text-sm transition-all flex items-center gap-3 cursor-pointer',
                        chosen
                          ? 'border-2 border-indigo-500 bg-indigo-50/75 text-[#0F172A] shadow-sm'
                          : 'border border-indigo-100/80 bg-white/80 text-[#1E293B] hover:border-indigo-300 hover:bg-indigo-50/35',
                      )}
                    >
                      <span className={cn('inline-flex w-7 h-7 items-center justify-center rounded-full text-xs font-bold shrink-0 transition-colors', chosen ? 'bg-gradient-to-r from-[#2563EB] to-[#A855F7] text-white' : 'border border-indigo-200 bg-white text-[#475569]')}>
                        {String.fromCharCode(65 + oi)}
                      </span>
                      <span className="font-medium text-sm leading-snug flex-1">{opt}</span>
                      {chosen && <CheckCircle2 className="w-4 h-4 text-[#4F46E5] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-6 mt-6 border-t border-indigo-100/70">
          <Button variant="secondary" size="sm" onClick={goPrev} disabled={idx === 0} className="w-full sm:w-auto">
            <ArrowLeft className="w-3.5 h-3.5" /> Previous
          </Button>
          <div className="flex w-full sm:w-auto flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" onClick={onClose} className="w-full sm:w-auto">Exit</Button>
            {idx < lastIdx && (
              <Button variant="gradient" size="sm" onClick={goNext} className="w-full sm:w-auto">
                Next <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            )}
            <Button variant="gradient" size="sm" isLoading={submitting} onClick={submit} className="w-full sm:w-auto">
              Submit practice
            </Button>
          </div>
        </div>
        {submitError && (
          <p className="pt-3 text-xs text-red-600">{submitError}</p>
        )}
      </div>
    </motion.div>
  );
}

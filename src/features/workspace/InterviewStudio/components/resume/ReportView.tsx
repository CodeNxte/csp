"use client";
/**
 * Consolidated Resume Interview report view.
 *
 * Renders ONLY the consolidated report produced by the server (scores +
 * feedback + per-question comments returned by POST /api/interview/:id/complete),
 * or the equivalent stored data from the history endpoints. No client-side
 * score computation: none of the numbers shown are derived from answer lengths.
 */
import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  Layers,
  MessageSquare,
  Mic,
  RotateCcw,
  Sparkles,
  Target,
  TrendingUp,
  TriangleAlert,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ProgressBar, CircularProgress } from '@/components/ui/Progress';
import { cn } from '@/lib/cn';

/** One question/answer pair from the session. */
export interface ReportAnswer {
  question?: string;
  answer: string;
}

/** One per-question entry of the consolidated score block. */
export interface ReportPerQuestion {
  index?: number;
  question?: string;
  score: number;
  comment?: string;
}

/** Exact consolidated payload shape from /api/interview/:id/complete and the history list. */
export interface ConsolidatedInterviewReport {
  scores?: {
    overall?: number;
    technical?: number;
    communication?: number;
    structure?: number;
    perQuestion?: ReportPerQuestion[];
  } | null;
  feedback?: {
    summary?: string;
    strengths?: string[];
    improvements?: string[];
    /** Rich report additions (Task D2) - additive optional keys. */
    weaknesses?: string[];
    missingConcepts?: string[];
    grammarExamples?: Array<{ original: string; corrected: string; explanation?: string }>;
    suggestedAnswers?: Array<{ index: number; question: string; suggestion: string }>;
    nextTopics?: string[];
  } | null;
}

export interface ReportViewProps {
  /** Header context: the resume that seeded the session. */
  resumeName?: string | null;
  /** Consolidated server report; null when completion failed this run. */
  report: ConsolidatedInterviewReport | null;
  questions: Array<{ question: string }>;
  answers: Array<{ answer: string }>;
  /** Starts a fresh upload / retake. */
  onRetry: () => void;
  /** Returns to home. */
  onBackToHome?: () => void;
  /** Hides the in-card CTAs and footer row (used when embedded in History). */
  compact?: boolean;
}

function pct(n: unknown): number {
  return Math.max(0, Math.round(Number(n) || 0));
}

export default function ReportView({ resumeName, report, questions, answers, onRetry, onBackToHome, compact }: ReportViewProps) {
  const scores = report?.scores ?? null;
  const feedback = report?.feedback ?? null;
  const overall = pct(scores?.overall);
  const perQuestion = Array.isArray(scores?.perQuestion) ? scores?.perQuestion ?? [] : [];
  const strengths = Array.isArray(feedback?.strengths) ? feedback?.strengths ?? [] : [];
  const improvements = Array.isArray(feedback?.improvements) ? feedback?.improvements ?? [] : [];
  const summary = feedback?.summary || '';
  const weaknesses = Array.isArray(feedback?.weaknesses) ? feedback?.weaknesses ?? [] : [];
  const missingConcepts = Array.isArray(feedback?.missingConcepts) ? feedback?.missingConcepts ?? [] : [];
  const grammarExamples = Array.isArray(feedback?.grammarExamples) ? feedback?.grammarExamples ?? [] : [];
  const suggestedAnswers = Array.isArray(feedback?.suggestedAnswers) ? feedback?.suggestedAnswers ?? [] : [];
  const nextTopics = Array.isArray(feedback?.nextTopics) ? feedback?.nextTopics ?? [] : [];
  const answeredCount = answers.length;
  const unanswered = Math.max(0, questions.length - answeredCount);
  const reportMissing = (!scores && !feedback) || overall === 0;
  const overallStrong = overall >= 70;

  const [expandedMap, setExpandedMap] = useState<Record<number, boolean>>({ 0: true });
  const toggleQuestion = (idx: number) => {
    setExpandedMap((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const pillars = [
    {
      label: 'Overall Score',
      value: overall,
      hint: 'Consolidated CV defense',
      icon: Award,
      iconTone: 'bg-blue-100/80 text-[#2563EB]',
    },
    {
      label: 'Technical Depth',
      value: pct(scores?.technical),
      hint: 'Project stack mastery',
      icon: TrendingUp,
      iconTone: 'bg-emerald-100/80 text-[#16A34A]',
    },
    {
      label: 'Communication',
      value: pct(scores?.communication),
      hint: 'Clarity & confidence',
      icon: Mic,
      iconTone: 'bg-purple-100/80 text-[#6D28D9]',
    },
    {
      label: 'Answer Structure',
      value: pct(scores?.structure),
      hint: 'Concise STAR delivery',
      icon: Layers,
      iconTone: 'bg-amber-100/80 text-[#D97706]',
    },
  ];

  const perFor = (i: number): ReportPerQuestion | undefined =>
    perQuestion.find((p) => Number(p.index) === i) ?? perQuestion[i];

  return (
    <div className="fade-in space-y-5">
      {reportMissing && (
        <div
          className="flex items-start gap-2.5 p-4 rounded-2xl bg-indigo-50/75 border border-indigo-200/80 text-xs text-[#1E1B4B]"
          role="alert"
        >
          <TriangleAlert className="h-5 w-5 shrink-0 mt-0.5 text-[#2563EB]" aria-hidden />
          <span className="leading-relaxed">
            Your answers were saved but the consolidated report could not be generated this run.
            The AI scoring engine was unreachable — retake or review later from the History tab.
          </span>
        </div>
      )}

      {/* CareerScore-Style 2-Column Hero Diagnostic Row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="relative overflow-hidden lg:col-span-5 rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)] flex items-center justify-center gap-6">
          <div className="shrink-0">
            <CircularProgress value={overall} size={136} strokeWidth={11} />
          </div>
          <div className="relative z-10 min-w-0 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">Resume Defense</p>
            <div className="flex items-baseline gap-1">
              <span className="text-4xl font-extrabold text-[#0F172A] tabular-nums">{overall}</span>
              <span className="text-base font-bold text-[#64748B]">/100</span>
            </div>
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold',
                overallStrong ? 'bg-emerald-100/80 text-emerald-700' : 'bg-rose-100/80 text-rose-600'
              )}
            >
              {overallStrong ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertCircle className="h-3.5 w-3.5" />}
              {overallStrong ? 'Strong Alignment' : 'Needs Focus'}
            </span>
          </div>
          <svg
            aria-hidden="true"
            viewBox="0 0 96 64"
            className="pointer-events-none absolute -bottom-1 right-3 h-20 w-28 text-indigo-500/[0.06]"
            fill="currentColor"
          >
            <rect x="8" y="40" width="12" height="24" rx="4" />
            <rect x="26" y="30" width="12" height="34" rx="4" />
            <rect x="44" y="18" width="12" height="46" rx="4" />
            <rect x="62" y="8" width="12" height="56" rx="4" />
          </svg>
        </div>

        <div className="lg:col-span-7 rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)] flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] to-[#8B5CF6] text-white">
                  <FileText className="h-4 w-4" aria-hidden />
                </span>
                <div>
                  <h2 className="text-base font-extrabold text-[#0F172A]">Diagnostic Summary</h2>
                  <p className="text-xs text-[#64748B]">
                    {resumeName ? `Resume: ${resumeName}` : 'Sanitized CV Profile Evaluation'}
                  </p>
                </div>
              </div>

              {!compact && (
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="secondary" size="sm" pill icon={RotateCcw} onClick={onRetry}>
                    Upload New Resume
                  </Button>
                  {onBackToHome && (
                    <Button variant="gradient" size="sm" pill icon={Target} onClick={onBackToHome}>
                      Overview
                    </Button>
                  )}
                </div>
              )}
            </div>

            <p className="text-sm leading-relaxed text-[#475569]">
              {summary ||
                `Evaluated ${answeredCount} resume-grounded answer${answeredCount === 1 ? '' : 's'} with ${unanswered} remaining unanswered. Review strengths and technical gaps below.`}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 border-t border-indigo-100/70 pt-3 text-xs text-[#475569]">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#16A34A]" aria-hidden />
              <span>{answeredCount} answered</span>
            </div>
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-[#2563EB]" aria-hidden />
              <span>{unanswered} unanswered</span>
            </div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#6D28D9]" aria-hidden />
              <span>CV-grounded prompts</span>
            </div>
          </div>
        </div>
      </div>

      {/* 4-Column Pillar Breakdown */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {pillars.map((pillar) => {
          const Icon = pillar.icon;
          const strong = pillar.value >= 70;
          return (
            <div
              key={pillar.label}
              className="rounded-2xl border border-white/90 bg-white/90 backdrop-blur-md p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)] space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <span className={cn('flex h-11 w-11 items-center justify-center rounded-full', pillar.iconTone)}>
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <span
                  className={cn(
                    'rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                    strong ? 'bg-emerald-100/80 text-emerald-700' : 'bg-rose-100/80 text-rose-600'
                  )}
                >
                  {strong ? 'Strong' : 'Needs Focus'}
                </span>
              </div>
              <div>
                <p className="text-xs font-semibold text-[#475569]">{pillar.label}</p>
                <p className="mt-0.5 text-2xl font-extrabold text-[#0F172A] tabular-nums">{pillar.value}%</p>
                <p className="text-[11px] text-[#64748B]">{pillar.hint}</p>
              </div>
              <ProgressBar value={pillar.value} size="sm" color="accent" />
            </div>
          );
        })}
      </div>

      {/* 2-Column Split: Strengths vs Priority Improvements */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)] space-y-3">
          <div className="flex items-center justify-between border-b border-indigo-100/70 pb-3">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100/80 text-emerald-700">
                <TrendingUp className="h-4 w-4" aria-hidden />
              </span>
              <h3 className="text-sm font-bold text-[#0F172A]">Verified Strengths</h3>
            </div>
            <span className="rounded-full bg-emerald-100/80 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
              {strengths.length} noted
            </span>
          </div>
          <div className="space-y-2">
            {strengths.length === 0 ? (
              <p className="text-xs text-[#64748B] py-2">No strengths were returned for this session.</p>
            ) : (
              strengths.map((s, i) => (
                <div key={i} className="flex items-start gap-2.5 rounded-2xl border border-emerald-100 bg-emerald-50/50 p-3.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden />
                  <p className="text-xs leading-relaxed text-[#1E293B]">{s}</p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)] space-y-3">
          <div className="flex items-center justify-between border-b border-indigo-100/70 pb-3">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-100/80 text-rose-600">
                <Sparkles className="h-4 w-4" aria-hidden />
              </span>
              <h3 className="text-sm font-bold text-[#0F172A]">Priority Improvements</h3>
            </div>
            <span className="rounded-full bg-rose-100/80 px-2.5 py-0.5 text-[11px] font-semibold text-rose-600">
              {improvements.length} focus points
            </span>
          </div>
          <div className="space-y-2">
            {improvements.length === 0 ? (
              <p className="text-xs text-[#64748B] py-2">No improvement points returned for this session.</p>
            ) : (
              improvements.map((s, i) => (
                <div key={i} className="flex items-start gap-2.5 rounded-2xl border border-rose-100 bg-rose-50/45 p-3.5">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" aria-hidden />
                  <p className="text-xs leading-relaxed text-[#1E293B]">{s}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {(weaknesses.length > 0 || missingConcepts.length > 0) && (
        <div className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)] space-y-3">
          <div className="flex items-center gap-2 border-b border-indigo-100/70 pb-3">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-100/80 text-amber-700">
              <TriangleAlert className="h-4 w-4" aria-hidden />
            </span>
            <h3 className="text-sm font-bold text-[#0F172A]">Gaps to Close</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {weaknesses.map((w, i) => (
              <p key={`w-${i}`} className="text-xs text-[#1E293B] p-3.5 rounded-2xl bg-rose-50/50 border border-rose-100 leading-relaxed">
                {w}
              </p>
            ))}
            {missingConcepts.map((m, i) => (
              <p key={`m-${i}`} className="text-xs text-[#1E293B] p-3.5 rounded-2xl bg-indigo-50/50 border border-indigo-100 leading-relaxed">
                <span className="font-bold text-[#2563EB]">Not covered:</span> {m}
              </p>
            ))}
          </div>
        </div>
      )}

      {grammarExamples.length > 0 && (
        <div className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)] space-y-3">
          <div className="flex items-center gap-2 border-b border-indigo-100/70 pb-3">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-100/80 text-[#2563EB]">
              <MessageSquare className="h-4 w-4" aria-hidden />
            </span>
            <h3 className="text-sm font-bold text-[#0F172A]">Grammar &amp; Phrasing Fixes</h3>
          </div>
          <div className="space-y-2.5">
            {grammarExamples.map((g, i) => (
              <div key={i} className="p-3.5 rounded-2xl border border-indigo-100/70 bg-indigo-50/30">
                <p className="text-xs text-rose-600 line-through decoration-rose-300">{String(g.original)}</p>
                <p className="text-xs text-[#2563EB] font-semibold mt-1">→ {String(g.corrected)}</p>
                {g.explanation ? <p className="text-[11px] text-[#64748B] mt-1 leading-relaxed">{String(g.explanation)}</p> : null}
              </div>
            ))}
          </div>
        </div>
      )}

      {suggestedAnswers.length > 0 && (
        <div className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)] space-y-3">
          <div className="flex items-center gap-2 border-b border-indigo-100/70 pb-3">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-purple-100/80 text-[#6D28D9]">
              <Sparkles className="h-4 w-4" aria-hidden />
            </span>
            <h3 className="text-sm font-bold text-[#0F172A]">Interview-Ready Answer Sketches</h3>
          </div>
          <div className="space-y-3">
            {suggestedAnswers.map((s, i) => (
              <div key={i} className="p-3.5 rounded-2xl border border-indigo-100 bg-indigo-50/45">
                <p className="text-xs font-bold text-[#0F172A] mb-1">{String(s.question)}</p>
                <p className="text-xs text-[#475569] leading-relaxed">{String(s.suggestion)}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {nextTopics.length > 0 && (
        <div className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)] space-y-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-100/80 text-[#2563EB]">
              <Target className="h-4 w-4" aria-hidden />
            </span>
            <h3 className="text-sm font-bold text-[#0F172A]">Practice These Next</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {nextTopics.map((t, i) => (
              <span
                key={i}
                className="text-xs font-semibold px-3.5 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-[#4F46E5]"
              >
                {String(t)}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Collapsible Q&A Breakdown Accordion */}
      <div className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)] space-y-4">
        <div className="flex items-center justify-between border-b border-indigo-100/70 pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#2563EB] to-[#6D28D9] text-white">
              <MessageSquare className="h-4 w-4" aria-hidden />
            </span>
            <h3 className="text-sm font-bold text-[#0F172A]">Answer Breakdown</h3>
          </div>
          <span className="rounded-full bg-indigo-50 px-3 py-0.5 text-xs font-semibold text-indigo-600">
            {questions.length} Questions
          </span>
        </div>

        {questions.length === 0 ? (
          <p className="text-xs text-[#64748B] py-2">No questions stored for this session.</p>
        ) : (
          <div className="space-y-2.5">
            {questions.map((q, i) => {
              const a = answers[i];
              const per = perFor(i);
              const qScore = per ? pct(per.score) : 0;
              const isOpen = Boolean(expandedMap[i]);

              return (
                <div
                  key={i}
                  className="overflow-hidden rounded-2xl border border-indigo-100/80 bg-white/80"
                >
                  <button
                    type="button"
                    onClick={() => toggleQuestion(i)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-indigo-50/40 cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-bold text-[#2563EB]">
                        Q{i + 1}
                      </span>
                      <p className="text-xs font-bold text-[#0F172A] line-clamp-2">{per?.question || q.question}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {per && (
                        <span
                          className={cn(
                            'rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums',
                            qScore >= 70 ? 'bg-emerald-100/80 text-emerald-700' : 'bg-rose-100/80 text-rose-600'
                          )}
                        >
                          {qScore}/100
                        </span>
                      )}
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4 text-[#64748B]" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-[#64748B]" />
                      )}
                    </div>
                  </button>

                  {isOpen && (
                    <div className="border-t border-indigo-100/70 bg-indigo-50/30 px-4 py-3.5 space-y-2.5">
                      {a ? (
                        <div className="rounded-xl border border-indigo-100 bg-white/95 p-3">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] mb-1">
                            Your Response
                          </p>
                          <p className="text-xs leading-relaxed text-[#1E293B] whitespace-pre-wrap">{a.answer}</p>
                        </div>
                      ) : (
                        <p className="rounded-xl border border-rose-100 bg-rose-50/60 px-3 py-2 text-xs text-rose-600">
                          Not answered during this session.
                        </p>
                      )}
                      {per?.comment && (
                        <div className="rounded-xl border border-purple-100 bg-purple-50/50 px-3 py-2.5">
                          <p className="text-[11px] font-bold text-[#6D28D9]">AI Evaluator Feedback</p>
                          <p className="mt-0.5 text-xs leading-relaxed text-[#475569]">{per.comment}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {!compact && (
        <div className="flex flex-wrap justify-end gap-3 pt-1">
          {onBackToHome && (
            <Button variant="secondary" pill icon={ArrowLeft} onClick={onBackToHome}>
              Back to Overview
            </Button>
          )}
          <Button variant="gradient" pill icon={RotateCcw} onClick={onRetry}>
            Retake Interview
          </Button>
        </div>
      )}
    </div>
  );
}

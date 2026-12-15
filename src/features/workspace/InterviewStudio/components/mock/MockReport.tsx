"use client";
import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  BadgeCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  FileText,
  ListChecks,
  MessageSquare,
  Mic,
  RotateCcw,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ProgressBar, CircularProgress } from '@/components/ui/Progress';
import { cn } from '@/lib/cn';

/** One per-question score entry inside a mock report. */
interface MockPerQuestionScore {
  score?: number;
  comment?: string;
}

/** Scores block of a completed mock interview. */
interface MockReportScores {
  overall?: number;
  communication?: number;
  technical?: number;
  answerQuality?: number;
  perQuestion?: MockPerQuestionScore[];
}

/** Report payload produced by the mock-interview complete endpoint. */
export interface MockReportData {
  scores?: MockReportScores;
  strengths?: string[];
  improvements?: string[];
  recommendations?: string[];
  summary?: string;
}

/** Session configuration echo shown in the report header. */
interface MockReportConfig {
  interviewType?: string;
  role?: string;
  difficulty?: string;
  tone?: string;
}

export interface MockReportProps {
  config?: MockReportConfig | null;
  report?: MockReportData | null;
  answers: Array<{ answer: string }>;
  questions: Array<{ question: string }>;
  onRetry: () => void;
  onBackToHome?: () => void;
  /** Hides the in-card CTAs and footer row (used when embedded in History). */
  compact?: boolean;
}

export default function MockReport({ config, report, answers, questions, onRetry, onBackToHome, compact }: MockReportProps) {
  const scores = report?.scores || { overall: 0, communication: 0, technical: 0, answerQuality: 0 };
  const strengths = report?.strengths || [];
  const improvements = report?.improvements || [];
  const recommendations = report?.recommendations || [];
  const perQuestion = (report?.scores?.perQuestion || []).slice(0, Math.max(questions.length, 1));
  const [expandedMap, setExpandedMap] = useState<Record<number, boolean>>({ 0: true });

  const overall = Math.round(Number(scores.overall) || 0);
  const overallStrong = overall >= 70;

  const toggleQuestion = (idx: number) => {
    setExpandedMap((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const handleDownload = () => {
    const reportTxt = [
      'CAREERSPHEREAI - MOCK INTERVIEW REPORT',
      `Type: ${config?.interviewType} | Role: ${config?.role} | Difficulty: ${config?.difficulty} | Tone: ${config?.tone}`,
      `Date: ${new Date().toLocaleDateString()}`,
      '',
      `Overall Score: ${scores.overall}/100`,
      `Communication: ${scores.communication}/100`,
      `Technical: ${scores.technical}/100`,
      `Answer Quality: ${scores.answerQuality}/100`,
      '',
      'STRENGTHS:',
      ...strengths.map((s) => `• ${s}`),
      '',
      'AREAS FOR IMPROVEMENT:',
      ...improvements.map((s) => `• ${s}`),
      '',
      'RECOMMENDATIONS:',
      ...recommendations.map((s) => `• ${s}`),
      '',
      'PER-QUESTION:',
      ...perQuestion.map((p, i) => `Q${i + 1}: ${questions[i]?.question || ''} - Score ${p?.score || 0}/100${p?.comment ? ` - ${p.comment}` : ''}`),
    ].join('\n');
    const blob = new Blob([reportTxt], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Mock_Report_${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const pillars = [
    {
      label: 'Overall Readiness',
      value: overall,
      hint: 'Weighted composite rating',
      icon: Award,
      iconTone: 'bg-blue-100/80 text-[#2563EB]',
    },
    {
      label: 'Communication Clarity',
      value: Math.round(Number(scores.communication) || 0),
      hint: 'Pacing & articulation',
      icon: Mic,
      iconTone: 'bg-purple-100/80 text-[#6D28D9]',
    },
    {
      label: 'Technical Depth',
      value: Math.round(Number(scores.technical) || 0),
      hint: 'Accuracy & domain rigor',
      icon: TrendingUp,
      iconTone: 'bg-emerald-100/80 text-[#16A34A]',
    },
    {
      label: 'Answer Quality',
      value: Math.round(Number(scores.answerQuality) || 0),
      hint: 'STAR clarity & specificity',
      icon: Sparkles,
      iconTone: 'bg-amber-100/80 text-[#D97706]',
    },
  ];

  const answeredCount = answers.filter((a) => Boolean(a?.answer?.trim())).length;

  return (
    <div className="fade-in space-y-5">
      {/* CareerScore-Style 2-Column Hero Diagnostic Row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Radial Gradient Score Ring + Status Pill + Rising-Bar Watermark */}
        <div className="relative overflow-hidden lg:col-span-5 rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)] flex items-center justify-center gap-6">
          <div className="shrink-0">
            <CircularProgress value={overall} size={136} strokeWidth={11} />
          </div>
          <div className="relative z-10 min-w-0 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">Mock Score</p>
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
              {overallStrong ? 'Strong Performance' : 'Needs Focus'}
            </span>
          </div>
          {/* Subtle Rising-Bar Watermark */}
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

        {/* Right: Diagnostic Summary Card */}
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
                    {config?.interviewType || 'Mock Interview'} · {config?.role || 'Target Role'}
                  </p>
                </div>
              </div>

              {!compact && (
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="secondary" size="sm" pill icon={RotateCcw} onClick={onRetry}>
                    New Round
                  </Button>
                  <Button variant="gradient" size="sm" pill icon={Download} onClick={handleDownload}>
                    Download Report
                  </Button>
                </div>
              )}
            </div>

            <p className="text-sm leading-relaxed text-[#475569]">
              {report?.summary ||
                `Completed ${answeredCount} of ${questions.length} interview responses for ${config?.role || 'your target role'}. Inspect each communication and technical breakdown card below to target your highest-leverage improvements.`}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 border-t border-indigo-100/70 pt-3 text-xs text-[#475569]">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-[#2563EB]" aria-hidden />
              <span>{answeredCount} answers recorded</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#6D28D9]" aria-hidden />
              <span>{config?.difficulty || 'Standard'} depth</span>
            </div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#16A34A]" aria-hidden />
              <span>{config?.tone || 'Professional'} tone</span>
            </div>
          </div>
        </div>
      </div>

      {/* 4-Column Pillar Breakdown Grid */}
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

      {/* 2-Column Split: Verified Strengths vs Priority Improvements & Action Tips */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)] space-y-3.5">
          <div className="flex items-center justify-between border-b border-indigo-100/70 pb-3">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100/80 text-emerald-700">
                <BadgeCheck className="h-4 w-4" aria-hidden />
              </span>
              <h3 className="text-sm font-bold text-[#0F172A]">Verified Strengths</h3>
            </div>
            <span className="rounded-full bg-emerald-100/80 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
              {strengths.length || 1} noted
            </span>
          </div>
          <div className="space-y-2.5">
            {(strengths.length ? strengths : ['Completed the mock interview round cleanly — inspect per-question notes below.']).map(
              (s, i) => (
                <div
                  key={i}
                  className="flex items-start gap-2.5 rounded-2xl border border-emerald-100 bg-emerald-50/50 p-3.5"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden />
                  <p className="text-xs leading-relaxed text-[#1E293B]">{s}</p>
                </div>
              )
            )}
          </div>
        </div>

        <div className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)] space-y-3.5">
          <div className="flex items-center justify-between border-b border-indigo-100/70 pb-3">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-100/80 text-rose-600">
                <ListChecks className="h-4 w-4" aria-hidden />
              </span>
              <h3 className="text-sm font-bold text-[#0F172A]">Priority Improvements &amp; Actions</h3>
            </div>
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-600">
              {improvements.length + recommendations.length || 1} items
            </span>
          </div>
          <div className="space-y-2.5">
            {(improvements.length ? improvements : ['Tighten concise STAR framing and finish every prompt cleanly.']).map(
              (s, i) => (
                <div
                  key={`imp-${i}`}
                  className="flex items-start gap-2.5 rounded-2xl border border-rose-100 bg-rose-50/45 p-3.5"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" aria-hidden />
                  <p className="text-xs leading-relaxed text-[#1E293B]">{s}</p>
                </div>
              )
            )}
            {recommendations.map((r, i) => (
              <div
                key={`rec-${i}`}
                className="flex items-start gap-2.5 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-3.5"
              >
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#6D28D9]" aria-hidden />
                <p className="text-xs leading-relaxed text-[#1E293B]">{r}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Collapsible Q&A Feedback Accordion */}
      <div className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)] space-y-4">
        <div className="flex items-center justify-between border-b border-indigo-100/70 pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#2563EB] to-[#6D28D9] text-white">
              <MessageSquare className="h-4 w-4" aria-hidden />
            </span>
            <h3 className="text-sm font-bold text-[#0F172A]">Question-by-Question AI Feedback</h3>
          </div>
          <span className="rounded-full bg-indigo-50 px-3 py-0.5 text-xs font-semibold text-indigo-600">
            {questions.length} Questions
          </span>
        </div>

        <div className="space-y-2.5">
          {questions.slice(0, Math.max(perQuestion.length, 1)).map((q, i) => {
            const a = answers[i];
            const per = perQuestion[i] || { score: 0, comment: '' };
            const qScore = Math.round(Number(per.score) || 0);
            const isOpen = Boolean(expandedMap[i]);

            return (
              <div
                key={i}
                className="overflow-hidden rounded-2xl border border-indigo-100/80 bg-white/80 transition-colors"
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
                    <p className="text-xs font-bold text-[#0F172A] line-clamp-2">{q.question}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={cn(
                        'rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums',
                        qScore >= 70 ? 'bg-emerald-100/80 text-emerald-700' : 'bg-rose-100/80 text-rose-600'
                      )}
                    >
                      {qScore}/100
                    </span>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 text-[#64748B]" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-[#64748B]" />
                    )}
                  </div>
                </button>

                {isOpen && (
                  <div className="border-t border-indigo-100/70 bg-indigo-50/30 px-4 py-3.5 space-y-2.5">
                    {a?.answer ? (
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

                    {per.comment && (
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

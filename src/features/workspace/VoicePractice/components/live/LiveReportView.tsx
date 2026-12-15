"use client";

import { ArrowLeft, RotateCcw, Trophy, BookOpen, Download, Target, Sparkles, MessageSquareText, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar, CircularProgress } from '@/components/ui/Progress';
import { scoreLabel } from '@/features/workspace/VoicePractice/components/speaking/speakingScenarios';
import type { SpeakingAnalysis } from '@/app/api/speaking-mock/complete/route';
import { useRouter } from 'next/navigation';

interface LiveFluencyBreakdown {
  wpm?: number;
  longPauses?: number;
  restarts?: number;
  longestPauseSec?: number;
}

interface LiveReportExtras {
  topic?: string | null;
  turnCount?: number;
  wordCount?: number;
  transcriptTurns?: { role: string; text: string }[];
  fluencyBreakdown?: LiveFluencyBreakdown;
  topicPerformance?: Array<{ topic: string; percentage?: number }>;
  topicDetails?: Array<{ topic: string; score?: number; subtopics: string[] }>;
}

export interface LiveReportData {
  report: SpeakingAnalysis & LiveReportExtras;
  xpEarned?: number;
  completedAt?: string;
}

function formatClock(totalSec: number | undefined) {
  const s = Math.max(0, Math.floor(totalSec || 0));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export default function LiveReportView({ data, onBack, onPracticeAgain }: {
  data: LiveReportData;
  onBack: () => void;
  onPracticeAgain?: () => void;
}) {
  const router = useRouter();
  const { report, xpEarned, completedAt } = data;
  const scores = report?.scores || ({} as SpeakingAnalysis['scores']);
  const userSpeech = (report?.transcriptTurns || [])
    .filter((t: { role: string; text: string }) => t.role === 'user')
    .map((t: { role: string; text: string }) => t.text)
    .join(' ') || report?.transcript || '';
  const suggestedStatement = (report?.betterVersion || '').trim();
  const corrections = (report?.grammarCorrections || []).map((c) => ({
    original: c.original,
    corrected: c.correctedSentence || '',
    explanation: c.explanation,
    type: c.errorCategory || 'grammar',
  }));

  const dims = [
    { label: 'Communication', value: scores.clarity },
    { label: 'Fluency', value: scores.fluency },
    { label: 'Grammar', value: scores.grammar },
    { label: 'Vocabulary', value: scores.vocabulary },
    { label: 'Relevance', value: scores.relevance },
  ];

  const download = () => {
    const lines = [
      'CareerSphereAI - Live Speaking & Grammar Report',
      `${report?.topic ? `Topic: ${report.topic}` : 'Free conversation'} · Duration: ${formatClock(report?.durationSeconds)} · Turns: ${report?.turnCount ?? 0}`,
      `Date: ${completedAt ? new Date(completedAt).toLocaleString() : new Date().toLocaleString()}`,
      '',
      `Overall Score: ${report?.overall ?? 0}/100`,
      ...(Object.entries(scores || {}) as [string, number][]).map(([label, val]) => `${dims.find(d => d.label === label)?.label || label}: ${val}/100 (${scoreLabel(val)})`),
      '',
      'SUMMARY:',
      report?.summary || 'N/A',
      '',
      'KEY CORRECTIONS (MISTAKE VS CORRECTION):',
      ...(corrections.length > 0
        ? corrections.map((c, i) => `${i + 1}. [${c.type.toUpperCase()}]\n   Original:  "${c.original}"\n   Corrected: "${c.corrected}"\n   Note:      ${c.explanation}`)
        : ['None detected - excellent grammatical fluency!']),
      '',
      'STRENGTHS:',
      ...(report?.strengths || []).map((s: string) => `• ${s}`),
      '',
      'IMPROVEMENTS:',
      ...(report?.improvements || []).map((s: string, i: number) => `${i + 1}. ${s}`),
    ].join('\n');

    const url = URL.createObjectURL(new Blob([lines], { type: 'text/plain' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `CareerSphereAI_Live_Speaking_Report_${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Report downloaded');
  };

  const backToHome = () => {
    router.push('/dashboard');
  };

  return (
    <div className="space-y-5 w-full py-2 animate-in fade-in duration-300">
      {/* Top action header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="secondary" size="sm" pill icon={ArrowLeft} onClick={onBack}>
          Back
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" pill icon={Download} onClick={download}>
            Download Report
          </Button>
          {onPracticeAgain && (
            <Button size="sm" variant="gradient" pill icon={RotateCcw} onClick={onPracticeAgain}>
              Start New Call
            </Button>
          )}
        </div>
      </div>

      {/* Main Score Hero Card */}
      <div className="relative overflow-hidden rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-6 sm:p-7 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
        <div className="relative flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="flex items-center justify-center h-16 w-16 rounded-full bg-gradient-to-br from-[#2563EB] via-[#6D28D9] to-[#C026D3] text-white shrink-0 shadow-md shadow-indigo-500/20">
              <Trophy className="w-8 h-8" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-indigo-50 px-3 py-0.5 text-xs font-bold text-[#4F46E5]">
                  Live Session Evaluation
                </span>
                {xpEarned ? (
                  <span className="inline-flex items-center px-3 py-0.5 rounded-full text-xs font-bold bg-emerald-100/80 text-emerald-700">
                    +{xpEarned} XP
                  </span>
                ) : null}
              </div>
              <h2 className="text-2xl font-extrabold text-[#0F172A] mt-1.5">Live Speaking Report</h2>
              <p className="text-xs text-[#64748B] mt-1">
                {report?.topic ? <><span className="font-semibold text-[#0F172A]">{report.topic}</span> · </> : null}
                {formatClock(report?.durationSeconds)} call · {report?.turnCount ?? 0} turns · {report?.wordCount ?? 0} words
              </p>
            </div>
          </div>

          <div className="flex items-center justify-center shrink-0">
            <CircularProgress value={report?.overall ?? 0} size={116} strokeWidth={10} label="Overall" />
          </div>
        </div>

        {/* 5-Dimension Skills Breakdown */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-6 pt-6 border-t border-indigo-100/70">
          {dims.map((d) => {
            const strong = (d.value ?? 0) >= 70;
            return (
              <div key={d.label} className="rounded-2xl border border-indigo-100/70 bg-indigo-50/35 p-3.5">
                <div className="flex items-center justify-between gap-1">
                  <p className="text-lg font-extrabold text-[#0F172A] tabular-nums">{d.value ?? '-'}</p>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      strong ? 'bg-emerald-100/80 text-emerald-700' : 'bg-rose-100/80 text-rose-600'
                    }`}
                  >
                    {strong ? 'Strong' : 'Focus'}
                  </span>
                </div>
                <p className="text-[11px] font-semibold text-[#475569] mt-0.5">{d.label}</p>
                <div className="mt-2">
                  <ProgressBar value={d.value ?? 0} size="xs" color="accent" />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Session Summary */}
      {report?.summary && (
        <div className="rounded-[20px] border border-indigo-100/80 bg-gradient-to-br from-indigo-50/90 via-purple-50/75 to-white/95 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
          <p className="text-xs font-bold uppercase tracking-wider text-[#4F46E5] mb-2">Executive Evaluation</p>
          <p className="text-sm text-[#1E293B] leading-relaxed italic">{report.summary}</p>
        </div>
      )}

      {/* Prioritized Mistakes vs. Corrections Section */}
      <div className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
        <div className="flex items-center justify-between mb-4 border-b border-indigo-100/70 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] to-[#8B5CF6] text-white">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-[#0F172A] text-sm">Mistakes &amp; Inline Corrections</h3>
              <p className="text-[11px] text-[#64748B]">Live grammar, phrasing, and vocabulary enhancements</p>
            </div>
          </div>
          <Badge color={corrections.length > 0 ? "purple" : "green"} size="sm">
            {corrections.length > 0 ? `${corrections.length} Corrections` : "Perfect Grammar"}
          </Badge>
        </div>

        {corrections.length === 0 ? (
          <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-5 text-center">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto mb-1.5" />
            <p className="text-xs font-bold text-emerald-700">Zero grammatical flaws detected!</p>
            <p className="text-[11px] text-[#475569] mt-0.5">Your speech was fluent, grammatically accurate, and concise.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {corrections.map((item, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-indigo-100/80 bg-indigo-50/35 p-4 text-xs space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#0F172A]">Turn #{idx + 1}</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-purple-100/80 text-[#6D28D9] text-[10px] font-bold uppercase tracking-wider">
                    {item.type}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  <div className="rounded-xl bg-rose-50/80 border border-rose-100 p-3">
                    <p className="text-[10px] font-bold text-rose-600 uppercase mb-1">What You Said</p>
                    <p className="line-through text-rose-700 font-medium leading-relaxed">
                      &ldquo;{item.original}&rdquo;
                    </p>
                  </div>

                  <div className="rounded-xl bg-emerald-50/80 border border-emerald-100 p-3">
                    <p className="text-[10px] font-bold text-emerald-700 uppercase mb-1">Recommended Correction</p>
                    <p className="text-emerald-700 font-bold leading-relaxed">
                      &ldquo;{item.corrected}&rdquo;
                    </p>
                  </div>
                </div>

                {item.explanation && (
                  <div className="rounded-xl bg-white/90 border border-indigo-100/70 p-2.5 text-[11px] text-[#475569] leading-normal flex items-start gap-1.5">
                    <span className="font-bold text-[#0F172A] shrink-0">Insight:</span>
                    <span>{item.explanation}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Suggested Statement */}
      {suggestedStatement && (
        <div className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#6D28D9]" />
              <h3 className="font-bold text-[#0F172A] text-sm">Suggested Exemplar Statement</h3>
            </div>
            <Badge color="purple" size="xs">AI Polished</Badge>
          </div>
          <div className="rounded-2xl border border-indigo-100 bg-indigo-50/45 p-4">
            <p className="text-xs text-[#1E293B] leading-relaxed whitespace-pre-wrap font-medium">
              &ldquo;{suggestedStatement}&rdquo;
            </p>
          </div>
        </div>
      )}

      {/* Transcript Turns */}
      <div className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <MessageSquareText className="w-4 h-4 text-[#2563EB]" />
            <h3 className="font-bold text-[#0F172A] text-sm">Full Session Transcript</h3>
          </div>
          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-600">
            {report?.transcriptTurns?.length ?? 0} turns
          </span>
        </div>

        <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
          {report?.transcriptTurns && report.transcriptTurns.length > 0 ? (
            report.transcriptTurns.map((turn, idx) => (
              <div
                key={idx}
                className={`rounded-2xl border p-3.5 text-xs leading-relaxed ${
                  turn.role === 'user'
                    ? 'border-indigo-100 bg-indigo-50/45 text-[#0F172A]'
                    : 'border-indigo-100/70 bg-white/90 text-[#1E293B]'
                }`}
              >
                <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                  {turn.role === 'user' ? 'You' : 'Sphere (Interviewer)'}
                </p>
                <p>{turn.text}</p>
              </div>
            ))
          ) : userSpeech ? (
            <div className="rounded-2xl border border-indigo-100 bg-indigo-50/35 p-3.5 text-xs text-[#1E293B] leading-relaxed">
              <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-[#64748B]">You</p>
              <p>&ldquo;{userSpeech}&rdquo;</p>
            </div>
          ) : (
            <p className="text-xs text-[#94A3B8] italic text-center py-4">No speech turns recorded.</p>
          )}
        </div>
      </div>

      {/* Topic Breakdown if available */}
      {report?.topicPerformance && report.topicPerformance.length > 0 && (
        <div className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
          <div className="flex items-center gap-2 mb-3">
            <Target className="w-4 h-4 text-[#2563EB]" />
            <h3 className="font-bold text-[#0F172A] text-sm">Topic Performance</h3>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
            {report.topicPerformance.map((topic) => (
              <div key={topic.topic} className="p-3.5 rounded-2xl border border-indigo-100/70 bg-indigo-50/35">
                <p className="text-[11px] font-bold text-[#475569]">{topic.topic}</p>
                <p className="text-sm font-extrabold text-[#0F172A] tabular-nums mt-0.5">{topic.percentage ?? 0}%</p>
                <div className="mt-2">
                  <ProgressBar value={topic.percentage ?? 0} size="sm" color="accent" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Topic Details if available */}
      {report?.topicDetails && report.topicDetails.length > 0 && (
        <div className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
          <div className="flex items-center gap-2 mb-3">
            <BookOpen className="w-4 h-4 text-[#6D28D9]" />
            <h3 className="font-bold text-[#0F172A] text-sm">Topic Details</h3>
          </div>
          <div className="space-y-2.5">
            {report.topicDetails.map((d, i) => (
              <div key={i} className="p-3.5 rounded-2xl border border-indigo-100/70 bg-indigo-50/35">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-xs font-bold text-[#0F172A]">{d.topic}</span>
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-[#2563EB]">{d.score ?? '-'}%</span>
                </div>
                <ul className="space-y-1">
                  {d.subtopics.map((sub: string, di: number) => (
                    <li key={di} className="flex items-center gap-2 text-xs text-[#475569]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB] shrink-0" />
                      <span>{sub}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bottom CTA Actions */}
      <div className="flex flex-wrap items-center justify-center gap-3 pt-3 pb-4">
        <Button variant="secondary" pill onClick={backToHome}>
          <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to Dashboard
        </Button>
        {onPracticeAgain && (
          <Button variant="gradient" pill onClick={onPracticeAgain}>
            <RotateCcw className="w-4 h-4 mr-1.5" /> Start New Call
          </Button>
        )}
      </div>
    </div>
  );
}

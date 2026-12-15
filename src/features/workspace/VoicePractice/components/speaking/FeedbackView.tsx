"use client";

import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  RotateCcw,
  Trophy,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  Mic,
  Target,
  Gauge,
  Volume2,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/Progress';
import { Tabs, type TabItem } from '@/components/ui/Tabs';
import { cn } from '@/lib/cn';
import { geminiTtsPlayer } from '@/lib/gemini-live/gemini-tts-player';
import { useVoiceSettings } from '@/lib/gemini-live/VoiceSettingsContext';
import { formatDuration, scoreLabel } from '@/features/workspace/VoicePractice/components/speaking/speakingScenarios';
import type { SpeakingScenario } from '@/features/workspace/VoicePractice/components/speaking/speakingScenarios';
import type { SpeakingAnalysis } from '@/app/api/speaking-mock/complete/route';
import PronunciationPractice from '@/features/workspace/VoicePractice/components/live/PronunciationPractice';

export type FeedbackTab = 'comparison' | 'grammar' | 'plan';

export interface FeedbackData {
  scenario: SpeakingScenario | null;
  analysis?: SpeakingAnalysis;
  durationSeconds?: number;
  completedAt?: string;
  transcript?: string;
}

function SoundWaveIcon({ active = false, className = "w-4 h-4" }: { active?: boolean; className?: string }) {
  if (!active) {
    return <Volume2 className={className} />;
  }
  return (
    <span className="flex items-center gap-0.5 h-3.5 px-0.5 text-[#2563EB]" aria-label="Audio playing">
      <span className="w-0.5 h-2 bg-current rounded-full animate-bounce [animation-delay:-0.3s]" />
      <span className="w-0.5 h-3.5 bg-current rounded-full animate-bounce [animation-delay:-0.15s]" />
      <span className="w-0.5 h-2.5 bg-current rounded-full animate-bounce" />
    </span>
  );
}

function getScoreTier(score: number): { label: string; color: string; bg: string; border: string } {
  if (score >= 85) {
    return {
      label: 'Executive Communicator',
      color: 'text-[#2563EB]',
      bg: 'bg-[#EFF6FF]',
      border: 'border-[#EFF6FF]',
    };
  }
  if (score >= 70) {
    return {
      label: 'Professional Fluency',
      color: 'text-[#2563EB]',
      bg: 'bg-[#EFF6FF]',
      border: 'border-[#BFDBFE]',
    };
  }
  if (score >= 55) {
    return {
      label: 'Competent Speaker',
      color: 'text-[#1D4ED8]',
      bg: 'bg-[#EFF6FF]',
      border: 'border-[#BFDBFE]',
    };
  }
  return {
    label: 'Developing Fluency',
    color: 'text-slate-600',
    bg: 'bg-slate-100',
    border: 'border-slate-200',
  };
}

export default function FeedbackView({
  data,
  onBack,
  onPracticeAgain,
}: {
  data: FeedbackData;
  onBack: () => void;
  onPracticeAgain?: () => void;
}) {
  const { scenario, analysis, durationSeconds, completedAt } = data;
  const [activeTab, setActiveTab] = useState<FeedbackTab>('comparison');

  // Unified Gemini TTS read-aloud (replaces the browser speechSynthesis
  // playback). One utterance at a time; pressing again stops it.
  const { activeVoice } = useVoiceSettings();
  const [playingId, setPlayingId] = useState<string | null>(null);
  useEffect(() => {
    geminiTtsPlayer.setVoice(activeVoice);
  }, [activeVoice]);
  useEffect(() => () => geminiTtsPlayer.stop(), []);

  const play = (id: string, text: string) => {
    if (playingId === id) {
      geminiTtsPlayer.stop();
      setPlayingId(null);
      return;
    }
    setPlayingId(id);
    void geminiTtsPlayer.speak(text).then(() => {
      setPlayingId((cur) => (cur === id ? null : cur));
    });
  };
  const isPlaying = (id: string) => playingId === id;

  const originalTranscript = (analysis?.transcript || data.transcript || '').trim();
  const suggestedStatement = (analysis?.betterVersion || '').trim();
  const scores = analysis?.scores || ({} as Partial<SpeakingAnalysis['scores']>);
  const overallScore = analysis?.overall ?? 0;
  const wordCount = originalTranscript ? originalTranscript.split(/\s+/).filter(Boolean).length : 0;
  // Fluency & Pacing (WPM): server-computed, falling back to a local estimate.
  const wpm =
    analysis?.wpm ??
    (durationSeconds ? Math.round(wordCount / Math.max(0.5, durationSeconds / 60)) : 0);
  const tier = getScoreTier(overallScore);

  const corePillars = [
    { label: 'Fluency', value: scores.fluency, icon: Mic, colorClass: 'text-[#2563EB]' },
    { label: 'Coherence & Clarity', value: scores.clarity, icon: Gauge, colorClass: 'text-[#2563EB]' },
    { label: 'Grammar Accuracy', value: scores.grammar, icon: BookOpen, colorClass: 'text-[#2563EB]' },
    { label: 'Vocabulary Richness', value: scores.vocabulary, icon: Sparkles, colorClass: 'text-[#2563EB]' },
  ];

  const reportTabs: TabItem[] = [
    {
      id: 'comparison',
      label: 'Speech & Polished Statement',
      icon: Sparkles,
    },
    {
      id: 'grammar',
      label: 'Grammar & Vocabulary Upgrades',
      icon: BookOpen,
      badge:
        (analysis?.grammarCorrections?.length || 0) + (analysis?.vocabularySuggestions?.length || 0) || undefined,
    },
    {
      id: 'plan',
      label: 'Personalized Practice Plan',
      icon: Target,
    },
  ];

  return (
    <div className="space-y-5 fade-in max-w-6xl mx-auto">
      {/* Top Navigation & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <Button
          variant="secondary"
          size="sm"
          pill
          icon={ArrowLeft}
          onClick={onBack}
          className="w-fit"
        >
          Back to Scenarios
        </Button>
        <div className="flex items-center gap-2">
          {onPracticeAgain && (
            <Button
              variant="gradient"
              size="sm"
              pill
              icon={RotateCcw}
              onClick={onPracticeAgain}
            >
              Practice Again
            </Button>
          )}
        </div>
      </div>

      {/* Hero Score Summary */}
      <div className="relative overflow-hidden rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-6 sm:p-7 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-indigo-100/70">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-[#4F46E5]">
                <Sparkles className="w-3.5 h-3.5" /> Speaking Assessment
              </span>
              {scenario?.difficulty && (
                <span className="px-3 py-0.5 rounded-full text-xs font-semibold bg-purple-100/80 text-[#6D28D9]">
                  {scenario.difficulty}
                </span>
              )}
              {scenario?.category && (
                <span className="px-3 py-0.5 rounded-full text-xs font-semibold bg-indigo-50/70 text-[#475569]">
                  {scenario.category}
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] tracking-tight mt-1">
              {scenario?.title || 'Speaking Mock Evaluation'}
            </h1>
            <p className="text-xs sm:text-sm text-[#64748B] font-medium">
              Duration: <span className="font-bold text-[#0F172A]">{formatDuration(durationSeconds)}</span>
              {wpm > 0 && (
                <> · Pacing: <span className="font-bold text-[#0F172A]">{wpm} WPM</span></>
              )}
              {completedAt && (
                <> · Completed on {new Date(completedAt).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })}</>
              )}
            </p>
          </div>

          <div className="flex items-center gap-4 bg-gradient-to-br from-indigo-50/90 via-purple-50/75 to-white rounded-2xl p-5 border border-indigo-100/80 shrink-0">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#64748B] font-bold">Overall Score</p>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-3xl font-extrabold text-[#0F172A] tabular-nums">{overallScore}</span>
                <span className="text-xs text-[#64748B] font-bold">/100</span>
              </div>
              <div className={cn('inline-flex items-center gap-1.5 mt-1.5 px-3 py-0.5 rounded-full text-[11px] font-semibold border', tier.bg, tier.color, tier.border)}>
                <Trophy className="w-3.5 h-3.5" />
                <span>{tier.label}</span>
              </div>
            </div>
          </div>
        </div>

        {/* 4 Core Pillars Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-6">
          {corePillars.map((pillar) => (
            <div
              key={pillar.label}
              className="rounded-2xl border border-indigo-100/70 bg-indigo-50/35 p-4"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-bold text-[#475569]">{pillar.label}</span>
                <pillar.icon className={cn('w-4 h-4', pillar.colorClass)} />
              </div>
              <div className="flex items-baseline justify-between mb-2">
                <span className="text-2xl font-extrabold text-[#0F172A] tabular-nums">{pillar.value ?? '-'}</span>
                <span className={cn('rounded-full px-2.5 py-0.5 text-[10px] font-semibold', (pillar.value ?? 0) >= 70 ? 'bg-emerald-100/80 text-emerald-700' : 'bg-rose-100/80 text-rose-600')}>
                  {scoreLabel(pillar.value)}
                </span>
              </div>
              <ProgressBar
                value={pillar.value || 0}
                size="xs"
                color="accent"
              />
            </div>
          ))}
        </div>

        {/* Executive AI Assessment Quote Banner */}
        {analysis?.summary && (
          <div className="mt-5 rounded-2xl border border-indigo-100/80 bg-gradient-to-br from-indigo-50/85 via-purple-50/70 to-white/95 p-5 flex items-start gap-3.5">
            <Sparkles className="w-5 h-5 text-[#6D28D9] shrink-0 mt-0.5" />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#4F46E5] mb-1">Executive Summary</p>
              <p className="text-sm sm:text-base text-[#1E293B] leading-relaxed font-medium italic">
                “{analysis.summary}”
              </p>
            </div>
          </div>
        )}

        {/* Strengths & Growth Areas */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5">
          <div className="rounded-2xl border border-emerald-100 bg-emerald-50/45 p-5">
            <div className="flex items-center gap-2 mb-3">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <h3 className="font-bold text-[#0F172A] text-sm">Key Strengths Demonstrated</h3>
            </div>
            <div className="space-y-2">
              {(analysis?.strengths?.length ? analysis.strengths : ['Clear verbal delivery and communication intent.']).map((s, i) => (
                <div key={i} className="flex items-start gap-2.5 text-xs font-medium text-[#1E293B]">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100/80 text-emerald-700 font-bold text-[10px]">✓</span>
                  <span className="pt-0.5 leading-snug">{s}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-rose-100 bg-rose-50/40 p-5">
            <div className="flex items-center gap-2 mb-3">
              <AlertCircle className="w-4 h-4 text-rose-600" />
              <h3 className="font-bold text-[#0F172A] text-sm">Priority Areas to Refine</h3>
            </div>
            <div className="space-y-2">
              {(analysis?.improvements?.length ? analysis.improvements : ['Continue regular speaking practice to expand complex sentence structures.']).map((s, i) => (
                <div key={i} className="flex items-start gap-2.5 text-xs font-medium text-[#1E293B]">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-100/80 text-rose-600 font-bold text-[10px]">{i + 1}</span>
                  <span className="pt-0.5 leading-snug">{s}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs
        tabs={reportTabs}
        active={activeTab}
        onChange={(id) => setActiveTab(id as FeedbackTab)}
        variant="underline"
      />

      {/* TAB 1: Transcription & Polished Version */}
      {activeTab === 'comparison' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Original Transcription */}
            <div className="flex flex-col justify-between rounded-3xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 sm:p-8 shadow-xs">
              <div>
                <div className="flex items-center justify-between gap-3 mb-4 pb-3.5 border-b border-slate-100">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-slate-100 text-slate-600">
                      <Mic className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 text-sm">Original Speech</h3>
                      <p className="text-[11px] text-slate-500 font-medium">Verbatim captured speech</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
                      {wordCount} words
                    </span>
                    {originalTranscript && (
                      <Button
                        size="xs"
                        variant={isPlaying('original-audio') ? 'primary' : 'outline'}
                        onClick={() => play('original-audio', originalTranscript)}
                        className="gap-1.5 text-xs rounded-lg font-bold"
                      >
                        <SoundWaveIcon active={isPlaying('original-audio')} className="w-3.5 h-3.5" />
                        <span>{isPlaying('original-audio') ? 'Playing…' : 'Listen'}</span>
                      </Button>
                    )}
                  </div>
                </div>

                <div className="rounded-2xl border border-[#E2E8F0] bg-slate-50/40 p-4 min-h-[140px]">
                  <p className="text-sm font-medium text-slate-800 leading-relaxed whitespace-pre-wrap">
                    {originalTranscript ? `“${originalTranscript}”` : <span className="text-slate-400 italic">No speech recorded for this attempt.</span>}
                  </p>
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 font-medium">
                <span>Preserved verbatim as spoken</span>
                <span>Exact pace & diction</span>
              </div>
            </div>

            {/* AI Polished Statement */}
            <div className="flex flex-col justify-between rounded-3xl border border-[#EFF6FF] bg-gradient-to-br from-blue-50/40 to-[#FFFFFF] p-6 sm:p-8 shadow-xs">
              <div>
                <div className="flex items-center justify-between gap-3 mb-4 pb-3.5 border-b border-blue-100">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-blue-100 text-[#2563EB]">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-slate-900 text-sm">Polished Statement</h3>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-100 text-[#2563EB] border border-[#EFF6FF]">
                          AI Enhanced
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 font-medium">Executive flow & professional phrasing</p>
                    </div>
                  </div>

                  {suggestedStatement && (
                    <Button
                      size="xs"
                      onClick={() => play('polished-audio', suggestedStatement)}
                      className="gap-1.5 text-xs bg-[#2563EB] hover:bg-[#2563EB] text-white font-bold rounded-lg shadow-xs"
                    >
                      <SoundWaveIcon active={isPlaying('polished-audio')} className="w-3.5 h-3.5 text-white" />
                      <span>{isPlaying('polished-audio') ? 'Playing…' : 'Listen to Model'}</span>
                    </Button>
                  )}
                </div>

                <div className="rounded-2xl border border-[#EFF6FF] bg-white p-4 min-h-[140px] shadow-xs">
                  <p className="text-sm font-bold text-slate-900 leading-relaxed whitespace-pre-wrap">
                    {suggestedStatement ? `“${suggestedStatement}”` : originalTranscript ? `“${originalTranscript}”` : <span className="text-slate-400 italic">Generating recommendation…</span>}
                  </p>
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-blue-100 flex flex-wrap gap-2 text-xs font-bold">
                <span className="px-2.5 py-1 rounded-lg bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]">✓ Correct grammar</span>
                <span className="px-2.5 py-1 rounded-lg bg-[#EFF6FF] text-[#2563EB] border border-[#EFF6FF]">✓ Natural phrasing</span>
                <span className="px-2.5 py-1 rounded-lg bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE]">✓ Executive cadence</span>
              </div>
            </div>
          </div>

          {/* Clarity & Coherence Assessment */}
          {analysis?.clarityCoherence && (
            <div className="rounded-3xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 sm:p-8 shadow-xs">
              <div className="flex items-center gap-2 mb-4">
                <Gauge className="w-5 h-5 text-[#2563EB]" />
                <h3 className="font-bold text-slate-900 text-base">Clarity & Structural Flow</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {[
                  { label: 'Clear & Understandable', ok: analysis.clarityCoherence.understandable },
                  { label: 'Logically Ordered Ideas', ok: analysis.clarityCoherence.logicallyOrdered },
                  { label: 'Well-Connected Transitions', ok: analysis.clarityCoherence.wellConnected },
                ].map((item) => (
                  <div key={item.label} className="p-4 rounded-2xl border border-[#E2E8F0] bg-slate-50/40 flex items-center justify-between shadow-xs">
                    <span className="text-xs font-bold text-slate-800">{item.label}</span>
                    <span
                      className={cn(
                        'px-2.5 py-0.5 rounded-md text-[10px] font-bold border',
                        item.ok ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]' : 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]'
                      )}
                    >
                      {item.ok ? '✓ Confirmed' : '! Needs Work'}
                    </span>
                  </div>
                ))}
              </div>
              {analysis.clarityCoherence.explanation && (
                <p className="text-xs text-slate-500 mt-3.5 italic leading-relaxed font-medium">
                  {analysis.clarityCoherence.explanation}
                </p>
              )}
            </div>
          )}

          {/* Sentence Construction Optimizations */}
          {analysis?.sentenceConstruction && analysis.sentenceConstruction.length > 0 && (
            <div className="rounded-3xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 sm:p-8 shadow-xs">
              <div className="flex items-center gap-2 mb-4">
                <BookOpen className="w-5 h-5 text-[#2563EB]" />
                <h3 className="font-bold text-slate-900 text-base">Sentence Construction Optimizations</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {analysis.sentenceConstruction.map((s, i) => (
                  <div key={i} className="p-4 rounded-2xl border border-[#E2E8F0] bg-slate-50/40 space-y-2.5 shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-[#2563EB] uppercase tracking-wider">{s.type}</span>
                      <Button
                        size="xs"
                        variant="ghost"
                        onClick={() => play(`sentence-${i}`, s.suggestion)}
                        className="h-7 px-2 text-xs text-slate-500 hover:text-[#2563EB]"
                        title="Listen to recommendation"
                      >
                        <SoundWaveIcon active={isPlaying(`sentence-${i}`)} className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                    <p className="text-xs font-medium text-slate-800 italic">“{s.sentence}”</p>
                    <p className="text-xs text-slate-500">
                      <span className="font-bold text-slate-700">Issue:</span> {s.issue}
                    </p>
                    <div className="p-3 rounded-xl bg-white border border-[#BFDBFE] text-xs text-[#1D4ED8] font-bold shadow-xs">
                      <span>Recommended:</span> “{s.suggestion}”
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Grammar & Vocabulary Feedback */}
      {activeTab === 'grammar' && (
        <div className="space-y-6">
          {/* Grammar Corrections */}
          <div className="rounded-3xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 sm:p-8 shadow-xs">
            <div className="flex items-center justify-between gap-3 mb-5 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-[#EFF6FF] text-[#2563EB] border border-[#EFF6FF] shadow-xs">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Grammar Corrections</h3>
                  <p className="text-xs text-slate-500 font-medium">Click the audio button to hear the correct native phrasing</p>
                </div>
              </div>
              <span className="text-xs font-bold px-2.5 py-1 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
                {analysis?.grammarCorrections?.length || 0} Identified
              </span>
            </div>

            {analysis?.grammarCorrections && analysis.grammarCorrections.length > 0 ? (
              <div className="space-y-4">
                {analysis.grammarCorrections.map((g, i) => {
                  const audioTarget = g.naturalAlternative || g.correctedSentence;
                  const playing = isPlaying(`grammar-${i}`);
                  return (
                    <div key={i} className="p-4 rounded-2xl border border-[#E2E8F0] bg-slate-50/40 shadow-xs space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2">
                          {g.errorCategory && (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-[#EFF6FF] text-[#2563EB] border border-[#EFF6FF]">
                              {g.errorCategory}
                            </span>
                          )}
                        </div>
                        <Button
                          size="xs"
                          variant="outline"
                          onClick={() => play(`grammar-${i}`, audioTarget)}
                          className="gap-1.5 text-xs shrink-0 rounded-lg font-bold border-slate-200 bg-white"
                          title={playing ? 'Stop listening' : 'Listen to correct sentence'}
                        >
                          <SoundWaveIcon active={playing} className="w-3.5 h-3.5" />
                          <span>{playing ? 'Playing…' : 'Listen'}</span>
                        </Button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs sm:text-sm">
                        <div className="p-3 rounded-xl bg-red-50/70 border border-red-200">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-red-700 block mb-1">You Spoke:</span>
                          <p className="text-slate-800 font-medium line-through decoration-red-400">“{g.original}”</p>
                        </div>
                        <div className="p-3 rounded-xl bg-[#EFF6FF]/70 border border-[#BFDBFE]">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#1D4ED8] block mb-1">Correct Alternative:</span>
                          <p className="text-slate-900 font-bold">“{audioTarget}”</p>
                        </div>
                      </div>

                      {g.explanation && (
                        <p className="text-xs text-slate-500 pl-1 leading-relaxed font-medium">
                          <span className="font-bold text-slate-700">Rule Explanation:</span> {g.explanation}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-10 text-center bg-slate-50/50 rounded-2xl border border-[#E2E8F0]">
                <CheckCircle2 className="w-8 h-8 text-[#2563EB] mx-auto mb-2" />
                <p className="text-sm font-bold text-slate-900">Flawless Grammatical Accuracy</p>
                <p className="text-xs text-slate-500 mt-1">No grammatical errors were detected in your speech sample.</p>
              </div>
            )}
          </div>

          {/* Vocabulary Upgrades */}
          <div className="rounded-3xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 sm:p-8 shadow-xs">
            <div className="flex items-center justify-between gap-3 mb-5 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE] shadow-xs">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Vocabulary Upgrades</h3>
                  <p className="text-xs text-slate-500 font-medium">More precise and impactful terms for professional delivery</p>
                </div>
              </div>
              <span className="text-xs font-bold px-2.5 py-1 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
                {analysis?.vocabularySuggestions?.length || 0} Suggestions
              </span>
            </div>

            {analysis?.vocabularySuggestions && analysis.vocabularySuggestions.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {analysis.vocabularySuggestions.map((v, i) => {
                  const playing = isPlaying(`vocab-${i}`);
                  return (
                    <div key={i} className="p-4 rounded-2xl border border-[#E2E8F0] bg-slate-50/40 flex flex-col justify-between shadow-xs">
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2 text-xs sm:text-sm font-medium">
                            <span className="text-slate-400 line-through">“{v.used}”</span>
                            <span className="text-slate-400">→</span>
                            <span className="font-bold text-[#2563EB]">“{v.suggestion}”</span>
                          </div>
                          <Button
                            size="xs"
                            variant="outline"
                            onClick={() => play(`vocab-${i}`, v.suggestion)}
                            className="h-7 w-7 p-0 shrink-0 text-slate-600 hover:text-[#2563EB] rounded-lg border-slate-200 bg-white"
                            title="Listen to word"
                          >
                            <SoundWaveIcon active={playing} className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                        {v.reason && (
                          <p className="text-xs text-slate-500 leading-relaxed font-medium">{v.reason}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-8 text-center bg-slate-50/50 rounded-2xl border border-[#E2E8F0]">
                <p className="text-xs text-slate-500 font-medium">Your vocabulary selection was well-suited for this scenario.</p>
              </div>
            )}
          </div>

          {/* Words to Practice with Audio */}
          {analysis?.wordsToPractice && analysis.wordsToPractice.length > 0 && (
            <div className="rounded-3xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 sm:p-8 shadow-xs">
              <div className="flex items-center gap-2 mb-2">
                <Volume2 className="w-5 h-5 text-[#2563EB]" />
                <h3 className="font-bold text-slate-900 text-base">Key Terms to Say Aloud</h3>
              </div>
              <p className="text-xs text-slate-500 mb-4 font-medium">Click any term below to listen to its natural pronunciation:</p>
              <div className="flex flex-wrap gap-2.5">
                {analysis.wordsToPractice.map((w, i) => {
                  const playing = isPlaying(`word-${i}`);
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => play(`word-${i}`, w)}
                      className={cn(
                        'inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all shadow-xs',
                        playing
                          ? 'border-[#2563EB] bg-[#2563EB] text-white shadow-xs ring-2 ring-blue-300'
                          : 'border-[#E2E8F0] bg-white text-slate-800 hover:border-[#EFF6FF] hover:text-[#2563EB]'
                      )}
                    >
                      <SoundWaveIcon active={playing} className="w-3.5 h-3.5" />
                      <span>{w}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 pt-6 border-t border-slate-100">
                <PronunciationPractice words={analysis.wordsToPractice} />
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Personalized Practice Plan */}
      {activeTab === 'plan' && (
        <div className="space-y-6">
          <div className="rounded-3xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-3.5 mb-6 pb-4 border-b border-slate-100">
              <div className="p-3 rounded-2xl bg-[#EFF6FF] text-[#2563EB] border border-[#EFF6FF] shadow-xs">
                <Target className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-xl font-extrabold text-slate-900">Your Tailored Practice Roadmap</h3>
                <p className="text-xs sm:text-sm text-slate-500 font-medium">Targeted exercises formulated from your speech patterns</p>
              </div>
            </div>

            {/* Focus Areas */}
            {analysis?.practicePlan?.focusAreas && analysis.practicePlan.focusAreas.length > 0 && (
              <div className="mb-6">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">Priority Focus Competencies</p>
                <div className="flex flex-wrap gap-2">
                  {analysis.practicePlan.focusAreas.map((area, i) => (
                    <span
                      key={i}
                      className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#EFF6FF] text-[#2563EB] border border-[#EFF6FF] shadow-xs"
                    >
                      ★ {area}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Exercises */}
            <div className="space-y-4">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Recommended Exercises</p>
              {(analysis?.practicePlan?.exercises?.length
                ? analysis.practicePlan.exercises
                : [
                    {
                      title: 'Pacing & Articulation Drill',
                      description: 'Read the polished model statement out loud 3 times, focusing on clear pauses at punctuation.',
                      targetError: 'Fluency & Delivery',
                    },
                    {
                      title: 'Vocabulary Replacement Exercise',
                      description: 'Practice substituting everyday filler terms with precise professional terminology from the vocabulary section.',
                      targetError: 'Word Choice Variety',
                    },
                  ]
              ).map((ex, i) => (
                <div key={i} className="p-5 rounded-2xl border border-[#E2E8F0] bg-slate-50/40 shadow-xs hover:border-[#EFF6FF] transition-all">
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-100 text-[#2563EB] text-xs font-bold">
                        {i + 1}
                      </span>
                      <h4 className="font-bold text-slate-900 text-sm sm:text-base">{ex.title}</h4>
                    </div>
                    {ex.targetError && (
                      <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE]">
                        {ex.targetError}
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 font-medium leading-relaxed pl-8">
                    {ex.description}
                  </p>
                </div>
              ))}
            </div>

            {/* Next Step Action Card */}
            <div className="mt-8 rounded-2xl border border-[#EFF6FF] bg-[#EFF6FF]/50 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
              <div>
                <h4 className="font-bold text-slate-900 text-base">Ready to Put This Into Practice?</h4>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5 font-medium">
                  Repeat this scenario applying your polished statement and grammar corrections.
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onBack}
                  className="rounded-xl border-slate-200 bg-white hover:bg-slate-50 font-bold text-slate-700"
                >
                  Scenario Catalog
                </Button>
                {onPracticeAgain && (
                  <Button
                    size="sm"
                    icon={RotateCcw}
                    onClick={onPracticeAgain}
                    className="bg-[#2563EB] hover:bg-[#2563EB] text-white font-bold rounded-xl shadow-xs"
                  >
                    Practice Again
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

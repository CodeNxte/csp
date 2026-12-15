"use client";

import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/Progress";
import { EmptyState } from "@/components/ui/EmptyState";
import { GlobalLoader } from "@/components/shared/GlobalLoader";
import { AdSlot } from "@/components/ads/AdSlot";
import { timeAgo } from "@/lib/formatDate";
import { cn } from "@/lib/cn";
import {
  Mic,
  PhoneCall,
  Clock,
  Zap,
  BookMarked,
  Trophy,
  TrendingUp,
  AlertCircle,
  Sparkles,
  RefreshCw,
  ArrowRight,
} from "lucide-react";
import voiceSessionsService from "@/services/voiceSessions.service";

export interface VoiceAnalyticsDashboardProps {
  onNavigateTab?: (tabId: string) => void;
}

function formatDurationSeconds(seconds: number): string {
  if (!seconds || seconds <= 0) return "0s";
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs}s`;
  if (mins < 60) return `${mins}m ${secs > 0 ? `${secs}s` : ""}`.trim();
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return `${hrs}h ${remMins > 0 ? `${remMins}m` : ""}`.trim();
}

/** One actionable coaching tip rendered in the AI Suggestions card. */
interface AiSuggestion {
  title: string;
  detail: string;
  accent: "blue" | "purple";
}

type MetricKey = "fluency" | "grammar" | "vocabulary" | "clarity" | "confidence";

/** Targeted, metric-driven tips — one per Speaking Dimension. */
const METRIC_SUGGESTIONS: Record<MetricKey, (value: number) => AiSuggestion> = {
  fluency: (v) => ({
    title: "Smooth out your flow",
    detail: `Fluency averages ${v}%. Run one 2-minute timed monologue each day, record it, and replay to hunt down long pauses — halving them lifts the whole call.`,
    accent: "blue",
  }),
  grammar: (v) => ({
    title: "Tighten grammar under pressure",
    detail: `Grammar averages ${v}%. Revisit the correction notes from your recent sessions and speak the corrected forms aloud until they feel automatic.`,
    accent: "purple",
  }),
  vocabulary: (v) => ({
    title: "Add precision to word choice",
    detail: `Vocabulary averages ${v}%. Build 5 workplace-grade words per day in the Vocabulary Builder and use each one in a spoken sentence immediately.`,
    accent: "blue",
  }),
  clarity: (v) => ({
    title: "Sharpen your articulation",
    detail: `Clarity averages ${v}%. Slow your pace to about 130 words per minute and finish every sentence fully — crisp endings read as instant confidence.`,
    accent: "purple",
  }),
  confidence: (v) => ({
    title: "Strengthen vocal confidence",
    detail: `Confidence averages ${v}%. Start each practice by stating your main point in one strong sentence, then expand — leading with certainty builds it.`,
    accent: "blue",
  }),
};

/** Evergreen coaching tips used to round out the card to exactly 5 points. */
const GENERAL_SUGGESTIONS: AiSuggestion[] = [
  {
    title: "Practice daily, even briefly",
    detail: "Ten focused minutes every day beats a single long weekly session — consistency is the strongest predictor of spoken fluency.",
    accent: "purple",
  },
  {
    title: "Record and review yourself",
    detail: "Capture one answer each week and listen critically: filler words, hurried endings and pacing drift are far easier to fix when you hear them.",
    accent: "blue",
  },
  {
    title: "Mix live calls through the week",
    detail: "Unscripted Live Speaking trains reactions, interruptions and improvisation that rehearsed drills cannot simulate.",
    accent: "purple",
  },
  {
    title: "Aim for the 85% benchmark",
    detail: "Each scored session moves your overall average — pick your weakest dimension and let it drive your target for the next practice.",
    accent: "blue",
  },
];

/**
 * Builds exactly 5 actionable tips, personalized and weakest-metrics-first:
 * every evaluated dimension gets a targeted tip (ordered by lowest score),
 * then evergreen suggestions fill any remaining slots.
 */
function buildAiSuggestions(
  metricAverages: Record<MetricKey, number | null>,
): AiSuggestion[] {
  const ranked = (Object.entries(metricAverages) as [MetricKey, number | null][])
    .filter(([, v]) => typeof v === "number")
    .sort((a, b) => (a[1] as number) - (b[1] as number));

  const tips = ranked
    .map(([key, value]) => METRIC_SUGGESTIONS[key]?.(value as number))
    .filter((t): t is AiSuggestion => Boolean(t));

  return [...tips, ...GENERAL_SUGGESTIONS].slice(0, 5);
}

export default function VoiceAnalyticsDashboard({ onNavigateTab }: VoiceAnalyticsDashboardProps) {
  const {
    data: analytics,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["voice-analytics"],
    queryFn: () => voiceSessionsService.analytics(),
    staleTime: 60 * 1000,
    retry: 1,
  });

  if (isLoading) {
    return (
      <div className="py-20">
        <GlobalLoader variant="section" label="Analyzing voice practice records…" />
      </div>
    );
  }

  if (isError || !analytics) {
    return (
      <Card className="rounded-3xl border border-[#E2E8F0] bg-[#FFFFFF] p-8 text-center my-6 shadow-xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600 border border-red-200 mb-3 shadow-xs">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h3 className="text-base font-bold text-slate-900">Unable to load voice analytics</h3>
        <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-4">
          There was an issue fetching your voice practice data. Please try again.
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          className="rounded-xl border-slate-200 bg-white hover:bg-slate-50 font-bold"
        >
          <RefreshCw className="h-3.5 w-3.5 mr-1.5" /> Retry
        </Button>
      </Card>
    );
  }

  const {
    totalSessions,
    totalPracticeTimeSeconds,
    speakingMockCount,
    liveSpeakingCount,
    vocabularyWordsStudied,
    speedDrillsCompleted,
    averageOverall,
    metricAverages,
    scoreTrends,
  } = analytics;

  const aiSuggestions = buildAiSuggestions(metricAverages);

  const hasSessions = totalSessions > 0 || speedDrillsCompleted > 0 || vocabularyWordsStudied > 0;

  if (!hasSessions) {
    return (
      <div className="py-6 space-y-5 max-w-5xl mx-auto">
        <div className="rounded-[20px] border border-indigo-100/80 bg-indigo-50/50 backdrop-blur-md p-8 text-center shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
          <EmptyState
            icon={Mic}
            title="No voice practice sessions recorded yet"
            description="Complete your first speaking mock, live simulation, or speed drill to unlock detailed analytical insights on pronunciation, fluency, and grammar."
            className="py-4"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-white/90 bg-white/90 backdrop-blur-md p-6 flex flex-col justify-between shadow-[0_8px_30px_rgba(99,102,241,0.06)] transition-all hover:-translate-y-0.5">
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] to-[#4F46E5] text-white mb-4 shadow-sm">
                <Mic className="h-5 w-5" />
              </div>
              <h4 className="text-base font-bold text-[#0F172A]">Speaking Mock</h4>
              <p className="text-xs text-[#475569] mt-1.5 leading-relaxed">Practice structured workplace prompts (2–5 min) with instant AI speech scoring.</p>
            </div>
            <Button
              size="sm"
              variant="gradient"
              pill
              className="mt-5 w-full"
              onClick={() => onNavigateTab?.("mock")}
            >
              Start Mock <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Button>
          </div>

          <div className="rounded-2xl border border-white/90 bg-white/90 backdrop-blur-md p-6 flex flex-col justify-between shadow-[0_8px_30px_rgba(99,102,241,0.06)] transition-all hover:-translate-y-0.5">
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-[#6D28D9] to-[#C026D3] text-white mb-4 shadow-sm">
                <PhoneCall className="h-5 w-5" />
              </div>
              <h4 className="text-base font-bold text-[#0F172A]">Live Speaking</h4>
              <p className="text-xs text-[#475569] mt-1.5 leading-relaxed">Full-duplex AI conversational dialogue with live inline grammar coaching.</p>
            </div>
            <Button
              size="sm"
              variant="ai"
              pill
              className="mt-5 w-full"
              onClick={() => onNavigateTab?.("live")}
            >
              Start Live Call <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Button>
          </div>

          <div className="rounded-2xl border border-white/90 bg-white/90 backdrop-blur-md p-6 flex flex-col justify-between shadow-[0_8px_30px_rgba(99,102,241,0.06)] transition-all hover:-translate-y-0.5">
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-amber-100/80 text-amber-600 mb-4">
                <Zap className="h-5 w-5" />
              </div>
              <h4 className="text-base font-bold text-[#0F172A]">Speed Drills</h4>
              <p className="text-xs text-[#475569] mt-1.5 leading-relaxed">Sharpen speech pacing, articulation, word mastery, and delivery drills.</p>
            </div>
            <Button
              size="sm"
              variant="secondary"
              pill
              className="mt-5 w-full"
              onClick={() => onNavigateTab?.("speedDrill")}
            >
              Start Drills <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const metricItems = [
    { label: "Fluency", value: metricAverages.fluency },
    { label: "Grammar", value: metricAverages.grammar },
    { label: "Vocabulary", value: metricAverages.vocabulary },
    { label: "Clarity", value: metricAverages.clarity },
    { label: "Confidence", value: metricAverages.confidence },
  ];

  return (
    <div className="space-y-5 py-2">
      {/* Top Level 4-Column KPI Strip with 1 Gradient Spotlight */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Practice Time */}
        <div className="rounded-2xl border border-white/90 bg-white/90 backdrop-blur-md p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)] flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-100/80 text-[#2563EB]">
            <Clock className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-semibold text-[#475569]">Practice Time</span>
            <p className="mt-0.5 text-2xl font-extrabold text-[#0F172A] tabular-nums">
              {formatDurationSeconds(totalPracticeTimeSeconds)}
            </p>
            <p className="text-[11px] text-[#64748B] truncate">
              {totalSessions} completed session{totalSessions === 1 ? "" : "s"}
            </p>
          </div>
        </div>

        {/* Signature Gradient Spotlight: Average Overall Score */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#2563EB] via-[#6D28D9] to-[#C026D3] p-5 text-white shadow-[0_10px_28px_rgba(99,102,241,0.28)] flex items-center gap-4">
          <div className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm text-white">
            <Trophy className="h-5 w-5" />
          </div>
          <div className="relative z-10 min-w-0">
            <span className="text-xs font-semibold text-white/85">Average Score</span>
            <div className="mt-0.5 flex items-baseline gap-1">
              <span className="text-2xl font-extrabold text-white tabular-nums">
                {averageOverall !== null ? averageOverall : "--"}
              </span>
              {averageOverall !== null && <span className="text-xs font-bold text-white/75">/ 100</span>}
            </div>
            <p className="text-[11px] text-white/80 truncate">
              {averageOverall !== null
                ? averageOverall >= 80
                  ? "Executive communicator"
                  : averageOverall >= 65
                  ? "Strong baseline"
                  : "Building fluency"
                : "Pending evaluation"}
            </p>
          </div>
          <svg
            aria-hidden="true"
            viewBox="0 0 80 48"
            className="pointer-events-none absolute -bottom-1 right-2 h-14 w-24 text-white/15"
            fill="currentColor"
          >
            <rect x="6" y="30" width="10" height="18" rx="3" />
            <rect x="22" y="22" width="10" height="26" rx="3" />
            <rect x="38" y="14" width="10" height="34" rx="3" />
            <rect x="54" y="6" width="10" height="42" rx="3" />
          </svg>
        </div>

        {/* Vocabulary Progress */}
        <div className="rounded-2xl border border-white/90 bg-white/90 backdrop-blur-md p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)] flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-purple-100/80 text-[#6D28D9]">
            <BookMarked className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-semibold text-[#475569]">Vocabulary</span>
            <div className="mt-0.5 flex items-baseline gap-1">
              <span className="text-2xl font-extrabold text-[#0F172A] tabular-nums">{vocabularyWordsStudied}</span>
              <span className="text-xs font-bold text-[#64748B]">words</span>
            </div>
            <p className="text-[11px] text-[#64748B] truncate">Mastered word bank</p>
          </div>
        </div>

        {/* Speed Drills */}
        <div className="rounded-2xl border border-white/90 bg-white/90 backdrop-blur-md p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)] flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-100/80 text-[#16A34A]">
            <Zap className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-semibold text-[#475569]">Speed Drills</span>
            <div className="mt-0.5 flex items-baseline gap-1">
              <span className="text-2xl font-extrabold text-[#0F172A] tabular-nums">{speedDrillsCompleted}</span>
              <span className="text-xs font-bold text-[#64748B]">drills</span>
            </div>
            <p className="text-[11px] text-[#64748B] truncate">Pacing &amp; clarity exercises</p>
          </div>
        </div>
      </div>

      {/* Top Inline Ad Strip */}
      <AdSlot variant="inline-strip" slotId="analytics-top-strip" />

      {/* Middle Grid: Metric Breakdown & Performance Trends */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Core Speaking Skills Assessment */}
        <div className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-6 flex flex-col justify-between shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
          <div>
            <div className="flex items-center justify-between mb-5 border-b border-indigo-100/70 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#8B5CF6] text-white flex items-center justify-center">
                  <Sparkles className="h-4 w-4" />
                </div>
                <h3 className="text-base font-bold text-[#0F172A]">Speaking Dimensions</h3>
              </div>
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-600">
                5 Pillars
              </span>
            </div>

            <div className="space-y-4">
              {metricItems.map((item) => (
                <div key={item.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#0F172A]">{item.label}</span>
                    <span className="font-bold text-[#2563EB] tabular-nums">
                      {item.value !== null ? `${item.value}%` : "No data"}
                    </span>
                  </div>
                  <ProgressBar
                    value={item.value ?? 0}
                    size="sm"
                    color="accent"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-indigo-100/70 flex items-center justify-between text-xs font-semibold text-[#475569]">
            <div className="flex items-center gap-2">
              <Mic className="h-4 w-4 text-[#2563EB]" />
              <span>{speakingMockCount} Speaking Mocks</span>
            </div>
            <div className="flex items-center gap-2">
              <PhoneCall className="h-4 w-4 text-[#6D28D9]" />
              <span>{liveSpeakingCount} Live Calls</span>
            </div>
          </div>
        </div>

        {/* Score Progression Trend */}
        <div className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-6 flex flex-col justify-between shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
          <div>
            <div className="flex items-center justify-between mb-5 border-b border-indigo-100/70 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-100/80 text-[#16A34A] flex items-center justify-center">
                  <TrendingUp className="h-4 w-4" />
                </div>
                <h3 className="text-base font-bold text-[#0F172A]">Performance Progression</h3>
              </div>
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-600">
                Recent Runs
              </span>
            </div>

            {scoreTrends.length === 0 ? (
              <div className="rounded-2xl border border-indigo-100/70 bg-indigo-50/50 py-10 px-4 text-center text-xs font-medium text-[#475569]">
                Complete scored practice sessions to view your performance progression ledger.
              </div>
            ) : (
              <div className="space-y-2.5">
                {scoreTrends.map((trend) => (
                  <div
                    key={trend.id}
                    className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border border-indigo-100/70 bg-indigo-50/30 hover:bg-indigo-50/60 transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-[#0F172A] break-words leading-snug">{trend.title}</p>
                      <p className="text-[11px] text-[#64748B] font-medium">{timeAgo(trend.date)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                          trend.type === "live_speaking"
                            ? "bg-purple-100/80 text-[#6D28D9]"
                            : "bg-indigo-50 text-[#2563EB]",
                        )}
                      >
                        {trend.type === "live_speaking" ? "Live" : "Mock"}
                      </span>
                      <span
                        className={cn(
                          "text-xs font-bold px-2.5 py-0.5 rounded-full tabular-nums",
                          trend.score >= 70
                            ? "bg-emerald-100/80 text-emerald-700"
                            : "bg-rose-100/80 text-rose-600",
                        )}
                      >
                        {trend.score}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-5 pt-3.5 border-t border-indigo-100/70 text-xs font-semibold text-[#475569] flex items-center justify-between">
            <span>Overall Target: 85%+</span>
            <button
              type="button"
              className="rounded-full bg-indigo-50 px-3 py-1 text-[#4F46E5] hover:bg-indigo-100 font-bold cursor-pointer transition-colors"
              onClick={() => onNavigateTab?.("history")}
            >
              View History &rarr;
            </button>
          </div>
        </div>
      </div>

      {/* AI Suggestions */}
      <div className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5 border-b border-indigo-100/70 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#6D28D9] to-[#D946EF] text-white flex items-center justify-center">
              <Sparkles className="h-4 w-4" />
            </div>
            <h3 className="text-base font-bold text-[#0F172A]">AI Coaching Suggestions</h3>
          </div>
          <span className="rounded-full bg-indigo-50 px-3 py-0.5 text-xs font-semibold text-indigo-600">
            {averageOverall !== null ? `Based on ${averageOverall}/100 average` : "Personalized guidance"}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {aiSuggestions.map((tip, idx) => (
            <div
              key={tip.title}
              className="p-4 rounded-2xl border border-indigo-100/70 bg-gradient-to-br from-indigo-50/50 via-purple-50/35 to-white/90"
            >
              <div className="flex items-start gap-3">
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] to-[#6D28D9] text-white text-xs font-extrabold tabular-nums">
                  {idx + 1}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#0F172A] break-words leading-snug">{tip.title}</p>
                  <p className="mt-1 text-xs text-[#475569] leading-relaxed break-words">{tip.detail}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Quick-Navigation: jump straight into practice */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748B] mb-3">Quick Practice Launch</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-white/90 bg-white/90 backdrop-blur-md p-6 flex flex-col justify-between shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] to-[#4F46E5] text-white mb-3.5 shadow-sm">
                <Zap className="h-5 w-5" />
              </div>
              <h4 className="text-base font-bold text-[#0F172A]">Speed Drill</h4>
              <p className="text-xs text-[#475569] mt-1.5 leading-relaxed">Timed speaking drills that sharpen pacing, clarity, and delivery under pressure.</p>
            </div>
            <Button
              size="sm"
              variant="gradient"
              pill
              className="mt-5 w-full"
              onClick={() => onNavigateTab?.("speedDrill")}
            >
              Open Speed Drill <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Button>
          </div>

          <div className="rounded-2xl border border-white/90 bg-white/90 backdrop-blur-md p-6 flex flex-col justify-between shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-purple-100/80 text-[#6D28D9] mb-3.5">
                <BookMarked className="h-5 w-5" />
              </div>
              <h4 className="text-base font-bold text-[#0F172A]">Vocabulary</h4>
              <p className="text-xs text-[#475569] mt-1.5 leading-relaxed">Build workplace-grade word power and lock it in with spaced practice.</p>
            </div>
            <Button
              size="sm"
              variant="ai"
              pill
              className="mt-5 w-full"
              onClick={() => onNavigateTab?.("vocabulary")}
            >
              Open Vocabulary <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Button>
          </div>

          <div className="rounded-2xl border border-white/90 bg-white/90 backdrop-blur-md p-6 flex flex-col justify-between shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100/80 text-[#16A34A] mb-3.5">
                <PhoneCall className="h-5 w-5" />
              </div>
              <h4 className="text-base font-bold text-[#0F172A]">Live Speaking</h4>
              <p className="text-xs text-[#475569] mt-1.5 leading-relaxed">Hold a real-time AI conversation with instant grammar coaching inline.</p>
            </div>
            <Button
              size="sm"
              variant="secondary"
              pill
              className="mt-5 w-full"
              onClick={() => onNavigateTab?.("live")}
            >
              Start Live Call <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  History,
  Mic,
  PhoneCall,
  Calendar,
  Clock,
  Trophy,
  MessageSquareText,
  AlertCircle,
  RefreshCw,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge, type BadgeColor } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/Progress";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { GlobalLoader } from "@/components/shared/GlobalLoader";
import { AdSlot } from "@/components/ads";
import { cn } from "@/lib/cn";
import voiceSessionsService from "@/services/voiceSessions.service";

/**
 * Voice Practice → History tab.
 * Reads the owner-scoped unified session ledger:
 * GET /api/voice-sessions/history (optionally ?type=speaking_mock).
 * Standardized to Editorial Luxury Standard (#2563EB, #FFFFFF, #2563EB, #F8FAFC).
 */

interface KeyCorrection {
  original: string;
  corrected: string;
  explanation?: string;
  type?: string;
}

interface SessionRecord {
  id: number | string;
  type?: string;
  title?: string;
  completedAt?: string | null;
  startedAt?: string | null;
  durationSeconds?: number | null;
  status?: string | null;
  overall?: number | null;
  turnCount?: number | null;
  wordCount?: number | null;
  metrics?: Record<string, unknown>;
  keyCorrections?: KeyCorrection[];
}

interface DetailRecord extends SessionRecord {
  transcript?: Array<{ role: string; text: string; at?: string }>;
  analysisFull?: Record<string, unknown>;
  details?: Record<string, unknown>;
}

export interface VoiceHistorySectionProps {
  /** Only show this session type; omit to show the full voice ledger. */
  type?: string;
  onNavigateTab?: (tab: string) => void;
}

const METRIC_LABELS: Array<{ key: string; label: string }> = [
  { key: "fluency", label: "Fluency" },
  { key: "grammar", label: "Grammar" },
  { key: "vocabulary", label: "Vocabulary" },
  { key: "clarity", label: "Clarity" },
  { key: "confidence", label: "Confidence" },
];

function formatDuration(seconds?: number | null): string {
  if (!seconds || seconds <= 0) return "-";
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  if (m === 0) return `${s}s`;
  return `${m}m ${s > 0 ? `${s}s` : ""}`.trim();
}

function formatDate(value?: string | null): string {
  if (!value) return "-";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? "-"
    : d.toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
}

function scoreBand(score: number | null | undefined): { label: string; className: string; color: BadgeColor } {
  if (score == null) return { label: "Pending", className: "text-slate-400", color: "gray" };
  if (score >= 80) return { label: "Excellent", className: "text-[#2563EB]", color: "green" };
  if (score >= 65) return { label: "Strong", className: "text-[#2563EB]", color: "accent" };
  if (score >= 50) return { label: "Developing", className: "text-[#2563EB]", color: "yellow" };
  return { label: "Needs Practice", className: "text-red-600", color: "red" };
}

function SessionReportModal({
  sessionId,
  onClose,
}: {
  sessionId: number | string | null;
  onClose: () => void;
}) {
  const { data: detailRaw, isLoading, isError } = useQuery({
    queryKey: ["voice-session-detail", sessionId],
    queryFn: () => voiceSessionsService.detail(sessionId as number | string),
    enabled: sessionId !== null,
    staleTime: 60 * 1000,
  });
  const detail = (detailRaw ?? undefined) as DetailRecord | undefined;

  const metrics = (detail?.metrics ?? {}) as Record<string, unknown>;
  const transcript = Array.isArray(detail?.transcript) ? detail!.transcript! : [];

  const details = (detail?.details ?? {}) as Record<string, unknown>;
  const rawCorrections = (
    Array.isArray(details.grammarCorrections)
      ? details.grammarCorrections
      : Array.isArray(detail?.analysisFull?.grammarCorrections)
      ? (detail?.analysisFull?.grammarCorrections as unknown[])
      : Array.isArray(details.vocabularySuggestions)
      ? details.vocabularySuggestions
      : []
  ) as Array<Record<string, unknown>>;

  const correctionsList = rawCorrections
    .map((g) => ({
      original: String(g.original || g.mistake || ""),
      corrected: String(g.correctedSentence || g.corrected || g.natural || ""),
      explanation: String(g.explanation || g.why || ""),
      type: String(g.errorType || g.type || "Grammar"),
    }))
    .filter((c) => c.original && c.corrected);

  return (
    <Modal
      open={sessionId !== null}
      onClose={onClose}
      size="lg"
      title={detail?.title ?? "Session Report"}
      description={
        detail
          ? `${detail.type === "live_speaking" ? "Live Speaking" : "Speaking Mock"} · ${formatDate(detail.completedAt)}`
          : undefined
      }
    >
      <div className="space-y-5">
        {isLoading && (
          <div className="py-10 text-center text-xs text-slate-500">Loading session report…</div>
        )}
        {isError && (
          <div className="py-10 text-center text-xs text-slate-500">
            Could not load this session. Please try again.
          </div>
        )}
        {!isLoading && !isError && detail && (
          <>
            {/* Overall score */}
            <div className="flex items-center gap-4 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 shadow-xs">
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE]/60 shadow-xs">
                <Trophy className="h-6 w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-slate-500">Overall Score</p>
                <p className="text-2xl font-bold text-slate-900 tabular-nums">
                  {detail.overall ?? "-"}
                  <span className="text-sm font-medium text-slate-500">/100</span>
                </p>
              </div>
              <Badge color={scoreBand(detail.overall).color} size="md" dot>
                {scoreBand(detail.overall).label}
              </Badge>
            </div>

            {/* Quick Session Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-center">
              <div className="rounded-xl border border-[#E2E8F0] bg-slate-50/50 p-2.5">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Duration</span>
                <span className="text-sm font-extrabold text-slate-800">{formatDuration(detail.durationSeconds)}</span>
              </div>
              <div className="rounded-xl border border-[#E2E8F0] bg-slate-50/50 p-2.5">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Turns</span>
                <span className="text-sm font-extrabold text-slate-800">{detail.turnCount ?? 0}</span>
              </div>
              <div className="rounded-xl border border-[#E2E8F0] bg-slate-50/50 p-2.5">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Words Spoken</span>
                <span className="text-sm font-extrabold text-slate-800">{detail.wordCount ?? 0}</span>
              </div>
            </div>

            {/* Metric breakdown */}
            <div className="space-y-2.5">
              {METRIC_LABELS.map((m) => {
                const value = metrics[m.key];
                const v = typeof value === "number" ? value : null;
                return (
                  <div key={m.key} className="flex items-center gap-3">
                    <span className="w-24 shrink-0 text-xs font-semibold text-slate-600">{m.label}</span>
                    <ProgressBar value={v ?? 0} size="sm" className="flex-1" />
                    <span className="w-12 shrink-0 text-right text-xs font-bold text-slate-800 tabular-nums">
                      {v != null ? `${v}%` : "-"}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Key Mistakes vs. Corrections Section */}
            {correctionsList.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                    <Sparkles className="h-3.5 w-3.5" /> Mistakes &amp; Corrections ({correctionsList.length})
                  </p>
                  <span className="text-[11px] font-semibold text-slate-500">
                    Prioritized Review
                  </span>
                </div>
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {correctionsList.map((c, i) => (
                    <div
                      key={i}
                      className="rounded-xl border border-[#BFDBFE]/80 bg-[#EFF6FF]/40 p-3 text-xs space-y-1.5 shadow-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900">Turn Correction</span>
                        <span className="px-2 py-0.5 rounded-full bg-[#F3E8FF] text-[#2563EB] text-[10px] font-bold uppercase">
                          {c.type}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="line-through text-red-500 font-medium">
                          &ldquo;{c.original}&rdquo;
                        </span>
                        <span className="text-slate-400 font-bold">→</span>
                        <span className="text-[#2563EB] font-bold">
                          &ldquo;{c.corrected}&rdquo;
                        </span>
                      </div>
                      {c.explanation && (
                        <p className="text-[11px] text-slate-600 leading-normal">
                          {c.explanation}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Transcript */}
            <div>
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
                <MessageSquareText className="h-3.5 w-3.5 text-[#2563EB]" /> Transcript
              </p>
              <div className="mt-2.5 max-h-64 space-y-2.5 overflow-y-auto pr-1">
                {transcript.length === 0 ? (
                  <p className="py-4 text-center text-xs text-slate-500">No transcript recorded.</p>
                ) : (
                  transcript.map((turn, i) => (
                    <div
                      key={i}
                      className={cn(
                        "rounded-xl border p-3 text-xs leading-relaxed shadow-xs",
                        turn.role === "user"
                          ? "border-[#EFF6FF]/80 bg-[#EFF6FF]/50"
                          : "border-[#E2E8F0] bg-[#FFFFFF]",
                      )}
                    >
                      <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        {turn.role === "user" ? "You" : "Sphere"}
                      </p>
                      <p className="text-slate-800">{turn.text}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}

export default function VoiceHistorySection({ type, onNavigateTab }: VoiceHistorySectionProps) {
  const [activeReportId, setActiveReportId] = useState<number | string | null>(null);
  const [search, setSearch] = useState("");

  const { data: sessions, isLoading, isError, refetch } = useQuery({
    queryKey: ["voice-history", type ?? "all"],
    queryFn: () => voiceSessionsService.history(type ? { type } : {}),
    staleTime: 30 * 1000,
  });

  const rows = useMemo<SessionRecord[]>(() => {
    const list = Array.isArray(sessions) ? sessions : [];
    const needle = search.trim().toLowerCase();
    return needle
      ? list.filter((s) => String(s.title ?? "").toLowerCase().includes(needle))
      : list;
  }, [sessions, search]);

  const metrics = useMemo(() => {
    const scored = rows.filter((r) => typeof r.overall === "number");
    const avg =
      scored.length > 0
        ? Math.round(
            scored.reduce((sum, r) => sum + (Number(r.overall) || 0), 0) / scored.length,
          )
        : null;
    const best = scored.length > 0 ? Math.max(...scored.map((r) => Number(r.overall) || 0)) : null;
    const totalSeconds = rows.reduce((sum, r) => sum + (Number(r.durationSeconds) || 0), 0);
    const liveCount = rows.filter((r) => r.type === "live_speaking").length;
    return { avg, best, totalSeconds, liveCount, mockCount: rows.length - liveCount };
  }, [rows]);

  if (isLoading) {
    return (
      <div className="py-20">
        <GlobalLoader variant="section" label="Loading session history…" />
      </div>
    );
  }

  if (isError) {
    return (
      <Card className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-8 text-center my-6 shadow-xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#2563EB] mb-3">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h3 className="text-base font-bold text-slate-900">Unable to load history</h3>
        <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-4">
          There was an issue fetching your voice session history. Please try again.
        </p>
        <Button variant="outline" size="sm" onClick={() => refetch()}>
          <RefreshCw className="h-3.5 w-3.5 mr-1.5" /> Retry
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-5 py-2">
      {/* ── Summary metric tiles (4-col w/ 1 Gradient Spotlight) ── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-white/90 bg-white/90 backdrop-blur-md p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)] flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-100/80 text-[#2563EB]">
            <History className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-semibold text-[#475569]">Sessions Logged</span>
            <p className="mt-0.5 text-2xl font-extrabold text-[#0F172A] tabular-nums">{rows.length}</p>
            <p className="text-[11px] text-[#64748B]">All voice sessions</p>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#2563EB] via-[#6D28D9] to-[#C026D3] p-5 text-white shadow-[0_10px_28px_rgba(99,102,241,0.28)] flex items-center gap-4">
          <div className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm text-white">
            <Trophy className="h-5 w-5" />
          </div>
          <div className="relative z-10 min-w-0">
            <span className="text-xs font-semibold text-white/85">Average Score</span>
            <p className="mt-0.5 text-2xl font-extrabold text-white tabular-nums">
              {metrics.avg != null ? `${metrics.avg}%` : "-"}
            </p>
            <p className="text-[11px] text-white/80">Across scored sessions</p>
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

        <div className="rounded-2xl border border-white/90 bg-white/90 backdrop-blur-md p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)] flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-100/80 text-[#16A34A]">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-semibold text-[#475569]">Best Score</span>
            <p className="mt-0.5 text-2xl font-extrabold text-[#0F172A] tabular-nums">
              {metrics.best != null ? `${metrics.best}%` : "-"}
            </p>
            <p className="text-[11px] text-[#64748B]">Personal record</p>
          </div>
        </div>

        <div className="rounded-2xl border border-white/90 bg-white/90 backdrop-blur-md p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)] flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-purple-100/80 text-[#6D28D9]">
            <Clock className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-semibold text-[#475569]">Practice Time</span>
            <p className="mt-0.5 text-2xl font-extrabold text-[#0F172A] tabular-nums">
              {formatDuration(metrics.totalSeconds)}
            </p>
            <p className="text-[11px] text-[#64748B]">Total speaking time</p>
          </div>
        </div>
      </div>

      {/* ── Search bar ── */}
      {rows.length > 0 && (
        <div className="relative w-full sm:w-80">
          <Mic className="absolute left-4 top-3 h-4 w-4 text-[#64748B]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search voice sessions…"
            className="w-full h-10 rounded-full border border-indigo-100 bg-white/90 backdrop-blur-md px-4 pl-10 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
      )}

      {/* ── Leaderboard-style Session Table ── */}
      {rows.length === 0 ? (
        <div className="rounded-[20px] border border-indigo-100/70 bg-indigo-50/50 backdrop-blur-md p-8">
          <EmptyState
            icon={Mic}
            title="No voice practice sessions yet"
            description="Take your first speaking mock — Sphere will score your fluency, grammar, vocabulary, and delivery, and every completed session appears here."
            action={
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button variant="gradient" pill onClick={() => onNavigateTab?.("mock")}>
                  Start Speaking Mock <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </Button>
                {!type && (
                  <Button variant="secondary" pill icon={PhoneCall} onClick={() => onNavigateTab?.("live")}>
                    Try Live Speaking
                  </Button>
                )}
              </div>
            }
          />
        </div>
      ) : (
        <div className="overflow-hidden rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
          <div className="hidden sm:grid sm:grid-cols-12 items-center gap-4 border-b border-indigo-100/70 bg-indigo-50/45 px-5 py-3 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
            <div className="col-span-5">Session Title &amp; Date</div>
            <div className="col-span-2">Mode</div>
            <div className="col-span-3">Score</div>
            <div className="col-span-2 text-right">Action</div>
          </div>

          <div className="divide-y divide-indigo-100/60">
            {rows.map((s) => {
              const isLive = s.type === "live_speaking";
              const band = scoreBand(s.overall);
              const Icon = isLive ? PhoneCall : Mic;
              const dateText = formatDate(s.completedAt || s.startedAt);
              const score = s.overall != null ? Math.round(Number(s.overall) || 0) : 0;

              return (
                <div
                  key={s.id}
                  className="grid grid-cols-1 sm:grid-cols-12 items-center gap-3 sm:gap-4 px-5 py-4 hover:bg-indigo-50/35 transition-colors"
                >
                  <div className="sm:col-span-5 flex items-center gap-3.5 min-w-0">
                    <div
                      className={cn(
                        "w-10 h-10 rounded-full flex items-center justify-center shrink-0",
                        isLive
                          ? "bg-purple-100/80 text-[#6D28D9]"
                          : "bg-blue-100/80 text-[#2563EB]"
                      )}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-[#0F172A] text-sm truncate">
                        {s.title || (isLive ? "Live Speaking Session" : "Speaking Mock")}
                      </p>
                      <p className="text-xs text-[#64748B] mt-0.5 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#94A3B8]" />
                        <span>{dateText}</span>
                      </p>
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                        isLive ? "bg-purple-100/80 text-[#6D28D9]" : "bg-indigo-50 text-[#2563EB]"
                      )}
                    >
                      {isLive ? "Live Speaking" : "Speaking Mock"}
                    </span>
                  </div>

                  <div className="sm:col-span-3 flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <ProgressBar value={score} size="sm" color="accent" />
                    </div>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums",
                        s.overall == null
                          ? "bg-indigo-50 text-indigo-600"
                          : score >= 70
                          ? "bg-emerald-100/80 text-emerald-700"
                          : "bg-rose-100/80 text-rose-600"
                      )}
                    >
                      {s.overall != null ? `${s.overall}%` : band.label}
                    </span>
                  </div>

                  <div className="sm:col-span-2 flex justify-end">
                    <Button
                      size="sm"
                      variant="ai"
                      pill
                      onClick={() => setActiveReportId(s.id)}
                    >
                      View Report <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <SessionReportModal sessionId={activeReportId} onClose={() => setActiveReportId(null)} />

      {/* Non-intrusive inline sponsor strip (auto-hidden on restricted/fullscreen routes) */}
      <AdSlot variant="inline-strip" slotId="voice-history-inline" accentColor="purple" />
    </div>
  );
}

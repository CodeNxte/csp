"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import {
  Mic,
  MicOff,
  PhoneOff,
  Send,
  Sparkles,
  Clock,
  MessageSquare,
  TrendingUp,
  TrendingDown,
  Minus,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/cn";
import { type Correction } from "./FeedbackPanel";
import { SphereAvatar } from "@/components/voice/SphereAvatar";
import { type SpeakingMarkState } from "./speakingMark";
import type { GeminiLiveStatus } from "@/lib/gemini-live/GeminiLiveVoiceEngine";

/** One rendered line in the live transcript. */
export interface LiveMessage {
  id: string;
  role: "user" | "ai";
  text: string;
  streaming?: boolean;
  interrupted?: boolean;
  flagged?: Correction[];
  /** Grammar evaluation outcome for the user's turn (rendered as a badge/card). */
  grammarStatus?: "perfect" | "corrected";
  turnId?: string;
}

export interface LiveCallViewProps {
  messages: LiveMessage[];
  interim: string;
  listening: boolean;
  aiSpeaking: boolean;
  micOn: boolean;
  elapsed: number;
  network: "online" | "offline";
  /** Live session status (state machine only — technical ids stay internal). */
  engineStatus: GeminiLiveStatus;
  connectionError?: string | null;
  corrections: Correction[];
  selectedFlagId: string | null;
  onToggleMic: () => void;
  onFlagClick: (correction: Correction) => void;
  onEndCall: () => void;
  onSubmitText?: (text: string) => void;
  speakingMark?: SpeakingMarkState | null;
  /** True while the session runs on a backup connection. */
  fallbackActive?: boolean;
}

function formatClock(totalSeconds: number) {
  const s = Math.max(0, Math.floor(totalSeconds || 0));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

/** Speaking Mark badge - shows 0-100 quality score with trend indicator */
function SpeakingMarkBadge({ mark }: { mark: SpeakingMarkState | null | undefined }) {
  if (!mark) return null;

  const getTrendIcon = () => {
    if (mark.trend === "up") return <TrendingUp className="w-3 h-3 text-[#2563EB]" />;
    if (mark.trend === "down") return <TrendingDown className="w-3 h-3 text-red-600" />;
    return <Minus className="w-3 h-3 text-slate-500" />;
  };

  const getScoreColor = (value: number) => {
    if (value >= 85) return "text-[#2563EB] bg-[#EFF6FF] border-[#BFDBFE]";
    if (value >= 70) return "text-[#2563EB] bg-[#EFF6FF] border-[#EFF6FF]";
    if (value >= 55) return "text-[#2563EB] bg-[#EFF6FF] border-[#BFDBFE]";
    return "text-red-600 bg-red-50 border-red-200";
  };

  const colorClasses = getScoreColor(mark.value);

  return (
    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border shadow-2xs" title={`Speaking Mark: ${mark.label} (${mark.value}/100) · ${mark.trend === "up" ? "Improving" : mark.trend === "down" ? "Declining" : "Steady"}`}>
      <div className={`flex items-center justify-center w-7 h-7 rounded-lg font-bold ${colorClasses}`}>
        {mark.value}
      </div>
      <div className="flex flex-col items-start leading-tight min-w-0">
        <span className="text-[10px] uppercase tracking-wider font-bold text-slate-500">Speaking Mark</span>
        <div className="flex items-center gap-1">
          <span className={`text-xs font-bold ${colorClasses.split(" ")[0]}`}>{mark.label}</span>
          {getTrendIcon()}
        </div>
      </div>
    </div>
  );
}

/** Split a user message into normal vs flagged segments for inline wavy purple underlines */
function flaggedSegments(text: string, flags: Correction[]) {
  const ranges: { start: number; end: number; flagId: string }[] = [];
  const lower = String(text).toLowerCase();

  for (const f of flags || []) {
    const needle = String(f.original || "").toLowerCase().trim();
    if (!needle || needle.length < 2) continue;
    let from = 0;
    while (from < lower.length) {
      const idx = lower.indexOf(needle, from);
      if (idx === -1) break;
      ranges.push({ start: idx, end: idx + needle.length, flagId: f.flagId });
      from = idx + needle.length;
    }
  }

  ranges.sort((a, b) => a.start - b.start);
  const merged: typeof ranges = [];
  for (const r of ranges) {
    const last = merged[merged.length - 1];
    if (!last || r.start >= last.end) merged.push(r);
  }

  const parts: { text: string; flagId: string | null }[] = [];
  let cursor = 0;
  for (const r of merged) {
    if (r.start > cursor) parts.push({ text: text.slice(cursor, r.start), flagId: null });
    parts.push({ text: text.slice(r.start, r.end), flagId: r.flagId });
    cursor = r.end;
  }
  if (cursor < text.length) parts.push({ text: text.slice(cursor), flagId: null });
  return parts.length ? parts : [{ text, flagId: null }];
}

export default function LiveCallView({
  messages,
  interim,
  listening,
  aiSpeaking,
  micOn,
  elapsed,
  network,
  engineStatus,
  connectionError,
  corrections,
  selectedFlagId,
  onToggleMic,
  onFlagClick,
  onEndCall,
  onSubmitText,
  speakingMark,
  fallbackActive,
}: LiveCallViewProps) {
  const [typedInput, setTypedInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const engineReady = engineStatus.state === "ready";

  // Auto-scroll on new transcript lines or interim streaming
  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, interim, aiSpeaking]);

  const handleSendText = () => {
    const trimmed = typedInput.trim();
    if (!trimmed || !engineReady) return;
    if (onSubmitText) {
      onSubmitText(trimmed);
      setTypedInput("");
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendText();
    }
  };

  const currentStatusLabel = !engineReady && engineStatus.state === "connecting"
    ? "Connecting to Sphere…"
    : !engineReady && engineStatus.state === "disconnected"
    ? "Reconnecting..."
    : !engineReady && engineStatus.state === "stopped"
    ? "Session ended"
    : aiSpeaking
    ? "Sphere is speaking…"
    : listening && micOn
    ? "Listening to you — just talk naturally"
    : !micOn
    ? "Mic Muted (Type below or un-mute)"
    : "Sphere Connected";

  return (
    <div className="light">
      <div
        className="flex-1 flex flex-col gap-4 py-1"
        aria-label="Live speaking session with Sphere"
      >
      {/* ── Top Bar Status ── */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/90 bg-white/85 backdrop-blur-md px-4 py-3 shadow-[0_6px_24px_rgba(99,102,241,0.06)]">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <div className="flex h-3 w-3 relative">
            <span
              className={cn(
                "animate-ping absolute inline-flex h-full w-full rounded-full opacity-75",
                network === "online" ? "bg-emerald-400" : "bg-rose-400",
              )}
            />
            <span
              className={cn(
                "relative inline-flex rounded-full h-3 w-3",
                network === "online" ? "bg-[#16A34A]" : "bg-rose-600",
              )}
            />
          </div>
          <span className="text-sm font-extrabold text-[#0F172A]">
            {network === "online" ? "Live AI Speaking Session" : "Reconnecting..."}
          </span>
          <span className="text-xs px-3 py-0.5 rounded-full bg-purple-100/80 text-[#6D28D9] font-semibold">
            Real-Time Grammar Coach
          </span>
        </div>

        <div className="flex items-center gap-2">
          <SpeakingMarkBadge mark={speakingMark} />
          <div className="flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-indigo-50/80 border border-indigo-100 text-xs font-mono font-bold text-[#0F172A]">
            <Clock className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>{formatClock(elapsed)}</span>
          </div>
        </div>
      </div>

      {/* ── Connection Status Banner (never technical — always "Sphere") ── */}
      {(fallbackActive || connectionError || (!engineReady && engineStatus.state !== "idle")) && (
        <div
          className={cn(
            "px-4 py-2.5 rounded-2xl text-xs font-medium flex items-center justify-between shadow-xs border backdrop-blur-md",
            connectionError
              ? "bg-rose-50/90 border-rose-200 text-rose-800"
              : fallbackActive
              ? "bg-amber-50/90 border-amber-200 text-amber-800"
              : "bg-indigo-50/90 border-indigo-100 text-[#0F172A]",
          )}
        >
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "flex h-2 w-2 rounded-full animate-pulse",
                connectionError ? "bg-rose-600" : fallbackActive ? "bg-amber-500" : "bg-[#2563EB]",
              )}
            />
            <span>
              {connectionError ? (
                <>
                  <strong>Voice connection failed.</strong> {connectionError}
                </>
              ) : fallbackActive ? (
                <>
                  ⚡ <strong>Sphere switched to a backup connection.</strong> Your live conversation is continuing seamlessly.
                </>
              ) : (
                <>
                  <strong>Connecting to Sphere</strong> — this only takes a moment…
                </>
              )}
            </span>
          </div>
          {!connectionError && (
            <span className="text-[11px] font-semibold text-[#475569] bg-white/85 px-2.5 py-0.5 rounded-full border border-indigo-100">
              {fallbackActive ? "Auto-Recovery Active" : "Smart Connection"}
            </span>
          )}
        </div>
      )}

      {/* ── Split-Screen Frosted Bento Workspace ── */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-0">
        {/* ── Left Column: Sphere Call Interface & Active Controls ── */}
        <div className="lg:col-span-5 flex flex-col justify-between rounded-[20px] bg-white/90 backdrop-blur-md border border-white/90 p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)] min-w-0">
          {/* Top Session Tag */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-[#4F46E5] whitespace-nowrap">
              <span className={cn("h-2 w-2 rounded-full", engineReady ? "bg-[#2563EB] animate-pulse" : "bg-slate-400")} />
              SPHERE LIVE ASSISTANT
            </span>
            <Badge color={aiSpeaking ? "purple" : !engineReady ? "yellow" : "accent"} size="xs" dot>
              {currentStatusLabel}
            </Badge>
          </div>

          {/* Center: Animated Sphere Avatar + Cobalt-to-Violet Sound Bars */}
          <div className="flex flex-col items-center justify-center py-5">
            <SphereAvatar
              state={
                !micOn
                  ? "muted"
                  : aiSpeaking
                  ? "speaking"
                  : listening
                  ? "listening"
                  : "idle"
              }
              size="lg"
              showStatusPill={true}
              showSoundWaves={true}
            />

            <h3 className="mt-3 text-xl font-extrabold tracking-tight text-[#0F172A]">
              Sphere
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5 font-medium text-center">
              AI Speaking Partner · Full-duplex
            </p>

            {/* Connection pill */}
            {engineReady ? (
              <div className="mt-3.5 flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-100/80 text-[11px] font-semibold text-emerald-700">
                <span className="flex h-2 w-2 rounded-full bg-emerald-600" />
                <span className="truncate sm:whitespace-normal">
                  Connected · Voice {engineStatus.voice ?? "default"}
                </span>
              </div>
            ) : (
              <div className="mt-3.5 flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-[11px] font-medium text-[#4F46E5] max-w-full text-center">
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate sm:whitespace-normal">Full-duplex live: speak anytime</span>
              </div>
            )}
          </div>

          {/* Bottom Session Controls: Circular Gradient Mic Toggle + Soft Rose End Pill */}
          <div className="pt-4 border-t border-indigo-100/70 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onToggleMic}
                aria-label={micOn ? "Mute Microphone (M)" : "Unmute Microphone (M)"}
                title={micOn ? "Mute Microphone (M)" : "Unmute Microphone (M)"}
                className={cn(
                  "flex h-12 w-12 items-center justify-center rounded-full text-white transition-all duration-200 active:scale-95 cursor-pointer shadow-md",
                  micOn
                    ? "bg-gradient-to-br from-[#2563EB] via-[#6366F1] to-[#A855F7] shadow-indigo-500/25 hover:opacity-95"
                    : "bg-amber-500 hover:bg-amber-600 shadow-amber-500/20",
                )}
              >
                {micOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
              </button>
              <span className="text-xs font-bold text-[#0F172A]">
                {micOn ? "Mic Active" : "Mic Muted"}
              </span>
            </div>

            <button
              type="button"
              onClick={onEndCall}
              className="flex items-center justify-center gap-2 px-5 h-11 rounded-full bg-rose-100 text-rose-700 hover:bg-rose-200/85 border border-rose-200 text-xs font-bold transition-all duration-200 active:scale-95 cursor-pointer"
              title="End Call Session"
            >
              <PhoneOff className="w-4 h-4" />
              <span>End Session</span>
            </button>
          </div>
        </div>

        {/* ── Right Column: Live Transcript & Real-Time Inline Grammar ── */}
        <div className="lg:col-span-7 flex flex-col rounded-[20px] bg-white/90 backdrop-blur-md border border-white/90 p-5 sm:p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)] min-h-[480px] min-w-0">
          {/* Transcript Header */}
          <div className="flex items-center justify-between pb-4 border-b border-indigo-100/70">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#2563EB] to-[#8B5CF6] text-white">
                <MessageSquare className="w-4 h-4" />
              </span>
              <h4 className="text-sm font-bold text-[#0F172A]">
                Live Transcript &amp; Grammar
              </h4>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-600 font-semibold">
                {messages.length} turns
              </span>
              {corrections.length > 0 && (
                <span className="px-2.5 py-0.5 rounded-full bg-purple-100/80 text-[#6D28D9] font-bold">
                  {corrections.length} correction{corrections.length > 1 ? "s" : ""}
                </span>
              )}
            </div>
          </div>

          {/* Scrolling Transcript Stream */}
          <div
            ref={scrollRef}
            className="mt-3 mb-3 flex-1 min-h-0 max-h-[340px] sm:max-h-[400px] overflow-y-auto p-4 space-y-4 rounded-2xl bg-indigo-50/35 border border-indigo-100/70"
          >
            {messages.length === 0 && !interim && (
              <div className="py-16 text-center">
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-indigo-100/80 text-[#2563EB] mb-2.5">
                  <Mic className="h-5 w-5" />
                </div>
                <p className="text-sm font-bold text-[#0F172A]">
                  Conversation transcript will appear here.
                </p>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Speak into your microphone or type a message below to begin.
                </p>
              </div>
            )}

            {messages.map((m) => {
              const isUser = m.role === "user";
              const userFlags = m.flagged || [];

              return (
                <div
                  key={m.id}
                  className={cn("flex flex-col gap-1.5", isUser ? "items-end" : "items-start")}
                >
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#64748B] px-1">
                    <span>{isUser ? "You" : "Sphere"}</span>
                  </div>

                  {/* Main Bubble */}
                  <div
                    className={cn(
                      "max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-2xs",
                      isUser
                        ? "bg-gradient-to-r from-[#2563EB] to-[#6366F1] text-white rounded-tr-xs"
                        : "bg-white/95 text-[#0F172A] border border-indigo-100/80 rounded-tl-xs",
                    )}
                  >
                    {isUser && userFlags.length > 0 ? (
                      <p className="whitespace-pre-wrap">
                        {flaggedSegments(m.text, userFlags).map((part, i) => {
                          const flag = part.flagId
                            ? userFlags.find((f) => f.flagId === part.flagId)
                            : undefined;

                          return flag ? (
                            <button
                              key={i}
                              type="button"
                              onClick={() => onFlagClick(flag)}
                              className={cn(
                                "underline decoration-wavy decoration-amber-300 underline-offset-4 font-semibold text-amber-100 hover:text-white transition cursor-pointer",
                                selectedFlagId === flag.flagId && "bg-white/20 rounded px-0.5",
                              )}
                              title={flag.explanation || "Click to see correction"}
                            >
                              {part.text}
                            </button>
                          ) : (
                            <span key={i}>{part.text}</span>
                          );
                        })}
                      </p>
                    ) : (
                      <p className="whitespace-pre-wrap">
                        {m.text}
                        {m.streaming && (
                          <span className="inline-block w-1.5 h-4 ml-1 bg-[#2563EB] animate-pulse" />
                        )}
                      </p>
                    )}
                  </div>

                  {/* Perfect Grammar badge */}
                  {isUser && m.grammarStatus === "perfect" && userFlags.length === 0 && (
                    <div className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-emerald-100/80 px-3 py-0.5 text-[11px] font-semibold text-emerald-700">
                      <Sparkles className="w-3 h-3" />
                      <span>Perfect Grammar</span>
                    </div>
                  )}

                  {/* Real-Time Inline Grammar Correction Cards */}
                  {isUser && userFlags.length > 0 && (
                    <div className="max-w-[85%] w-full space-y-2 mt-1">
                      {userFlags.map((flag) => (
                        <div
                          key={flag.flagId}
                          onClick={() => onFlagClick(flag)}
                          className={cn(
                            "rounded-2xl border border-indigo-100 bg-white/95 p-3.5 text-xs transition cursor-pointer hover:border-indigo-300 shadow-2xs",
                            selectedFlagId === flag.flagId && "ring-2 ring-indigo-500/30",
                          )}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <span className="inline-flex items-center gap-1 font-bold text-[#4F46E5]">
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>Grammar &amp; Vocabulary Note</span>
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full bg-purple-100/80 text-[#6D28D9] text-[10px] font-bold uppercase tracking-wide">
                              {flag.errorType || "Correction"}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="line-through text-rose-600 font-medium">
                              &ldquo;{flag.original}&rdquo;
                            </span>
                            <span className="text-[#94A3B8] font-bold">→</span>
                            <span className="font-bold text-[#2563EB]">
                              &ldquo;{flag.corrected}&rdquo;
                            </span>
                          </div>

                          {flag.explanation && (
                            <p className="mt-1.5 text-[11px] text-[#475569] leading-normal">
                              {flag.explanation}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Interim live speech stream */}
            {interim && (
              <div className="flex flex-col items-end gap-1.5">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#2563EB] px-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#2563EB] animate-pulse" />
                  <span>You (speaking · live transcription)</span>
                </div>
                <div className="max-w-[85%] rounded-2xl rounded-tr-xs px-4 py-3 text-sm bg-gradient-to-r from-[#2563EB]/85 to-[#6366F1]/85 text-white shadow-2xs">
                  <p className="whitespace-pre-wrap">
                    {interim}
                    <span className="inline-block w-1.5 h-4 ml-1 bg-white animate-pulse" />
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Direct Text Input Bar */}
          <div className="pt-2 flex items-center gap-2">
            <input
              type="text"
              value={typedInput}
              disabled={!engineReady}
              onChange={(e) => setTypedInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                !engineReady
                  ? "Connecting to the live room..."
                  : "Type your answer or speak into your microphone..."
              }
              className="flex-1 rounded-full border border-indigo-100 bg-white/95 px-4 py-2.5 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-50"
            />
            <button
              type="button"
              disabled={!typedInput.trim() || !engineReady}
              onClick={handleSendText}
              className="flex items-center justify-center h-10 w-10 rounded-full bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white hover:opacity-95 disabled:opacity-40 transition shadow-sm shrink-0 cursor-pointer"
              title="Send response"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
    </div>
  );
}

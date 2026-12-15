"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Brain,
  CheckCircle2,
  Clock,
  HelpCircle,
  Lightbulb,
  Lock,
  Send,
  Sparkles,
  Trophy,
  XCircle,
  Zap,
} from "lucide-react";
import { GlobalLoader } from "@/components/shared/GlobalLoader";
import { getJSON, type StatusData } from "../types";

export interface TodayChallengeProps {
  initialDay?: number;
  onOpenProgress: () => void;
  /** When false, renders a start gate instead of auto-loading the challenge. */
  started?: boolean;
  onStart: () => void;
}

interface SubmitResponse {
  isCorrect: boolean;
  score: number;
  xpEarned: number;
  streak: number;
  timeTakenSeconds: number;
  message: string;
}

export function TodayChallenge({
  initialDay,
  onOpenProgress,
  started = false,
  onStart,
}: TodayChallengeProps) {
  void initialDay;
  const [status, setStatus] = useState<StatusData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [solutionText, setSolutionText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [evalResult, setEvalResult] = useState<SubmitResponse | null>(null);

  const startTimeRef = useRef<number>(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const stopTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
  }, []);

  const loadStatus = useCallback(async (d?: number) => {
    // A reload resets startTimeRef/elapsedSec below; stop the old interval
    // first so it cannot keep ticking the previous cycle until the effect
    // dependency (status) changes.
    stopTimer();
    setLoading(true);
    setError(null);
    try {
      const data = await getJSON<StatusData>(`/api/daily-challenge/status${d ? `?day=${d}` : ""}`);
      setStatus(data);
      if (data.submission) {
        setSolutionText(data.submission.solutionText || "");
        if (data.submission.isCorrect) {
          setEvalResult({
            isCorrect: true,
            score: data.submission.score,
            xpEarned: data.challenge.xpReward,
            streak: 0,
            timeTakenSeconds: data.submission.timeTakenSeconds,
            message: "Solved successfully!",
          });
        }
      }
      startTimeRef.current = Date.now();
      setElapsedSec(0);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load today's challenge.");
    } finally {
      setLoading(false);
    }
  }, [stopTimer]);

  // Live timer for speed ranking - only runs when a challenge is active
  useEffect(() => {
    if (!started || loading || !status || status.locked || status.alreadyCompleted || evalResult?.isCorrect) {
      stopTimer();
      return;
    }

    stopTimer();
    timerRef.current = setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startTimeRef.current) / 1000));
    }, 1000);

    return stopTimer;
  }, [started, loading, status, evalResult, stopTimer]);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!status?.day || submitting || !solutionText.trim()) return;

    setSubmitting(true);
    setError(null);

    const timeTaken = Math.max(1, elapsedSec);

    try {
      const data = await getJSON<SubmitResponse>(`/api/daily-challenge/submit`, {
        method: "POST",
        body: JSON.stringify({
          day: status.day,
          solutionText: solutionText.trim(),
          timeTakenSeconds: timeTaken,
        }),
      });

      setEvalResult(data);
      if (data.isCorrect) {
        stopTimer();
        await loadStatus(status.day);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  // Start gate: user has not clicked "Start the Challenge" yet
  if (!started) {
    return (
      <div className="mx-auto w-full max-w-4xl space-y-8">
        <div className="mx-auto max-w-xl rounded-3xl border border-slate-200/80 bg-gradient-to-br from-blue-50/60 via-[#FFFFFF] to-[#F3E8FF]/30 p-8 sm:p-10 text-center shadow-xs">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#2563EB] text-white shadow-xs">
            <Brain className="h-8 w-8 text-white" />
          </div>
          <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-1 text-xs font-bold text-[#2563EB]">
            Daily Technical Practice
          </span>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Ready for Today&apos;s Challenge?
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-500">
            Complete one challenge a day to keep your streak alive. Days unlock sequentially in a 30-day cycle.
            Once you start, you&apos;ll have a timer running for speed ranking.
          </p>
          <div className="mt-6 flex justify-center">
            <button
              onClick={onStart}
              className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-8 py-3.5 text-sm font-bold text-white shadow-xs hover:bg-[#1D4ED8] transition active:scale-[0.99]"
            >
              Start the Challenge
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (loading || !status) {
    return <GlobalLoader variant="section" label="Decrypting today's IQ Puzzle & Riddle…" />;
  }

  const c = status.challenge;
  const locked = status.locked;
  const isSolved = status.alreadyCompleted || evalResult?.isCorrect;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8">
      {/* Main Open-Search Puzzle Workspace Card */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-[#FFFFFF] p-6 sm:p-8 shadow-xs">
        {/* Glow accent effect */}
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#2563EB]/5 blur-3xl" />

        {/* Header badges */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#EFF6FF] border border-[#BFDBFE]/80 px-3 py-1 text-xs font-bold text-[#2563EB]">
              Day {status.day} of 30
            </span>
            <span className="rounded-full bg-slate-100 border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 uppercase tracking-wider">
              {c.type.replace(/_/g, " ")}
            </span>
            {c.topic && (
              <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600">
                {c.topic}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <span className="rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-1 text-xs font-bold text-[#1D4ED8]">
              +{c.xpReward} XP
            </span>
            <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600">
              {c.difficulty}
            </span>
          </div>
        </div>

        {/* Title & Description */}
        <div className="mt-6 space-y-2">
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {c.title}
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed sm:text-base">
            {c.description}
          </p>
        </div>

        {/* Instructions banner */}
        {c.instructions && (
          <div className="mt-5 flex items-start gap-3 rounded-2xl border border-[#BFDBFE]/70 bg-[#EFF6FF]/40 p-4 text-xs text-slate-700 sm:text-sm">
            <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
            <div>
              <strong className="text-slate-900 font-semibold">Investigation Instructions: </strong>
              <span>{c.instructions}</span>
            </div>
          </div>
        )}

        {/* Locked state */}
        {locked ? (
          <div className="mt-8 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-8 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-400 shadow-xs">
              <Lock className="h-6 w-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900">Day {status.day} is Locked</h3>
            <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500">
              Complete Day {status.currentDay} first to unlock this puzzle in the 30-day sequential progression.
            </p>
            <button
              onClick={onOpenProgress}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#1D4ED8] transition"
            >
              View 30-Day Roadmap
            </button>
          </div>
        ) : (
          <div className="mt-8 space-y-6">
            {/* The Riddle / Question Prompt Box */}
            <div className="relative rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF]/20 p-5 sm:p-6 shadow-xs">
              <div className="flex items-center justify-between pb-3">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                  <Brain className="h-4 w-4" /> Technical Puzzle Specification
                </span>

                {/* Speed stopwatch counter */}
                {!isSolved && (
                  <div className="flex items-center gap-1.5 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] px-3 py-1 font-mono text-xs font-bold text-[#2563EB]">
                    <Clock className="h-3.5 w-3.5 animate-pulse" />
                    <span>Speed: {formatTimer(elapsedSec)}</span>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-[#FFFFFF] p-4 sm:p-5 font-mono text-sm leading-relaxed text-slate-800 select-text shadow-2xs">
                {c.promptText || c.taskText || c.description}
              </div>

              {/* Hint button */}
              {c.hint && (
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={() => setShowHint((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline"
                  >
                    <Lightbulb className="h-3.5 w-3.5" />
                    {showHint ? "Hide Hint Guidance" : "Reveal Target Hint"}
                  </button>

                  {showHint && (
                    <div className="mt-2 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF]/80 p-3 text-xs text-amber-900 leading-relaxed shadow-2xs">
                      <strong>Hint: </strong>{c.hint}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Answer Input Workspace */}
            {!isSolved ? (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="solution-input" className="block text-xs font-bold text-slate-900 mb-2">
                    Enter Your Decoded Solution / Code Answer:
                  </label>
                  <div className="relative">
                    <textarea
                      id="solution-input"
                      rows={3}
                      value={solutionText}
                      onChange={(e) => setSolutionText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                          e.preventDefault();
                          void handleSubmit();
                        }
                      }}
                      placeholder="Type the exact decoded string, algorithm notation, or numerical output here... (e.g. CareerSphere, 42, O(n log n))"
                      className="w-full rounded-2xl border border-slate-300 bg-slate-50/50 px-4 py-3.5 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 transition resize-none shadow-xs"
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-500 flex items-center justify-between">
                    <span>Research open-search documentation, calculate exact logic, and submit.</span>
                    <span>Press <kbd className="rounded border border-slate-200 px-1.5 py-0.5 text-[10px] font-mono bg-white shadow-2xs">Ctrl+Enter</kbd> to submit</span>
                  </p>
                </div>

                {/* Incorrect feedback alert */}
                {evalResult && !evalResult.isCorrect && (
                  <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-xs font-medium text-[#DC2626] animate-in fade-in">
                    <XCircle className="h-5 w-5 shrink-0" />
                    <span>{evalResult.message || "Incorrect answer pattern. Please verify your computation and retry."}</span>
                  </div>
                )}

                {error && (
                  <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-[#DC2626]" role="alert">
                    <XCircle className="h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                {/* Submit button */}
                <button
                  type="submit"
                  disabled={submitting || !solutionText.trim()}
                  className="w-full flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] px-6 py-4 text-sm font-bold text-white shadow-md shadow-indigo-500/25 hover:brightness-105 active:scale-[0.99] transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                  {submitting ? "Evaluating Speed & Pattern…" : "Submit Solution for Evaluation"}
                </button>
              </form>
            ) : (
              /* Solved Celebration Box */
              <div className="rounded-[20px] border border-emerald-100 bg-gradient-to-b from-emerald-50/75 to-white/90 p-8 text-center shadow-xs animate-in zoom-in-95">
                <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#16A34A] to-[#10B981] text-white shadow-md">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <h3 className="text-xl font-extrabold text-[#0F172A]">Challenge Conquered!</h3>
                <p className="mt-1 text-xs text-[#475569] max-w-md mx-auto leading-relaxed">
                  You cracked the Day {status.day} Technical Puzzle! Your completion time has been recorded on the speed leaderboard.
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                  <div className="flex items-center gap-1.5 rounded-full bg-emerald-100/80 px-3.5 py-1 text-xs font-bold text-emerald-700">
                    <Sparkles className="h-3.5 w-3.5" />
                    +{evalResult?.xpEarned || c.xpReward} XP Awarded
                  </div>
                  <div className="flex items-center gap-1.5 rounded-full bg-indigo-50 px-3.5 py-1 text-xs font-bold text-[#2563EB]">
                    <Zap className="h-3.5 w-3.5" />
                    Solved in {evalResult?.timeTakenSeconds || status.submission?.timeTakenSeconds || elapsedSec || 30}s
                  </div>
                  <div className="flex items-center gap-1.5 rounded-full bg-purple-100/75 px-3.5 py-1 text-xs font-semibold text-[#6D28D9]">
                    <Trophy className="h-3.5 w-3.5" />
                    Rankings Finalized at 12:00 PM Tomorrow
                  </div>
                </div>

                <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center max-w-md mx-auto">
                  {status.nextDay && (
                    <button
                      onClick={() => status.nextDay && loadStatus(status.nextDay)}
                      className="flex-1 rounded-full bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:brightness-105 transition cursor-pointer"
                    >
                      Next Day Challenge →
                    </button>
                  )}
                  <button
                    onClick={onOpenProgress}
                    className="flex-1 rounded-full border border-indigo-100 bg-white/90 px-5 py-2.5 text-xs font-bold text-indigo-700 hover:bg-indigo-50 transition cursor-pointer"
                  >
                    View 30-Day Cycle
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

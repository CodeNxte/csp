"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, Mic, Send, Sparkles, Volume2, VolumeX } from "lucide-react";
import toast from "react-hot-toast";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { GirlStudentIllustration } from "@/components/ui/GirlStudentIllustration";
import { speakText, stopSpeaking, useSpeechDictation } from "@/components/ui/SpeechControls";
import { useVoiceSettings } from "@/lib/gemini-live/VoiceSettingsContext";
import { apiFetch } from "@/lib/http";

export interface GrammarFlagItem {
  original: string;
  corrected: string;
  errorType: string;
  explanation: string;
  naturalAlternative?: string;
}

interface LiveReportSummary {
  overall?: number;
  fluency?: number;
  clarity?: number;
  grammar?: number;
  vocabulary?: number;
  summary?: string;
  xpEarned?: number;
  fluencyBreakdown?: {
    wpm: number;
    longPauses: number;
    restarts: number;
  };
}

export function LiveSphereTab({
  initialOpener,
  onCompleted,
}: {
  initialOpener: string;
  onCompleted: () => void;
}) {
  const { voice, speechRate } = useVoiceSettings();
  const [turns, setTurns] = useState<Array<{ role: "ai" | "user"; text: string }>>(() =>
    initialOpener ? [{ role: "ai", text: initialOpener }] : [],
  );
  const [replyInput, setReplyInput] = useState("");
  const [sending, setSending] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [callSeconds, setCallSeconds] = useState(0);
  const [grammarFlags, setGrammarFlags] = useState<GrammarFlagItem[]>([]);
  const [latestImproved, setLatestImproved] = useState<string | null>(null);
  const [liveReport, setLiveReport] = useState<LiveReportSummary | null>(null);
  const [saving, setSaving] = useState(false);

  const dictation = useSpeechDictation((chunk) => {
    setReplyInput((prev) => `${prev ? `${prev} ` : ""}${chunk}`);
  });

  useEffect(() => {
    if (turns.length === 0 && initialOpener) {
      queueMicrotask(() => {
        setTurns((prev) => (prev.length === 0 && initialOpener ? [{ role: "ai", text: initialOpener }] : prev));
      });
    }
  }, [initialOpener, turns.length]);

  useEffect(() => {
    const t = setInterval(() => setCallSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  const handleLiveSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyInput.trim()) return;
    const userText = replyInput.trim();
    const nextTurns = [...turns, { role: "user" as const, text: userText }];
    setTurns(nextTurns);
    setReplyInput("");
    setSending(true);

    try {
      const [replyRes, grammarRes] = await Promise.all([
        apiFetch<{ reply: string }>("/api/live-speaking/reply", {
          method: "POST",
          body: JSON.stringify({ turns: nextTurns }),
        }),
        apiFetch<{ flags?: GrammarFlagItem[]; feedback?: { improvedVersion?: string; correctedText?: string } }>(
          "/api/live-speaking/grammar",
          {
            method: "POST",
            body: JSON.stringify({
              turnId: nextTurns.length,
              text: userText,
              priorFlags: grammarFlags.map((f) => f.original),
            }),
          },
        ).catch(() => ({ flags: [], feedback: undefined })),
      ]);

      setTurns((prev) => [...prev, { role: "ai", text: replyRes.reply }]);
      if (autoSpeak) speakText(replyRes.reply, { voice, rate: speechRate });

      if (grammarRes.flags && grammarRes.flags.length > 0) {
        setGrammarFlags((prev) => [...grammarRes.flags!, ...prev].slice(0, 8));
      }
      if (grammarRes.feedback?.improvedVersion) {
        setLatestImproved(grammarRes.feedback.improvedVersion);
      }
    } catch {
      toast.error("Could not get response from Sphere.");
    } finally {
      setSending(false);
    }
  };

  const handleCompleteLive = async () => {
    if (!turns.some((t) => t.role === "user")) {
      toast.error("Say or type at least one reply before finishing the session.");
      return;
    }
    setSaving(true);
    dictation.stop();
    stopSpeaking();
    try {
      const res = await apiFetch<{ report?: LiveReportSummary; xpEarned?: number }>("/api/live-speaking/complete", {
        method: "POST",
        body: JSON.stringify({
          turns,
          callSeconds: Math.max(15, callSeconds),
          corrections: grammarFlags.map((f) => ({
            original: f.original,
            incorrectPhrase: f.original,
            errorCategory: f.errorType,
            explanation: f.explanation,
            correctedSentence: f.corrected,
            naturalAlternative: f.naturalAlternative || f.corrected,
          })),
        }),
      });
      setLiveReport({ ...(res.report || {}), xpEarned: res.xpEarned });
      toast.success(`Live speaking session saved! (+${res.xpEarned ?? 60} XP)`);
      onCompleted();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save session.");
    } finally {
      setSaving(false);
    }
  };

  const fmtTime = (sec: number) =>
    `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;

  return (
    <div className="space-y-5">
      {liveReport && (
        <Card tint="blue" padding="md" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-6 w-6 text-[#16B981]" />
              <div>
                <h3 className="text-base font-extrabold text-[#111B55]">
                  Session Diagnostic: {liveReport.overall ?? 78}%
                </h3>
                <p className="text-xs text-[#68739B]">{liveReport.summary}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {liveReport.fluencyBreakdown && (
                <Badge tone="purple">{liveReport.fluencyBreakdown.wpm} WPM</Badge>
              )}
              {typeof liveReport.xpEarned === "number" && (
                <Badge tone="success">+{liveReport.xpEarned} XP</Badge>
              )}
              <Button size="sm" variant="outline" onClick={() => setLiveReport(null)}>
                Dismiss
              </Button>
            </div>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-x-4 gap-y-5 items-stretch">
        <Card className="lg:col-span-8 flex flex-col justify-between" padding="md">
          <div>
            <CardHeader
              title="Live Conversation with Sphere"
              subtitle="Use microphone dictation or typing; Sphere replies aloud and coaches grammar in real time."
              icon={
                <GirlStudentIllustration
                  variant="avatar"
                  alt="Sphere Voice Coach"
                  className="h-8 w-8 rounded-lg border border-[#E1E5F5]"
                />
              }
              action={
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="neutral">
                    <Clock className="h-3 w-3 mr-1 inline" />
                    {fmtTime(callSeconds)}
                  </Badge>
                  <Button size="sm" variant="outline" onClick={() => setAutoSpeak((v) => !v)}>
                    {autoSpeak ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                    <span>{autoSpeak ? "Voice On" : "Muted"}</span>
                  </Button>
                  <Button size="sm" variant="soft" loading={saving} onClick={handleCompleteLive}>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Finish &amp; Score</span>
                  </Button>
                </div>
              }
            />

            <div className="space-y-3 max-h-[360px] overflow-y-auto rounded-2xl border border-[#E1E5F5] bg-[#F5F6FF]/65 p-4">
              {turns.map((t, idx) => (
                <div key={idx} className={`flex ${t.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                      t.role === "user"
                        ? "bg-brand-gradient text-white"
                        : "bg-white border border-[#E1E5F5] text-[#111B55]"
                    }`}
                  >
                    <p>{t.text}</p>
                    {t.role === "ai" && (
                      <button
                        type="button"
                        onClick={() => speakText(t.text, { voice, rate: speechRate })}
                        className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#3185F6] hover:underline cursor-pointer"
                      >
                        <Volume2 className="h-3 w-3" /> Replay
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={handleLiveSend} className="mt-4 space-y-2">
            {dictation.interimText && (
              <p className="text-xs font-semibold text-[#7138E8] italic">Listening: {dictation.interimText}</p>
            )}
            <div className="flex flex-wrap items-center gap-2">
              {dictation.supported && (
                <Button
                  type="button"
                  variant={dictation.listening ? "danger" : "soft"}
                  onClick={() => dictation.toggle()}
                >
                  <Mic className="h-4 w-4" />
                  <span>{dictation.listening ? "Stop Mic" : "Speak"}</span>
                </Button>
              )}
              <div className="flex-1 min-w-[200px]">
                <Input
                  placeholder="Speak or type your conversational reply..."
                  value={replyInput}
                  onChange={(e) => setReplyInput(e.target.value)}
                />
              </div>
              <Button type="submit" loading={sending}>
                <Send className="h-4 w-4" />
                <span>Send</span>
              </Button>
            </div>
          </form>
        </Card>

        <Card tint="lavender" className="lg:col-span-4 flex flex-col justify-between space-y-4" padding="md">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#7138E8]">
                <Sparkles className="h-4 w-4" />
                <span>Real-Time Grammar Coach</span>
              </div>
              <Link
                href="/settings?tab=voice"
                className="text-[11px] font-bold text-[#3185F6] hover:underline"
              >
                Voice: {voice} ({speechRate.toFixed(2)}x)
              </Link>
            </div>

            {latestImproved && (
              <div className="rounded-xl border border-[#16B981]/30 bg-white p-3 text-xs space-y-1">
                <p className="font-bold text-[#16B981]">Polished Phrasing Tip</p>
                <p className="text-[#111B55]">{latestImproved}</p>
              </div>
            )}

            {grammarFlags.length === 0 ? (
              <div className="rounded-xl border border-[#E1E5F5] bg-white p-4 text-xs text-[#68739B] space-y-1.5">
                <p className="font-bold text-[#111B55]">No Grammar Issues Flagged Yet</p>
                <p>Each spoken or typed turn is analyzed locally for tense, articles, prepositions, and agreement.</p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[300px] overflow-y-auto">
                {grammarFlags.map((flag, idx) => (
                  <div key={idx} className="rounded-xl border border-[#E1E5F5] bg-white p-3 text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone="warning">{flag.errorType}</Badge>
                    </div>
                    <p className="text-[#EF4444] line-through">{flag.original}</p>
                    <p className="text-[#16B981] font-bold">{flag.corrected}</p>
                    <p className="text-[#68739B]">{flag.explanation}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-[#7138E8]/15 flex items-center justify-between text-xs font-semibold text-[#475280]">
            <span>{turns.filter((t) => t.role === "user").length} spoken turn{turns.filter((t) => t.role === "user").length === 1 ? "" : "s"}</span>
            <span className="text-[#7138E8] font-bold tabular-nums">{fmtTime(callSeconds)} elapsed</span>
          </div>
        </Card>
      </div>
    </div>
  );
}

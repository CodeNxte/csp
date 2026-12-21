"use client";

import React, { useEffect, useState } from "react";
import { Bot, Mic, RotateCcw, Send, Sparkles, UserCheck, Volume2 } from "lucide-react";
import toast from "react-hot-toast";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { LinearProgress } from "@/components/ui/Progress";
import { GirlStudentIllustration } from "@/components/ui/GirlStudentIllustration";
import { speakText, useSpeechDictation } from "@/components/ui/SpeechControls";
import { useVoiceSettings } from "@/lib/gemini-live/VoiceSettingsContext";
import { apiFetch } from "@/lib/http";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface MentorSummary {
  careerScore?: number;
  overallScore?: number;
  skillScore?: number;
  atsScore?: number;
  aptitudeScore?: number;
  communicationScore?: number;
  targetRole?: string;
  weakAreas?: string[];
  pillars?: Array<{ key: string; label?: string; score: number }>;
  breakdown?: {
    skills?: number;
    aptitude?: number;
    resume?: number;
    interview?: number;
  };
}

const STARTER_PROMPTS = [
  "Build me a 7-day study sprint based on my current CareerScore gaps",
  "How should I answer 'Tell me about a challenging bug you fixed'?",
  "Which ATS keywords matter most for my target role?",
  "Give me 3 focused coding & system design drills for this week",
];

export function AIMentor() {
  const { voice, speechRate } = useVoiceSettings();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [greeting, setGreeting] = useState(
    "Hello! I'm Sphere, your 24/7 AI career mentor. What goal are we tackling today?",
  );
  const [summary, setSummary] = useState<MentorSummary | null>(null);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [escalating, setEscalating] = useState(false);

  const dictation = useSpeechDictation((chunk) => {
    setInput((prev) => `${prev ? `${prev} ` : ""}${chunk}`);
  });

  useEffect(() => {
    Promise.all([
      apiFetch<{ greeting?: string }>("/api/mentor/greeting").catch(() => ({
        greeting: "Hello! I'm Sphere, your 24/7 AI career mentor. What goal are we tackling today?",
      })),
      apiFetch<{ messages?: ChatMessage[] }>("/api/mentor/history").catch(() => ({ messages: [] })),
      apiFetch<MentorSummary>("/api/performance").catch(() => null),
    ]).then(([greet, hist, perf]) => {
      if (greet.greeting) setGreeting(greet.greeting);
      if (perf) setSummary(perf);
      const existing = hist.messages || [];
      if (existing.length > 0) {
        setMessages(existing);
      } else {
        setMessages([{ role: "assistant", content: greet.greeting || greeting }]);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setMessages((prev) => [...prev, { role: "user", content: trimmed }]);
    setInput("");
    setSending(true);
    try {
      const res = await apiFetch<{ reply?: string; message?: string }>("/api/mentor/chat", {
        method: "POST",
        body: JSON.stringify({ message: trimmed }),
      });
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: res.reply || res.message || "Let's break this down step by step." },
      ]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not reach Sphere Mentor.");
    } finally {
      setSending(false);
    }
  };

  const handleEscalate = async () => {
    setEscalating(true);
    try {
      await apiFetch("/api/mentor/escalate", {
        method: "POST",
        body: JSON.stringify({
          reason: "Candidate requested human career coach follow-up from AI Mentor.",
        }),
      });
      toast.success("Request sent to our placement mentor team.");
    } catch {
      toast.error("Could not escalate request.");
    } finally {
      setEscalating(false);
    }
  };

  const handleResetView = () => {
    setMessages([{ role: "assistant", content: greeting }]);
    toast("Started fresh view with Sphere.");
  };

  return (
    <PageWrapper
      title="Sphere AI Career Mentor"
      subtitle="Personalized guidance grounded in your Skill Engine progress, ATS gaps, and interview performance."
      icon={<Bot className="h-5 w-5" />}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="soft"
            size="sm"
            onClick={() =>
              void sendMessage(
                `Build a prioritized 7-day study sprint for my target role (${summary?.targetRole || "Full Stack Developer"}) with my current CareerScore of ${summary?.careerScore ?? 0}%.`,
              )
            }
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Generate 7-Day Sprint</span>
          </Button>
          <Button variant="outline" size="sm" onClick={handleResetView}>
            <RotateCcw className="h-3.5 w-3.5" />
            <span>New View</span>
          </Button>
          <Button variant="outline" size="sm" loading={escalating} onClick={handleEscalate}>
            <UserCheck className="h-3.5 w-3.5 text-[#7138E8]" />
            <span>Request Human Review</span>
          </Button>
        </div>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-x-4 gap-y-5 items-stretch">
        <Card className="lg:col-span-8 flex flex-col justify-between min-h-[520px]" padding="md">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#E1E5F5] pb-3">
              <div className="flex items-center gap-2.5">
                <GirlStudentIllustration
                  variant="avatar"
                  alt="Sphere AI Mentor"
                  className="h-9 w-9 rounded-xl border border-[#E1E5F5]"
                />
                <div>
                  <p className="text-sm font-extrabold text-[#111B55]">Sphere</p>
                  <p className="text-xs text-[#68739B]">AI Career Co-Pilot</p>
                </div>
              </div>
              <Badge tone="blue">Context-Aware</Badge>
            </div>

            <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
              {messages.map((m, idx) => (
                <div key={idx} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      m.role === "user"
                        ? "bg-brand-gradient text-white"
                        : "bg-[#F5F6FF] border border-[#E1E5F5] text-[#111B55]"
                    }`}
                  >
                    <p>{m.content}</p>
                    {m.role === "assistant" && (
                      <button
                        type="button"
                        onClick={() => speakText(m.content, { voice, rate: speechRate })}
                        className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#3185F6] hover:underline cursor-pointer"
                      >
                        <Volume2 className="h-3 w-3" /> Read Aloud
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="mt-4 pt-3 border-t border-[#E1E5F5] flex flex-wrap items-center gap-2"
          >
            {dictation.supported && (
              <Button
                type="button"
                size="sm"
                variant={dictation.listening ? "danger" : "outline"}
                onClick={() => dictation.toggle()}
              >
                <Mic className="h-3.5 w-3.5" />
                <span>{dictation.listening ? "Stop" : "Mic"}</span>
              </Button>
            )}
            <div className="flex-1 min-w-[200px]">
              <Input
                placeholder="Ask Sphere about resumes, interviews, or roadmaps..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
              />
            </div>
            <Button type="submit" loading={sending}>
              <Send className="h-4 w-4" />
              <span>Ask</span>
            </Button>
          </form>
        </Card>

        <div className="lg:col-span-4 flex flex-col gap-4 h-full">
          {summary && (
            <Card tint="blue" padding="md" className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#3185F6]">
                  Live CareerContext
                </p>
                <Badge tone="purple">{summary.careerScore ?? 0}/100</Badge>
              </div>
              <LinearProgress value={summary.careerScore ?? 0} height="sm" />
              <div className="grid grid-cols-2 gap-2 text-xs">
                {(() => {
                  const pillarVal = (key: string) =>
                    summary.pillars?.find((p) => p.key === key)?.score;
                  const skillsPct =
                    summary.skillScore ?? pillarVal("skill") ?? summary.breakdown?.skills ?? 0;
                  const aptitudePct =
                    summary.aptitudeScore ?? pillarVal("aptitude") ?? summary.breakdown?.aptitude ?? 0;
                  const atsPct =
                    summary.atsScore ?? pillarVal("ats") ?? summary.breakdown?.resume ?? 0;
                  const interviewPct =
                    summary.communicationScore ??
                    pillarVal("communication") ??
                    summary.breakdown?.interview ??
                    0;
                  return (
                    <>
                      <div className="rounded-xl bg-white border border-[#E1E5F5] p-2.5">
                        <span className="text-[#68739B]">Skills</span>
                        <p className="font-extrabold text-[#111B55] tabular-nums">{skillsPct}%</p>
                      </div>
                      <div className="rounded-xl bg-white border border-[#E1E5F5] p-2.5">
                        <span className="text-[#68739B]">Aptitude</span>
                        <p className="font-extrabold text-[#111B55] tabular-nums">{aptitudePct}%</p>
                      </div>
                      <div className="rounded-xl bg-white border border-[#E1E5F5] p-2.5">
                        <span className="text-[#68739B]">ATS</span>
                        <p className="font-extrabold text-[#111B55] tabular-nums">{atsPct}%</p>
                      </div>
                      <div className="rounded-xl bg-white border border-[#E1E5F5] p-2.5">
                        <span className="text-[#68739B]">Interview</span>
                        <p className="font-extrabold text-[#111B55] tabular-nums">{interviewPct}%</p>
                      </div>
                    </>
                  );
                })()}
              </div>
              {summary.weakAreas && summary.weakAreas.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {summary.weakAreas.slice(0, 3).map((w) => (
                    <Badge key={w} tone="warning">
                      Gap: {w}
                    </Badge>
                  ))}
                </div>
              )}
            </Card>
          )}

          <Card tint="lavender" className="flex-1 flex flex-col justify-between space-y-4" padding="md">
            <div>
              <CardHeader title="Suggested Prompts" subtitle="Click any prompt to ask Sphere right away." />
              <div className="space-y-2.5">
                {STARTER_PROMPTS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => void sendMessage(p)}
                    className="w-full text-left rounded-2xl border border-[#E1E5F5] bg-white p-3.5 text-xs sm:text-sm font-semibold text-[#111B55] hover:border-[#3185F6] transition-colors cursor-pointer"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-[#7138E8]/15 flex items-center justify-between text-[11px] font-semibold text-[#475280]">
              <span>Context Sync: Live Telemetry</span>
              <span className="text-[#7138E8] font-bold">{messages.length} msg{messages.length === 1 ? "" : "s"}</span>
            </div>
          </Card>
        </div>
      </div>
    </PageWrapper>
  );
}

export default AIMentor;

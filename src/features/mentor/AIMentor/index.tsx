"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Button } from "@/components/ui/Button";
import {
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  FileText,
  Brain,
  Video,
  Target,
  ArrowRight,
  Compass,
} from "lucide-react";
import toast from "react-hot-toast";
import mentorService, { type MentorTurn, type MentorEscalationRequest } from "@/services/mentor.service";
import { ApiError } from "@/lib/http";
import { GlobalLoader } from "@/components/shared/GlobalLoader";
import ChatMessages, { type ChatMessage } from "@/features/mentor/AIMentor/components/ChatMessages";
import ChatInput from "@/features/mentor/AIMentor/components/ChatInput";
import ProgressSummary from "@/features/mentor/AIMentor/components/ProgressSummary";

const ASSISTANT_NAME = "Sphere";

const STARTER_PROMPTS = [
  {
    title: "Resume & ATS Check",
    desc: "Audit bullet points, missing keywords, and quantified impact.",
    icon: FileText,
    prompt: "Audit my latest ATS resume results and list 3 concrete bullet improvements.",
  },
  {
    title: "Latest Interview Debrief",
    desc: "Tighten STAR delivery for technical and behavioral follow-ups.",
    icon: Video,
    prompt: "How can I tighten my answers for technical and behavioral follow-up rounds?",
  },
  {
    title: "Skill Engine Gaps",
    desc: "Prioritize missing target-role competencies into a weekly sprint.",
    icon: Brain,
    prompt: "Look at my missing target role skills and suggest a focused 7-day study sequence.",
  },
  {
    title: "CareerScore Leverage",
    desc: "Identify which module gives the biggest CareerScore lift next.",
    icon: Target,
    prompt: "Based on my CareerScore pillars, what single practice focus will raise my readiness fastest?",
  },
];

function formatTime(d: Date): string {
  return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export default function SphereMentor() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [greeting, setGreeting] = useState<string | null>(null);
  const [greetingLoading, setGreetingLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState(false);
  const [offlineMode, setOfflineMode] = useState(false);
  const [escalating, setEscalating] = useState(false);
  const [escalationResult, setEscalationResult] = useState<{ message: string } | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await mentorService.getGreeting();
        if (!cancelled) {
          setGreeting(data?.greeting ?? null);
          setGreetingLoading(false);
        }
      } catch {
        if (!cancelled) {
          setGreetingLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await mentorService.getHistory();
        const serverMessages = (data?.messages as ChatMessage[]) || [];
        if (!cancelled && serverMessages.length > 0) {
          setMessages(serverMessages);
        }
      } catch {
        if (!cancelled) setHistoryError(true);
      } finally {
        if (!cancelled) setHistoryLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendPrompt = async (promptText: string) => {
    const clean = promptText.trim();
    if (!clean || isTyping) return;
    const userMsg: ChatMessage = { role: "user", content: clean, time: formatTime(new Date()) };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsTyping(true);

    const context = messages.slice(-10).map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    })) as MentorTurn[];

    try {
      const data = await mentorService.sendMessage(clean, context);
      const reply = data?.reply || "I'm here to help. Could you rephrase your question?";
      setMessages((prev) => [...prev, { role: "assistant", content: reply, time: formatTime(new Date()) }]);
      if (data?.offline) {
        setOfflineMode(true);
      } else {
        setOfflineMode(false);
      }
    } catch (err) {
      const e = err as { response?: { status?: number; data?: { message?: string } } } | null;
      const status = err instanceof ApiError ? err.status : e?.response?.status;
      if (status === 429) {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: "You've reached your daily Sphere limit. Your conversation is saved — please come back tomorrow.",
            time: formatTime(new Date()),
          },
        ]);
      } else {
        setOfflineMode(true);
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: "I'm having trouble connecting right now. Please try again in a moment, or request human support above.",
            time: formatTime(new Date()),
          },
        ]);
        toast("Could not reach Sphere - offline mode", { icon: "⚠️" });
      }
    } finally {
      setIsTyping(false);
    }
  };

  const handleSend = () => sendPrompt(input);

  const handleEscalate = async () => {
    const lastUserMsg = [...messages].reverse().find((m) => m.role === "user");
    if (!lastUserMsg) return;
    setEscalating(true);
    try {
      const data = await mentorService.escalate({
        reason: lastUserMsg.content,
        category: "unresolved_ai",
        priority: "medium",
        conversationId: undefined,
        context: messages.map((m) => `${m.role}: ${m.content}`).join("\n"),
      } as MentorEscalationRequest);
      setEscalationResult({ message: data.message });
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.message,
          time: formatTime(new Date()),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "I wasn't able to forward your request. Please try again or contact support directly.",
          time: formatTime(new Date()),
        },
      ]);
    } finally {
      setEscalating(false);
    }
  };

  const handleClear = () => {
    setMessages([]);
    setEscalationResult(null);
    toast.success("Started fresh conversation");
  };

  const hasMessages = messages.length > 0;
  const canEscalate = hasMessages && !escalationResult;

  return (
    <PageWrapper
      title={
        <span className="inline-flex items-center gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2563EB] via-[#6D28D9] to-[#C026D3] text-white shadow-md shadow-indigo-500/20">
            <Sparkles className="h-5 w-5" aria-hidden />
          </span>
          <span>AI Career Mentor · Sphere</span>
        </span>
      }
      subtitle="Chat with Sphere, your 24/7 AI career co-pilot for interview prep, resume fixes, and learning roadmaps."
      breadcrumbs={[
        { label: "AI Learning", href: "/mentor" },
        { label: "AI Mentor" },
      ]}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-indigo-50 text-[#4F46E5] border border-indigo-100">
            <Sparkles className="w-3.5 h-3.5 text-[#8B5CF6]" aria-hidden />
            24/7 AI Co-Pilot
          </span>
          <Button
            variant="secondary"
            size="sm"
            pill
            icon={RotateCcw}
            onClick={handleClear}
            disabled={!hasMessages && !isTyping}
          >
            New Chat
          </Button>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        {/* Left Column: Frosted Context & Quick Navigation Sidebar */}
        <div className="space-y-5 lg:col-span-4">
          <div className="rounded-[20px] border border-indigo-100/80 bg-gradient-to-br from-indigo-50/90 via-purple-50/75 to-white/95 backdrop-blur-md p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
            <div className="flex items-center justify-between gap-3 mb-3.5 pb-3 border-b border-indigo-100/80">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#2563EB] via-[#6D28D9] to-[#C026D3] text-white flex items-center justify-center shrink-0 shadow-sm">
                  <Sparkles className="w-4 h-4" aria-hidden />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-[#0F172A]">{ASSISTANT_NAME} &bull; Career Mentor</h2>
                  <p className="text-[11px] font-semibold text-[#6D28D9]">Context-Aware Co-Pilot</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100/80 text-emerald-700">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" /> Live
              </span>
            </div>

            {greetingLoading ? (
              <GlobalLoader variant="section" label="Preparing your summary…" />
            ) : greeting ? (
              <ProgressSummary greeting={greeting} />
            ) : null}
          </div>

          <div className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)] space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#4F46E5]">
                Quick Prompt Library
              </p>
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-semibold text-indigo-600">
                1-Click
              </span>
            </div>
            <div className="space-y-2">
              {STARTER_PROMPTS.map((chip) => {
                const Icon = chip.icon;
                return (
                  <button
                    key={chip.title}
                    type="button"
                    disabled={isTyping}
                    onClick={() => void sendPrompt(chip.prompt)}
                    className="flex w-full items-center gap-3 rounded-2xl border border-indigo-100/80 bg-indigo-50/45 px-3.5 py-2.5 text-left text-xs font-semibold text-[#0F172A] transition-all hover:border-indigo-300 hover:bg-indigo-50/85 cursor-pointer disabled:opacity-50"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-[#6D28D9] shadow-2xs">
                      <Icon className="h-3.5 w-3.5" aria-hidden />
                    </span>
                    <span className="truncate flex-1">{chip.title}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#64748B] shrink-0" aria-hidden />
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-indigo-100/70 flex flex-wrap gap-2">
              <Link
                href="/career-score"
                className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-semibold text-indigo-600 hover:bg-indigo-100 transition-colors"
              >
                <Compass className="h-3 w-3" aria-hidden /> Career Score
              </Link>
              <Link
                href="/skills"
                className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-semibold text-indigo-600 hover:bg-indigo-100 transition-colors"
              >
                Skill Engine
              </Link>
              <Link
                href="/studio"
                className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-semibold text-indigo-600 hover:bg-indigo-100 transition-colors"
              >
                Interview Studio
              </Link>
            </div>
          </div>
        </div>

        {/* Right Column: Main Frosted Chat Container */}
        <div className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)] p-0 flex min-h-[580px] max-h-[calc(100dvh-12rem)] flex-col overflow-hidden lg:col-span-8">
          <div className="flex items-center justify-between gap-3 border-b border-indigo-100/70 bg-white/75 px-5 py-3.5 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative shrink-0">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#2563EB] via-[#6D28D9] to-[#C026D3] flex items-center justify-center shadow-sm ring-2 ring-white">
                  <Sparkles className="w-5 h-5 text-white" aria-hidden />
                </div>
                <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 border-2 border-white" aria-label="online" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-extrabold text-[#0F172A] truncate">{ASSISTANT_NAME}</h2>
                <p className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" aria-hidden />
                  Online · Personalized Career AI
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {canEscalate && (
                <Button
                  variant="secondary"
                  size="xs"
                  pill
                  icon={AlertTriangle}
                  onClick={handleEscalate}
                  disabled={escalating}
                  title={escalating ? "Forwarding…" : "Request human support"}
                >
                  {escalating ? "Forwarding…" : "Human Support"}
                </Button>
              )}
              {hasMessages && (
                <Button
                  variant="ai"
                  size="xs"
                  pill
                  icon={RotateCcw}
                  onClick={handleClear}
                  title="Start a new chat"
                >
                  New Chat
                </Button>
              )}
            </div>
          </div>

          <div className="flex min-h-0 flex-1 flex-col bg-indigo-50/20">
            {historyError && (
              <p className="mx-4 mt-3 rounded-2xl border border-indigo-100 bg-white/90 px-4 py-2 text-xs text-[#475569]" role="status">
                Could not load past conversations — starting fresh. Your history stays saved on the server.
              </p>
            )}
            {offlineMode && !escalationResult && (
              <p className="mx-4 mt-3 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-2 text-xs text-amber-800" role="status">
                Sphere is temporarily running in fallback mode. Curated coaching remains available.
              </p>
            )}

            <div className="flex min-h-0 flex-1 flex-col pt-1">
              {historyLoading ? (
                <GlobalLoader variant="section" label="Loading conversation…" />
              ) : !hasMessages && !isTyping ? (
                /* Welcome State: Circular Gradient Icon + 2x2 Grid of Soft Lavender Clickable Starter Cards */
                <div className="flex-1 overflow-y-auto px-5 py-8 flex flex-col items-center justify-center text-center space-y-6">
                  <div className="space-y-2.5 max-w-md">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] via-[#6D28D9] to-[#C026D3] text-white shadow-lg shadow-indigo-500/25">
                      <Sparkles className="h-7 w-7" aria-hidden />
                    </div>
                    <h3 className="text-xl font-extrabold text-[#0F172A]">
                      How can {ASSISTANT_NAME} accelerate your prep today?
                    </h3>
                    <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                      Pick a starter prompt below or ask any question about your resume, skill roadmap, aptitude, or interviews.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 w-full max-w-2xl text-left">
                    {STARTER_PROMPTS.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.title}
                          type="button"
                          onClick={() => void sendPrompt(item.prompt)}
                          className="group rounded-2xl border border-indigo-100/80 bg-gradient-to-br from-indigo-50/90 via-purple-50/75 to-white/95 p-4 transition-all hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-[0_8px_24px_rgba(99,102,241,0.10)] cursor-pointer"
                        >
                          <div className="flex items-start gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#6D28D9] shadow-xs group-hover:scale-105 transition-transform">
                              <Icon className="h-4 w-4" aria-hidden />
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-[#0F172A] group-hover:text-[#2563EB] transition-colors">
                                {item.title}
                              </p>
                              <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                                {item.desc}
                              </p>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <>
                  <ChatMessages messages={messages} isTyping={isTyping} chatEndRef={chatEndRef} />
                  {escalationResult && (
                    <div className="mx-4 mb-2 rounded-2xl border border-emerald-200 bg-emerald-50/90 px-4 py-2.5 text-xs text-emerald-700 flex items-center gap-2" role="status">
                      <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden />
                      <span>{escalationResult.message}</span>
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </>
              )}
            </div>
          </div>

          <ChatInput input={input} setInput={setInput} onSend={handleSend} isTyping={isTyping} />
        </div>
      </div>
    </PageWrapper>
  );
}

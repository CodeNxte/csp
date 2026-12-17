"use client";

import React, { useEffect, useState } from "react";
import { Bot, Send, UserCheck } from "lucide-react";
import toast from "react-hot-toast";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { GirlStudentIllustration } from "@/components/ui/GirlStudentIllustration";
import { apiFetch } from "@/lib/http";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const STARTER_PROMPTS = [
  "Build me a 7-day study sprint based on my current CareerScore gaps",
  "How should I answer 'Tell me about a challenging bug you fixed'?",
  "Which ATS keywords matter most for Full Stack Developer roles?",
];

export function AIMentor() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [escalating, setEscalating] = useState(false);

  useEffect(() => {
    Promise.all([
      apiFetch<{ greeting?: string }>("/api/mentor/greeting").catch(() => ({ greeting: "Hello! I'm Sphere, your 24/7 AI career mentor. What goal are we tackling today?" })),
      apiFetch<{ messages?: ChatMessage[] }>("/api/mentor/history").catch(() => ({ messages: [] })),
    ]).then(([greet, hist]) => {
      const existing = hist.messages || [];
      if (existing.length > 0) {
        setMessages(existing);
      } else {
        setMessages([{ role: "assistant", content: greet.greeting || "Hello! I'm Sphere, your AI career mentor." }]);
      }
    });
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

  return (
    <PageWrapper
      title="Sphere AI Career Mentor"
      subtitle="Personalized guidance grounded in your Skill Engine progress, ATS gaps, and interview performance."
      icon={<Bot className="h-5 w-5" />}
      actions={
        <Button variant="outline" size="sm" loading={escalating} onClick={handleEscalate}>
          <UserCheck className="h-3.5 w-3.5 text-[#7138E8]" />
          <span>Request Human Review</span>
        </Button>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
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
                    {m.content}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="mt-4 pt-3 border-t border-[#E1E5F5] flex items-center gap-2"
          >
            <div className="flex-1">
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

        <Card tint="lavender" className="lg:col-span-4 space-y-4" padding="md">
          <CardHeader title="Suggested Prompts" subtitle="Click any prompt to ask Sphere right away." />
          <div className="space-y-2.5">
            {STARTER_PROMPTS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => sendMessage(p)}
                className="w-full text-left rounded-2xl border border-[#E1E5F5] bg-white p-3.5 text-xs sm:text-sm font-semibold text-[#111B55] hover:border-[#3185F6] transition-colors cursor-pointer"
              >
                {p}
              </button>
            ))}
          </div>
        </Card>
      </div>
    </PageWrapper>
  );
}

export default AIMentor;

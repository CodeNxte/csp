"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Bot,
  Send,
  Sparkles,
  Target,
  TrendingUp,
  FileSearch,
  Video,
  LifeBuoy,
  ArrowRight,
} from "lucide-react";
import toast from "react-hot-toast";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Button } from "@/components/ui/Button";
import { computeCareerScore } from "@/lib/career-metrics";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { cn } from "@/lib/cn";

const QUICK_PROMPTS = [
  "Build my 7-day CareerScore™ sprint plan",
  "How can I push my Resume ATS score above 92%?",
  "Give me a mock interview warm-up for Full Stack Developer",
  "Which skill roadmap unlocks the highest score jump?",
];

export default function AIMentor() {
  const { user, pillars, mentorMessages, addMentorMessage } = useWorkspaceStore();
  const [input, setInput] = useState("");
  const [supportModalSent, setSupportModalSent] = useState(false);

  const scoreInfo = computeCareerScore(pillars);

  const handleSend = (text?: string) => {
    const payload = (text ?? input).trim();
    if (!payload) return;
    addMentorMessage(payload);
    setInput("");
  };

  return (
    <PageWrapper
      breadcrumbs={[
        { label: "AI Learning", href: "/mentor" },
        { label: "AI Mentor" },
      ]}
      icon={
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#3B82F6] via-[#6366F1] to-[#A855F7] text-white shadow-md">
          <Bot className="h-5 w-5" />
        </div>
      }
      title="Sphere AI Career Mentor"
      subtitle="Your 24/7 profile-grounded career co-pilot for study sprints, ATS optimization, and interview coaching."
      actions={
        <Link href="/studio">
          <Button variant="secondary" iconRight={<ArrowRight className="h-4 w-4" />}>
            Open Interview Studio
          </Button>
        </Link>
      }
    >
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Split Chat Console */}
        <div className="cs-frosted-card flex min-h-[540px] flex-col overflow-hidden lg:col-span-8">
          <div className="flex items-center justify-between border-b border-[#E6ECFF] bg-white/70 px-5 py-3.5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#3B82F6] via-[#6366F1] to-[#A855F7] text-white shadow-sm">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-extrabold text-[#11183F]">Sphere AI Co-Pilot</p>
                <p className="text-[11px] font-medium text-[#10B981]">Grounded in {user.targetRole} · CareerScore™ {scoreInfo.total}/100</p>
              </div>
            </div>
            <span className="rounded-full bg-[#EEF2FF] px-3 py-1 text-[11px] font-bold text-[#4F46E5]">
              Context Synced
            </span>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {mentorMessages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id}
                  className={cn("flex gap-3", isUser ? "justify-end" : "justify-start")}
                >
                  {!isUser && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#3B82F6] to-[#8B5CF6] text-white">
                      <Bot className="h-4 w-4" />
                    </div>
                  )}
                  <div
                    className={cn(
                      "max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm",
                      isUser
                        ? "bg-gradient-to-r from-[#3B82F6] via-[#6366F1] to-[#8B5CF6] text-white"
                        : "border border-[#E4EAFF] bg-white text-[#11183F]",
                    )}
                  >
                    <p>{msg.text}</p>
                    <p className={cn("mt-1.5 text-[10px]", isUser ? "text-white/75" : "text-[#6B7599]")}>
                      {msg.timestamp}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Quick Prompt Pills */}
          <div className="flex flex-wrap gap-2 border-t border-[#E6ECFF] bg-[#F8FAFF] px-5 py-3">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => handleSend(prompt)}
                className="rounded-full border border-[#DCE4FF] bg-white px-3 py-1.5 text-xs font-semibold text-[#4B5578] transition hover:border-[#818CF8] hover:text-[#4F46E5]"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2 border-t border-[#E6ECFF] bg-white/90 p-3.5"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Sphere about your roadmap, resume keywords, or interview strategy..."
              className="flex-1 rounded-full border border-[#DCE4FF] bg-[#F8FAFF] px-4 py-2.5 text-sm text-[#11183F] outline-none focus:border-[#6366F1] focus:bg-white"
            />
            <Button type="submit" variant="gradient" iconRight={<Send className="h-3.5 w-3.5" />}>
              Send
            </Button>
          </form>
        </div>

        {/* Right: Grounded Profile Telemetry & Quick Launchers */}
        <div className="space-y-4 lg:col-span-4">
          <div className="cs-frosted-card p-5">
            <div className="flex items-center gap-2 text-sm font-extrabold text-[#11183F]">
              <Target className="h-4 w-4 text-[#5B4CE6]" />
              Grounded Candidate Context
            </div>
            <div className="mt-3.5 space-y-2.5 text-xs">
              <div className="flex items-center justify-between rounded-xl bg-[#F6F8FF] px-3.5 py-2.5">
                <span className="font-semibold text-[#4B5578]">Target Track</span>
                <span className="font-bold text-[#11183F]">{user.targetRole}</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-[#F6F8FF] px-3.5 py-2.5">
                <span className="font-semibold text-[#4B5578]">CareerScore™</span>
                <span className="cs-tabular font-extrabold text-[#4F46E5]">{scoreInfo.total} / 100</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-[#F6F8FF] px-3.5 py-2.5">
                <span className="font-semibold text-[#4B5578]">Highest Leverage</span>
                <span className="font-bold text-[#E11D48]">{scoreInfo.highestLeverage.label}</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-[#F6F8FF] px-3.5 py-2.5">
                <span className="font-semibold text-[#4B5578]">Active Streak</span>
                <span className="cs-tabular font-bold text-[#10B981]">{user.streakDays} Days</span>
              </div>
            </div>
          </div>

          <div className="cs-frosted-card space-y-2.5 p-5">
            <p className="text-sm font-extrabold text-[#11183F]">Jump Directly to Action</p>
            <Link
              href="/skills"
              className="flex items-center justify-between rounded-xl border border-[#E4EAFF] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#11183F] transition hover:border-[#818CF8]"
            >
              <span className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-[#3B82F6]" />
                Raise Skill Engine Pillar
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-[#6B7599]" />
            </Link>
            <Link
              href="/ats-check"
              className="flex items-center justify-between rounded-xl border border-[#E4EAFF] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#11183F] transition hover:border-[#818CF8]"
            >
              <span className="flex items-center gap-2">
                <FileSearch className="h-4 w-4 text-[#8B5CF6]" />
                Run Role-Based ATS Check
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-[#6B7599]" />
            </Link>
            <Link
              href="/studio"
              className="flex items-center justify-between rounded-xl border border-[#E4EAFF] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#11183F] transition hover:border-[#818CF8]"
            >
              <span className="flex items-center gap-2">
                <Video className="h-4 w-4 text-[#EC4899]" />
                Start 15m Mock Interview
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-[#6B7599]" />
            </Link>
          </div>

          <div className="cs-frosted-card p-5">
            <div className="flex items-center gap-2 text-sm font-extrabold text-[#11183F]">
              <LifeBuoy className="h-4 w-4 text-[#5B4CE6]" />
              Human Support Escalation
            </div>
            <p className="mt-1 text-xs text-[#4B5578]">
              Need billing or account help beyond career coaching? Escalate directly to our support team.
            </p>
            <Button
              size="sm"
              variant={supportModalSent ? "secondary" : "lavender"}
              className="mt-3 w-full"
              onClick={() => {
                setSupportModalSent(true);
                toast.success("Support ticket queued! Our team replies within 24 hours.");
              }}
            >
              {supportModalSent ? "Support Request Logged" : "Request Human Support"}
            </Button>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Award,
  BarChart3,
  Camera,
  CheckCircle2,
  Clock,
  FileSearch,
  MessageSquare,
  Mic,
  Sparkles,
  TrendingUp,
  Video,
} from "lucide-react";
import interviewService from "@/services/interview.service";
import type { BankFacets } from "./QuestionBank";
import type { StudioTabId } from "./StudioTabs";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

interface ReportSummaryItem {
  id: number | string;
  role?: string;
  targetRole?: string;
  overallScore?: number;
  score?: number;
  communicationScore?: number;
  technicalScore?: number;
  createdAt?: string;
  kind: "Mock Interview" | "Resume Interview";
}

function parseNum(raw: Record<string, unknown>, keys: string[]): number {
  for (const k of keys) {
    const v = raw[k];
    if (typeof v === "number" && Number.isFinite(v)) return Math.round(v);
  }
  return 0;
}

const QUICK_ROLES = [
  "Full-Stack Engineer",
  "Frontend Developer",
  "Backend Developer",
  "Data Scientist",
  "Product Manager",
] as const;

export default function InterviewOverview({
  bankFacets,
  onNavigate,
}: {
  bankFacets: BankFacets | null;
  onNavigate: (tab: StudioTabId) => void;
}) {
  const [selectedRole, setSelectedRole] = useState<string>(QUICK_ROLES[0]);
  const [selectedTrack, setSelectedTrack] = useState<"Technical" | "Behavioral" | "Mixed">("Mixed");

  const { data: reports = [], isLoading } = useQuery<ReportSummaryItem[]>({
    queryKey: ["interview-studio-overview-reports"],
    queryFn: async () => {
      const [mockRes, resumeRes] = await Promise.allSettled([
        interviewService.getMockReports(),
        interviewService.getReports(),
      ]);
      const items: ReportSummaryItem[] = [];

      if (mockRes.status === "fulfilled") {
        const list = Array.isArray(mockRes.value)
          ? mockRes.value
          : ((mockRes.value as { data?: unknown[]; reports?: unknown[] })?.data ||
              (mockRes.value as { reports?: unknown[] })?.reports ||
              []);
        for (const r of list as Array<Record<string, unknown>>) {
          items.push({
            id: `m-${String(r.id ?? items.length)}`,
            role: String(r.role ?? r.targetRole ?? r.topic ?? "Mock Interview"),
            overallScore: parseNum(r, ["overallScore", "overall", "score", "total"]),
            communicationScore: parseNum(r, ["communicationScore", "communication"]),
            technicalScore: parseNum(r, ["technicalScore", "technical", "technicalAccuracy"]),
            createdAt: typeof r.createdAt === "string" ? r.createdAt : undefined,
            kind: "Mock Interview",
          });
        }
      }

      if (resumeRes.status === "fulfilled") {
        const list = Array.isArray(resumeRes.value)
          ? resumeRes.value
          : ((resumeRes.value as { data?: unknown[]; reports?: unknown[] })?.data ||
              (resumeRes.value as { reports?: unknown[] })?.reports ||
              []);
        for (const r of list as Array<Record<string, unknown>>) {
          items.push({
            id: `r-${String(r.id ?? items.length)}`,
            role: String(r.role ?? r.targetRole ?? "Resume-Grounded Interview"),
            overallScore: parseNum(r, ["overallScore", "overall", "score", "total"]),
            communicationScore: parseNum(r, ["communicationScore", "communication"]),
            technicalScore: parseNum(r, ["technicalScore", "technical", "technicalAccuracy"]),
            createdAt: typeof r.createdAt === "string" ? r.createdAt : undefined,
            kind: "Resume Interview",
          });
        }
      }

      return items.sort(
        (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      );
    },
    staleTime: 60_000,
  });

  const totalSessions = reports.length;
  const mockCount = reports.filter((r) => r.kind === "Mock Interview").length;
  const resumeCount = reports.filter((r) => r.kind === "Resume Interview").length;
  const avgScore =
    totalSessions > 0
      ? Math.round(reports.reduce((sum, r) => sum + (r.overallScore ?? 0), 0) / totalSessions)
      : 0;

  const commItems = reports.filter((r) => (r.communicationScore ?? 0) > 0);
  const avgComm =
    commItems.length > 0
      ? Math.round(
          commItems.reduce((sum, r) => sum + (r.communicationScore ?? 0), 0) / commItems.length
        )
      : avgScore;

  const techItems = reports.filter((r) => (r.technicalScore ?? 0) > 0);
  const avgTech =
    techItems.length > 0
      ? Math.round(techItems.reduce((sum, r) => sum + (r.technicalScore ?? 0), 0) / techItems.length)
      : avgScore;

  const categoriesCount = bankFacets?.categories?.length ?? 0;

  const hasMediaSupport =
    typeof navigator !== "undefined" && Boolean(navigator.mediaDevices?.getUserMedia);

  return (
    <div className="space-y-5">
      {/* 4-Column KPI Strip with 1 Signature Gradient Spotlight */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Card 1: Interviews Completed */}
        <div className="rounded-2xl border border-white/90 bg-white/90 backdrop-blur-md p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)] flex items-center gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] to-[#4F46E5] text-white shadow-md shadow-blue-500/20">
            <Video className="h-5 w-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#475569] truncate">Interviews Completed</p>
            <p className="mt-0.5 text-2xl font-extrabold text-[#0F172A] tabular-nums">
              {isLoading ? "…" : totalSessions}
            </p>
            <p className="text-[11px] text-[#64748B] truncate">
              {mockCount} mock · {resumeCount} resume
            </p>
          </div>
        </div>

        {/* Card 2: Spotlight Gradient Average Score */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#2563EB] via-[#6D28D9] to-[#C026D3] p-5 text-white shadow-[0_10px_28px_rgba(99,102,241,0.28)] flex items-center gap-4">
          <span className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm text-white">
            <Award className="h-5 w-5" aria-hidden />
          </span>
          <div className="relative z-10 min-w-0">
            <p className="text-xs font-semibold text-white/85 truncate">Average Score</p>
            <p className="mt-0.5 text-2xl font-extrabold text-white tabular-nums">
              {isLoading ? "…" : `${avgScore}%`}
            </p>
            <p className="text-[11px] text-white/80 truncate">
              {totalSessions > 0 ? "Across evaluated rounds" : "Complete 1 round to score"}
            </p>
          </div>
          {/* Translucent Rising-Bar Watermark */}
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

        {/* Card 3: Communication Clarity */}
        <div className="rounded-2xl border border-white/90 bg-white/90 backdrop-blur-md p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)] flex items-center gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-purple-100/80 text-[#6D28D9]">
            <Mic className="h-5 w-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#475569] truncate">Communication Clarity</p>
            <p className="mt-0.5 text-2xl font-extrabold text-[#0F172A] tabular-nums">
              {isLoading ? "…" : `${avgComm}%`}
            </p>
            <p className="text-[11px] text-[#64748B] truncate">
              {categoriesCount > 0 ? `${categoriesCount} bank categories` : "Speech & structure rating"}
            </p>
          </div>
        </div>

        {/* Card 4: Technical Depth */}
        <div className="rounded-2xl border border-white/90 bg-white/90 backdrop-blur-md p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)] flex items-center gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-100/80 text-[#16A34A]">
            <TrendingUp className="h-5 w-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#475569] truncate">Technical Depth</p>
            <p className="mt-0.5 text-2xl font-extrabold text-[#0F172A] tabular-nums">
              {isLoading ? "…" : `${avgTech}%`}
            </p>
            <p className="text-[11px] text-[#64748B] truncate">Problem-solving & accuracy</p>
          </div>
        </div>
      </div>

      {/* 2-Column Hero Setup & Session Readiness Split */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Soft Lavender Launch Studio Panel */}
        <div className="lg:col-span-7 rounded-[20px] border border-indigo-100/80 bg-gradient-to-br from-indigo-50/90 via-purple-50/75 to-white/95 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)] flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 border border-indigo-100 px-3 py-1 text-xs font-bold text-[#4F46E5] shadow-2xs">
                <Sparkles className="h-3.5 w-3.5 text-[#8B5CF6]" aria-hidden />
                AI Studio Readiness
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100/70 px-3 py-1 text-xs font-semibold text-[#1E1B4B]">
                <Clock className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden />
                10 Questions · 15 Min
              </span>
            </div>

            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-[#0F172A]">
                Configure Your Next Live Interview Round
              </h2>
              <p className="mt-1 text-sm text-[#475569]">
                Pick a quick target track below or launch the full AI Interview Studio for hands-free voice and video coaching.
              </p>
            </div>

            {/* Quick Role Pills */}
            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                Target Role Focus
              </p>
              <div className="flex flex-wrap gap-2">
                {QUICK_ROLES.map((role) => {
                  const active = selectedRole === role;
                  return (
                    <button
                      key={role}
                      type="button"
                      onClick={() => setSelectedRole(role)}
                      className={cn(
                        "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                        active
                          ? "bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white shadow-sm shadow-indigo-500/20"
                          : "bg-white/90 border border-indigo-100 text-[#475569] hover:border-indigo-200 hover:text-[#1E1B4B]"
                      )}
                    >
                      {role}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Difficulty / Style Segmented Pill */}
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                Focus Track
              </span>
              <div className="inline-flex rounded-full border border-indigo-100 bg-white/90 p-1">
                {(["Mixed", "Technical", "Behavioral"] as const).map((track) => (
                  <button
                    key={track}
                    type="button"
                    onClick={() => setSelectedTrack(track)}
                    className={cn(
                      "rounded-full px-3.5 py-1 text-xs font-semibold transition-all cursor-pointer",
                      selectedTrack === track
                        ? "bg-gradient-to-r from-[#2563EB] to-[#6D28D9] text-white shadow-2xs"
                        : "text-[#475569] hover:text-[#1E1B4B]"
                    )}
                  >
                    {track}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button
              variant="gradient"
              size="md"
              pill
              icon={Video}
              onClick={() => onNavigate("interview")}
            >
              Launch Studio ({selectedTrack}) <ArrowRight className="h-4 w-4" aria-hidden />
            </Button>
            <Button
              variant="secondary"
              size="md"
              pill
              icon={FileSearch}
              onClick={() => onNavigate("resume")}
            >
              Resume Interview
            </Button>
          </div>
        </div>

        {/* Right: Quick Readiness Metrics & Recent Sessions */}
        <div className="lg:col-span-5 rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)] flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#2563EB] to-[#8B5CF6] text-white">
                  <CheckCircle2 className="h-4 w-4" aria-hidden />
                </span>
                <h2 className="text-sm font-bold text-[#0F172A]">Device &amp; Session Readiness</h2>
              </div>
              <Link
                href="/voice"
                className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-100 transition-colors"
              >
                Voice Practice →
              </Link>
            </div>

            {/* Mic / Camera Status Pills */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="flex items-center gap-2.5 rounded-2xl border border-indigo-100/70 bg-indigo-50/40 px-3.5 py-2.5">
                <span
                  className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                    hasMediaSupport
                      ? "bg-emerald-100/80 text-[#16A34A]"
                      : "bg-rose-100/80 text-rose-600"
                  )}
                >
                  <Mic className="h-4 w-4" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-[#475569]">Microphone</p>
                  <p
                    className={cn(
                      "text-xs font-bold truncate",
                      hasMediaSupport ? "text-emerald-700" : "text-rose-600"
                    )}
                  >
                    {hasMediaSupport ? "Browser Ready" : "Check Access"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 rounded-2xl border border-indigo-100/70 bg-indigo-50/40 px-3.5 py-2.5">
                <span
                  className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                    hasMediaSupport
                      ? "bg-emerald-100/80 text-[#16A34A]"
                      : "bg-rose-100/80 text-rose-600"
                  )}
                >
                  <Camera className="h-4 w-4" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-[#475569]">Camera PiP</p>
                  <p
                    className={cn(
                      "text-xs font-bold truncate",
                      hasMediaSupport ? "text-emerald-700" : "text-rose-600"
                    )}
                  >
                    {hasMediaSupport ? "Video Ready" : "Optional"}
                  </p>
                </div>
              </div>
            </div>

            {/* Recent Evaluations List */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                  Recent Evaluations
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate("reports")}
                  className="text-xs font-semibold text-[#2563EB] hover:text-[#6D28D9] cursor-pointer"
                >
                  View All →
                </button>
              </div>

              {reports.length === 0 ? (
                <div className="rounded-2xl border border-indigo-100/70 bg-indigo-50/50 px-4 py-5 text-center">
                  <p className="text-xs font-bold text-[#0F172A]">No completed interviews yet</p>
                  <p className="mt-1 text-[11px] text-[#64748B]">
                    Run one timed Mock or Resume interview to unlock detailed AI scoring here.
                  </p>
                </div>
              ) : (
                <ul className="space-y-2">
                  {reports.slice(0, 3).map((rep) => {
                    const score = rep.overallScore ?? 0;
                    const strong = score >= 70;
                    return (
                      <li
                        key={rep.id}
                        className="flex items-center justify-between gap-2 rounded-2xl border border-indigo-100/70 bg-white/80 px-3.5 py-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-100/80 text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-[#0F172A]">{rep.role}</p>
                            <p className="text-[10px] text-[#64748B]">{rep.kind}</p>
                          </div>
                        </div>
                        <span
                          className={cn(
                            "shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums",
                            strong
                              ? "bg-emerald-100/80 text-emerald-700"
                              : "bg-rose-100/80 text-rose-600"
                          )}
                        >
                          {score}%
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>

          <Button
            variant="ai"
            size="sm"
            pill
            className="w-full"
            onClick={() => onNavigate("questions")}
          >
            Browse Question Bank ({categoriesCount > 0 ? `${categoriesCount} Tracks` : "Curated"}) <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Button>
        </div>
      </div>

      {/* 4 Multi-Column Frosted Bento Track Cards */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#2563EB] to-[#A855F7] text-white">
              <Sparkles className="h-4 w-4" aria-hidden />
            </span>
            <h2 className="text-base font-bold text-[#0F172A]">Interview Modes &amp; Tracks</h2>
          </div>
          <span className="rounded-full bg-indigo-50 px-3 py-0.5 text-xs font-semibold text-indigo-600">
            All Tracks Active
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              title: "Timed Mock Interview",
              desc: "Simulate live technical & behavioral rounds with a 15-minute interactive AI timer.",
              badge: "15 min · Voice + PiP",
              badgeTone: "bg-blue-100/80 text-blue-700",
              cta: "Start Mock Interview",
              icon: Video,
              iconBg: "from-[#2563EB] to-[#4F46E5]",
              tab: "interview" as StudioTabId,
              primary: true,
            },
            {
              title: "Resume Interview",
              desc: "Upload your CV and defend real project metrics with contextual AI follow-ups.",
              badge: "CV-Grounded",
              badgeTone: "bg-purple-100/80 text-purple-700",
              cta: "Launch Resume Mode",
              icon: FileSearch,
              iconBg: "from-[#6D28D9] to-[#C026D3]",
              tab: "resume" as StudioTabId,
              primary: false,
            },
            {
              title: "Question Bank",
              desc: "Drill curated DSA, system design, behavioral & STAR framework questions.",
              badge: categoriesCount > 0 ? `${categoriesCount} Categories` : "Structured",
              badgeTone: "bg-emerald-100/80 text-emerald-700",
              cta: "Explore Questions",
              icon: MessageSquare,
              iconBg: "from-[#059669] to-[#10B981]",
              tab: "questions" as StudioTabId,
              primary: false,
            },
            {
              title: "Evaluation Reports",
              desc: "Inspect past scorecards, communication clarity trends & transcript reviews.",
              badge: `${totalSessions} Saved`,
              badgeTone: "bg-indigo-50 text-indigo-600",
              cta: "View Reports",
              icon: BarChart3,
              iconBg: "from-[#4F46E5] to-[#8B5CF6]",
              tab: "reports" as StudioTabId,
              primary: false,
            },
          ].map((track) => {
            const Icon = track.icon;
            return (
              <div
                key={track.tab}
                className="flex flex-col justify-between rounded-2xl border border-white/90 bg-white/90 backdrop-blur-md p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)] transition-all hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(99,102,241,0.1)]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={cn(
                        "flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-white shadow-sm",
                        track.iconBg
                      )}
                    >
                      <Icon className="h-5 w-5" aria-hidden />
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                        track.badgeTone
                      )}
                    >
                      {track.badge}
                    </span>
                  </div>
                  <h3 className="mt-4 text-sm font-bold text-[#0F172A]">{track.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">{track.desc}</p>
                </div>

                <Button
                  variant={track.primary ? "gradient" : "ai"}
                  size="sm"
                  pill
                  className="mt-4 w-full"
                  onClick={() => onNavigate(track.tab)}
                >
                  {track.cta} <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </Button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

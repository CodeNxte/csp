"use client";

import React, { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Video,
  Mic,
  MicOff,
  Camera,
  CameraOff,
  Clock,
  CheckCircle2,
  BookOpen,
  Play,
  Square,
  Sparkles,
  FileText,
  ChevronDown,
  ChevronUp,
  Award,
  Search,
} from "lucide-react";
import toast from "react-hot-toast";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Button } from "@/components/ui/Button";
import { ProgressRing } from "@/components/ui/ProgressRing";
import { GradCapArtwork } from "@/components/ui/ReferenceIllustrations";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { cn } from "@/lib/cn";

type StudioTab = "mock" | "resume" | "video" | "bank" | "reports";

interface QuestionItem {
  id: string;
  category: "Behavioral" | "Technical" | "System Design" | "Resume Deep-Dive";
  difficulty: "Core" | "Intermediate" | "Senior";
  question: string;
  framework: string;
  sampleCue: string;
}

const QUESTION_BANK: QuestionItem[] = [
  {
    id: "q1",
    category: "Technical",
    difficulty: "Intermediate",
    question: "How do you diagnose and eliminate unnecessary re-renders in a large React + Next.js dashboard?",
    framework: "Identify → Measure (React Profiler) → Stabilize references → Memoize boundaries",
    sampleCue: "Mention React DevTools flamegraph, granular Zustand selectors, useMemo/useCallback trade-offs, and server vs client component boundaries.",
  },
  {
    id: "q2",
    category: "System Design",
    difficulty: "Senior",
    question: "Design a real-time collaborative resume & ATS scoring pipeline that handles 5,000 concurrent PDF uploads.",
    framework: "Requirements → Async Queue → Parser Workers → Caching & Backpressure",
    sampleCue: "Cover object storage presigned URLs, idempotent job queues, worker pools, rate limiting, and streaming status updates.",
  },
  {
    id: "q3",
    category: "Behavioral",
    difficulty: "Core",
    question: "Tell me about a production incident where you had to make a fast trade-off under pressure.",
    framework: "STAR: Situation (15%) → Task (15%) → Action (50%) → Measurable Result (20%)",
    sampleCue: "Focus on root-cause isolation, clear stakeholder communication, rollback vs hotfix decision, and the post-mortem preventive action.",
  },
  {
    id: "q4",
    category: "Resume Deep-Dive",
    difficulty: "Intermediate",
    question: "Walk me through the hardest PostgreSQL query optimization you shipped in your recent full-stack project.",
    framework: "Bottleneck → EXPLAIN ANALYZE → Composite Index / Query Rewrite → Latency Drop",
    sampleCue: "Quantify p95 latency before/after, explain covering indexes, N+1 elimination, and connection pooling.",
  },
  {
    id: "q5",
    category: "Technical",
    difficulty: "Core",
    question: "Explain how JWT refresh token rotation protects against token theft in browser-based web apps.",
    framework: "Short-lived Access Token → HttpOnly Refresh Cookie → Rotation + Reuse Detection",
    sampleCue: "Contrast localStorage vs HttpOnly SameSite cookies and describe token family revocation on reuse.",
  },
];

interface PastReport {
  id: string;
  title: string;
  mode: string;
  date: string;
  overall: number;
  clarity: number;
  depth: number;
  structure: number;
  summary: string;
  qa: Array<{ q: string; feedback: string; score: number }>;
}

const INITIAL_REPORTS: PastReport[] = [
  {
    id: "rep-1",
    title: "Full Stack Technical & STAR Loop",
    mode: "Mock Interview (15m)",
    date: "Yesterday",
    overall: 76,
    clarity: 82,
    depth: 74,
    structure: 72,
    summary: "Strong explanation of React state boundaries and REST design. Tighten your opening STAR framing to under 45 seconds before diving into edge cases.",
    qa: [
      {
        q: "How do you structure API error handling across Next.js App Router endpoints?",
        feedback: "Clear separation of validation vs runtime errors; add structured correlation IDs for faster triage.",
        score: 80,
      },
      {
        q: "Describe a time you resolved a disagreement on architecture with a teammate.",
        feedback: "Good diplomacy and prototype-driven alignment; include a crisp final metric on delivery impact.",
        score: 72,
      },
    ],
  },
];

export default function InterviewStudio() {
  const searchParams = useSearchParams();
  const initialMode = searchParams.get("mode");

  const { user, pillars, updatePillar, addActivity } = useWorkspaceStore();

  const [activeTab, setActiveTab] = useState<StudioTab>(
    initialMode === "video" ? "video" : initialMode === "bank" ? "bank" : "mock",
  );
  const [roleInput, setRoleInput] = useState(user.targetRole);
  const [difficulty, setDifficulty] = useState<"Core" | "Intermediate" | "Senior">("Intermediate");

  // Active live/mock session state
  const [sessionActive, setSessionActive] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(15 * 60);
  const [questionIdx, setQuestionIdx] = useState(0);
  const [answerDraft, setAnswerDraft] = useState("");
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [submittedAnswers, setSubmittedAnswers] = useState<Array<{ q: string; a: string; score: number }>>([]);
  const [reports, setReports] = useState<PastReport[]>(INITIAL_REPORTS);
  const [expandedReportId, setExpandedReportId] = useState<string | null>("rep-1");
  const [bankQuery, setBankQuery] = useState("");
  const [bankCategory, setBankCategory] = useState<string>("All");

  useEffect(() => {
    if (!sessionActive) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setSessionActive(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [sessionActive]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  const startSession = (mode: StudioTab) => {
    setActiveTab(mode);
    setSessionActive(true);
    setSecondsLeft(15 * 60);
    setQuestionIdx(0);
    setSubmittedAnswers([]);
    setAnswerDraft("");
    toast.success("15-minute AI Interview Studio session started!");
  };

  const handleSubmitAnswer = () => {
    const trimmed = answerDraft.trim();
    if (trimmed.length < 15) {
      toast.error("Write or dictate at least a short structured response first.");
      return;
    }
    const currentQ = QUESTION_BANK[questionIdx % QUESTION_BANK.length];
    const wordBonus = Math.min(20, Math.floor(trimmed.split(/\s+/).length / 3));
    const score = Math.min(96, 72 + wordBonus);
    const nextList = [...submittedAnswers, { q: currentQ.question, a: trimmed, score }];
    setSubmittedAnswers(nextList);
    setAnswerDraft("");

    if (questionIdx + 1 >= 3) {
      finishSession(nextList);
    } else {
      setQuestionIdx((i) => i + 1);
      toast.success(`Response evaluated (${score}%). Moving to next question.`);
    }
  };

  const finishSession = (answers = submittedAnswers) => {
    setSessionActive(false);
    const avg =
      answers.length > 0
        ? Math.round(answers.reduce((acc, item) => acc + item.score, 0) / answers.length)
        : 78;
    const newReport: PastReport = {
      id: `rep-${Date.now()}`,
      title: `${roleInput} (${difficulty}) Simulation`,
      mode: activeTab === "video" ? "Video Stage (15m)" : activeTab === "resume" ? "Resume Deep-Dive" : "AI Mock Interview",
      date: "Just now",
      overall: avg,
      clarity: Math.min(98, avg + 4),
      depth: Math.max(60, avg - 2),
      structure: Math.min(96, avg + 1),
      summary: `Completed ${answers.length || 1} evaluated turns for ${roleInput}. Clear technical reasoning with actionable STAR structure.`,
      qa: (answers.length > 0 ? answers : [{ q: QUESTION_BANK[0].question, a: "", score: avg }]).map((item) => ({
        q: item.q,
        feedback: "Structured delivery with concrete engineering trade-offs. Add one closing outcome metric for maximum executive polish.",
        score: item.score,
      })),
    };
    setReports((prev) => [newReport, ...prev]);
    setExpandedReportId(newReport.id);
    updatePillar("communication", Math.max(pillars.communication, avg));
    addActivity({
      title: `Completed Interview Loop (${avg}%)`,
      timeAgo: "Just now",
      type: "completed",
      href: "/studio",
    });
    setActiveTab("reports");
    toast.success(`Interview report generated! Communication pillar updated to ${Math.max(pillars.communication, avg)}%.`);
  };

  const filteredBank = QUESTION_BANK.filter((item) => {
    const matchCat = bankCategory === "All" || item.category === bankCategory;
    const matchQuery =
      !bankQuery.trim() ||
      item.question.toLowerCase().includes(bankQuery.toLowerCase()) ||
      item.category.toLowerCase().includes(bankQuery.toLowerCase());
    return matchCat && matchQuery;
  });

  const currentQ = QUESTION_BANK[questionIdx % QUESTION_BANK.length];

  return (
    <PageWrapper
      breadcrumbs={[
        { label: "Interview Preparation", href: "/studio" },
        { label: "Interview Studio" },
      ]}
      icon={
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#3B82F6] via-[#6366F1] to-[#A855F7] text-white shadow-md">
          <Video className="h-5 w-5" />
        </div>
      }
      title="AI Interview Studio"
      subtitle="Run realistic 15-minute behavioral, technical, resume deep-dive, and live video simulations with structured CareerScore™ rubrics."
      actions={
        <Button variant="gradient" onClick={() => startSession("mock")} iconRight={<Play className="h-4 w-4" />}>
          Start 15m Mock Loop
        </Button>
      }
      headerArtwork={<GradCapArtwork className="h-[108px] w-[160px]" />}
    >
      {/* 4-Column Frosted KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[20px] bg-gradient-to-br from-[#3B82F6] via-[#6366F1] to-[#C026D3] p-5 text-white shadow-[0_12px_28px_rgba(99,102,241,0.22)]">
          <p className="text-xs font-semibold text-white/85">Communication Pillar</p>
          <p className="cs-tabular mt-1.5 text-3xl font-extrabold">{pillars.communication}%</p>
          <p className="mt-1 text-xs text-white/80">16.7% CareerScore™ weight</p>
        </div>

        <div className="cs-frosted-card flex items-center gap-3.5 p-5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#3B82F6] to-[#6366F1] text-white shadow-sm">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-[#6B7599]">Session Format</p>
            <p className="cs-tabular text-xl font-extrabold text-[#11183F]">15 Min</p>
            <p className="text-[11px] text-[#6B7599]">Timed behavioral + tech</p>
          </div>
        </div>

        <div className="cs-frosted-card flex items-center gap-3.5 p-5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#8B5CF6] to-[#A855F7] text-white shadow-sm">
            <Award className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-[#6B7599]">Completed Reports</p>
            <p className="cs-tabular text-xl font-extrabold text-[#11183F]">{reports.length}</p>
            <p className="text-[11px] text-[#6B7599]">STAR & rubric graded</p>
          </div>
        </div>

        <div className="cs-frosted-card flex items-center gap-3.5 p-5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#10B981] to-[#34D399] text-white shadow-sm">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-[#6B7599]">Curated Prompts</p>
            <p className="cs-tabular text-xl font-extrabold text-[#11183F]">{QUESTION_BANK.length * 14}+</p>
            <p className="text-[11px] text-[#6B7599]">Role-calibrated bank</p>
          </div>
        </div>
      </div>

      {/* Mode Switcher Tabs */}
      <div className="cs-frosted-card flex flex-wrap items-center justify-between gap-3 p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "mock", label: "Mock Interview", icon: Sparkles },
              { id: "resume", label: "Resume Deep-Dive", icon: FileText },
              { id: "video", label: "Video Stage", icon: Video },
              { id: "bank", label: "Question Bank", icon: BookOpen },
              { id: "reports", label: `Reports (${reports.length})`, icon: CheckCircle2 },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition",
                  active
                    ? "bg-gradient-to-r from-[#3B82F6] via-[#6366F1] to-[#A855F7] text-white shadow-sm"
                    : "text-[#4B5578] hover:bg-[#F1F5FF] hover:text-[#11183F]",
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {sessionActive && (
          <div className="flex items-center gap-2 rounded-full border border-[#FCA5A5] bg-[#FFF1F2] px-3.5 py-1.5 text-xs font-bold text-[#E11D48]">
            <span className="h-2 w-2 rounded-full bg-[#E11D48]" />
            <span className="cs-tabular">LIVE · {mins}:{secs}</span>
          </div>
        )}
      </div>

      {/* Tab Body: Mock / Resume / Video */}
      {(activeTab === "mock" || activeTab === "resume" || activeTab === "video") && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Main Interactive Stage */}
          <div className="cs-frosted-card p-6 lg:col-span-8">
            {!sessionActive ? (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F1EEFF] px-3 py-1 text-xs font-semibold text-[#5B4CE6]">
                      <Sparkles className="h-3.5 w-3.5" />
                      {activeTab === "video"
                        ? "Live Video & Audio Stage"
                        : activeTab === "resume"
                          ? "Resume-Grounded Interview"
                          : "15-Minute Adaptive Mock Loop"}
                    </span>
                    <h2 className="mt-2 text-xl font-extrabold text-[#11183F]">
                      Configure Your Interview Session
                    </h2>
                    <p className="mt-1 text-sm text-[#4B5578]">
                      AI interviewer adapts follow-up probes to your role, resume projects, and STAR depth.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#4B5578]">Target Role</label>
                    <input
                      value={roleInput}
                      onChange={(e) => setRoleInput(e.target.value)}
                      className="w-full rounded-full border border-[#DCE4FF] bg-white px-4 py-2.5 text-sm font-medium text-[#11183F] outline-none focus:border-[#6366F1]"
                      placeholder="e.g., Full Stack Developer"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#4B5578]">Difficulty Calibration</label>
                    <div className="flex gap-2">
                      {(["Core", "Intermediate", "Senior"] as const).map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => setDifficulty(lvl)}
                          className={cn(
                            "flex-1 rounded-full border px-3 py-2 text-xs font-semibold transition",
                            difficulty === lvl
                              ? "border-transparent bg-gradient-to-r from-[#3B82F6] to-[#8B5CF6] text-white"
                              : "border-[#DCE4FF] bg-white text-[#4B5578] hover:border-[#A5B4FC]",
                          )}
                        >
                          {lvl}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {activeTab === "video" && (
                  <div className="relative overflow-hidden rounded-2xl border border-[#DCE4FF] bg-gradient-to-br from-[#EEF2FF] via-[#F5F3FF] to-[#E0E7FF] p-6">
                    <div className="flex flex-col items-center justify-center py-6 text-center">
                      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white shadow-md">
                        <Video className="h-7 w-7 text-[#5B4CE6]" />
                      </div>
                      <p className="mt-3 text-sm font-bold text-[#11183F]">Camera & Microphone Stage Preview</p>
                      <p className="mt-1 max-w-md text-xs text-[#4B5578]">
                        Non-overlapping PiP layout keeps your video preview clear on both desktop and mobile viewports.
                      </p>
                      <div className="mt-4 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setMicOn((v) => !v)}
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition",
                            micOn ? "bg-white text-[#11183F] shadow-sm" : "bg-[#FFE4E6] text-[#E11D48]",
                          )}
                        >
                          {micOn ? <Mic className="h-3.5 w-3.5 text-[#10B981]" /> : <MicOff className="h-3.5 w-3.5" />}
                          {micOn ? "Mic Ready" : "Mic Muted"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setCamOn((v) => !v)}
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition",
                            camOn ? "bg-white text-[#11183F] shadow-sm" : "bg-[#FFE4E6] text-[#E11D48]",
                          )}
                        >
                          {camOn ? <Camera className="h-3.5 w-3.5 text-[#3B82F6]" /> : <CameraOff className="h-3.5 w-3.5" />}
                          {camOn ? "Camera Ready" : "Camera Off"}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#F6F8FF] p-4">
                  <div className="text-xs text-[#4B5578]">
                    <p className="font-bold text-[#11183F]">Rubric Dimensions</p>
                    <p className="mt-0.5">Technical Depth · STAR Structure · Communication Clarity · Role Alignment</p>
                  </div>
                  <Button variant="gradient" onClick={() => startSession(activeTab)} iconRight={<Play className="h-4 w-4" />}>
                    Launch Interview
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-[#EEF2FF] px-3 py-1 text-xs font-bold text-[#4F46E5]">
                    Question {questionIdx + 1} of 3 · {currentQ.category}
                  </span>
                  <button
                    type="button"
                    onClick={() => finishSession()}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE4E6] px-3.5 py-1.5 text-xs font-semibold text-[#E11D48] transition hover:bg-[#FECDD3]"
                  >
                    <Square className="h-3 w-3 fill-current" />
                    End & Score Session
                  </button>
                </div>

                <div className="rounded-2xl border border-[#DCE4FF] bg-gradient-to-br from-[#F7F9FF] to-[#F4F0FF] p-5">
                  <p className="text-base font-bold leading-relaxed text-[#11183F]">{currentQ.question}</p>
                  <p className="mt-2 text-xs font-medium text-[#5B4CE6]">Framework Cue: {currentQ.framework}</p>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#4B5578]">
                    Your Response (Type or Speak Notes)
                  </label>
                  <textarea
                    rows={5}
                    value={answerDraft}
                    onChange={(e) => setAnswerDraft(e.target.value)}
                    placeholder="Structure your answer using Context → Architecture / Action → Measurable Outcome..."
                    className="w-full rounded-2xl border border-[#DCE4FF] bg-white p-4 text-sm text-[#11183F] outline-none focus:border-[#6366F1]"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setMicOn((v) => !v)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE4FF] bg-white px-3.5 py-2 text-xs font-semibold text-[#11183F]"
                    >
                      {micOn ? <Mic className="h-3.5 w-3.5 text-[#10B981]" /> : <MicOff className="h-3.5 w-3.5 text-[#E11D48]" />}
                      {micOn ? "Mic Active" : "Muted"}
                    </button>
                    <span className="text-xs text-[#6B7599]">
                      {answerDraft.trim() ? `${answerDraft.trim().split(/\s+/).length} words` : "0 words"}
                    </span>
                  </div>
                  <Button variant="gradient" onClick={handleSubmitAnswer}>
                    {questionIdx + 1 >= 3 ? "Submit & Generate Report" : "Submit & Next Question"}
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Right Live Guidance Card */}
          <div className="cs-frosted-card flex flex-col justify-between p-6 lg:col-span-4">
            <div>
              <h3 className="text-base font-extrabold text-[#11183F]">Interview Readiness</h3>
              <p className="mt-1 text-xs text-[#4B5578]">Current standing in your Communication pillar</p>
              <div className="my-5 flex justify-center">
                <ProgressRing
                  value={pillars.communication}
                  size={156}
                  strokeWidth={13}
                  openBottom
                  label={`${pillars.communication}%`}
                  sublabel="Strong"
                  valueClassName="text-3xl"
                />
              </div>
              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between rounded-xl bg-[#F6F8FF] px-3.5 py-2.5">
                  <span className="font-semibold text-[#4B5578]">Target Role</span>
                  <span className="font-bold text-[#11183F]">{user.targetRole}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-[#F6F8FF] px-3.5 py-2.5">
                  <span className="font-semibold text-[#4B5578]">AI Voice Persona</span>
                  <span className="font-bold text-[#5B4CE6]">{user.selectedVoice.split(" ")[0]}</span>
                </div>
              </div>
            </div>
            <div className="mt-5 rounded-2xl bg-[#F4F0FF] p-3.5 text-xs text-[#4B5578]">
              <p className="font-bold text-[#11183F]">Pro Tip</p>
              <p className="mt-1 leading-relaxed">
                Keep behavioral stories to 90 seconds and always close with a concrete percentage, latency, or revenue metric.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Question Bank Tab */}
      {activeTab === "bank" && (
        <div className="cs-frosted-card space-y-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative min-w-[240px] flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7599]" />
              <input
                value={bankQuery}
                onChange={(e) => setBankQuery(e.target.value)}
                placeholder="Search behavioral, technical, or system design questions..."
                className="w-full rounded-full border border-[#DCE4FF] bg-white py-2 pl-10 pr-4 text-xs font-medium text-[#11183F] outline-none focus:border-[#6366F1]"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {["All", "Technical", "Behavioral", "System Design", "Resume Deep-Dive"].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setBankCategory(cat)}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
                    bankCategory === cat
                      ? "bg-[#5B4CE6] text-white"
                      : "bg-[#F4F6FF] text-[#4B5578] hover:bg-[#E8EDFF]",
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5">
            {filteredBank.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-[#E4EAFF] bg-white/90 p-4 transition hover:border-[#C7D2FE]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[11px] font-bold text-[#4F46E5]">
                      {item.category}
                    </span>
                    <span className="rounded-full bg-[#F4F6FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#4B5578]">
                      {item.difficulty}
                    </span>
                  </div>
                  <Button
                    size="sm"
                    variant="lavender"
                    onClick={() => {
                      setQuestionIdx(QUESTION_BANK.findIndex((q) => q.id === item.id));
                      startSession("mock");
                    }}
                  >
                    Practice Now
                  </Button>
                </div>
                <p className="mt-2.5 text-sm font-bold text-[#11183F]">{item.question}</p>
                <p className="mt-1.5 text-xs font-semibold text-[#5B4CE6]">Framework: {item.framework}</p>
                <p className="mt-1 text-xs text-[#4B5578]">{item.sampleCue}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Reports Tab */}
      {activeTab === "reports" && (
        <div className="space-y-4">
          {reports.map((report) => {
            const expanded = expandedReportId === report.id;
            return (
              <div key={report.id} className="cs-frosted-card overflow-hidden p-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[11px] font-bold text-[#4F46E5]">
                        {report.mode}
                      </span>
                      <span className="text-xs text-[#6B7599]">{report.date}</span>
                    </div>
                    <h3 className="mt-1.5 text-base font-extrabold text-[#11183F]">{report.title}</h3>
                    <p className="mt-1 text-xs text-[#4B5578]">{report.summary}</p>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-[11px] font-semibold text-[#6B7599]">Overall</p>
                      <p className="cs-tabular text-2xl font-extrabold text-[#4F46E5]">{report.overall}%</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setExpandedReportId(expanded ? null : report.id)}
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F4F6FF] text-[#4B5578] hover:bg-[#E8EDFF]"
                      aria-label="Toggle Q&A breakdown"
                    >
                      {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {expanded && (
                  <div className="mt-4 space-y-3 border-t border-[#E6ECFF] pt-4">
                    <div className="grid grid-cols-3 gap-3">
                      {[
                        { label: "Clarity", val: report.clarity },
                        { label: "Technical Depth", val: report.depth },
                        { label: "STAR Structure", val: report.structure },
                      ].map((metric) => (
                        <div key={metric.label} className="rounded-xl bg-[#F7F9FF] p-3">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-[#4B5578]">{metric.label}</span>
                            <span className="cs-tabular font-extrabold text-[#11183F]">{metric.val}%</span>
                          </div>
                          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#E5EAFF]">
                            <div
                              className="cs-progress-bar h-full rounded-full"
                              style={{ width: `${metric.val}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2.5">
                      {report.qa.map((entry, idx) => (
                        <div key={idx} className="rounded-xl border border-[#E6ECFF] bg-white p-3.5">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-bold text-[#11183F]">Q{idx + 1}: {entry.q}</p>
                            <span className="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-bold text-[#15803D]">
                              {entry.score}%
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs text-[#4B5578]">{entry.feedback}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </PageWrapper>
  );
}

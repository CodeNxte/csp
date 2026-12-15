"use client";

import { useState, type ChangeEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  ArrowRight,
  Bot,
  Brain,
  CalendarDays,
  CheckCircle2,
  FileSearch,
  FileText,
  Gauge,
  Loader2,
  Mic,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  Upload,
  Video,
} from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import { useUIStore } from "@/stores/ui-store";
import { resumeService } from "@/services/resume.service";
import interviewService from "@/services/interview.service";
import mentorService from "@/services/mentor.service";
import { DASHBOARD_PERFORMANCE_KEY } from "@/features/workspace/Dashboard/components/dashboardQueryKeys";
import { cn } from "@/lib/cn";

export interface ExecutivePerfData {
  overallScore?: number;
  overallTrend?: number | null;
  skillScore?: number;
  skillTrend?: number | null;
  resumeScore?: number;
  resumeTrend?: number | null;
  communicationScore?: number;
  aptitudeScore?: number;
  aptitudeTrend?: number | null;
  testsCompleted?: number;
  challengesDone?: number;
  weeklyHistory?: number[] | null;
}

interface EvaluationRow {
  id: string;
  kind: "mock" | "resume";
  role: string;
  date: string;
  score: number | null;
}

const MENTOR_PROMPTS = [
  "Summarize my weakest CareerScore pillar and 1 next step",
  "Suggest 3 ATS keywords for my target role",
  "Give me 2 likely interview questions for my stack",
];

function extractNumericScore(raw: unknown): number | null {
  if (!raw || typeof raw !== "object") return null;
  const rec = raw as Record<string, unknown>;
  const candidates = [rec.overall, rec.overallScore, rec.total, rec.score];
  for (const val of candidates) {
    if (typeof val === "number" && Number.isFinite(val)) return Math.round(val);
  }
  return null;
}

function formatShortDate(value?: string | null): string {
  if (!value) return "Recent";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "Recent";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function ExecutiveBentoGrid({ perfData }: { perfData?: ExecutivePerfData | null }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const toggleAiMentor = useUIStore((s) => s.toggleAiMentor);

  const [scanning, setScanning] = useState(false);
  const [lastAtsResult, setLastAtsResult] = useState<{ score: number; name: string } | null>(null);
  const [evalFilter, setEvalFilter] = useState<"all" | "mock" | "resume">("all");
  const [mentorLoading, setMentorLoading] = useState(false);
  const [mentorReply, setMentorReply] = useState<string | null>(null);

  const { data: evalRows = [], isLoading: evalsLoading } = useQuery<EvaluationRow[]>({
    queryKey: ["dashboard-interview-evals"],
    queryFn: async () => {
      const [mockRes, resumeRes] = await Promise.allSettled([
        interviewService.getMockReports(),
        interviewService.getReports(),
      ]);
      const rows: EvaluationRow[] = [];
      if (mockRes.status === "fulfilled" && Array.isArray(mockRes.value)) {
        for (const r of mockRes.value as Array<Record<string, unknown>>) {
          rows.push({
            id: `mock-${String(r.id ?? rows.length)}`,
            kind: "mock",
            role: String(r.role || r.interviewType || "Mock Interview"),
            date: String(r.completedAt || r.date || ""),
            score: extractNumericScore(r.scores),
          });
        }
      }
      if (resumeRes.status === "fulfilled" && Array.isArray(resumeRes.value)) {
        for (const r of resumeRes.value as Array<Record<string, unknown>>) {
          rows.push({
            id: `resume-${String(r.id ?? rows.length)}`,
            kind: "resume",
            role: String(r.targetRole || "Resume Interview"),
            date: String(r.completedAt || r.date || ""),
            score: extractNumericScore(r.scores),
          });
        }
      }
      return rows
        .sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime())
        .slice(0, 6);
    },
    staleTime: 2 * 60_000,
    retry: 1,
  });

  const handleQuickAtsFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error("File exceeds 10MB limit");
      return;
    }
    const lower = file.name.toLowerCase();
    if (!lower.endsWith(".pdf") && !lower.endsWith(".docx") && !lower.endsWith(".txt")) {
      toast.error("Please select a PDF, DOCX, or TXT file");
      return;
    }
    setScanning(true);
    try {
      const res = await resumeService.runGeneralAts({ file });
      const payload = (res.data?.data ?? res.data ?? res) as { score?: number };
      const score = typeof payload?.score === "number" ? Math.round(payload.score) : 0;
      setLastAtsResult({ score, name: file.name });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: DASHBOARD_PERFORMANCE_KEY }),
        queryClient.invalidateQueries({ queryKey: ["ats-history"] }),
      ]);
      toast.success(`General ATS Score: ${score}/100 — CareerScore updated!`);
    } catch {
      toast.error("Quick ATS scan failed. Open ATS Scanner for detailed diagnostics.");
    } finally {
      setScanning(false);
    }
  };

  const askRoseQuick = async (prompt: string) => {
    if (mentorLoading) return;
    setMentorLoading(true);
    try {
      const res = await mentorService.sendMessage(prompt, []);
      setMentorReply(res?.reply || "Open Sphere AI Mentor for a full personalized breakdown.");
    } catch {
      setMentorReply(
        "Sphere recommends focusing on your lowest CareerScore™ pillar first: run one General ATS scan or complete one Skill Engine stage assessment.",
      );
    } finally {
      setMentorLoading(false);
    }
  };

  const overall = Math.min(100, Math.max(0, Math.round(perfData?.overallScore ?? 0)));
  const skill = Math.min(100, Math.max(0, Math.round(perfData?.skillScore ?? 0)));
  const resume = Math.min(100, Math.max(0, Math.round(perfData?.resumeScore ?? 0)));
  const comms = Math.min(100, Math.max(0, Math.round(perfData?.communicationScore ?? 0)));
  const aptitude = Math.min(100, Math.max(0, Math.round(perfData?.aptitudeScore ?? 0)));

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - overall / 100);

  const userSkills = Array.isArray(user?.userSkills)
    ? user.userSkills
      .map((s) => (typeof s?.skillName === "string" ? s.skillName : ""))
      .filter(Boolean)
      .slice(0, 6)
    : [];
  const targetRole =
    (user?.target_role as string | undefined) ||
    (user?.targetRole as string | undefined) ||
    "Role Not Set";

  const filteredEvals =
    evalFilter === "all" ? evalRows : evalRows.filter((row) => row.kind === evalFilter);

  const pillars = [
    { label: "Skill Engine", val: skill, trend: perfData?.skillTrend, bar: "bg-[#2563EB]" },
    { label: "Resume ATS", val: resume, trend: perfData?.resumeTrend, bar: "bg-[#16A34A]" },
    { label: "Communication", val: comms, trend: null, bar: "bg-[#8B5CF6]" },
    { label: "Aptitude", val: aptitude, trend: perfData?.aptitudeTrend, bar: "bg-[#6D28D9]" },
  ];

  return (
    <div className="grid auto-rows-fr grid-cols-1 gap-5 lg:grid-cols-12">
      {/* 1. AI Career Score Card (Circular Gauge + 4 Pillars) */}
      <div className="flex h-full min-h-[300px] flex-col justify-between rounded-[16px] border border-[#E2E8F0] bg-white p-5 shadow-card transition-all duration-200 hover:border-[#C7D9FF] hover:shadow-card-hover lg:col-span-4">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#2563EB]">
              <Gauge className="h-4 w-4" aria-hidden />
              CareerScore™
            </span>
            <span className="rounded-full border border-[#DDD0FF] bg-[#F5F0FF] px-2.5 py-0.5 text-[10px] font-bold text-[#6D28D9]">
              50% Skill + 50% Pillars
            </span>
          </div>

          <div className="mt-4 flex items-center gap-4">
            <div className="relative h-24 w-24 shrink-0">
              <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true">
                <defs>
                  <linearGradient id="dash-score-grad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#2563EB" />
                    <stop offset="55%" stopColor="#6D28D9" />
                    <stop offset="100%" stopColor="#D946EF" />
                  </linearGradient>
                </defs>
                <circle cx="50" cy="50" r={radius} fill="none" stroke="#EEF2FF" strokeWidth="9" />
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke="url(#dash-score-grad)"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={offset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-extrabold text-[#11183F]">{overall}</span>
                <span className="text-[10px] font-bold text-[#64748B]">/ 100</span>
              </div>
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              {pillars.map((row) => (
                <div key={row.label} className="space-y-0.5">
                  <div className="flex items-center justify-between gap-1 text-[11px] font-semibold">
                    <span className="truncate text-[#64748B]">{row.label}</span>
                    <span className="flex items-center gap-1 font-bold text-[#11183F]">
                      {typeof row.trend === "number" && row.trend !== 0 && (
                        <span
                          className={cn(
                            "inline-flex items-center gap-0.5 text-[10px] font-bold",
                            row.trend > 0 ? "text-[#16A34A]" : "text-[#DC2626]",
                          )}
                        >
                          {row.trend > 0 ? (
                            <TrendingUp className="h-2.5 w-2.5" aria-hidden />
                          ) : (
                            <TrendingDown className="h-2.5 w-2.5" aria-hidden />
                          )}
                          {row.trend > 0 ? `+${row.trend}` : row.trend}%
                        </span>
                      )}
                      <span>{row.val}%</span>
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EEF2FF]">
                    <div className={cn("h-full rounded-full transition-all", row.bar)} style={{ width: `${row.val}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between gap-2 border-t border-[#EEF2FF] pt-3.5">
          <span className="text-xs font-medium text-[#64748B]">
            {perfData?.testsCompleted ?? 0} tests recorded
          </span>
          <Link
            href="/career-score"
            className="inline-flex items-center gap-1.5 rounded-[10px] bg-[linear-gradient(105deg,#2563EB_0%,#6D28D9_55%,#D946EF_100%)] px-3.5 py-1.5 text-xs font-semibold text-white shadow-card transition-all hover:opacity-95"
          >
            Diagnostics <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </div>
      </div>

      {/* 2. Skill Target Tracker */}
      <div className="flex h-full min-h-[300px] flex-col justify-between rounded-[16px] border border-[#E2E8F0] bg-white p-5 shadow-card transition-all duration-200 hover:border-[#C7D9FF] hover:shadow-card-hover lg:col-span-4">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#2563EB]">
              <Brain className="h-4 w-4" aria-hidden />
              Skill Target Tracker
            </span>
            <span
              className={cn(
                "rounded-full px-2.5 py-0.5 text-[10px] font-bold border",
                targetRole === "Role Not Set"
                  ? "border-[#DC2626]/25 bg-[#DC2626]/10 text-[#DC2626]"
                  : "border-[#16A34A]/25 bg-[#16A34A]/10 text-[#16A34A]",
              )}
            >
              {targetRole === "Role Not Set" ? "Set Target Role" : "Tracked"}
            </span>
          </div>

          <p className="mt-3 truncate text-base font-extrabold text-[#11183F]" title={targetRole}>
            {targetRole}
          </p>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Skill mastery accounts for 50% of your verified CareerScore™.
          </p>

          <div className="mt-4 space-y-2">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-[#64748B]">Mastery Index</span>
              <span className="font-bold text-[#2563EB]">{skill}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#EEF2FF]">
              <div
                className="h-full rounded-full bg-[linear-gradient(105deg,#2563EB_0%,#8B5CF6_100%)]"
                style={{ width: `${skill}%` }}
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {userSkills.length > 0 ? (
              userSkills.map((sk) => (
                <span
                  key={sk}
                  className="rounded-full border border-[#E2E8F0] bg-[#FAFBFF] px-2.5 py-1 text-[11px] font-semibold text-[#11183F]"
                >
                  {sk}
                </span>
              ))
            ) : (
              <Link
                href="/settings?tab=profile"
                className="text-xs font-semibold text-[#2563EB] hover:underline"
              >
                Add skills in Profile Settings →
              </Link>
            )}
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between gap-2 border-t border-[#EEF2FF] pt-3.5">
          <Link href="/skills?tab=gaps" className="text-xs font-semibold text-[#2563EB] hover:underline">
            Gap Analysis
          </Link>
          <Link
            href="/skills?tab=roadmap"
            className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#C7D9FF] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#11183F] hover:border-[#2563EB] hover:bg-[#EFF6FF] hover:text-[#2563EB] transition-all"
          >
            Open Roadmaps <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </div>
      </div>

      {/* 3. Direct ATS Quick Scan & Workspace Launcher */}
      <div className="flex h-full min-h-[300px] flex-col justify-between rounded-[16px] border border-[#E2E8F0] bg-white p-5 shadow-card transition-all duration-200 hover:border-[#C7D9FF] hover:shadow-card-hover lg:col-span-4">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#2563EB]">
              <FileSearch className="h-4 w-4" aria-hidden />
              Quick Scan &amp; Launch
            </span>
            <span className="rounded-full border border-[#C7D9FF] bg-[#EFF6FF] px-2.5 py-0.5 text-[10px] font-bold text-[#2563EB]">
              ATS: {lastAtsResult?.score ?? resume}/100
            </span>
          </div>

          <label
            htmlFor="dashboard-quick-ats-upload"
            className="mt-3 flex cursor-pointer flex-col items-center justify-center rounded-[12px] border border-dashed border-[#C7D9FF] bg-[#FAFBFF] p-3.5 text-center transition-colors hover:border-[#2563EB] hover:bg-[#EFF6FF]/60"
          >
            {scanning ? (
              <div className="flex items-center gap-2 text-xs font-semibold text-[#2563EB]">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                <span>Scanning resume with ATS parser…</span>
              </div>
            ) : (
              <>
                <Upload className="h-5 w-5 text-[#2563EB]" aria-hidden />
                <p className="mt-1 text-xs font-bold text-[#11183F]">
                  1-Click General ATS Scan (PDF / DOCX / TXT)
                </p>
                <p className="mt-0.5 truncate max-w-full text-[11px] text-[#64748B]">
                  {lastAtsResult
                    ? `Latest: ${lastAtsResult.name} (${lastAtsResult.score}/100)`
                    : "Updates CareerScore™ immediately"}
                </p>
              </>
            )}
            <input
              id="dashboard-quick-ats-upload"
              type="file"
              accept=".pdf,.docx,.txt"
              onChange={handleQuickAtsFile}
              disabled={scanning}
              className="sr-only"
            />
          </label>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => router.push("/aptitude")}
              className="flex items-center justify-center gap-1.5 rounded-[10px] border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-[#11183F] hover:border-[#C7D9FF] hover:bg-[#EFF6FF] hover:text-[#2563EB] cursor-pointer transition-all"
            >
              <Target className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden />
              Aptitude Mock
            </button>
            <button
              type="button"
              onClick={() => router.push("/studio?tab=interview")}
              className="flex items-center justify-center gap-1.5 rounded-[10px] bg-[linear-gradient(105deg,#2563EB_0%,#6D28D9_55%,#D946EF_100%)] px-3 py-2 text-xs font-semibold text-white shadow-card hover:opacity-95 cursor-pointer transition-all"
            >
              <Video className="h-3.5 w-3.5" aria-hidden />
              AI Interview
            </button>
            <button
              type="button"
              onClick={() => router.push("/voice?tab=live")}
              className="flex items-center justify-center gap-1.5 rounded-[10px] border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-[#11183F] hover:border-[#C7D9FF] hover:bg-[#EFF6FF] hover:text-[#2563EB] cursor-pointer transition-all"
            >
              <Mic className="h-3.5 w-3.5 text-[#8B5CF6]" aria-hidden />
              Voice Practice
            </button>
            <button
              type="button"
              onClick={() => router.push("/daily-challenge")}
              className="flex items-center justify-center gap-1.5 rounded-[10px] border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-[#11183F] hover:border-[#C7D9FF] hover:bg-[#EFF6FF] hover:text-[#2563EB] cursor-pointer transition-all"
            >
              <CalendarDays className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden />
              Daily Challenge
            </button>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#EEF2FF] pt-3.5">
          <Link
            href="/resume"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#64748B] hover:text-[#11183F]"
          >
            <FileText className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden />
            Resume Hub
          </Link>
          <Link href="/ats-check" className="text-xs font-bold text-[#2563EB] hover:underline">
            Full ATS Studio →
          </Link>
        </div>
      </div>

      {/* 4. Compact Interview Evaluations Table */}
      <div className="flex h-full flex-col justify-between rounded-[16px] border border-[#E2E8F0] bg-white p-5 shadow-card transition-all duration-200 hover:border-[#C7D9FF] hover:shadow-card-hover lg:col-span-7">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EEF2FF]">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#2563EB]" aria-hidden />
              <h3 className="text-sm font-extrabold text-[#11183F]">Interview Evaluations</h3>
            </div>
            <div className="flex items-center gap-1 rounded-[10px] border border-[#E2E8F0] bg-[#FAFBFF] p-0.5">
              {(["all", "mock", "resume"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setEvalFilter(tab)}
                  className={cn(
                    "rounded-[8px] px-3 py-1 text-[11px] font-bold capitalize transition-all cursor-pointer",
                    evalFilter === tab
                      ? "bg-[#2563EB] text-white"
                      : "text-[#64748B] hover:text-[#11183F]",
                  )}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {evalsLoading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-xs text-[#64748B]">
              <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" aria-hidden />
              <span>Loading evaluation logs…</span>
            </div>
          ) : filteredEvals.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-xs font-semibold text-[#11183F]">No completed interviews yet</p>
              <p className="mt-1 text-xs text-[#64748B]">
                Start a 15-minute Mock or Resume interview to generate an evaluation rubric.
              </p>
            </div>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[420px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                    <th className="py-2 pr-3">Session Role</th>
                    <th className="py-2 pr-3">Engine</th>
                    <th className="py-2 pr-3">Date</th>
                    <th className="py-2 text-right">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2FF]">
                  {filteredEvals.map((row) => (
                    <tr key={row.id} className="hover:bg-[#FAFBFF]">
                      <td className="py-2.5 pr-3 font-semibold text-[#11183F] truncate max-w-[200px]">
                        {row.role}
                      </td>
                      <td className="py-2.5 pr-3">
                        <span className="rounded-full border border-[#DDD0FF] bg-[#F5F0FF] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#6D28D9]">
                          {row.kind}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 text-[#64748B]">{formatShortDate(row.date)}</td>
                      <td className="py-2.5 text-right">
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-[10px] font-bold",
                            row.score !== null && row.score >= 70
                              ? "bg-[#16A34A]/10 text-[#16A34A]"
                              : row.score !== null
                                ? "bg-[#F59E0B]/12 text-[#D97706]"
                                : "bg-[#EEF2FF] text-[#64748B]",
                          )}
                        >
                          {row.score !== null ? `${row.score}/100` : "Saved"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-[#EEF2FF] pt-3.5">
          <span className="text-xs text-[#64748B]">Transcripts &amp; rubric scores saved automatically</span>
          <Link href="/studio?tab=reports" className="text-xs font-bold text-[#2563EB] hover:underline">
            All Reports →
          </Link>
        </div>
      </div>

      {/* 5. Sphere AI Mentor Quick-Log (AI Surface Identity) */}
      <div className="flex h-full flex-col justify-between rounded-[16px] border border-[#DDD0FF] bg-[#F5F0FF] p-5 shadow-card transition-all duration-200 hover:border-[#8B5CF6] hover:shadow-card-hover lg:col-span-5">
        <div>
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#DDD0FF]">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[linear-gradient(105deg,#8B5CF6_0%,#D946EF_100%)] text-white shadow-xs">
                <Bot className="h-4 w-4" aria-hidden />
              </span>
              <div>
                <h3 className="text-sm font-extrabold text-[#11183F]">Sphere AI Mentor</h3>
                <p className="text-[10px] font-semibold text-[#6D28D9]">1-click AI readiness guidance</p>
              </div>
            </div>
            <button
              type="button"
              onClick={toggleAiMentor}
              className="rounded-[10px] border border-[#DDD0FF] bg-white px-3 py-1 text-[11px] font-semibold text-[#6D28D9] hover:border-[#8B5CF6] cursor-pointer"
            >
              Quick Chat
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {MENTOR_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={mentorLoading}
                onClick={() => void askRoseQuick(prompt)}
                className="rounded-[10px] border border-[#DDD0FF] bg-white px-3 py-1.5 text-left text-[11px] font-semibold text-[#1E293B] transition-colors hover:border-[#8B5CF6] hover:text-[#6D28D9] cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="mr-1 inline h-3 w-3 text-[#8B5CF6]" aria-hidden />
                {prompt}
              </button>
            ))}
          </div>

          <div className="mt-3 rounded-[12px] border border-[#DDD0FF] bg-white p-3.5 text-xs leading-relaxed text-[#64748B]">
            {mentorLoading ? (
              <span className="inline-flex items-center gap-2 text-[#6D28D9] font-semibold">
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> Sphere is reviewing your signals…
              </span>
            ) : mentorReply ? (
              <p className="whitespace-pre-line text-[#1E293B]">{mentorReply}</p>
            ) : (
              <p>
                Tap a prompt above for instant coaching grounded in your CareerScore™, ATS scans,
                and target role ({targetRole}).
              </p>
            )}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-[#DDD0FF] pt-3.5">
          <span className="inline-flex items-center gap-1 text-xs text-[#6D28D9] font-semibold">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" aria-hidden /> Context synced
          </span>
          <Link
            href="/mentor"
            className="inline-flex items-center gap-1.5 rounded-[10px] bg-[linear-gradient(105deg,#8B5CF6_0%,#D946EF_100%)] px-3.5 py-1.5 text-xs font-semibold text-white shadow-card hover:opacity-95"
          >
            Open AI Mentor <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </div>
      </div>
    </div>
  );
}

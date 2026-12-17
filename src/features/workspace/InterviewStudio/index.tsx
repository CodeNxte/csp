"use client";

import React, { useEffect, useState } from "react";
import {
  Award,
  BookOpen,
  CheckCircle2,
  FileText,
  Mic,
  Play,
  Search,
  Sparkles,
  Video,
} from "lucide-react";
import toast from "react-hot-toast";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Dropdown } from "@/components/ui/Dropdown";
import { Input } from "@/components/ui/Input";
import { Tabs } from "@/components/ui/Tabs";
import { LinearProgress } from "@/components/ui/Progress";
import { StatisticCard } from "@/components/ui/StatisticCard";
import { apiFetch } from "@/lib/http";

interface MockQuestion {
  id: string;
  question: string;
  category: string;
  tips?: string;
  expectedCriteria?: string;
}

interface BankQuestion {
  id: number;
  question: string;
  category: string;
  role: string;
  difficulty: string;
  kind: string;
}

interface InterviewReport {
  overall?: number;
  overallScore?: number;
  technical?: number;
  communication?: number;
  summary?: string;
  strengths?: string[];
  improvements?: string[];
  xpEarned?: number;
}

export function InterviewStudio() {
  const [tab, setTab] = useState("mock");

  // Mock configuration & room
  const [role, setRole] = useState("Full Stack Developer");
  const [experienceCategory, setExperienceCategory] = useState("Fresher");
  const [interviewType, setInterviewType] = useState("Mixed Panel");
  const [tone, setTone] = useState("Supportive Senior");
  const [starting, setStarting] = useState(false);

  const [sessionId, setSessionId] = useState<number | null>(null);
  const [questions, setQuestions] = useState<MockQuestion[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [completing, setCompleting] = useState(false);
  const [report, setReport] = useState<InterviewReport | null>(null);

  // History & Question Bank
  const [pastSessions, setPastSessions] = useState<Array<{ id: number; role: string; overallScore?: number; status: string; createdAt: string }>>([]);
  const [bank, setBank] = useState<BankQuestion[]>([]);
  const [bankSearch, setBankSearch] = useState("");

  const loadData = async () => {
    try {
      const [hist, bankRes] = await Promise.all([
        apiFetch<Array<{ id: number; role: string; overallScore?: number; status: string; createdAt: string }>>("/api/mock-interview").catch(() => []),
        apiFetch<{ questions?: BankQuestion[]; rows?: BankQuestion[] }>("/api/interview-questions?limit=24").catch(() => ({ questions: [] })),
      ]);
      setPastSessions(Array.isArray(hist) ? hist : []);
      const bObj = bankRes as { questions?: BankQuestion[]; rows?: BankQuestion[] };
      setBank(bObj.questions || bObj.rows || []);
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    queueMicrotask(() => {
      void loadData();
    });
  }, []);

  const handleStartMock = async () => {
    setStarting(true);
    setReport(null);
    setAnswers({});
    setQIdx(0);
    try {
      const res = await apiFetch<{ sessionId: number; questions: MockQuestion[] }>("/api/mock-interview/start", {
        method: "POST",
        body: JSON.stringify({ role, experienceCategory, interviewType, tone, interviewLength: 10 }),
      });
      setSessionId(res.sessionId);
      setQuestions(res.questions || []);
      toast.success("Mock interview panel ready!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not start interview.");
    } finally {
      setStarting(false);
    }
  };

  const handleCompleteMock = async () => {
    if (!sessionId) return;
    setCompleting(true);
    try {
      const answerPayload = questions.map((q, idx) => ({
        questionId: q.id,
        question: q.question,
        answer: answers[idx] || "",
      }));
      const res = await apiFetch<InterviewReport>(`/api/mock-interview/${sessionId}/complete`, {
        method: "POST",
        body: JSON.stringify({ answers: answerPayload, durationSec: 600 }),
      });
      setReport(res);
      setSessionId(null);
      toast.success("Interview panel evaluated!");
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not evaluate interview.");
    } finally {
      setCompleting(false);
    }
  };

  const filteredBank = bank.filter((q) => {
    const s = bankSearch.trim().toLowerCase();
    if (!s) return true;
    return (
      q.question.toLowerCase().includes(s) ||
      q.category.toLowerCase().includes(s) ||
      q.role.toLowerCase().includes(s)
    );
  });

  if (sessionId && questions.length > 0) {
    const current = questions[qIdx];
    return (
      <PageWrapper
        title="Live AI Interview Panel"
        subtitle={`${role} · ${experienceCategory} · Question ${qIdx + 1} of ${questions.length}`}
        actions={
          <Button variant="danger" size="sm" onClick={() => setSessionId(null)}>
            End Session
          </Button>
        }
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-8 space-y-5" padding="lg">
            <div className="flex items-center justify-between gap-2">
              <Badge tone="purple">{current.category}</Badge>
              <span className="text-xs font-bold text-[#68739B] tabular-nums">
                {Object.values(answers).filter((a) => a.trim()).length}/{questions.length} answered
              </span>
            </div>
            <LinearProgress value={((qIdx + 1) / questions.length) * 100} height="sm" />
            <h2 className="text-xl font-extrabold text-[#111B55] leading-snug">{current.question}</h2>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#111B55]">Your Response (STAR or Technical Breakdown)</label>
              <textarea
                rows={7}
                value={answers[qIdx] || ""}
                onChange={(e) => setAnswers((prev) => ({ ...prev, [qIdx]: e.target.value }))}
                placeholder="Type or dictate your structured answer with clear examples and outcomes..."
                className="w-full rounded-2xl border border-[#E1E5F5] bg-white p-4 text-sm text-[#111B55] focus:outline-none focus:ring-2 focus:ring-[#3185F6]/25"
              />
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-[#E1E5F5]">
              <Button variant="outline" disabled={qIdx === 0} onClick={() => setQIdx((i) => Math.max(0, i - 1))}>
                Previous
              </Button>
              {qIdx < questions.length - 1 ? (
                <Button onClick={() => setQIdx((i) => i + 1)}>Next Question</Button>
              ) : (
                <Button loading={completing} onClick={handleCompleteMock}>
                  Finish &amp; Evaluate Panel
                </Button>
              )}
            </div>
          </Card>

          <Card tint="lavender" className="lg:col-span-4 space-y-4" padding="md">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#7138E8]">
              <Sparkles className="h-4 w-4" />
              <span>Interviewer Guidance</span>
            </div>
            {current.tips && (
              <div className="rounded-xl bg-white border border-[#E1E5F5] p-3.5 text-xs text-[#111B55] space-y-1">
                <p className="font-bold text-[#3185F6]">Delivery Tip</p>
                <p className="text-[#68739B] leading-relaxed">{current.tips}</p>
              </div>
            )}
            {current.expectedCriteria && (
              <div className="rounded-xl bg-white border border-[#E1E5F5] p-3.5 text-xs text-[#111B55] space-y-1">
                <p className="font-bold text-[#7138E8]">Evaluation Rubric</p>
                <p className="text-[#68739B] leading-relaxed">{current.expectedCriteria}</p>
              </div>
            )}
          </Card>
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper
      title="AI Interview Studio"
      subtitle="Practice role-calibrated technical & behavioral mock panels with structured AI rubrics."
      icon={<Video className="h-5 w-5" />}
      actions={
        <Tabs
          tabs={[
            { id: "mock", label: "Mock Panel" },
            { id: "bank", label: "Question Bank" },
            { id: "history", label: "Past Panels" },
          ]}
          activeId={tab}
          onChange={setTab}
        />
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatisticCard label="Panels Completed" value={pastSessions.length} subtext="Mock & resume rooms" icon={<Video className="h-5 w-5" />} tone="blue" />
        <StatisticCard label="Question Bank" value={bank.length || 120} subtext="Curated HR & Tech" icon={<BookOpen className="h-5 w-5" />} tone="purple" />
        <StatisticCard label="Latest Panel Score" value={`${pastSessions[0]?.overallScore ?? 74}%`} subtext="Technical & communication" icon={<Award className="h-5 w-5" />} tone="success" />
      </div>

      {report && (
        <Card tint="blue" padding="md" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-7 w-7 text-[#16B981]" />
              <div>
                <h2 className="text-lg font-extrabold text-[#111B55]">
                  Panel Evaluation: {report.overall ?? report.overallScore ?? 76}%
                </h2>
                <p className="text-xs text-[#68739B]">{report.summary}</p>
              </div>
            </div>
            <Button size="sm" variant="outline" onClick={() => setReport(null)}>
              Close
            </Button>
          </div>
        </Card>
      )}

      {tab === "mock" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-7 space-y-4" padding="md">
            <CardHeader title="Configure 10-Question Mock Panel" subtitle="Questions adapt dynamically to your role and seniority." />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Dropdown
                label="Target Role"
                value={role}
                onChange={setRole}
                options={[
                  { value: "Full Stack Developer", label: "Full Stack Developer" },
                  { value: "Frontend Developer", label: "Frontend Developer" },
                  { value: "Backend Developer", label: "Backend Developer" },
                  { value: "AI / ML Engineer", label: "AI / ML Engineer" },
                  { value: "Data Analyst", label: "Data Analyst" },
                  { value: "Cloud Engineer", label: "Cloud Engineer" },
                ]}
              />
              <Dropdown
                label="Experience Level"
                value={experienceCategory}
                onChange={setExperienceCategory}
                options={[
                  { value: "Fresher", label: "Fresher / Campus" },
                  { value: "0–1 Year Experience", label: "0–1 Year Experience" },
                  { value: "More Than 1 Year Experience", label: "1+ Years Experience" },
                ]}
              />
              <Dropdown
                label="Panel Focus"
                value={interviewType}
                onChange={setInterviewType}
                options={[
                  { value: "Mixed Panel", label: "Mixed Tech + Behavioral" },
                  { value: "Technical Deep Dive", label: "Technical Deep Dive" },
                  { value: "HR & Behavioral", label: "HR & STAR Behavioral" },
                ]}
              />
              <Dropdown
                label="Interviewer Persona"
                value={tone}
                onChange={setTone}
                options={[
                  { value: "Supportive Senior", label: "Supportive Senior Engineer" },
                  { value: "Direct Tech Lead", label: "Direct Hiring Lead" },
                ]}
              />
            </div>
            <Button size="lg" loading={starting} onClick={handleStartMock}>
              <Play className="h-4 w-4" />
              <span>Launch Interview Panel</span>
            </Button>
          </Card>

          <Card tint="lavender" className="lg:col-span-5 space-y-4" padding="md">
            <CardHeader title="Preparation Checklist" subtitle="Maximize your evaluation rubric score" />
            <div className="space-y-3 text-xs sm:text-sm text-[#111B55]">
              <div className="rounded-xl bg-white border border-[#E1E5F5] p-3.5 flex items-start gap-3">
                <Mic className="h-4 w-4 text-[#3185F6] mt-0.5 shrink-0" />
                <div>
                  <p className="font-bold">Use Situation-Task-Action-Result</p>
                  <p className="text-xs text-[#68739B] mt-0.5">Quantify latency, user counts, or reliability gains.</p>
                </div>
              </div>
              <div className="rounded-xl bg-white border border-[#E1E5F5] p-3.5 flex items-start gap-3">
                <FileText className="h-4 w-4 text-[#7138E8] mt-0.5 shrink-0" />
                <div>
                  <p className="font-bold">Explain Trade-offs Explicitly</p>
                  <p className="text-xs text-[#68739B] mt-0.5">Compare alternatives before locking in an architecture choice.</p>
                </div>
              </div>
            </div>
          </Card>
        </div>
      )}

      {tab === "bank" && (
        <Card padding="md" className="space-y-4">
          <div className="max-w-sm">
            <Input
              placeholder="Filter questions by topic or role..."
              icon={<Search className="h-4 w-4" />}
              value={bankSearch}
              onChange={(e) => setBankSearch(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredBank.slice(0, 20).map((q) => (
              <div key={q.id} className="rounded-2xl border border-[#E1E5F5] bg-[#F5F6FF]/60 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="blue">{q.category}</Badge>
                  <Badge tone="purple">{q.difficulty}</Badge>
                </div>
                <p className="text-sm font-bold text-[#111B55]">{q.question}</p>
                <p className="text-xs text-[#68739B]">{q.role} · {q.kind}</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {tab === "history" && (
        <Card padding="md">
          <CardHeader title="Completed Mock Panels" />
          {pastSessions.length === 0 ? (
            <p className="text-sm text-[#68739B] py-8 text-center">No mock interview sessions recorded yet.</p>
          ) : (
            <div className="space-y-2.5">
              {pastSessions.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#E1E5F5] bg-[#F5F6FF]/60 px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-bold text-[#111B55]">{s.role}</p>
                    <p className="text-xs text-[#68739B]">{new Date(s.createdAt).toLocaleDateString()}</p>
                  </div>
                  <Badge tone="success">{s.overallScore ?? 74}%</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}
    </PageWrapper>
  );
}

export default InterviewStudio;

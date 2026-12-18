"use client";

import React, { useEffect, useState } from "react";
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Layers,
  Lock,
  Play,
  Sparkles,
  Target,
  Trophy,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Dropdown } from "@/components/ui/Dropdown";
import { LinearProgress } from "@/components/ui/Progress";
import { StatisticCard } from "@/components/ui/StatisticCard";
import { Modal } from "@/components/ui/Modal";
import { Tabs } from "@/components/ui/Tabs";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { skillService } from "@/services/api";
import { apiFetch } from "@/lib/http";
import {
  GapAnalysisAndTrends,
  type RoleDetailGap,
  type SkillSessionRow,
} from "@/features/workspace/SkillEngine/GapAnalysisAndTrends";

interface StageSkill {
  name: string;
  passed: boolean;
  bestScore: number | null;
  inProfile?: boolean;
  stageTitle?: string;
}

interface SkillStage {
  id: number;
  stage: number;
  title: string;
  description: string;
  skills: StageSkill[];
  unlocked: boolean;
  completedCount: number;
  totalSkills: number;
  progressPct: number;
}

interface SkillTracksData {
  targetRole: string;
  availableRoles?: string[];
  stages?: SkillStage[];
  recentSessions?: SkillSessionRow[];
}

interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  topic?: string;
  difficulty?: string;
}

interface ActiveTest {
  sessionId: number;
  skill: string;
  isFinalExam: boolean;
  questions: QuizQuestion[];
}

interface ReviewItem {
  id: number;
  question: string;
  chosen: string;
  correctAnswer: string;
  isCorrect: boolean;
  explanation?: string;
}

interface TestResult {
  score: number;
  correct: number;
  wrong?: number;
  unanswered?: number;
  total?: number;
  passed: boolean;
  xpEarned: number;
  review?: ReviewItem[];
}

const DEFAULT_ROLES = [
  "Full Stack Developer",
  "Frontend Developer",
  "Backend Developer",
  "AI / ML Engineer",
  "Data Scientist",
  "DevOps Engineer",
  "Cloud Architect",
  "Cybersecurity Analyst",
];

export function SkillEngine() {
  const [data, setData] = useState<SkillTracksData | null>(null);
  const [roleDetail, setRoleDetail] = useState<RoleDetailGap | null>(null);
  const [loading, setLoading] = useState(true);
  const [switchingRole, setSwitchingRole] = useState(false);
  const [tab, setTab] = useState("roadmap");
  const [difficulty, setDifficulty] = useState<"Easy" | "Medium" | "Hard">("Medium");

  const [activeTest, setActiveTest] = useState<ActiveTest | null>(null);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [qIdx, setQIdx] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [starting, setStarting] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<TestResult | null>(null);

  const loadTracks = async (role?: string) => {
    try {
      const res = (await skillService.getTracks(role)) as unknown as SkillTracksData;
      setData(res);
      const effectiveRole = role || res.targetRole;
      if (effectiveRole) {
        apiFetch<RoleDetailGap>(`/api/data/roles/${encodeURIComponent(effectiveRole)}`)
          .then((rd) => setRoleDetail(rd))
          .catch(() => setRoleDetail(null));
      }
    } catch {
      toast.error("Could not load Skill Engine roadmap.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    queueMicrotask(() => {
      void loadTracks();
    });
  }, []);

  useEffect(() => {
    if (!activeTest || result) return;
    const t = setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(t);
  }, [activeTest, result]);

  const handleRoleChange = async (role: string) => {
    setSwitchingRole(true);
    try {
      await skillService.setTargetRole(role);
      await loadTracks(role);
      toast.success(`Target role switched to ${role}`);
    } catch {
      toast.error("Failed to switch target role.");
    } finally {
      setSwitchingRole(false);
    }
  };

  const handleStartTest = async (skill: string, isFinalExam = false) => {
    setStarting(isFinalExam ? "FINAL" : skill);
    setResult(null);
    setAnswers({});
    setQIdx(0);
    setElapsedSec(0);
    try {
      const res = (await skillService.startTest({
        skill,
        difficulty,
        isFinalExam,
        count: isFinalExam ? 20 : 10,
      })) as unknown as ActiveTest;
      setActiveTest(res);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not start skill assessment.");
    } finally {
      setStarting(null);
    }
  };

  const handleSubmitTest = async () => {
    if (!activeTest) return;
    setSubmitting(true);
    try {
      const payloadAnswers: Record<string, string> = {};
      for (const [k, v] of Object.entries(answers)) payloadAnswers[k] = v;
      const res = (await skillService.submitTest({
        sessionId: activeTest.sessionId,
        answers: payloadAnswers,
        timeSpent: Math.max(10, elapsedSec),
      })) as unknown as TestResult;
      setResult(res);
      toast.success(`Assessment graded: ${res.score}% (+${res.xpEarned} XP)`);
      await loadTracks(data?.targetRole);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not submit assessment.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !data) {
    return (
      <PageWrapper title="Skill Engine & Roadmaps" subtitle="Loading your role-aligned skill stages...">
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <LoadingSkeleton className="h-28" />
            <LoadingSkeleton className="h-28" />
            <LoadingSkeleton className="h-28" />
            <LoadingSkeleton className="h-28" />
          </div>
          <LoadingSkeleton className="h-72" />
        </div>
      </PageWrapper>
    );
  }

  const stages = Array.isArray(data.stages) ? data.stages : [];
  const recentSessions = Array.isArray(data.recentSessions) ? data.recentSessions : [];
  const allSkills: StageSkill[] = stages.flatMap((st) =>
    (st.skills || []).map((s) => ({ ...s, stageTitle: st.title })),
  );
  const completedItems = allSkills.filter((s) => s.passed).length;
  const passedSkillNames = new Set(
    allSkills.filter((s) => s.passed).map((s) => s.name.toLowerCase()),
  );
  const totalItems = allSkills.length;
  const completionPct =
    totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;
  const scoredSkills = allSkills.map((s) => Number(s.bestScore || 0)).filter((n) => n > 0);
  const avgScore = scoredSkills.length
    ? Math.round(scoredSkills.reduce((a, b) => a + b, 0) / scoredSkills.length)
    : 0;
  const isFinalExamUnlocked = totalItems > 0 && completedItems >= Math.ceil(totalItems * 0.5);
  const isFinalExamCompleted = recentSessions.some(
    (s) => s.skill.toLowerCase().includes("final") && s.status === "completed" && (s.score ?? 0) >= 60,
  );
  const activeStage = stages.find((st) => st.completedCount < st.totalSkills) || stages[stages.length - 1];
  const roleList = Array.from(
    new Set([...(data.availableRoles || DEFAULT_ROLES), data.targetRole].filter(Boolean)),
  );
  const roleOptions = roleList.map((r) => ({ value: r, label: r }));
  const currentQ = activeTest?.questions?.[qIdx];
  const mins = String(Math.floor(elapsedSec / 60)).padStart(2, "0");
  const secs = String(elapsedSec % 60).padStart(2, "0");

  return (
    <PageWrapper
      title="Skill Engine & Roadmaps"
      subtitle="Master role-essential competencies through structured drills, gap analysis, and unlockable stage exams."
      icon={<Layers className="h-5 w-5" />}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Tabs
            tabs={[
              { id: "roadmap", label: "Stages Roadmap" },
              { id: "gaps", label: "Gap Matrix & History" },
            ]}
            activeId={tab}
            onChange={setTab}
          />
          <div className="w-56">
            <Dropdown
              options={roleOptions}
              value={data.targetRole}
              onChange={handleRoleChange}
              placeholder={switchingRole ? "Updating role..." : "Select Target Role"}
            />
          </div>
        </div>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatisticCard label="Target Role" value={data.targetRole} subtext={activeStage ? `Stage ${activeStage.stage} · ${activeStage.title}` : "3-Stage Track"} icon={<Target className="h-5 w-5" />} tone="blue" />
        <StatisticCard label="Skills Cleared" value={`${completedItems}/${totalItems}`} subtext={`${completionPct}% track completion`} icon={<CheckCircle2 className="h-5 w-5" />} tone="success" />
        <StatisticCard label="Average Accuracy" value={`${avgScore}%`} subtext="Across assessed skills" icon={<Award className="h-5 w-5" />} tone="purple" />
        <StatisticCard label="Final Stage Exam" value={isFinalExamUnlocked ? "Unlocked" : "Locked"} subtext={isFinalExamUnlocked ? "Ready to attempt" : "Clear 50% of skills first"} icon={isFinalExamUnlocked ? <Trophy className="h-5 w-5" /> : <Lock className="h-5 w-5" />} tone="pink" />
      </div>

      {tab === "roadmap" ? (
        <>
          <Card tint="lavender" padding="md">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1.5 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="purple">Stage {activeStage?.stage || 1} of {stages.length || 3}</Badge>
                  <span className="text-xs font-bold text-[#7138E8]">{completionPct}% Complete</span>
                  <div className="inline-flex items-center gap-1 rounded-full bg-white/80 border border-[#E1E5F5] px-2 py-0.5 text-[11px] font-semibold text-[#111B55]">
                    <span>Difficulty:</span>
                    {(["Easy", "Medium", "Hard"] as const).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setDifficulty(lvl)}
                        className={`rounded-full px-2 py-0.5 cursor-pointer transition-colors ${
                          difficulty === lvl ? "bg-[#3185F6] text-white" : "text-[#68739B] hover:text-[#111B55]"
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>
                <h2 className="text-lg sm:text-xl font-extrabold text-[#111B55]">
                  {data.targetRole} Competency Roadmap
                </h2>
                <p className="text-xs sm:text-sm text-[#68739B]">
                  Pass each skill assessment with 60%+ accuracy to unlock the Final Role Readiness Exam.
                </p>
                <div className="pt-2 max-w-xl">
                  <LinearProgress value={completionPct} />
                </div>
              </div>

              <Button
                variant={isFinalExamUnlocked ? "primary" : "outline"}
                disabled={!isFinalExamUnlocked}
                loading={starting === "FINAL"}
                onClick={() => handleStartTest(data.targetRole, true)}
              >
                {isFinalExamUnlocked ? <Trophy className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                <span>{isFinalExamCompleted ? "Retake Final Exam" : "Take Stage Final Exam"}</span>
              </Button>
            </div>
          </Card>

          <div className="space-y-8">
            {stages.map((stage) => (
              <div key={stage.id} className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge tone="blue">Stage {stage.stage}</Badge>
                      <h3 className="text-base sm:text-lg font-extrabold text-[#111B55]">{stage.title}</h3>
                    </div>
                    <p className="text-xs text-[#68739B] mt-1">{stage.description}</p>
                  </div>
                  <span className="text-xs font-bold text-[#3185F6] tabular-nums">
                    {stage.completedCount}/{stage.totalSkills} Cleared ({stage.progressPct}%)
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {stage.skills.map((item) => {
                    const score = Number(item.bestScore ?? 0);
                    const attempts = recentSessions.filter(
                      (s) => s.skill.toLowerCase() === item.name.toLowerCase(),
                    ).length;
                    return (
                      <Card key={`${stage.id}-${item.name}`} interactive className="flex flex-col justify-between" padding="md">
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
                                  item.passed ? "bg-[#16B981]/12 text-[#16B981]" : "bg-[#EAF3FF] text-[#3185F6]"
                                }`}
                              >
                                {item.passed ? <CheckCircle2 className="h-5 w-5" /> : <BookOpen className="h-5 w-5" />}
                              </div>
                              <div className="min-w-0">
                                <h4 className="text-sm font-extrabold text-[#111B55] truncate">{item.name}</h4>
                                <p className="text-[11px] text-[#68739B]">
                                  {stage.stage === 1 ? "Core Requirement" : stage.stage === 2 ? "Applied Stack" : "Mastery Topic"}
                                </p>
                              </div>
                            </div>
                            <Badge tone={item.passed ? "success" : "blue"}>
                              {item.passed ? "Cleared" : "Pending"}
                            </Badge>
                          </div>

                          <div className="space-y-1.5 pt-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-[#68739B] font-medium">Best Score</span>
                              <span className="font-extrabold text-[#111B55] tabular-nums">{score}%</span>
                            </div>
                            <LinearProgress value={score} color={item.passed ? "success" : "gradient"} />
                          </div>
                        </div>

                        <div className="mt-4 flex items-center justify-between gap-2 pt-3 border-t border-[#E1E5F5]">
                          <span className="text-[11px] text-[#68739B] tabular-nums">
                            {attempts} attempt{attempts === 1 ? "" : "s"}
                          </span>
                          <Button
                            size="sm"
                            variant={item.passed ? "soft" : "primary"}
                            loading={starting === item.name}
                            onClick={() => handleStartTest(item.name, false)}
                          >
                            <Play className="h-3.5 w-3.5" />
                            <span>{item.passed ? "Retake" : "Start Check"}</span>
                          </Button>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <GapAnalysisAndTrends
          roleDetail={roleDetail}
          passedSkillNames={passedSkillNames}
          recentSessions={recentSessions}
          startingSkill={starting}
          onStartTest={(sk) => handleStartTest(sk, false)}
        />
      )}

      {/* Assessment Modal with Palette, Timer, and Question-by-Question Review */}
      <Modal
        open={Boolean(activeTest)}
        onClose={() => {
          setActiveTest(null);
          setResult(null);
        }}
        title={activeTest ? `${activeTest.skill} ${activeTest.isFinalExam ? "Final Exam" : "Skill Check"}` : ""}
        subtitle={
          result
            ? "Assessment completed and recorded to your CareerScore."
            : activeTest
              ? `Question ${qIdx + 1} of ${activeTest.questions.length} · ${difficulty} · Elapsed ${mins}:${secs}`
              : ""
        }
        maxWidth="max-w-3xl"
      >
        {result ? (
          <div className="space-y-5 py-1">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl bg-[#F5F6FF] border border-[#E1E5F5] p-5">
              <div className="flex items-center gap-4">
                <div className="h-14 w-14 rounded-2xl bg-brand-gradient text-white flex items-center justify-center shrink-0">
                  <Sparkles className="h-7 w-7" />
                </div>
                <div>
                  <p className="text-3xl font-extrabold text-[#111B55] tabular-nums">{result.score}%</p>
                  <p className="text-xs text-[#68739B]">
                    {result.correct} of {result.review?.length || result.total || activeTest?.questions.length} correct · +{result.xpEarned} XP
                  </p>
                </div>
              </div>
              <Badge tone={result.passed ? "success" : "warning"}>
                {result.passed ? "Milestone Cleared (60%+)" : "Needs 60% to Clear — Try Again"}
              </Badge>
            </div>

            {result.review && result.review.length > 0 && (
              <div className="space-y-2.5 max-h-[45vh] overflow-y-auto pr-1">
                {result.review.map((r, i) => (
                  <div key={r.id || i} className="rounded-2xl border border-[#E1E5F5] bg-white p-3.5 text-xs space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-bold text-[#111B55]">{i + 1}. {r.question}</p>
                      {r.isCorrect ? (
                        <CheckCircle2 className="h-4 w-4 text-[#16B981] shrink-0" />
                      ) : (
                        <XCircle className="h-4 w-4 text-[#EF476F] shrink-0" />
                      )}
                    </div>
                    <p className="text-[#68739B]">
                      Your answer: <span className="font-semibold text-[#111B55]">{r.chosen || "Skipped"}</span> · Correct:{" "}
                      <span className="font-semibold text-[#16B981]">{r.correctAnswer}</span>
                    </p>
                    {r.explanation && (
                      <p className="rounded-xl bg-[#F5F6FF] px-3 py-2 text-[#68739B]">{r.explanation}</p>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end pt-2">
              <Button onClick={() => { setActiveTest(null); setResult(null); }}>Back to Roadmap</Button>
            </div>
          </div>
        ) : currentQ ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                {activeTest?.questions.map((q, idx) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setQIdx(idx)}
                    className={`h-7 w-7 rounded-lg text-[11px] font-bold transition-all cursor-pointer tabular-nums ${
                      idx === qIdx
                        ? "bg-brand-gradient text-white"
                        : answers[q.id]
                          ? "bg-[#16B981]/15 text-[#0F8C61] border border-[#16B981]/30"
                          : "bg-[#F5F6FF] text-[#68739B] border border-[#E1E5F5]"
                    }`}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF3FF] px-2.5 py-1 text-xs font-bold text-[#3185F6] tabular-nums">
                <Clock className="h-3.5 w-3.5" /> {mins}:{secs}
              </span>
            </div>

            <LinearProgress value={((qIdx + 1) / (activeTest?.questions.length || 1)) * 100} height="sm" />
            <div className="space-y-1">
              {currentQ.topic && <Badge tone="purple">{currentQ.topic}</Badge>}
              <p className="text-base font-bold text-[#111B55] pt-1">{currentQ.question}</p>
            </div>
            <div className="space-y-2.5">
              {currentQ.options.map((opt, idx) => {
                const chosen = answers[currentQ.id] === opt;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setAnswers((prev) => ({ ...prev, [currentQ.id]: opt }))}
                    className={`w-full text-left rounded-xl border px-4 py-3 text-sm transition-all cursor-pointer ${
                      chosen
                        ? "border-[#3185F6] bg-[#EAF3FF] font-semibold text-[#111B55]"
                        : "border-[#E1E5F5] bg-white hover:bg-[#F5F6FF] text-[#111B55]"
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-[#E1E5F5]">
              <Button
                variant="outline"
                size="sm"
                disabled={qIdx === 0}
                onClick={() => setQIdx((i) => Math.max(0, i - 1))}
              >
                Previous
              </Button>
              <div className="flex items-center gap-2">
                {qIdx < (activeTest?.questions.length || 1) - 1 ? (
                  <Button size="sm" onClick={() => setQIdx((i) => i + 1)}>
                    Next Question
                  </Button>
                ) : (
                  <Button size="sm" loading={submitting} onClick={handleSubmitTest}>
                    Submit Assessment
                  </Button>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </PageWrapper>
  );
}

export default SkillEngine;

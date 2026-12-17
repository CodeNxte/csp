"use client";

import React, { useEffect, useState } from "react";
import {
  Award,
  BookOpen,
  CheckCircle2,
  Layers,
  Lock,
  Play,
  Sparkles,
  Target,
  Trophy,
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
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { skillService } from "@/services/api";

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

interface RecentSession {
  id: number;
  skill: string;
  score: number | null;
  status: string;
}

interface SkillTracksData {
  targetRole: string;
  availableRoles?: string[];
  stages?: SkillStage[];
  recentSessions?: RecentSession[];
}

interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  topic?: string;
}

interface ActiveTest {
  sessionId: number;
  skill: string;
  isFinalExam: boolean;
  questions: QuizQuestion[];
}

interface TestResult {
  score: number;
  correct: number;
  total: number;
  passed: boolean;
  xpEarned: number;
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
  const [loading, setLoading] = useState(true);
  const [switchingRole, setSwitchingRole] = useState(false);

  const [activeTest, setActiveTest] = useState<ActiveTest | null>(null);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [qIdx, setQIdx] = useState(0);
  const [starting, setStarting] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<TestResult | null>(null);

  const loadTracks = async (role?: string) => {
    try {
      const res = (await skillService.getTracks(role)) as unknown as SkillTracksData;
      setData(res);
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
    try {
      const res = (await skillService.startTest({
        skill,
        isFinalExam,
        count: isFinalExam ? 15 : 10,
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

  return (
    <PageWrapper
      title="Skill Engine & Roadmaps"
      subtitle="Master role-essential competencies through structured 30-mark drills and unlockable stage exams."
      icon={<Layers className="h-5 w-5" />}
      actions={
        <div className="w-64">
          <Dropdown
            options={roleOptions}
            value={data.targetRole}
            onChange={handleRoleChange}
            placeholder={switchingRole ? "Updating role..." : "Select Target Role"}
          />
        </div>
      }
    >
      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatisticCard label="Target Role" value={data.targetRole} subtext={activeStage ? `Stage ${activeStage.stage} · ${activeStage.title}` : "3-Stage Track"} icon={<Target className="h-5 w-5" />} tone="blue" />
        <StatisticCard label="Skills Cleared" value={`${completedItems}/${totalItems}`} subtext={`${completionPct}% track completion`} icon={<CheckCircle2 className="h-5 w-5" />} tone="success" />
        <StatisticCard label="Average Accuracy" value={`${avgScore}%`} subtext="Across assessed skills" icon={<Award className="h-5 w-5" />} tone="purple" />
        <StatisticCard label="Final Stage Exam" value={isFinalExamUnlocked ? "Unlocked" : "Locked"} subtext={isFinalExamUnlocked ? "Ready to attempt" : "Clear 50% of skills first"} icon={isFinalExamUnlocked ? <Trophy className="h-5 w-5" /> : <Lock className="h-5 w-5" />} tone="pink" />
      </div>

      {/* Stage Roadmap Spotlight */}
      <Card tint="lavender" padding="md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5 flex-1">
            <div className="flex items-center gap-2">
              <Badge tone="purple">Stage {activeStage?.stage || 1} of {stages.length || 3}</Badge>
              <span className="text-xs font-bold text-[#7138E8]">{completionPct}% Complete</span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#111B55]">
              {data.targetRole} Competency Roadmap
            </h2>
            <p className="text-xs sm:text-sm text-[#68739B]">
              Pass each skill assessment with 60%+ accuracy to unlock the 50-Mark Final Readiness Exam.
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

      {/* Stage Sections & Skill Modules Grid */}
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
                          <span className="font-extrabold text-[#111B55] tabular-nums">
                            {score}%
                          </span>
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

      {/* Assessment Modal */}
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
              ? `Question ${qIdx + 1} of ${activeTest.questions.length}`
              : ""
        }
        maxWidth="max-w-2xl"
      >
        {result ? (
          <div className="space-y-5 text-center py-2">
            <div className="mx-auto h-16 w-16 rounded-2xl bg-[#EAF3FF] text-[#3185F6] flex items-center justify-center">
              <Sparkles className="h-8 w-8" />
            </div>
            <div>
              <p className="text-4xl font-extrabold text-[#111B55] tabular-nums">{result.score}%</p>
              <p className="text-sm text-[#68739B] mt-1">
                {result.correct} of {result.total} correct · +{result.xpEarned} XP earned
              </p>
            </div>
            <Badge tone={result.passed ? "success" : "warning"}>
              {result.passed ? "Milestone Cleared (60%+)" : "Needs 60% to Clear — Try Again"}
            </Badge>
            <div className="flex justify-center pt-2">
              <Button onClick={() => setActiveTest(null)}>Back to Roadmap</Button>
            </div>
          </div>
        ) : currentQ ? (
          <div className="space-y-5">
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

"use client";

import React, { useState } from "react";
import {
  Flame,
  Calendar,
  CheckCircle2,
  Lock,
  Sparkles,
  Award,
  ArrowRight,
} from "lucide-react";
import toast from "react-hot-toast";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Button } from "@/components/ui/Button";
import { TrophyScrollArtwork } from "@/components/ui/ReferenceIllustrations";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { cn } from "@/lib/cn";

interface ChallengeDay {
  day: number;
  topic: string;
  pillar: "Skill" | "Aptitude" | "Resume" | "Communication";
  question: string;
  options: string[];
  correctIdx: number;
  explanation: string;
}

const CHALLENGE_POOL: ChallengeDay[] = Array.from({ length: 30 }, (_, idx) => {
  const templates = [
    {
      topic: "React Rendering & Keys",
      pillar: "Skill" as const,
      question: "Why should stable unique IDs be used instead of array indices as React keys in sortable lists?",
      options: [
        "Array indices prevent CSS transitions from compiling",
        "Unstable index keys cause state/DOM mismatch when items reorder or delete",
        "React throws a hard syntax error on numeric keys",
        "Unique IDs reduce bundle size by 40%",
      ],
      correctIdx: 1,
      explanation: "React reconciles list elements by key; index keys tie component state to position instead of data identity.",
    },
    {
      topic: "Quantitative Ratio Sprint",
      pillar: "Aptitude" as const,
      question: "An API serves 1,200 requests/min. After caching, throughput increases by 35%. What is the new rate?",
      options: ["1,520 req/min", "1,620 req/min", "1,680 req/min", "1,740 req/min"],
      correctIdx: 1,
      explanation: "1,200 × 1.35 = 1,620 requests per minute.",
    },
    {
      topic: "ATS Bullet Impact Framing",
      pillar: "Resume" as const,
      question: "Which resume bullet scores highest with both ATS parsers and hiring managers?",
      options: [
        "Worked on backend APIs and fixed bugs for the team",
        "Responsible for database queries and frontend components",
        "Cut PostgreSQL p95 query latency by 48% via composite indexing, serving 45k daily users",
        "Helped optimize code performance using modern frameworks",
      ],
      correctIdx: 2,
      explanation: "Action verb + specific technology + quantified measurable outcome maximizes ATS & recruiter signal.",
    },
    {
      topic: "STAR Conciseness",
      pillar: "Communication" as const,
      question: "In a 90-second behavioral answer, which STAR phase should receive the largest share of speaking time?",
      options: ["Situation (60%)", "Task (50%)", "Action (50–55%)", "Result (5%)"],
      correctIdx: 2,
      explanation: "Interviewers evaluate your personal engineering decisions and execution—spend half your time on Action.",
    },
  ];
  const tpl = templates[idx % templates.length];
  return {
    day: idx + 1,
    ...tpl,
  };
});

export function DailyChallengeContainer() {
  const { user, completedChallenges, completeDailyChallenge } = useWorkspaceStore();
  const unlockedMaxDay = Math.min(30, Math.max(4, completedChallenges.length + 1));
  const [selectedDay, setSelectedDay] = useState<number>(unlockedMaxDay);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const activeChallenge = CHALLENGE_POOL[selectedDay - 1] ?? CHALLENGE_POOL[0];
  const isCompleted = completedChallenges.includes(selectedDay);

  const handleSubmit = () => {
    if (selectedOption === null) {
      toast.error("Choose an answer before submitting.");
      return;
    }
    setSubmitted(true);
    if (selectedOption === activeChallenge.correctIdx) {
      completeDailyChallenge(selectedDay);
      toast.success(`Day ${selectedDay} cleared! +75 XP & streak boosted.`);
    } else {
      toast("Review the explanation and retry to claim your +75 XP!", { icon: "💡" });
    }
  };

  return (
    <PageWrapper
      breadcrumbs={[
        { label: "AI Learning", href: "/mentor" },
        { label: "Career Insights & Daily Challenge" },
      ]}
      icon={
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F59E0B] via-[#EC4899] to-[#8B5CF6] text-white shadow-md">
          <Flame className="h-5 w-5" />
        </div>
      }
      title="30-Day Daily Challenge"
      subtitle="Build unstoppable career consistency—complete one calibrated challenge per day to unlock sequential milestones."
      headerArtwork={<TrophyScrollArtwork className="h-[108px] w-[160px]" />}
    >
      {/* Top KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-[20px] bg-gradient-to-br from-[#3B82F6] via-[#6366F1] to-[#C026D3] p-5 text-white shadow-[0_12px_28px_rgba(99,102,241,0.22)]">
          <p className="text-xs font-semibold text-white/85">Active Streak</p>
          <p className="cs-tabular mt-1.5 text-3xl font-extrabold">{user.streakDays} Days</p>
          <p className="mt-1 text-xs text-white/80">+75 XP per daily clear</p>
        </div>
        <div className="cs-frosted-card p-5">
          <p className="text-xs font-semibold text-[#6B7599]">Cycle Completion</p>
          <p className="cs-tabular mt-1.5 text-2xl font-extrabold text-[#11183F]">
            {completedChallenges.length} / 30 Days
          </p>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#E8EDFF]">
            <div
              className="cs-progress-bar h-full rounded-full"
              style={{ width: `${Math.round((completedChallenges.length / 30) * 100)}%` }}
            />
          </div>
        </div>
        <div className="cs-frosted-card p-5">
          <p className="text-xs font-semibold text-[#6B7599]">Next Unlocked Day</p>
          <p className="cs-tabular mt-1.5 text-2xl font-extrabold text-[#11183F]">Day {unlockedMaxDay}</p>
          <p className="mt-1 text-xs font-semibold text-[#5B4CE6]">Sequential 30-day cycle</p>
        </div>
      </div>

      {/* Main Split: Active Challenge + 30-Day Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="cs-frosted-card space-y-5 p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF2FF] px-3 py-1 text-xs font-bold text-[#4F46E5]">
              <Sparkles className="h-3.5 w-3.5" />
              Day {activeChallenge.day} · {activeChallenge.pillar} Pillar
            </span>
            {isCompleted && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-3 py-1 text-xs font-bold text-[#15803D]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Completed
              </span>
            )}
          </div>

          <div>
            <p className="text-xs font-semibold text-[#6B7599]">{activeChallenge.topic}</p>
            <h2 className="mt-1 text-lg font-extrabold leading-snug text-[#11183F]">
              {activeChallenge.question}
            </h2>
          </div>

          <div className="space-y-2.5">
            {activeChallenge.options.map((opt, idx) => {
              const chosen = selectedOption === idx;
              const showRight = submitted && idx === activeChallenge.correctIdx;
              const showWrong = submitted && chosen && idx !== activeChallenge.correctIdx;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    setSelectedOption(idx);
                    setSubmitted(false);
                  }}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left text-sm font-medium transition",
                    showRight
                      ? "border-[#22C55E] bg-[#F0FDF4] text-[#14532D]"
                      : showWrong
                        ? "border-[#F43F5E] bg-[#FFF1F2] text-[#881337]"
                        : chosen
                          ? "border-[#6366F1] bg-[#EEF2FF] text-[#11183F]"
                          : "border-[#E4EAFF] bg-white text-[#4B5578] hover:border-[#A5B4FC]",
                  )}
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F4F6FF] text-xs font-bold text-[#4F46E5]">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>

          {submitted && (
            <div className="rounded-2xl border border-[#DCE4FF] bg-[#F6F8FF] p-4 text-xs text-[#4B5578]">
              <p className="font-bold text-[#11183F]">Key Takeaway</p>
              <p className="mt-1 leading-relaxed">{activeChallenge.explanation}</p>
            </div>
          )}

          <div className="flex items-center justify-between pt-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B4CE6]">
              <Award className="h-4 w-4" />
              Reward: +75 Verified XP
            </span>
            <Button variant="gradient" onClick={handleSubmit} iconRight={<ArrowRight className="h-4 w-4" />}>
              Submit Answer
            </Button>
          </div>
        </div>

        {/* 30-Day Sequential Grid */}
        <div className="cs-frosted-card p-6 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-extrabold text-[#11183F]">
              <Calendar className="h-4 w-4 text-[#5B4CE6]" />
              30-Day Unlock Calendar
            </div>
            <span className="text-[11px] font-semibold text-[#6B7599]">Tap unlocked day</span>
          </div>
          <div className="grid grid-cols-5 gap-2">
            {CHALLENGE_POOL.map((item) => {
              const done = completedChallenges.includes(item.day);
              const unlocked = item.day <= unlockedMaxDay;
              const active = selectedDay === item.day;
              return (
                <button
                  key={item.day}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => {
                    setSelectedDay(item.day);
                    setSelectedOption(null);
                    setSubmitted(false);
                  }}
                  className={cn(
                    "flex h-12 flex-col items-center justify-center rounded-xl border text-xs font-bold transition",
                    active
                      ? "border-transparent bg-gradient-to-br from-[#3B82F6] to-[#A855F7] text-white shadow-md"
                      : done
                        ? "border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]"
                        : unlocked
                          ? "border-[#DCE4FF] bg-white text-[#11183F] hover:border-[#818CF8]"
                          : "border-[#E6ECFF] bg-[#F8FAFF] text-[#94A3B8]",
                  )}
                >
                  <span>D{item.day}</span>
                  {done ? (
                    <CheckCircle2 className="mt-0.5 h-3 w-3" />
                  ) : !unlocked ? (
                    <Lock className="mt-0.5 h-3 w-3" />
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}

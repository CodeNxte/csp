"use client";

import { useState } from "react";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Code2,
  Layers,
  Lock,
  Plus,
  Sparkles,
  Target,
  Trophy,
} from "lucide-react";
import toast from "react-hot-toast";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Button } from "@/components/ui/Button";
import { Dropdown } from "@/components/ui/Dropdown";
import { Modal } from "@/components/ui/Modal";
import { RisingBarsWatermark } from "@/components/ui/ReferenceIllustrations";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { cn } from "@/lib/cn";

const TARGET_ROLES = [
  "Full Stack Developer",
  "Frontend Developer",
  "Backend Developer",
  "AI / ML Engineer",
  "Data Analyst",
  "Cloud Engineer",
];

const QUICK_QUIZ = [
  {
    q: "Which React hook prevents unnecessary recalculation of expensive derived values between renders?",
    options: ["useEffect", "useMemo", "useRef", "useLayoutEffect"],
    answer: 1,
  },
  {
    q: "In PostgreSQL, which index type is the default for equality and range queries?",
    options: ["GIN", "BRIN", "B-Tree", "Hash"],
    answer: 2,
  },
  {
    q: "What HTTP status code best represents a successfully created resource via POST?",
    options: ["200 OK", "201 Created", "204 No Content", "304 Not Modified"],
    answer: 1,
  },
];

export default function SkillEngine() {
  const user = useWorkspaceStore((s) => s.user);
  const pillars = useWorkspaceStore((s) => s.pillars);
  const updateProfile = useWorkspaceStore((s) => s.updateProfile);
  const addSkill = useWorkspaceStore((s) => s.addSkill);
  const updatePillar = useWorkspaceStore((s) => s.updatePillar);
  const addActivity = useWorkspaceStore((s) => s.addActivity);

  const [activeTab, setActiveTab] = useState<"roadmap" | "gaps" | "tests">("roadmap");
  const [newSkill, setNewSkill] = useState("");
  const [quizOpen, setQuizOpen] = useState(false);
  const [quizTopic, setQuizTopic] = useState("React & TypeScript");
  const [quizStep, setQuizStep] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);

  const verifiedCount = user.skills.filter((s) => s.verified).length;
  const finalExamUnlocked = verifiedCount >= 3;

  const startTest = (topic: string) => {
    setQuizTopic(topic);
    setQuizStep(0);
    setQuizScore(0);
    setQuizDone(false);
    setQuizOpen(true);
  };

  const handleAnswer = (optIdx: number) => {
    const isCorrect = QUICK_QUIZ[quizStep].answer === optIdx;
    const nextScore = quizScore + (isCorrect ? 1 : 0);
    if (quizStep + 1 < QUICK_QUIZ.length) {
      setQuizScore(nextScore);
      setQuizStep(quizStep + 1);
    } else {
      const pct = Math.round((nextScore / QUICK_QUIZ.length) * 100);
      setQuizScore(nextScore);
      setQuizDone(true);
      updatePillar("skill", Math.max(pillars.skill, pct));
      addActivity({
        title: `Completed: ${quizTopic} Test (${pct}%)`,
        timeAgo: "Just now",
        type: "completed",
        href: "/skills",
      });
      toast.success(`Skill test graded: ${pct}% (+50 XP)`);
    }
  };

  return (
    <PageWrapper
      breadcrumbs={[
        { label: "Career Development", href: "/career-score" },
        { label: "Skill Engine" },
      ]}
      title={
        <span className="inline-flex items-center gap-2.5">
          <Target className="h-7 w-7 text-[#4F46E5]" />
          <span>Skill Engine &amp; Roadmaps</span>
        </span>
      }
      subtitle="Master 30-mark skill tests, close target-role gaps, and unlock 50-mark Final Exams."
      actions={
        <div className="flex flex-wrap items-center gap-2.5">
          <Dropdown
            prefix="Target Role:"
            value={user.targetRole}
            onChange={(role) => {
              updateProfile({ targetRole: role });
              toast.success(`Target role switched to ${role}`);
            }}
            options={TARGET_ROLES.map((r) => ({ value: r, label: r }))}
          />
          <Button variant="gradient" onClick={() => startTest("Stage 1 Skill Assessment")}>
            <Sparkles className="h-4 w-4" />
            <span>Take 30-Mark Test</span>
          </Button>
        </div>
      }
    >
      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="cs-spotlight-card relative overflow-hidden p-5 text-white">
          <RisingBarsWatermark light className="absolute right-2 bottom-1 h-20 w-24" />
          <p className="relative z-10 text-xs font-bold text-white/85">Verified Skill Score</p>
          <p className="cs-tabular relative z-10 mt-2 text-[32px] font-extrabold leading-none">
            {pillars.skill}%
          </p>
          <p className="relative z-10 mt-1 text-[11px] font-semibold text-white/80">
            50% CareerScore™ weight
          </p>
        </div>

        <div className="cs-frosted-card p-5">
          <p className="text-xs font-bold text-[#5B6488]">Verified Skills</p>
          <p className="cs-tabular mt-2 text-[28px] font-extrabold text-[#11183F] leading-none">
            {verifiedCount}/{user.skills.length}
          </p>
          <p className="mt-1 text-[11px] font-semibold text-[#059669]">Stage 1 active track</p>
        </div>

        <div className="cs-frosted-card p-5">
          <p className="text-xs font-bold text-[#5B6488]">50-Mark Final Exam</p>
          <p className="mt-2 text-[20px] font-extrabold text-[#11183F] leading-tight">
            {finalExamUnlocked ? "Unlocked" : "Locked"}
          </p>
          <p className="mt-1 text-[11px] font-semibold text-[#6D28D9]">
            {finalExamUnlocked ? "Ready to certify Stage 1" : "Complete 3 topic tests to unlock"}
          </p>
        </div>

        <div className="cs-frosted-card p-5">
          <p className="text-xs font-bold text-[#5B6488]">Target Role Match</p>
          <p className="cs-tabular mt-2 text-[28px] font-extrabold text-[#4F46E5] leading-none">
            78%
          </p>
          <p className="mt-1 text-[11px] font-semibold text-[#6B7599]">{user.targetRole}</p>
        </div>
      </div>

      {/* Segmented Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full border border-white/95 bg-white/88 p-1 shadow-xs backdrop-blur-md">
          {(
            [
              { id: "roadmap", label: "Stage Roadmap" },
              { id: "gaps", label: "Role Gap Analysis" },
              { id: "tests", label: "30 & 50-Mark Tests" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={cn(
                "rounded-full px-4 py-1.5 text-xs font-bold transition",
                activeTab === t.id
                  ? "bg-gradient-to-r from-[#3B82F6] via-[#6366F1] to-[#A855F7] text-white shadow-sm"
                  : "text-[#4B5578] hover:text-[#11183F]",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newSkill.trim()) return;
            addSkill(newSkill, "Intermediate");
            toast.success(`Added "${newSkill.trim()}" to Stage 1 roadmap`);
            setNewSkill("");
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={newSkill}
            onChange={(e) => setNewSkill(e.target.value)}
            placeholder="Add custom skill (e.g. Redis)..."
            aria-label="Add custom skill"
            className="h-9 w-56 rounded-full border border-[#E4E9F7] bg-white/95 px-4 text-xs font-medium text-[#11183F] placeholder:text-[#7C86A8] focus:border-[#6366F1] focus:outline-none"
          />
          <Button type="submit" variant="lavender" size="sm">
            <Plus className="h-3.5 w-3.5" />
            <span>Add Skill</span>
          </Button>
        </form>
      </div>

      {/* Main Content */}
      {activeTab === "roadmap" && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {user.skills.map((skill) => {
            const pct = skill.score ?? (skill.verified ? 85 : 35);
            return (
              <div
                key={skill.name}
                className="cs-frosted-card flex flex-col justify-between p-5 transition hover:-translate-y-0.5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#EEF4FF] text-[#3B82F6]">
                      <Code2 className="h-5 w-5" />
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-3 py-0.5 text-[11px] font-bold",
                        skill.verified
                          ? "bg-[#E6F9F0] text-[#059669]"
                          : "bg-[#F3EEFF] text-[#6D28D9]",
                      )}
                    >
                      {skill.verified ? "Verified" : "In Progress"}
                    </span>
                  </div>
                  <h3 className="mt-3 text-[16px] font-extrabold text-[#11183F]">{skill.name}</h3>
                  <p className="text-xs font-medium text-[#5B6488]">
                    {skill.level} · Must-Have Topic
                  </p>

                  <div className="mt-4">
                    <div className="flex justify-between text-xs font-bold mb-1">
                      <span className="text-[#5B6488]">Proficiency</span>
                      <span className="cs-tabular text-[#11183F]">{pct}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#EEF1FA]">
                      <div className="cs-progress-bar h-full rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                </div>

                <Button
                  variant={skill.verified ? "lavender" : "gradient"}
                  size="sm"
                  className="mt-5 w-full"
                  onClick={() => startTest(skill.name)}
                >
                  <span>{skill.verified ? "Retake 30-Mark Test" : "Start 30-Mark Test"}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            );
          })}
        </div>
      )}

      {activeTab === "gaps" && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="cs-frosted-card p-6 space-y-3">
            <h3 className="flex items-center gap-2 text-[15px] font-extrabold text-[#11183F]">
              <CheckCircle2 className="h-5 w-5 text-[#10B981]" />
              <span>Covered Blueprint Skills</span>
            </h3>
            <div className="flex flex-wrap gap-2">
              {user.skills.map((s) => (
                <span
                  key={s.name}
                  className="rounded-full border border-[#BBF7D0] bg-[#ECFDF5] px-3.5 py-1.5 text-xs font-bold text-[#059669]"
                >
                  {s.name}
                </span>
              ))}
            </div>
          </div>

          <div className="cs-frosted-card p-6 space-y-3">
            <h3 className="flex items-center gap-2 text-[15px] font-extrabold text-[#11183F]">
              <Layers className="h-5 w-5 text-[#7C3AED]" />
              <span>Priority Missing Competencies for {user.targetRole}</span>
            </h3>
            <div className="space-y-2.5">
              {["Redis Caching", "CI/CD Pipelines", "GraphQL Schema Design"].map((gap) => (
                <div
                  key={gap}
                  className="flex items-center justify-between rounded-2xl border border-[#E8ECFA] bg-[#FAFBFF] px-4 py-3"
                >
                  <span className="text-xs font-bold text-[#11183F]">{gap}</span>
                  <Button
                    variant="lavender"
                    size="sm"
                    onClick={() => {
                      addSkill(gap, "Beginner");
                      toast.success(`Added ${gap} to your Skill Engine stage!`);
                    }}
                  >
                    + Add to Stage
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === "tests" && (
        <div className="cs-hero-card p-6 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#3B82F6] to-[#A855F7] text-white shadow-md">
              {finalExamUnlocked ? <Trophy className="h-7 w-7" /> : <Lock className="h-7 w-7" />}
            </span>
            <div>
              <h3 className="text-lg font-extrabold text-[#11183F]">
                Stage 1 · 50-Mark Final Certification Exam
              </h3>
              <p className="mt-1 text-xs font-medium text-[#4B5578]">
                Validates comprehensive mastery across all Stage 1 must-have and core topics and
                directly updates your 50%-weighted Skill Score.
              </p>
            </div>
          </div>
          <Button
            variant="gradient"
            size="lg"
            onClick={() => startTest("Stage 1 · 50-Mark Final Exam")}
          >
            <Award className="h-4 w-4" />
            <span>Launch Final Exam</span>
          </Button>
        </div>
      )}

      {/* Interactive Quick Skill Assessment Modal */}
      <Modal
        open={quizOpen}
        onClose={() => setQuizOpen(false)}
        title={quizTopic}
        subtitle={
          quizDone
            ? "Assessment Completed"
            : `Question ${quizStep + 1} of ${QUICK_QUIZ.length} · 30-Mark Rubric`
        }
      >
        {quizDone ? (
          <div className="text-center py-4 space-y-3">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#E6F9F0] text-[#059669]">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <p className="cs-tabular text-3xl font-extrabold text-[#11183F]">
              {Math.round((quizScore / QUICK_QUIZ.length) * 100)}%
            </p>
            <p className="text-xs font-medium text-[#5B6488]">
              You answered {quizScore} of {QUICK_QUIZ.length} correctly. Your CareerScore™ Skill
              pillar has been updated!
            </p>
            <Button variant="gradient" onClick={() => setQuizOpen(false)}>
              Done
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm font-bold text-[#11183F] leading-relaxed">
              {QUICK_QUIZ[quizStep].q}
            </p>
            <div className="space-y-2">
              {QUICK_QUIZ[quizStep].options.map((opt, idx) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleAnswer(idx)}
                  className="w-full rounded-2xl border border-[#E4E9F7] bg-[#FAFBFF] px-4 py-3 text-left text-xs font-bold text-[#11183F] transition hover:border-[#6366F1] hover:bg-[#F3EEFF]"
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </PageWrapper>
  );
}

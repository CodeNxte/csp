"use client";

import { useState } from "react";
import {
  ArrowRight,
  Brain,
  Calculator,
  CheckCircle2,
  Clock,
  GraduationCap,
  Play,
  Sparkles,
} from "lucide-react";
import toast from "react-hot-toast";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Button } from "@/components/ui/Button";
import { RisingBarsWatermark } from "@/components/ui/ReferenceIllustrations";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { cn } from "@/lib/cn";

const APTITUDE_QUESTIONS = [
  {
    category: "Quantitative",
    q: "A train 180m long passes a pole in 9 seconds. What is its speed in km/hr?",
    options: ["54 km/hr", "64 km/hr", "72 km/hr", "80 km/hr"],
    answer: 2,
    explanation: "Speed = 180 / 9 = 20 m/s = 20 × (18/5) = 72 km/hr.",
  },
  {
    category: "Logical",
    q: "Find the next term in the series: 3, 9, 27, 81, ?",
    options: ["162", "216", "243", "324"],
    answer: 2,
    explanation: "Each term is multiplied by 3: 81 × 3 = 243.",
  },
  {
    category: "Verbal",
    q: "Choose the closest synonym for 'METICULOUS':",
    options: ["Careless", "Thorough", "Hasty", "Vague"],
    answer: 1,
    explanation: "Meticulous means showing great attention to detail; very thorough.",
  },
];

export default function AptitudePage() {
  const pillars = useWorkspaceStore((s) => s.pillars);
  const updatePillar = useWorkspaceStore((s) => s.updatePillar);
  const addActivity = useWorkspaceStore((s) => s.addActivity);

  const [category, setCategory] = useState<"All" | "Quantitative" | "Logical" | "Verbal">("All");
  const [inTest, setInTest] = useState(false);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);
  const [finished, setFinished] = useState(false);

  const startPractice = () => {
    setInTest(true);
    setIdx(0);
    setSelected(null);
    setCorrect(0);
    setFinished(false);
  };

  const handleNext = () => {
    const isRight = selected === APTITUDE_QUESTIONS[idx].answer;
    const nextCorrect = correct + (isRight ? 1 : 0);
    if (idx + 1 < APTITUDE_QUESTIONS.length) {
      setCorrect(nextCorrect);
      setIdx(idx + 1);
      setSelected(null);
    } else {
      const pct = Math.round((nextCorrect / APTITUDE_QUESTIONS.length) * 100);
      setCorrect(nextCorrect);
      setFinished(true);
      updatePillar("aptitude", Math.max(pillars.aptitude, pct));
      addActivity({
        title: `Aptitude Sprint Scored ${pct}%`,
        timeAgo: "Just now",
        type: "completed",
        href: "/aptitude",
      });
      toast.success(`Aptitude Practice complete: ${pct}% (+50 XP)`);
    }
  };

  const categories = [
    {
      name: "Quantitative Aptitude",
      topics: "Percentages, Time & Work, Probability, Ratios, Permutations",
      accuracy: pillars.aptitude || 64,
      icon: Calculator,
      bg: "bg-[#EFF6FF] text-[#2563EB]",
    },
    {
      name: "Logical Reasoning",
      topics: "Syllogisms, Seating Arrangement, Coding-Decoding, Blood Relations",
      accuracy: pillars.aptitude || 72,
      icon: Brain,
      bg: "bg-[#F3EAFF] text-[#7C3AED]",
    },
    {
      name: "Verbal Ability",
      topics: "Reading Comprehension, Error Spotting, Idioms, Sentence Correction",
      accuracy: pillars.aptitude || 78,
      icon: GraduationCap,
      bg: "bg-[#ECFDF5] text-[#059669]",
    },
  ];

  return (
    <PageWrapper
      breadcrumbs={[
        { label: "Career Development", href: "/career-score" },
        { label: "Aptitude Practice" },
      ]}
      title={
        <span className="inline-flex items-center gap-2.5">
          <GraduationCap className="h-7 w-7 text-[#3B82F6]" />
          <span>Aptitude Practice</span>
        </span>
      }
      subtitle="Timed Quantitative, Logical Reasoning, and Verbal Ability tests with instant explanations."
      actions={
        <Button variant="gradient" onClick={startPractice}>
          <Play className="h-4 w-4 fill-current" />
          <span>Start Quick Practice</span>
        </Button>
      }
    >
      {/* Top KPI Row */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="cs-spotlight-card relative overflow-hidden p-5 text-white">
          <RisingBarsWatermark light className="absolute right-2 bottom-1 h-20 w-24" />
          <p className="relative z-10 text-xs font-bold text-white/85">Aptitude Pillar</p>
          <p className="cs-tabular relative z-10 mt-2 text-[32px] font-extrabold leading-none">
            {pillars.aptitude}%
          </p>
          <p className="relative z-10 mt-1 text-[11px] font-semibold text-white/80">
            16.7% CareerScore™ weight
          </p>
        </div>

        <div className="cs-frosted-card p-5">
          <p className="text-xs font-bold text-[#5B6488]">Topic Banks</p>
          <p className="cs-tabular mt-2 text-[28px] font-extrabold text-[#11183F] leading-none">
            92
          </p>
          <p className="mt-1 text-[11px] font-semibold text-[#4F46E5]">Basic → Advanced sets</p>
        </div>

        <div className="cs-frosted-card p-5">
          <p className="text-xs font-bold text-[#5B6488]">Avg Speed</p>
          <p className="cs-tabular mt-2 text-[28px] font-extrabold text-[#11183F] leading-none">
            38s
          </p>
          <p className="mt-1 text-[11px] font-semibold text-[#059669]">Per question target</p>
        </div>

        <div className="cs-frosted-card p-5">
          <p className="text-xs font-bold text-[#5B6488]">Placement Readiness</p>
          <p className="mt-2 text-[20px] font-extrabold text-[#11183F]">Ready to Drill</p>
          <p className="mt-1 text-[11px] font-semibold text-[#6D28D9]">Mixed &amp; topic modes</p>
        </div>
      </div>

      {/* Interactive Drill Runner OR Category Explorer */}
      {inTest ? (
        <section className="cs-frosted-card p-6 max-w-2xl mx-auto">
          {finished ? (
            <div className="text-center py-4 space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#E6F9F0] text-[#059669]">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <h2 className="text-2xl font-extrabold text-[#11183F]">
                Score: {Math.round((correct / APTITUDE_QUESTIONS.length) * 100)}%
              </h2>
              <p className="text-xs font-medium text-[#5B6488]">
                {correct} of {APTITUDE_QUESTIONS.length} answers correct. Your Aptitude pillar on
                CareerScore™ is now updated!
              </p>
              <div className="flex justify-center gap-3">
                <Button variant="secondary" onClick={() => setInTest(false)}>
                  Back to Topics
                </Button>
                <Button variant="gradient" onClick={startPractice}>
                  Try Another Set
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="rounded-full bg-[#F3EEFF] px-3 py-1 text-[#6D28D9]">
                  {APTITUDE_QUESTIONS[idx].category} · Q{idx + 1}/{APTITUDE_QUESTIONS.length}
                </span>
                <span className="inline-flex items-center gap-1 text-[#5B6488]">
                  <Clock className="h-3.5 w-3.5" /> Timed Mode
                </span>
              </div>

              <h2 className="text-base font-extrabold text-[#11183F]">
                {APTITUDE_QUESTIONS[idx].q}
              </h2>

              <div className="space-y-2">
                {APTITUDE_QUESTIONS[idx].options.map((opt, optIdx) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setSelected(optIdx)}
                    className={cn(
                      "w-full rounded-2xl border px-4 py-3 text-left text-xs font-bold transition",
                      selected === optIdx
                        ? "border-[#6366F1] bg-[#EEF2FF] text-[#4F46E5]"
                        : "border-[#E4E9F7] bg-white text-[#11183F] hover:border-[#C7D4FF]",
                    )}
                  >
                    {opt}
                  </button>
                ))}
              </div>

              {selected !== null && (
                <div className="rounded-2xl border border-[#DDD0FF] bg-[#F6F2FF] p-3 text-xs font-medium text-[#4B5578]">
                  <strong className="text-[#4F46E5]">Solution tip: </strong>
                  {APTITUDE_QUESTIONS[idx].explanation}
                </div>
              )}

              <div className="flex justify-between pt-2">
                <Button variant="secondary" size="sm" onClick={() => setInTest(false)}>
                  Exit
                </Button>
                <Button
                  variant="gradient"
                  size="sm"
                  disabled={selected === null}
                  onClick={handleNext}
                >
                  <span>{idx + 1 === APTITUDE_QUESTIONS.length ? "Submit Test" : "Next Question"}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </section>
      ) : (
        <>
          <div className="inline-flex rounded-full border border-white/95 bg-white/88 p-1 shadow-xs">
            {(["All", "Quantitative", "Logical", "Verbal"] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={cn(
                  "rounded-full px-4 py-1.5 text-xs font-bold transition",
                  category === cat
                    ? "bg-gradient-to-r from-[#3B82F6] via-[#6366F1] to-[#A855F7] text-white"
                    : "text-[#4B5578] hover:text-[#11183F]",
                )}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {categories
              .filter((c) => category === "All" || c.name.startsWith(category))
              .map((cat) => (
                <div key={cat.name} className="cs-frosted-card flex flex-col justify-between p-5">
                  <div>
                    <span className={cn("inline-flex h-11 w-11 items-center justify-center rounded-2xl", cat.bg)}>
                      <cat.icon className="h-5 w-5" />
                    </span>
                    <h3 className="mt-3 text-[16px] font-extrabold text-[#11183F]">{cat.name}</h3>
                    <p className="mt-1 text-xs font-medium leading-relaxed text-[#5B6488]">
                      {cat.topics}
                    </p>
                  </div>
                  <Button variant="gradient" size="sm" className="mt-5 w-full" onClick={startPractice}>
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Launch Practice Set</span>
                  </Button>
                </div>
              ))}
          </div>
        </>
      )}
    </PageWrapper>
  );
}

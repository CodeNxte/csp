"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Clock, Compass, Gauge, Hash, Layers, Play, Sparkles, Target } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { Dropdown } from "@/components/ui/Dropdown";
import { cn } from "@/lib/cn";
import { INDIVIDUAL_QUESTIONS, MIXED_QUESTIONS } from "@/lib/aptitude-pool";
import type { AptitudeDifficulty, AptitudeTimeMode, AptitudePracticeCategory } from "@/types";
import type { useAptitude } from "@/hooks/useAptitude";
import IndividualTopicSelector from "./IndividualTopicSelector";

type AptitudeApi = ReturnType<typeof useAptitude>;

interface PracticeViewProps {
  apt: AptitudeApi;
}

interface ModeOption {
  id: "MIXED" | "INDIVIDUAL";
  label: string;
  icon: React.ElementType;
  description: string;
  questionCount: number;
}

interface DifficultyOption {
  id: AptitudeDifficulty;
  label: string;
  hint: string;
}

const MODES: ModeOption[] = [
  {
    id: "MIXED",
    label: "Mixed Practice Mode",
    icon: Layers,
    description: "50 questions · 20 Quantitative + 15 Logical + 15 Verbal",
    questionCount: MIXED_QUESTIONS,
  },
  {
    id: "INDIVIDUAL",
    label: "Individual Topic Mode",
    icon: Target,
    description: "30 questions · Pick a category, select topics, set difficulty",
    questionCount: INDIVIDUAL_QUESTIONS,
  },
];

const DIFFICULTIES: DifficultyOption[] = [
  { id: "easy", label: "Easy", hint: "Basic level" },
  { id: "medium", label: "Medium", hint: "Intermediate level" },
  { id: "hard", label: "Hard", hint: "Advanced level" },
  { id: "mixed", label: "Mixed", hint: "All difficulty tiers" },
];

const TIME_MODES: Array<{ id: AptitudeTimeMode; label: string; hint: string }> = [
  { id: "s30", label: "30 Seconds", hint: "0:30 per question" },
  { id: "s60", label: "1 Minute", hint: "1:00 per question" },
  { id: "untimed", label: "Untimed", hint: "No time limit" },
];

export default function PracticeView({ apt }: PracticeViewProps) {
  const {
    testConfig,
    setTestConfig,
    fetchTest,
    error,
    isLoading,
    practiceMeta,
  } = apt;
  const [isStarting, setIsStarting] = useState(false);
  const [isSelectAll, setIsSelectAll] = useState(
    testConfig.topics.length === 0 && !!testConfig.selectedCategory,
  );

  const meta = practiceMeta;
  const categories = useMemo(() => {
    return ((meta?.categories as AptitudePracticeCategory[] | undefined) || []);
  }, [meta]);

  const availability = useMemo(() => {
    const difficulties = (meta?.difficulties as
      | Array<{ id: string; available?: number }>
      | undefined) || [];
    const map: Record<string, number> = {};
    for (const d of difficulties) map[d.id] = Number(d.available) || 0;
    return map;
  }, [meta]);

  const hasPoolData = Object.keys(availability).length > 0;
  const selectedAvailable = hasPoolData ? (availability[testConfig.difficulty] ?? 0) : null;
  const poolTooSmall = selectedAvailable !== null && selectedAvailable < (testConfig.mode === "MIXED" ? MIXED_QUESTIONS : INDIVIDUAL_QUESTIONS);

  const isIndividual = testConfig.mode === "INDIVIDUAL";
  const selectedCategory = categories.find((c) => c.id === testConfig.selectedCategory);
  const topics = testConfig.topics || [];
  const isCategorySelected = !!testConfig.selectedCategory;

  const handleModeChange = (mode: "MIXED" | "INDIVIDUAL") => {
    if (mode === "MIXED") {
      setTestConfig({
        mode,
        selectedCategory: null,
        topics: [],
        subtopics: [],
        questionCount: MIXED_QUESTIONS,
      });
      setIsSelectAll(true);
    } else {
      setTestConfig({
        mode,
        topics: [],
        subtopics: [],
        questionCount: INDIVIDUAL_QUESTIONS,
      });
      setIsSelectAll(true);
    }
  };

  const handleCategoryChange = (categoryId: string | null) => {
    setIsSelectAll(true);
    setTestConfig({ selectedCategory: categoryId, topics: [], subtopics: [] });
  };

  const handleTopicsChange = (selected: string[]) => {
    setIsSelectAll(selected.length === 0);
    // Subtopics belong to the previously selected topic set; drop them when
    // the topic selection changes so a stale name can never narrow the pool.
    setTestConfig({ topics: selected, subtopics: [] });
  };

  const handleSelectAllChange = (checked: boolean) => {
    setIsSelectAll(checked);
    setTestConfig({ topics: [], subtopics: [] }); // empty topics = all topics in category
  };

  const handleSubtopicsChange = (selected: string[]) => {
    setTestConfig({ subtopics: selected });
  };

  const handleStart = async () => {
    if (isStarting) return;
    if (isIndividual && !isCategorySelected) return;
    setIsStarting(true);
    try {
      await fetchTest();
    } catch {
      // Store surfaces the error and maintains state
    } finally {
      setIsStarting(false);
    }
  };

  const starting = isStarting || isLoading;
  const categoryForSelector = selectedCategory || null;

  return (
    <div className="space-y-6 fade-in">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-[20px] border border-indigo-100/80 bg-gradient-to-br from-indigo-50/90 via-purple-50/75 to-white/95 p-6 sm:p-7 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
        <div className="relative flex items-start sm:items-center gap-4">
          <div className="shrink-0 w-12 h-12 rounded-full bg-gradient-to-br from-[#2563EB] via-[#6366F1] to-[#A855F7] flex items-center justify-center text-white shadow-md shadow-indigo-500/25">
            <Sparkles className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xl font-extrabold text-[#0F172A] tracking-tight">Aptitude Preparation Setup</h3>
            <p className="text-sm text-[#475569] mt-1 leading-relaxed">
              Choose your practice mode below. Every test is drawn directly from the
              verified question bank and graded server-authoritatively.
            </p>
          </div>
        </div>
      </div>

      {/* Error alert */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50/85 px-5 py-4 text-rose-900 shadow-xs"
        >
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <p className="text-sm font-bold text-rose-900">Could not start the test</p>
            <p className="text-xs text-rose-700 mt-0.5 break-words font-medium">{error}</p>
          </div>
        </div>
      )}

      {/* Step 1: Practice Mode Selection */}
      <Card className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
        <CardContent className="p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <h4 className="text-base font-extrabold text-[#0F172A] flex items-center gap-2">
              <Compass className="w-5 h-5 text-[#4F46E5]" /> Practice Mode
            </h4>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {MODES.map((mode) => {
              const active = testConfig.mode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => handleModeChange(mode.id)}
                  aria-pressed={active}
                  className={cn(
                    "relative flex flex-col items-start p-5 rounded-2xl border text-left transition-all duration-200 cursor-pointer",
                    active
                      ? "border-2 border-indigo-500 bg-gradient-to-br from-indigo-50/85 via-purple-50/60 to-white text-[#0F172A] shadow-[0_8px_24px_rgba(99,102,241,0.10)]"
                      : "border-indigo-100/80 bg-white/85 hover:border-indigo-200 hover:bg-indigo-50/35 text-[#475569]",
                  )}
                >
                  <div className="flex items-center justify-between w-full mb-3.5">
                    <div
                      className={cn(
                        "w-11 h-11 rounded-full flex items-center justify-center transition-colors",
                        active
                          ? "bg-gradient-to-br from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white shadow-sm shadow-indigo-500/25"
                          : "bg-indigo-100/75 text-indigo-600",
                      )}
                    >
                      <mode.icon className="h-5 w-5" />
                    </div>
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full px-3 py-0.5 text-xs font-semibold",
                        active
                          ? "bg-emerald-100/85 text-emerald-700"
                          : "bg-indigo-50 text-indigo-600",
                      )}
                    >
                      {active ? "Selected" : "Available"}
                    </span>
                  </div>
                  <span
                    className={cn(
                      "text-base font-extrabold leading-tight",
                      active ? "text-[#0F172A]" : "text-[#0F172A]",
                    )}
                  >
                    {mode.label}
                  </span>
                  <p className="text-xs text-[#64748B] mt-1.5 leading-relaxed">
                    {mode.description}
                  </p>
                  <span className="mt-3 inline-flex items-center rounded-full bg-indigo-50 px-3 py-0.5 text-xs font-semibold text-indigo-600 tabular-nums">
                    {mode.questionCount} Questions
                  </span>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Step 2: Category Selection (Individual mode only) */}
      {isIndividual && (
        <Card className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
          <CardContent className="p-6 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <h4 className="text-base font-extrabold text-[#0F172A] flex items-center gap-2">
                <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-0.5 text-xs font-bold text-indigo-600">
                  Step 1
                </span>
                Select Category
              </h4>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {categories.map((cat) => {
                const active = testConfig.selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleCategoryChange(cat.id)}
                    aria-pressed={active}
                    className={cn(
                      "flex items-center gap-3.5 p-4 rounded-2xl border transition-all duration-150 text-left cursor-pointer",
                      active
                        ? "border-2 border-indigo-500 bg-indigo-50/75 text-[#0F172A] shadow-xs"
                        : "border-indigo-100/80 bg-white/85 text-[#1E293B] hover:border-indigo-200 hover:bg-indigo-50/35",
                    )}
                  >
                    <div
                      className={cn(
                        "shrink-0 w-10 h-10 rounded-full flex items-center justify-center transition-colors",
                        active
                          ? "bg-gradient-to-br from-[#2563EB] to-[#A855F7] text-white shadow-sm"
                          : "bg-blue-100/80 text-blue-600",
                      )}
                    >
                      <Target className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-[#0F172A]">{cat.name}</div>
                      <div className="text-[11px] text-[#64748B] font-medium">
                        {cat.topics.length} topics available
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
            {!isCategorySelected && (
              <p className="text-xs text-[#64748B] mt-2">
                Please select a category above to configure its topics.
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Step 3: Topic Selection (Individual mode only) */}
      {isIndividual && isCategorySelected && categoryForSelector && (
        <Card className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
          <CardContent className="p-6 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <h4 className="text-base font-extrabold text-[#0F172A] flex items-center gap-2">
                <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-0.5 text-xs font-bold text-indigo-600">
                  Step 2
                </span>
                Select Topics
              </h4>
              <span className="rounded-full bg-indigo-50 px-3 py-0.5 text-xs font-semibold text-indigo-600">
                {isSelectAll
                  ? `All ${categoryForSelector?.topics.length ?? 0} topics`
                  : `${topics.length} of ${categoryForSelector?.topics.length ?? 0} selected`}
              </span>
            </div>
            <IndividualTopicSelector
              category={categoryForSelector}
              selectedTopics={topics}
              onTopicsChange={handleTopicsChange}
              selectedSubtopics={testConfig.subtopics ?? []}
              onSubtopicsChange={handleSubtopicsChange}
              selectAll={isSelectAll}
              onSelectAllChange={handleSelectAllChange}
            />
            <p className="text-xs text-[#64748B] leading-relaxed font-medium">
              {topics.length > 0
                ? `Questions will be evenly distributed across your ${topics.length} selected topic(s).`
                : "All topics in this category will be used · 30 questions evenly distributed."}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Step 4: Difficulty, Count & Time Limit (Dropdown-First Compact Bar) */}
      <Card className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
        <CardContent className="p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h4 className="text-base font-extrabold text-[#0F172A] flex items-center gap-2">
              <Gauge className="w-5 h-5 text-[#4F46E5]" /> Difficulty &amp; Timing Configuration
            </h4>
            <div className="flex flex-wrap items-center gap-2">
              {hasPoolData && (
                <span className="text-xs font-semibold text-[#64748B] tabular-nums">
                  {selectedAvailable?.toLocaleString()} available
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-600 tabular-nums">
                <Hash className="w-3.5 h-3.5" />
                {testConfig.mode === "MIXED" ? MIXED_QUESTIONS : INDIVIDUAL_QUESTIONS} Questions
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Dropdown
                label="Select Difficulty"
                fullWidth
                value={testConfig.difficulty}
                onChange={(difficulty) => setTestConfig({ difficulty: difficulty as AptitudeDifficulty })}
                options={DIFFICULTIES.map((d) => ({
                  value: d.id,
                  label: d.label,
                  description: d.hint,
                }))}
              />
              <p className="mt-1.5 text-[11px] text-[#64748B]">
                {testConfig.difficulty === "mixed"
                  ? "Randomized blend across Easy, Medium, and Hard tiers."
                  : `Targets ${DIFFICULTIES.find((d) => d.id === testConfig.difficulty)?.hint ?? "selected"} difficulty.`}
              </p>
            </div>

            <div>
              <Dropdown
                label="Time Limit per Question"
                fullWidth
                prefixIcon={Clock}
                value={testConfig.timeMode}
                onChange={(timeMode) => setTestConfig({ timeMode: timeMode as AptitudeTimeMode })}
                options={TIME_MODES.map((t) => ({
                  value: t.id,
                  label: t.label,
                  description: t.hint,
                }))}
              />
              <p className="mt-1.5 text-[11px] text-[#64748B]">
                {TIME_MODES.find((t) => t.id === testConfig.timeMode)?.hint} (resets on every question).
              </p>
            </div>
          </div>

          {poolTooSmall && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#C7D9FF] bg-[#EFF6FF] p-3.5 shadow-2xs">
              <AlertTriangle className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
              <p className="text-xs text-[#1D4ED8] leading-relaxed font-medium">
                Not enough questions for this difficulty ({selectedAvailable} of {testConfig.mode === "MIXED" ? MIXED_QUESTIONS : INDIVIDUAL_QUESTIONS} needed).
                Remaining slots will be filled automatically from other difficulties.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Summary & Start Action */}
      <div className="rounded-[20px] border border-indigo-100/80 bg-gradient-to-br from-indigo-50/90 via-purple-50/75 to-white/95 p-6 sm:p-8 shadow-[0_8px_30px_rgba(99,102,241,0.06)] space-y-6">
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div className="rounded-2xl border border-indigo-100/80 bg-white/90 px-3 py-3 shadow-xs">
            <dt className="text-[10px] uppercase tracking-wider text-[#64748B] font-bold">Mode</dt>
            <dd className="text-sm font-extrabold text-[#0F172A] mt-1 capitalize">
              {testConfig.mode === "MIXED" ? "Mixed Practice" : "Individual Topic"}
            </dd>
          </div>
          <div className="rounded-2xl border border-indigo-100/80 bg-white/90 px-3 py-3 shadow-xs">
            <dt className="text-[10px] uppercase tracking-wider text-[#64748B] font-bold">Category</dt>
            <dd className="text-sm font-extrabold text-[#0F172A] mt-1 truncate">
              {isIndividual && selectedCategory ? selectedCategory.name : "All Categories"}
            </dd>
          </div>
          <div className="rounded-2xl border border-indigo-100/80 bg-white/90 px-3 py-3 shadow-xs">
            <dt className="text-[10px] uppercase tracking-wider text-[#64748B] font-bold">Questions</dt>
            <dd className="text-sm font-extrabold text-[#0F172A] mt-1 tabular-nums">
              {testConfig.mode === "MIXED" ? MIXED_QUESTIONS : INDIVIDUAL_QUESTIONS}
            </dd>
          </div>
          <div className="rounded-2xl border border-indigo-100/80 bg-white/90 px-3 py-3 shadow-xs">
            <dt className="text-[10px] uppercase tracking-wider text-[#64748B] font-bold">Difficulty</dt>
            <dd className="text-sm font-extrabold text-[#0F172A] mt-1 capitalize">{testConfig.difficulty}</dd>
          </div>
        </dl>

        {isIndividual && !isCategorySelected && (
          <div className="flex items-center gap-2.5 rounded-2xl border border-indigo-200 bg-indigo-50/85 p-3.5">
            <AlertTriangle className="w-4 h-4 text-[#4F46E5] shrink-0" />
            <p className="text-xs text-indigo-700 leading-relaxed font-semibold">
              Please select a category to start an Individual Topic test.
            </p>
          </div>
        )}

        {poolTooSmall && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-indigo-200 bg-indigo-50/85 p-3.5">
            <AlertTriangle className="w-4 h-4 text-[#4F46E5] shrink-0 mt-0.5" />
            <p className="text-xs text-indigo-700 leading-relaxed font-medium">
              Low question pool for this difficulty. The system will auto-fill from other difficulties.
            </p>
          </div>
        )}

        <Button
          fullWidth
          size="lg"
          variant="gradient"
          onClick={handleStart}
          disabled={starting || (isIndividual && !isCategorySelected)}
        >
          <Play className="w-4 h-4 fill-current" />
          {starting ? "Starting Test…" : `Practice → (${testConfig.mode === "MIXED" ? MIXED_QUESTIONS : INDIVIDUAL_QUESTIONS} Questions)`}
        </Button>
      </div>
    </div>
  );
}

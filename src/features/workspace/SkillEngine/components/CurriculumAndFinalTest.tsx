"use client";

import { useMemo, useState } from "react";
import {
  RoleSkillSchema,
  buildCrossRoleSkillDirectory,
} from "@/lib/skill-engine/crossRoleMatcher";
import { prioritizeSkillsForRoadmap } from "@/lib/skill-engine/prioritizeRoadmapAI";
import {
  CheckCircle2,
  Lock,
  Sparkles,
  Search,
  ChevronDown,
  ChevronUp,
  PlusCircle,
  RefreshCw,
} from "lucide-react";
import { Dropdown } from "@/components/ui/Dropdown";
import { Button } from "@/components/ui/Button";
import toast from "react-hot-toast";

export interface IndividualSkillTestItem {
  id: string;
  skillName: string;
  category: "mustHave" | "goodToHave" | "coreTopics";
  completed: boolean;
  score?: number;
}

export interface UserRoadmapTrack {
  trackId: string;
  phaseNumber: number;
  targetRoleId: string;
  targetRoleName: string;
  individualTests: IndividualSkillTestItem[];
  final50MarkTestCompleted: boolean;
  final50MarkScore?: number; // Out of 50
}

/**
 * Gap Analysis handoff: weak topics arrive pre-selected into the builder.
 * Consumed once at mount (same contract as the old standalone tab).
 */
function readCustomizePreselect(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = sessionStorage.getItem("careersphere.customizePreselect");
    if (!raw) return [];
    sessionStorage.removeItem("careersphere.customizePreselect");
    const parsed = JSON.parse(raw) as { skill?: string; weakTopics?: string[] };
    const topics =
      parsed.weakTopics && parsed.weakTopics.length > 0
        ? parsed.weakTopics
        : parsed.skill
        ? [parsed.skill]
        : [];
    return Array.from(new Set(topics.map((t) => t.trim()).filter(Boolean)));
  } catch {
    return [];
  }
}

interface CurriculumAndFinalTestProps {
  userId?: string | number; // Strictly scoped to the logged-in user
  userDefaultRoleId: string;
  userDefaultRoleName?: string;
  userProfileSkills: string[];
  all76Roles: RoleSkillSchema[];
  roadmapTracks: UserRoadmapTrack[];
  onStartIndividualTest: (trackId: string, skillTestId: string, skillName: string) => void;
  onStart50MarkFinalTest: (trackId: string, targetRole: string) => void;
  onAppendNewTrack: (newTrack: {
    targetRoleId: string;
    targetRoleName: string;
    orderedSkills: { skillName: string; category: "mustHave" | "goodToHave" | "coreTopics" }[];
  }) => Promise<void>;
  /** First-run setup: persist the chosen skills to the profile so Stage 1 syncs. */
  onSyncProfileSkills?: (payload: { targetRoleName: string; skills: string[] }) => Promise<void>;
  isLoading?: boolean;
}

export function CurriculumAndFinalTest({
  userDefaultRoleId,
  userDefaultRoleName,
  userProfileSkills,
  all76Roles,
  roadmapTracks,
  onStartIndividualTest,
  onStart50MarkFinalTest,
  onAppendNewTrack,
  onSyncProfileSkills,
  isLoading = false,
}: CurriculumAndFinalTestProps) {
  // Completed stages collapse into compact summary boxes by default;
  // the user can expand a summary back into the read-only roadmap view.
  const [expandedStageIds, setExpandedStageIds] = useState<Set<string>>(new Set());

  // First-run setup: no skills on the profile yet and nothing assessed. The
  // roadmap is built directly here instead of requiring skills in Settings.
  const isFirstRunSetup =
    userProfileSkills.length === 0 &&
    !roadmapTracks.some((t) => t.individualTests.some((it) => it.completed));

  // Inline Stage Builder state ("Customize Next Stage")
  const [builderOpen, setBuilderOpen] = useState(false);
  const [roleSelectionMode, setRoleSelectionMode] = useState<"DEFAULT" | "SELECT_OWN">("DEFAULT");
  const [customRoleId, setCustomRoleId] = useState<string>(userDefaultRoleId);
  // Gap Analysis handoff: weak topics pre-selected once at mount.
  const [initialPreselect] = useState(() => readCustomizePreselect());
  const [selectedSkills, setSelectedSkills] = useState<string[]>(initialPreselect);
  const [customTopics, setCustomTopics] = useState<string[]>(initialPreselect);
  const [searchFilter, setSearchFilter] = useState("");
  const [isCreatingRoadmap, setIsCreatingRoadmap] = useState(false);

  // The Stage Builder unlocks when the latest stage's Finalized 50-Mark Exam is
  // completed, or immediately on first run so users can build their roadmap
  // without pre-adding skills in Settings.
  const latestTrack = roadmapTracks[roadmapTracks.length - 1];
  const isBuilderUnlocked = isFirstRunSetup
    ? true
    : latestTrack
      ? latestTrack.final50MarkTestCompleted
      : false;
  const nextStageNumber = (latestTrack?.phaseNumber ?? 0) + 1;

  const activeBuilderRoleId =
    roleSelectionMode === "DEFAULT" ? userDefaultRoleId : customRoleId;

  const activeBuilderRoleObj = useMemo(
    () =>
      all76Roles.find((r) => r.id === activeBuilderRoleId) ||
      all76Roles.find((r) => r.roleName.toLowerCase() === (userDefaultRoleName || "").toLowerCase()) ||
      all76Roles[0],
    [all76Roles, activeBuilderRoleId, userDefaultRoleName]
  );

  // Suggested skills: direct skills of the chosen role + cross-role competencies
  // (strictly mustHave, goodToHave, coreTopics).
  const directorySkills = useMemo(() => {
    const allKnownUserSkills = new Set<string>(userProfileSkills);
    roadmapTracks.forEach((t) =>
      t.individualTests.forEach((it) => allKnownUserSkills.add(it.skillName))
    );

    return buildCrossRoleSkillDirectory(
      activeBuilderRoleObj?.id || activeBuilderRoleId,
      Array.from(allKnownUserSkills),
      all76Roles
    );
  }, [activeBuilderRoleObj, activeBuilderRoleId, userProfileSkills, roadmapTracks, all76Roles]);

  const filteredDirectorySkills = useMemo(() => {
    if (!searchFilter.trim()) return directorySkills;
    const q = searchFilter.toLowerCase().trim();
    return directorySkills.filter(
      (item) =>
        item.skillName.toLowerCase().includes(q) ||
        item.sourceRoleName.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [directorySkills, searchFilter]);

  // Custom topics the user added manually that are NOT part of the directory.
  const unmatchedCustomTopics = useMemo(
    () =>
      customTopics.filter(
        (t) => !directorySkills.some((d) => d.skillName.toLowerCase() === t.toLowerCase())
      ),
    [customTopics, directorySkills]
  );

  const toggleSkill = (skillName: string) => {
    setSelectedSkills((prev) =>
      prev.includes(skillName) ? prev.filter((s) => s !== skillName) : [...prev, skillName]
    );
  };

  const toggleCustomTopic = (topic: string) => {
    // Custom topics stay listed until explicitly removed; toggling changes selection.
    setSelectedSkills((prev) =>
      prev.includes(topic) ? prev.filter((s) => s !== topic) : [...prev, topic]
    );
  };

  const addCustomTopic = () => {
    const topic = searchFilter.trim();
    if (!topic) return;
    if (directorySkills.some((d) => d.skillName.toLowerCase() === topic.toLowerCase())) {
      toast("That skill is already suggested in the directory below.");
      setSearchFilter("");
      return;
    }
    setCustomTopics((prev) => (prev.includes(topic) ? prev : [...prev, topic]));
    setSelectedSkills((prev) => (prev.includes(topic) ? prev : [...prev, topic]));
    setSearchFilter("");
  };

  const removeCustomTopic = (topic: string) => {
    setCustomTopics((prev) => prev.filter((t) => t !== topic));
    setSelectedSkills((prev) => prev.filter((s) => s !== topic));
  };

  const handleCreateStageRoadmap = async () => {
    if (selectedSkills.length === 0 || !activeBuilderRoleObj) {
      toast.error("Please select at least one skill to build your roadmap.");
      return;
    }
    setIsCreatingRoadmap(true);

    try {
      // 1. AI orders ONLY the user's selected skills/topics into a
      //    sequential roadmap (foundational -> advanced).
      toast.loading(
        isFirstRunSetup
          ? "AI is building your Skill Test roadmap..."
          : `AI is ordering your skills for Stage ${nextStageNumber}...`,
        { id: "ai-roadmap-build" }
      );
      const orderedSkillNames = await prioritizeSkillsForRoadmap(
        activeBuilderRoleObj.roleName,
        selectedSkills
      );

      if (isFirstRunSetup) {
        // First run: persist the chosen skills to the profile. The Stage 1
        // roadmap (auto-created by GET /api/skill-roadmap/tracks) then syncs
        // its individual tests to exactly these skills.
        if (!onSyncProfileSkills) {
          throw new Error("Profile skill sync is unavailable.");
        }
        await onSyncProfileSkills({
          targetRoleName: activeBuilderRoleObj.roleName,
          skills: orderedSkillNames,
        });
        toast.success("Your Skill Test roadmap is ready!", { id: "ai-roadmap-build" });
        setSelectedSkills([]);
        setCustomTopics([]);
        setSearchFilter("");
        setBuilderOpen(false);
        return;
      }

      // 2. Map back category metadata (strictly mustHave, goodToHave, coreTopics).
      const orderedSkillPayloads = orderedSkillNames.map((name) => {
        const match = directorySkills.find(
          (d) => d.skillName.toLowerCase() === name.toLowerCase()
        );
        return {
          skillName: name,
          category: (match?.category || "coreTopics") as "mustHave" | "goodToHave" | "coreTopics",
        };
      });

      // 3. Persist the new stage under its own unique Stage ID.
      await onAppendNewTrack({
        targetRoleId: activeBuilderRoleObj.id,
        targetRoleName: activeBuilderRoleObj.roleName,
        orderedSkills: orderedSkillPayloads,
      });

      toast.success(
        `Stage ${nextStageNumber} Roadmap generated for ${activeBuilderRoleObj.roleName}!`,
        { id: "ai-roadmap-build" }
      );
      setSelectedSkills([]);
      setCustomTopics([]);
      setSearchFilter("");
      setBuilderOpen(false);
    } catch (err) {
      console.error(err);
      toast.error("Could not create the roadmap. Please try again.", {
        id: "ai-roadmap-build",
      });
    } finally {
      setIsCreatingRoadmap(false);
    }
  };

  const toggleStageExpanded = (trackId: string) => {
    setExpandedStageIds((prev) => {
      const n = new Set(prev);
      if (n.has(trackId)) n.delete(trackId);
      else n.add(trackId);
      return n;
    });
  };

  if (isLoading && roadmapTracks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 space-y-3">
        <RefreshCw className="h-8 w-8 animate-spin text-[#2563EB]" />
        <p className="text-sm font-medium text-slate-500">
          Loading your Skill Test Roadmap stages...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-12">
      {/* ── STAGE-BASED ROADMAP: every stage carries its own unique Stage ID ── */}
      {!isFirstRunSetup && roadmapTracks.map((track) => {
        const totalSkills = track.individualTests.length;
        const completedSkills = track.individualTests.filter((t) => t.completed).length;
        const allIndividualTestsDone = totalSkills > 0 && completedSkills === totalSkills;
        const firstIncompleteIdx = track.individualTests.findIndex((t) => !t.completed);
        const stageDone = track.final50MarkTestCompleted;
        const isExpanded = !stageDone || expandedStageIds.has(track.trackId);

        // Completed stage, compact by default: single-line summary box.
        if (!isExpanded) {
          return (
            <section
              key={track.trackId}
              className="rounded-[20px] bg-white/90 backdrop-blur-md border border-indigo-100/80 px-5 py-4 shadow-[0_8px_30px_rgba(99,102,241,0.06)] transition-all hover:shadow-[0_12px_32px_rgba(99,102,241,0.09)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-sm shadow-emerald-500/25">
                    <CheckCircle2 className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-bold text-[#0F172A] truncate">
                        Stage {track.phaseNumber} Roadmap
                      </p>
                      <span className="rounded-full bg-emerald-100/80 text-emerald-700 px-2.5 py-0.5 text-[11px] font-semibold">
                        Completed
                      </span>
                    </div>
                    <p className="text-xs text-[#64748B] truncate mt-0.5">
                      {track.targetRoleName} · {completedSkills}/{totalSkills} skill tests passed
                      · Finalized exam: {track.final50MarkScore ?? 0}/50 marks
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => toggleStageExpanded(track.trackId)}
                >
                  View Summary <ChevronDown className="h-3.5 w-3.5" />
                </Button>
              </div>
            </section>
          );
        }

        return (
          <section
            key={track.trackId}
            className="rounded-[20px] bg-white/90 backdrop-blur-md border border-indigo-100/80 p-5 sm:p-7 shadow-[0_8px_30px_rgba(99,102,241,0.06)] space-y-6 transition-all"
          >
            {/* Stage Header */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-indigo-100/70 pb-4">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-0.5 text-[11px] font-semibold text-indigo-600">
                    {track.phaseNumber === 1
                      ? "Stage 1 · Baseline Assessment"
                      : `Stage ${track.phaseNumber} · Custom Track`}
                  </span>
                  {stageDone ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100/80 px-3 py-0.5 text-[11px] font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3 w-3" /> Completed
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] px-3 py-0.5 text-[11px] font-semibold text-white shadow-xs">
                      Active Track
                    </span>
                  )}
                </div>
                <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0F172A]">
                  Stage {track.phaseNumber} Roadmap — {track.targetRoleName}
                </h2>
                <p className="text-xs text-[#64748B]">
                  {track.phaseNumber === 1
                    ? "Stage 1 evaluates your baseline competence across every existing skill recorded in your profile."
                    : `Stage ${track.phaseNumber} was customized by you; AI ordered your selected skills into this sequential roadmap.`}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="rounded-full bg-indigo-50/90 px-4 py-1.5 border border-indigo-100 text-xs font-medium text-[#475569]">
                  Completed:{" "}
                  <span className="font-bold text-[#2563EB] tabular-nums">
                    {completedSkills} / {totalSkills}
                  </span>
                </div>
                {stageDone && (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => toggleStageExpanded(track.trackId)}
                  >
                    Collapse <ChevronUp className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            </div>

            {/* Individual Skill Tests Connected Bento Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
              {track.individualTests.map((skillItem, idx) => {
                const isFirstIncomplete = idx === firstIncompleteIdx && !stageDone;
                const isPending = !skillItem.completed && !isFirstIncomplete && !stageDone;
                const statusLine = skillItem.completed
                  ? `Scored ${skillItem.score ?? 0}%`
                  : isFirstIncomplete
                  ? "Current recommended step in sequence"
                  : stageDone
                  ? "Stage closed"
                  : "Queued after current step";

                return (
                  <div
                    key={skillItem.id}
                    className={`flex flex-col justify-between gap-3.5 rounded-2xl p-4 border transition-all min-w-0 ${
                      skillItem.completed
                        ? "bg-white/95 border-emerald-200/80 shadow-xs"
                        : isFirstIncomplete
                        ? "bg-gradient-to-br from-indigo-50/90 via-purple-50/75 to-white/90 border-indigo-200 shadow-[0_6px_24px_rgba(99,102,241,0.08)]"
                        : "bg-white/65 border-slate-200/80 opacity-90"
                    }`}
                  >
                    <div className="space-y-2.5 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                              skillItem.completed
                                ? "bg-emerald-100 text-emerald-700"
                                : isFirstIncomplete
                                ? "bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white shadow-xs"
                                : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            {skillItem.completed ? "✓" : idx + 1}
                          </span>
                          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-semibold text-indigo-600 truncate">
                            {skillItem.category}
                          </span>
                        </div>

                        {skillItem.completed ? (
                          <span className="rounded-full bg-emerald-100/80 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700 shrink-0">
                            Completed
                          </span>
                        ) : isFirstIncomplete ? (
                          <span className="rounded-full bg-indigo-100/90 px-2.5 py-0.5 text-[10px] font-semibold text-indigo-700 shrink-0">
                            In Progress
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-500 shrink-0">
                            {isPending && <Lock className="h-2.5 w-2.5" />}
                            {stageDone ? "Closed" : "Upcoming"}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-[#0F172A] truncate">
                          {skillItem.skillName}
                        </h3>
                        <p className="text-xs text-[#64748B] mt-0.5">{statusLine}</p>
                      </div>
                    </div>

                    {!stageDone && (
                      <button
                        type="button"
                        onClick={() =>
                          onStartIndividualTest(
                            track.trackId,
                            skillItem.id,
                            skillItem.skillName
                          )
                        }
                        className={`w-full rounded-full px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
                          skillItem.completed
                            ? "bg-white/90 border border-indigo-100 text-indigo-700 hover:bg-indigo-50/70"
                            : isFirstIncomplete
                            ? "bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white shadow-md shadow-indigo-500/20 hover:opacity-95"
                            : "bg-indigo-50 text-indigo-600 hover:bg-indigo-100"
                        }`}
                      >
                        {skillItem.completed ? "Retake Test" : isFirstIncomplete ? "Continue Test →" : "Start Test →"}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Finalized 50-Mark Exam milestone (bottom of the stage) */}
            <div
              className={`rounded-2xl p-5 sm:p-6 border transition-all ${
                allIndividualTestsDone
                  ? "bg-gradient-to-br from-indigo-50/90 via-purple-50/75 to-white/90 border-indigo-200 shadow-xs"
                  : "bg-white/65 border-dashed border-slate-200"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                      Stage {track.phaseNumber} Final Benchmark
                    </span>
                    {!allIndividualTestsDone && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-0.5 text-[11px] font-semibold text-slate-600">
                        <Lock className="h-3 w-3" /> Locked
                      </span>
                    )}
                    {allIndividualTestsDone && stageDone && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100/80 text-emerald-700 px-3 py-0.5 text-[11px] font-semibold">
                        <CheckCircle2 className="h-3 w-3" /> Passed
                      </span>
                    )}
                    {allIndividualTestsDone && !stageDone && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 text-indigo-700 px-3 py-0.5 text-[11px] font-semibold">
                        Unlocked & Ready
                      </span>
                    )}
                  </div>
                  <h3 className="text-base sm:text-lg font-extrabold text-[#0F172A]">
                    Stage {track.phaseNumber}: Finalized 50-Mark Exam
                  </h3>
                  <p className="text-xs sm:text-sm text-[#475569] max-w-2xl">
                    {!allIndividualTestsDone
                      ? `Complete all ${totalSkills} individual skill tests in Stage ${track.phaseNumber} above to unlock the Finalized 50-Mark Exam.`
                      : stageDone
                      ? `Completed • Finalized Score: ${track.final50MarkScore ?? 0} / 50 marks. Stage ${track.phaseNumber} is marked Completed and collapsed into its summary card.`
                      : "Unlocked! The Finalized 50-Mark Exam validates this stage and unlocks your next custom roadmap track."}
                  </p>
                </div>

                {!stageDone && (
                  <Button
                    type="button"
                    variant={allIndividualTestsDone ? "gradient" : "secondary"}
                    disabled={!allIndividualTestsDone}
                    onClick={() => onStart50MarkFinalTest(track.trackId, track.targetRoleName)}
                  >
                    Start 50-Mark Exam
                  </Button>
                )}
              </div>
            </div>
          </section>
        );
      })}

      {/* ── INLINE STAGE BUILDER: unlocked on first run and after a stage completes ── */}
      {(latestTrack || isFirstRunSetup) && (
        <section
          className={`rounded-[20px] border p-5 sm:p-7 transition-all ${
            isBuilderUnlocked
              ? "bg-gradient-to-br from-indigo-50/90 via-purple-50/75 to-white/95 border-indigo-200 shadow-[0_8px_30px_rgba(99,102,241,0.08)]"
              : "bg-white/70 backdrop-blur-md border-dashed border-slate-200"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-indigo-100/70 pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-lg sm:text-xl font-extrabold text-[#0F172A]">
                  {isFirstRunSetup
                    ? "Build Your Skill Test Roadmap"
                    : `Stage ${nextStageNumber} — Customize Your Roadmap`}
                </h2>
                {!isBuilderUnlocked ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-0.5 text-xs font-semibold text-slate-600">
                    <Lock className="h-3.5 w-3.5" /> Locked
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100/80 px-3 py-0.5 text-xs font-semibold text-indigo-700">
                    <Sparkles className="h-3.5 w-3.5" /> Unlocked
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-[#475569] mt-1 max-w-3xl">
                {isFirstRunSetup
                  ? "Pick the skills you want to be tested on. Suggestions are based on your Target Role — select them or add your own custom topics, then generate your roadmap immediately. Your selection is saved to your profile automatically."
                  : !isBuilderUnlocked
                    ? `Complete Stage ${latestTrack?.phaseNumber ?? 1}'s Finalized 50-Mark Exam above — this box unlocks automatically the moment that exam is submitted, so you can build Stage ${nextStageNumber}.`
                    : "Pick your Target Role and hand-pick the skills/topics you want in Stage " + nextStageNumber + ". AI orders only your selection into a sequential Skill Test Roadmap under a new unique Stage ID."}
              </p>
            </div>

            {isBuilderUnlocked && (
              <Button
                type="button"
                size="sm"
                variant={builderOpen ? "secondary" : "gradient"}
                onClick={() => setBuilderOpen((o) => !o)}
              >
                {builderOpen
                  ? "Hide Builder"
                  : isFirstRunSetup
                    ? "Build My Roadmap"
                    : `Customize Stage ${nextStageNumber} Roadmap`}
              </Button>
            )}
          </div>

          {isBuilderUnlocked && builderOpen && (
            <div className="mt-6 space-y-6 animate-in fade-in duration-200">
              {/* Step 1: Target Role Selection */}
              <div className="space-y-3">
                <label className="block text-sm font-bold text-[#0F172A]">
                  1. Target Role Selection
                </label>

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => setRoleSelectionMode("DEFAULT")}
                    className={`rounded-full px-4 py-2 text-xs sm:text-sm font-semibold border transition cursor-pointer ${
                      roleSelectionMode === "DEFAULT"
                        ? "bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white border-transparent shadow-md shadow-indigo-500/20"
                        : "bg-white/90 text-[#475569] border-indigo-100 hover:bg-indigo-50/70"
                    }`}
                  >
                    My Target Role ({userDefaultRoleName || "Default"})
                  </button>

                  <button
                    type="button"
                    onClick={() => setRoleSelectionMode("SELECT_OWN")}
                    className={`rounded-full px-4 py-2 text-xs sm:text-sm font-semibold border transition cursor-pointer ${
                      roleSelectionMode === "SELECT_OWN"
                        ? "bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white border-transparent shadow-md shadow-indigo-500/20"
                        : "bg-white/90 text-[#475569] border-indigo-100 hover:bg-indigo-50/70"
                    }`}
                  >
                    Select Your Own (Browse Role Catalog)
                  </button>
                </div>

                {roleSelectionMode === "SELECT_OWN" && (
                  <div className="pt-1 max-w-md">
                    <Dropdown
                      fullWidth
                      searchable
                      searchPlaceholder="Search target role…"
                      value={customRoleId}
                      onChange={(val) => {
                        setCustomRoleId(val);
                        setSelectedSkills([]);
                      }}
                      options={all76Roles.map((role) => ({
                        value: role.id,
                        label: role.roleName,
                      }))}
                    />
                  </div>
                )}
              </div>

              {/* Step 2: Suggested skills + manual add */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <label className="block text-sm font-semibold text-slate-900">
                      2. Suggested Skills & Topics
                    </label>
                    <p className="text-xs text-slate-500">
                      Suggestions are based on your Target Role plus cross-role competencies
                      matching your existing profile skills. Strictly scoped to mustHave,
                      goodToHave, and coreTopics — and you can add any custom topic manually.
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[#2563EB] border border-[#EFF6FF] bg-[#EFF6FF] px-3 py-1 rounded-full">
                    {selectedSkills.length} Skills Selected
                  </span>
                </div>

                {/* Search + manual add row */}
                <div className="flex flex-wrap items-center gap-2 max-w-xl">
                  <div className="relative flex-1 min-w-[220px]">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search skills or add a custom topic..."
                      value={searchFilter}
                      onChange={(e) => setSearchFilter(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addCustomTopic();
                        }
                      }}
                      className="w-full rounded-full border border-indigo-100 bg-white/90 pl-9 pr-4 py-2 text-xs sm:text-sm text-[#0F172A] focus:border-indigo-400 focus:outline-none shadow-xs"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={addCustomTopic}
                    disabled={!searchFilter.trim()}
                    className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <PlusCircle className="h-3.5 w-3.5" /> Add Topic
                  </button>
                </div>

                {/* Custom (manually added) topic chips */}
                {unmatchedCustomTopics.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] shrink-0">
                      Custom topics:
                    </span>
                    {unmatchedCustomTopics.map((topic) => (
                      <span
                        key={topic}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold min-w-0 ${
                          selectedSkills.includes(topic)
                            ? "border-indigo-300 bg-indigo-50 text-indigo-700"
                            : "border-slate-200 bg-white/80 text-[#64748B]"
                        }`}
                      >
                        <button type="button" onClick={() => toggleCustomTopic(topic)} className="truncate min-w-0 break-words">
                          {topic} {selectedSkills.includes(topic) ? "✓" : ""}
                        </button>
                        <button
                          type="button"
                          onClick={() => removeCustomTopic(topic)}
                          aria-label={`Remove ${topic}`}
                          className="text-slate-400 hover:text-rose-500 shrink-0"
                        >
                          ✕
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                {/* Suggested skills grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-80 overflow-y-auto pr-1">
                  {filteredDirectorySkills.map((item) => {
                    const isSelected = selectedSkills.includes(item.skillName);
                    return (
                      <button
                        key={`${item.sourceRoleName}-${item.skillName}`}
                        type="button"
                        onClick={() => toggleSkill(item.skillName)}
                        className={`flex flex-col justify-between rounded-2xl p-3.5 border text-left transition-all min-w-0 cursor-pointer ${
                          isSelected
                            ? "bg-indigo-50/75 border-indigo-400 shadow-xs"
                            : "bg-white/85 border-indigo-100/70 hover:border-indigo-200 hover:bg-indigo-50/30"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2 w-full min-w-0">
                          <span className="text-sm font-semibold text-[#0F172A] truncate min-w-0 break-words">
                            {item.skillName}
                          </span>
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                              isSelected
                                ? "bg-gradient-to-r from-[#2563EB] to-[#8B5CF6] text-white"
                                : "border border-indigo-200 bg-white"
                            }`}
                          >
                            {isSelected ? "✓" : ""}
                          </span>
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-1.5 min-w-0">
                          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-600 shrink-0">
                            {item.category}
                          </span>
                          <span className="text-[11px] text-[#64748B] truncate min-w-0 break-words">
                            {item.matchType === "DIRECT_ROLE"
                              ? `Direct • ${item.sourceRoleName}`
                              : `Cross-Role • ${item.sourceRoleName}`}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 3: AI ordering & stage creation */}
              <div className="flex flex-wrap items-center justify-center sm:justify-between gap-3 text-center border-t border-indigo-100/70 pt-4">
                <span className="text-xs text-[#64748B]">
                  {isFirstRunSetup
                    ? "CareerSphere AI arranges your selected skills from foundational to advanced and saves them to your profile."
                    : `CareerSphere AI arranges your selected skills from foundational to advanced under Stage ${nextStageNumber}.`}
                </span>

                <Button
                  type="button"
                  variant="gradient"
                  disabled={selectedSkills.length === 0 || isCreatingRoadmap}
                  onClick={handleCreateStageRoadmap}
                  className="w-full sm:w-auto justify-center"
                >
                  {isCreatingRoadmap && <RefreshCw className="h-4 w-4 animate-spin" />}
                  <span>
                    {isCreatingRoadmap
                      ? isFirstRunSetup
                        ? "Building Your Roadmap..."
                        : `AI Ordering & Building Stage ${nextStageNumber}...`
                      : isFirstRunSetup
                        ? "Generate My Skill Test Roadmap"
                        : `Generate Stage ${nextStageNumber} Roadmap`}
                  </span>
                  {!isCreatingRoadmap && <ChevronUp className="h-4 w-4 rotate-180" />}
                </Button>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

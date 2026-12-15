"use client";

import { Fragment, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Focus,
  LayoutGrid,
  Radar,
  Target,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/Progress";
import { GlobalLoader } from "@/components/shared/GlobalLoader";
import { cn } from "@/lib/cn";
import { skillEngineService } from "@/services/skillEngine.service";
import type { SkillEngineSubpage } from "./SkillEngineTabs";
import type { SkillAnalysisRow, SkillMistakeRow } from "@/types";

export interface GapSectionProps {
  onNavigateTo?: (subpage: SkillEngineSubpage) => void;
}

function toColor(score: number) {
  return score >= 70 ? "success" : score >= 40 ? "warning" : "danger";
}

function levelBadgeColor(score: number): "green" | "yellow" | "red" {
  if (score >= 70) return "green";
  if (score >= 40) return "yellow";
  return "red";
}

/**
 * Gap Analysis Module (top to bottom):
 *  1. "Skills & Topic Focus" - interactive 4-column skill grid; clicking a
 *     card slides open the per-skill weak-topic drawer beneath that row.
 *  2. Unified 3-Block Layout (Skill-Wise Accuracy | Strengths | Focus Areas)
 *     - evaluated strictly in context of user's Target Role.
 */
export default function GapSection({ onNavigateTo }: GapSectionProps) {
  /** Skill whose weak-topic drawer is expanded (null = collapsed). */
  const [expandedSkill, setExpandedSkill] = useState<string | null>(null);

  // Completed test history (latest first)
  const historyQuery = useQuery({
    queryKey: ["skill-engine-test-history", 50],
    queryFn: () => skillEngineService.getTestHistory(50),
    staleTime: 1000 * 60 * 2,
    gcTime: 1000 * 60 * 30,
    retry: 1,
  });

  // Skill analysis data for skill-wise accuracy (aggregated across all tests)
  const analysisQuery = useQuery({
    queryKey: ["skill-engine-analysis", 20],
    queryFn: () => skillEngineService.getSkillAnalysis(20),
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 15,
    retry: 1,
  });

  const historyList = useMemo(
    () => (Array.isArray(historyQuery.data) ? historyQuery.data : []),
    [historyQuery.data],
  );

  const analysis = analysisQuery.data;
  const skills: SkillAnalysisRow[] = useMemo(
    () => (analysis?.skillAnalysis ?? []).slice().sort((a, b) => b.score - a.score),
    [analysis],
  );

  // Per-skill weak-topic roll-up straight from the server analytical payload
  // (attempt-level review rows aggregated by /api/skill-tests/analysis), so
  // the interactive drawer shows the exact topics to restudy per skill.
  const weakTopicsBySkill = useMemo(() => {
    const map = new Map<string, SkillMistakeRow["weakTopics"]>();
    for (const m of analysis?.mistakeAnalysis ?? []) {
      if (m && m.skill && Array.isArray(m.weakTopics) && m.weakTopics.length > 0) {
        map.set(m.skill, m.weakTopics);
      }
    }
    return map;
  }, [analysis]);

  // Insertion point: the expanded drawer renders directly beneath the clicked
  // card's row on the 4-column grid (rows of 4 on lg; the drawer spans the
  // full grid width).
  const openIdx = skills.findIndex((s) => s.skill === expandedSkill);
  const drawerAfterIdx =
    openIdx < 0 ? null : Math.min(Math.floor(openIdx / 4) * 4 + 3, skills.length - 1);
  const openCard = openIdx < 0 ? null : skills[openIdx];
  const drawerTopics = (openCard && weakTopicsBySkill.get(openCard.skill)) ?? [];

  const strengths = skills.filter((s) => s.score >= 70);
  const focusSkills = skills.filter((s) => s.score < 70);

  // Aggregate majority-wrong topics per skill across ALL completed tests
  const skillWeakTopics = useMemo(() => {
    const skillTopicMap = new Map<string, Map<string, { correct: number; total: number }>>();

    for (const entry of historyList) {
      const skillName = entry.skill || "Unknown";
      const sessionId = entry.sessionId || entry.id;
      if (!sessionId) continue;

      // We need to fetch session details for topic breakdown
      // For now, use weakTopicsIdentified from history entry if available
      const weakTopics = entry.weakTopicsIdentified || [];
      if (weakTopics.length > 0) {
        if (!skillTopicMap.has(skillName)) {
          skillTopicMap.set(skillName, new Map());
        }
        const topicMap = skillTopicMap.get(skillName)!;
        for (const topic of weakTopics) {
          const t = String(topic).trim();
          if (!t) continue;
          const existing = topicMap.get(t) || { correct: 0, total: 0 };
          existing.total += 1;
          topicMap.set(t, existing);
        }
      }
    }

    // Convert to comma-separated weak topics per skill (majority wrong)
    const result: Record<string, string[]> = {};
    for (const [skill, topicMap] of skillTopicMap.entries()) {
      const weakTopics: string[] = [];
      for (const [topic, counts] of topicMap.entries()) {
        // If all/majority wrong (total > 0 and correct < total/2), flag as weak
        // Since we only track wrong answers in weakTopicsIdentified, assume all tracked are wrong
        // Majority wrong = total questions in topic >= 1 and all tracked as wrong
        if (counts.total >= 1) {
          weakTopics.push(topic);
        }
      }
      if (weakTopics.length > 0) {
        result[skill] = weakTopics;
      }
    }
    return result;
  }, [historyList]);

  const isLoading = historyQuery.isLoading || analysisQuery.isLoading;

  if (isLoading) {
    return <GlobalLoader variant="section" label="Analyzing skill gap reports…" />;
  }

  // Empty state: no completed tests yet
  if (historyList.length === 0) {
    return (
      <div className="fade-in rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md p-6 sm:p-10 text-center shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-indigo-100 bg-indigo-50 text-[#2563EB] shadow-2xs">
          <Target className="h-6 w-6" />
        </div>
        <h2 className="text-lg sm:text-xl font-extrabold text-[#0F172A] tracking-tight mb-4">
          Attend a Skill Test to Generate Your Gap Analysis
        </h2>
        <Button
          pill
          variant="gradient"
          size="sm"
          onClick={() => onNavigateTo?.("test")}
        >
          Take a Skill Test
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-5 fade-in">
      {/* ── Top: Skills & Topic Focus (interactive 4-column expandable grid) ── */}
      <section
        aria-label="Skills and topic focus"
        className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md p-4 sm:p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-indigo-100/70">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] to-[#6366F1] text-white shadow-2xs">
              <LayoutGrid className="w-4 h-4" />
            </div>
            <h2 className="text-base font-extrabold text-[#0F172A]">Skills &amp; Topic Focus</h2>
            <span className="hidden sm:inline text-xs text-[#64748B] font-normal">Tap a skill to see what to restudy</span>
          </div>
          <span className="rounded-full bg-indigo-50 px-3 py-0.5 text-xs font-semibold text-indigo-600">
            {skills.length} skill{skills.length !== 1 ? "s" : ""} attempted
          </span>
        </div>

        {skills.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-8">
            Complete tests to build your interactive skill grid.
          </p>
        ) : (
          <div
            className={cn(
              "mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4",
              "stagger",
            )}
          >
            {skills.map((s, i) => {
              const score = Math.round(Number(s.score) || 0);
              const isOpen = expandedSkill === s.skill;
              return (
                <Fragment key={s.skill}>
                  {/* Skill card - elevated, clickable, brand-accents when active */}
                  <button
                    type="button"
                    onClick={() => setExpandedSkill(isOpen ? null : s.skill)}
                    aria-expanded={isOpen}
                    aria-controls={`skill-focus-drawer-${s.skill}`}
                    className={cn(
                      "group text-left rounded-2xl border bg-[#FFFFFF] p-4 shadow-xs transition-all duration-200",
                      "hover:shadow-[0_10px_24px_-12px_rgba(37,99,235,0.25)] hover:-translate-y-0.5",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/60 focus-visible:ring-offset-1",
                      isOpen
                        ? "border-[#2563EB] ring-1 ring-[#2563EB]/40"
                        : "border-[#E2E8F0] hover:border-slate-300",
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="min-w-0 text-sm font-bold text-slate-900 group-hover:text-[#2563EB] transition-colors">
                        <span className="block truncate">{s.skill}</span>
                      </p>
                      <ChevronDown
                        className={cn(
                          "h-4 w-4 shrink-0 mt-0.5 transition-transform duration-300",
                          isOpen
                            ? "rotate-180 text-[#2563EB]"
                            : "text-slate-400 group-hover:text-[#2563EB]",
                        )}
                      />
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-bold tabular-nums",
                          score >= 70
                            ? "border-[#EFF6FF] bg-[#EFF6FF] text-[#2563EB]"
                            : score >= 40
                              ? "border-violet-200 bg-violet-50 text-[#2563EB]"
                              : "border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]",
                        )}
                      >
                        {score}% accuracy
                      </span>
                      <span className="text-[10px] font-medium text-slate-400 tabular-nums">
                        {s.sessions} test{s.sessions === 1 ? "" : "s"}
                      </span>
                    </div>
                    <div
                      className={cn(
                        "mt-3 h-1.5 rounded-full overflow-hidden bg-slate-100",
                      )}
                    >
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] transition-all duration-500"
                        style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
                      />
                    </div>
                  </button>

                  {/* Topic-focus drawer: full-width panel slid down beneath the row.
                      Rendered at the row-end slot but always driven by the
                      clicked (open) card's data; key remounts it so the
                      slide-down transition runs at every switch. */}
                  {i === drawerAfterIdx && openCard && (
                    <div
                      key={`drawer-${openCard.skill}`}
                      id={`skill-focus-drawer-${openCard.skill}`}
                      className="sm:col-span-2 lg:col-span-4 slide-down"
                    >
                      <div className="overflow-hidden">
                        <div
                          className={cn(
                            "rounded-2xl border bg-[#FFFFFF] p-4 sm:p-5 shadow-xs",
                            drawerTopics.length > 0
                              ? "border-[#BFDBFE]/70"
                              : "border-[#EFF6FF]/70",
                          )}
                        >
                          <div className="flex items-center gap-2">
                            {drawerTopics.length > 0 ? (
                              <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] text-[#2563EB]">
                                <Focus className="w-4 h-4" />
                              </div>
                            ) : (
                              <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#EFF6FF] bg-[#EFF6FF] text-[#2563EB]">
                                <CheckCircle2 className="w-4 h-4 text-[#2563EB]" />
                              </div>
                            )}
                            <p className="text-sm font-bold text-slate-900">
                              {drawerTopics.length > 0 ? (
                                <>
                                  Focus topics to restudy in{" "}
                                  <span className="text-[#2563EB]">{openCard.skill}</span>
                                </>
                              ) : (
                                <>No focus topics for {openCard.skill} yet</>
                              )}
                            </p>
                          </div>

                          {drawerTopics.length === 0 ? (
                            <p className="mt-3 text-xs leading-relaxed text-slate-500">
                              This skill has not produced mistake-time topics yet. Score 70%+ in a retest to keep it a verified strength.
                            </p>
                          ) : (
                            <ul className="mt-3 space-y-2">
                              {drawerTopics.map((t) => (
                                <li
                                  key={t.topic}
                                  className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2"
                                >
                                  <span className="min-w-0 flex-1 truncate text-xs font-semibold text-slate-900">
                                    {t.topic}
                                  </span>
                                  <Badge size="xs" color="yellow">
                                    {t.mistakes} mistake{t.mistakes === 1 ? "" : "s"}
                                  </Badge>
                                  <Button
                                    size="sm"
                                    variant="secondary"
                                    icon={Target}
                                    onClick={() => onNavigateTo?.("test")}
                                    className="shrink-0 px-2.5 py-1 text-xs font-semibold text-[#2563EB]"
                                  >
                                    Retest
                                  </Button>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </Fragment>
              );
            })}
          </div>
        )}
      </section>

      {/* Strengths vs Priority Focus Areas (2-Column Split matching Career Score) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
          <div className="flex items-center gap-2.5 pb-3 border-b border-indigo-100/70">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100/80 text-emerald-700">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-extrabold text-[#0F172A]">Verified Strengths (70%+)</h3>
            <span className="ml-auto text-xs font-bold text-[#4F46E5]">{strengths.length} strong</span>
          </div>
          <div className="mt-4 space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
            {strengths.length === 0 ? (
              <p className="text-xs text-[#64748B] text-center py-6">Score 70%+ to unlock verified strengths.</p>
            ) : (
              strengths.map((s) => {
                const pct = Math.round(Number(s.score) || 0);
                return (
                  <div key={s.skill} className="flex items-center gap-3 rounded-xl border border-indigo-100/60 bg-indigo-50/35 px-3 py-2.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                    <span className="min-w-0 w-36 truncate text-xs font-bold text-[#0F172A]">{s.skill}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-indigo-100/70">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7]"
                        style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                      />
                    </div>
                    <span className="w-10 text-right text-xs font-extrabold text-[#0F172A] tabular-nums shrink-0">{pct}%</span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
          <div className="flex items-center gap-2.5 pb-3 border-b border-indigo-100/70">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-100/80 text-rose-600">
              <Focus className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-extrabold text-[#0F172A]">Priority Focus Areas (&lt; 70%)</h3>
            <span className="ml-auto text-xs font-bold text-[#4F46E5]">{focusSkills.length} to improve</span>
          </div>
          <div className="mt-4 space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
            {focusSkills.length === 0 ? (
              <p className="text-xs text-[#64748B] text-center py-6">No focus areas — all measured skills are strong!</p>
            ) : (
              focusSkills.map((s) => {
                const weakTopicsForSkill = skillWeakTopics[s.skill] || [];
                const pct = Math.round(Number(s.score) || 0);
                return (
                  <div key={s.skill} className="space-y-1.5 rounded-xl border border-indigo-100/60 bg-indigo-50/35 px-3 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                      <span className="min-w-0 flex-1 truncate text-xs font-bold text-[#0F172A]">{s.skill}</span>
                      <span className="text-xs font-extrabold text-[#0F172A] tabular-nums shrink-0">{pct}%</span>
                      <button
                        type="button"
                        onClick={() => onNavigateTo?.("test")}
                        className="rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-semibold text-indigo-600 hover:bg-indigo-100 transition-colors shrink-0 cursor-pointer"
                      >
                        Practice →
                      </button>
                    </div>
                    {weakTopicsForSkill.length > 0 && (
                      <p className="pl-6 text-[11px] text-[#475569]">
                        <span className="font-semibold text-indigo-600">Focus:</span> {weakTopicsForSkill.join(", ")}
                      </p>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Full Skill-Wise Accuracy */}
      <div className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
        <div className="flex items-center gap-2.5 pb-3 border-b border-indigo-100/70">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] to-[#6366F1] text-white shadow-2xs">
            <Radar className="w-4 h-4" />
          </div>
          <h3 className="text-sm font-extrabold text-[#0F172A]">Skill-Wise Accuracy Breakdown</h3>
          <Badge size="xs" color="indigo" className="ml-auto font-bold">
            {skills.length}
          </Badge>
        </div>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[400px] overflow-y-auto pr-1">
          {skills.length === 0 ? (
            <p className="text-xs text-[#64748B] text-center py-4 md:col-span-2">Complete tests to see skill accuracy.</p>
          ) : (
            skills.map((s: SkillAnalysisRow) => {
              const weakTopicsForSkill = skillWeakTopics[s.skill] || [];
              return (
                <div key={s.skill} className="rounded-2xl border border-indigo-100/70 bg-indigo-50/35 p-3.5 space-y-2 group">
                  <div className="flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-[#0F172A] truncate">{s.skill}</p>
                        <Badge size="xs" color={levelBadgeColor(Number(s.score) || 0)}>
                          {s.level || levelBadgeColor(Number(s.score) || 0)}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-[#64748B] mt-0.5">
                        {s.sessions} session{s.sessions === 1 ? "" : "s"} · {s.totalQuestions} questions
                      </p>
                      <ProgressBar value={Number(s.score) || 0} size="sm" color={toColor(Number(s.score) || 0)} className="mt-1.5" />
                    </div>
                    <span className="text-sm font-extrabold tabular-nums text-[#0F172A] shrink-0">
                      {Math.round(Number(s.score) || 0)}%
                    </span>
                  </div>
                  {weakTopicsForSkill.length > 0 && (
                    <p className="text-[11px] text-indigo-700 font-medium">
                      Focus: <span className="font-normal text-[#475569]">{weakTopicsForSkill.join(", ")}</span>
                    </p>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

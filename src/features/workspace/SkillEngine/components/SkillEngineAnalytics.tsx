"use client";
/**
 * Dedicated Skill Engine analytics board (Analytical Board).
 *
 * Tracks ONLY Skill Engine assessment data (scored skill tests):
 *  - role blueprint tiers (mustHave / goodToHave / bonusAdvanced + coreTopics)
 *  - score progress bar chart (stage-by-stage: 50% final exam + 50% avg skill tests)
 *  - completed test count, best/average scores
 *  - AI Recommendation Updates (actionable learning steps)
 *
 * It deliberately does not read cross-module Career Score data. Skills-wise
 * accuracy, strengths and focus areas live exclusively in the Gap Analysis
 * module, and the score history ledger lives in the Histories tab.
 */
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  BookOpenCheck,
  CalendarCheck,
  CheckCircle2,
  Layers,
  LineChart,
  Radar,
  Target,
  Trophy,
  Sparkles,
  Lightbulb,
  ArrowRight,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import { skillEngineService } from '@/services/skillEngine.service';
import { DataState } from '@/components/shared/DataState';
import { GlobalLoader } from '@/components/shared/GlobalLoader';
import { AdSlot } from '@/components/ads/AdSlot';
import type { SkillAnalysisRow } from '@/types';
import ScoreProgressBarChart from '@/features/workspace/SkillEngine/components/ScoreProgressBarChart';

/** Figure-like row used by the role blueprint card. */
interface BlueprintTier {
  key: string;
  label: string;
  color: 'red' | 'yellow' | 'green';
  skills: string[];
}

/** Stage progress data from the API. */
interface StageProgressData {
  stage: string;
  score: number;
  completed: boolean;
}

/** AI Recommendation steps for the learning path. */
const AI_RECOMMENDATION_STEPS = [
  {
    step: 1,
    title: "Master foundational concepts",
    description: "Focus on core topics in your must-have skills. Complete practice tests to build confidence.",
    icon: BookOpenCheck,
  },
  {
    step: 2,
    title: "Progress to intermediate architecture",
    description: "Tackle good-to-have skills with scenario-based questions. Review weak topics from past tests.",
    icon: Lightbulb,
  },
  {
    step: 3,
    title: "Practice targeted problem sets",
    description: "Take retests on focus areas. Aim for 70%+ to convert weaknesses into strengths.",
    icon: Target,
  },
  {
    step: 4,
    title: "Simulate final exam conditions",
    description: "Attempt timed mock assessments. Build stamina and accuracy for the 50-question final.",
    icon: Sparkles,
  },
  {
    step: 5,
    title: "Achieve mastery & unlock next stage",
    description: "Score 90%+ on essentials. Complete the mastery cycle to unlock advanced roadmap stages.",
    icon: ArrowRight,
  },
];

export default function SkillEngineAnalytics({ onNavigateTo }: { onNavigateTo?: (tab: 'test' | 'gaps') => void } = {}) {
  const analysisQuery = useQuery({
    queryKey: ['skill-engine-analysis', 20],
    queryFn: () => skillEngineService.getSkillAnalysis(20),
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 15,
    retry: 1,
  });

  // Role catalogue supplies the skill blueprint tiers (mustHave/goodToHave/
  // bonusAdvanced + coreTopics). It is read-only reference data, not scores.
  const rolesQuery = useQuery({
    queryKey: ['role-catalog'],
    queryFn: () => skillEngineService.getRoles(),
    staleTime: 1000 * 60 * 30,
    gcTime: 1000 * 60 * 60,
    retry: 1,
  });

  const analysis = analysisQuery.data;
  const roles = rolesQuery.data;
  const loading = analysisQuery.isLoading;
  const isError = analysisQuery.isError;

  const skills: SkillAnalysisRow[] = useMemo(
    () => (analysis?.skillAnalysis ?? []).slice().sort((a, b) => b.score - a.score),
    [analysis],
  );
  const avgAccuracy = skills.length
    ? Math.round(skills.reduce((sum, s) => sum + (Number(s.score) || 0), 0) / skills.length)
    : 0;

  // Stage progress data from API (50% final exam + 50% avg skill tests per stage)
  const stageProgress: StageProgressData[] = useMemo(
    () => (analysis as unknown as { stageProgress?: StageProgressData[] })?.stageProgress ?? [],
    [analysis],
  );

  // Blueprint for the target role (matching is case-insensitive; the role name
  // lives in the catalog exactly once).
  const blueprint = useMemo(() => {
    const candidates = Array.isArray(roles) ? roles : [];
    const wanted = String(analysis?.targetRole ?? '').trim().toLowerCase();
    const roleEntry =
      (wanted && candidates.find((r) => String(r.role ?? '').trim().toLowerCase() === wanted)) ||
      (wanted && candidates.find((r) => String(r.title ?? '').trim().toLowerCase() === wanted)) ||
      null;
    if (!roleEntry?.skillRequirements) return null;
    const req = roleEntry.skillRequirements;
    const tiers: BlueprintTier[] = [
      { key: 'mustHave', label: 'Must Have', color: 'red', skills: Array.isArray(req.mustHave) ? req.mustHave : [] },
      { key: 'goodToHave', label: 'Good to Have', color: 'yellow', skills: Array.isArray(req.goodToHave) ? req.goodToHave : [] },
      { key: 'bonusAdvanced', label: 'Bonus / Advanced', color: 'green', skills: Array.isArray(req.bonusAdvanced) ? req.bonusAdvanced : [] },
    ];
    return {
      role: String(roleEntry.role ?? roleEntry.title ?? analysis?.targetRole ?? ''),
      tiers,
      coreTopics: Array.isArray(roleEntry.coreTopics) ? roleEntry.coreTopics : [],
    };
  }, [roles, analysis?.targetRole]);

  // Measured-accuracy lookup for blueprint chips (keyed case-insensitively).
  const scoreBySkillKey = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of skills) map.set(String(s.skill).trim().toLowerCase(), Number(s.score) || 0);
    return map;
  }, [skills]);

  if (loading) {
    return <GlobalLoader variant="section" label="Loading skill analytics…" />;
  }

  if (isError && !analysis) {
    return (
      <DataState
        isError
        errorTitle="Could not load skill analytics"
        onRetry={() => {
          if (analysisQuery.isError) void analysisQuery.refetch();
        }}
      />
    );
  }

  // Single-test trigger: as soon as testCount >= 1, immediately render the analytical report
  const hasCompletedTests = Boolean(analysis?.totalSessions) || skills.length > 0;

  const completedStages = stageProgress.filter((s) => s.completed).length;

  if (!analysis || !hasCompletedTests) {
    return (
      <div className="space-y-6 fade-in">
        <div className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md p-6 sm:p-10 shadow-[0_8px_30px_rgba(99,102,241,0.06)] text-center">
          <EmptyState
            icon={Radar}
            title="No skill assessment data yet"
            description="Complete at least 1 Skill Engine test to build your analytics: role blueprint coverage, score progression, and focus areas."
            action={
              onNavigateTo ? (
                <Button pill variant="gradient" size="sm" icon={BookOpenCheck} onClick={() => onNavigateTo('test')}>
                  Take a Skill Test
                </Button>
              ) : undefined
            }
          />
          {blueprint && (
            <div className="mt-6 p-4 rounded-2xl border border-indigo-100/80 bg-gradient-to-br from-indigo-50/90 via-purple-50/75 to-white/90 text-left max-w-xl mx-auto">
              <p className="text-xs font-semibold text-[#0F172A] mb-2.5">
                Role blueprint for <span className="text-[#2563EB] font-bold">{blueprint.role}</span>
              </p>
              <div className="flex flex-wrap gap-1.5">
                {blueprint.tiers.filter((t) => t.skills.length > 0).map((tier) =>
                  tier.skills.slice(0, 12).map((s) => (
                    <Badge key={`${tier.key}-${s}`} size="xs" color={tier.color}>{s}</Badge>
                  )),
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 fade-in">
      {/* -- 4-Column Frosted KPI Strip + 1 Signature Gradient Card -- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 items-stretch">
        <div className="rounded-2xl border border-indigo-100/80 bg-white/90 backdrop-blur-md p-4 shadow-[0_8px_30px_rgba(99,102,241,0.06)] flex items-center gap-3.5 min-w-0">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] to-[#6366F1] text-white shadow-sm">
            <CalendarCheck className="h-5 w-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#475569] truncate">Completed Tests</p>
            <p className="text-2xl font-extrabold leading-tight text-[#0F172A] tabular-nums">{analysis.totalSessions}</p>
            <p className="truncate text-[11px] font-medium text-[#64748B]">Skill Engine sessions</p>
          </div>
        </div>

        <div className="rounded-2xl border border-indigo-100/80 bg-white/90 backdrop-blur-md p-4 shadow-[0_8px_30px_rgba(99,102,241,0.06)] flex items-center gap-3.5 min-w-0">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#8B5CF6] to-[#6D28D9] text-white shadow-sm">
            <LineChart className="h-5 w-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#475569] truncate">Avg Accuracy</p>
            <p className="text-2xl font-extrabold leading-tight text-[#0F172A] tabular-nums">{avgAccuracy}%</p>
            <p className="truncate text-[11px] font-medium text-[#64748B]">Across {skills.length} skills</p>
          </div>
        </div>

        <div className="rounded-2xl border border-indigo-100/80 bg-white/90 backdrop-blur-md p-4 shadow-[0_8px_30px_rgba(99,102,241,0.06)] flex items-center gap-3.5 min-w-0">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#16A34A] text-white shadow-sm">
            <Layers className="h-5 w-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#475569] truncate">Stages Passed</p>
            <p className="text-2xl font-extrabold leading-tight text-[#0F172A] tabular-nums">{completedStages}</p>
            <p className="truncate text-[11px] font-medium text-[#64748B]">50-mark benchmarks</p>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#2563EB] via-[#6D28D9] to-[#C026D3] p-4 text-white shadow-[0_10px_28px_rgba(109,40,217,0.24)] flex flex-col justify-between min-w-0">
          <svg
            aria-hidden
            viewBox="0 0 110 70"
            className="pointer-events-none absolute right-2 bottom-0 h-16 w-24 text-white/20"
            fill="none"
          >
            <rect x="26" y="42" width="12" height="28" rx="3" fill="currentColor" />
            <rect x="44" y="30" width="12" height="40" rx="3" fill="currentColor" />
            <rect x="62" y="18" width="12" height="52" rx="3" fill="currentColor" />
            <path d="M22 32 Q48 18 76 6" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
          </svg>
          <div className="relative z-10 flex items-center gap-2">
            <Trophy className="h-4 w-4 text-[#FBBF24] shrink-0" aria-hidden />
            <span className="text-xs font-bold text-white/95">Overall Skill Best</span>
          </div>
          <p className="relative z-10 mt-2 text-3xl font-extrabold leading-none tabular-nums">
            {analysis.bestScore}%
          </p>
        </div>
      </div>

      {/* -- Top Inline Ad Strip -- */}
      <AdSlot variant="inline-strip" slotId="analytics-top-strip" />

      {/* -- Row 1: Score Progress Bar Chart (left) + Role Blueprint (right) -- */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ScoreProgressBarChart data={stageProgress} />

        {/* -- Role blueprint tiers from the catalog -- */}
        <div className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
          <div className="flex items-center justify-between pb-3 border-b border-indigo-100/70">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#6D28D9] to-[#A855F7] text-white shadow-2xs">
                <Target className="w-4 h-4" />
              </div>
              <h3 className="text-base font-extrabold text-[#0F172A]">Role Blueprint</h3>
            </div>
            {blueprint ? (
              <span className="rounded-full bg-indigo-50 px-3 py-0.5 text-xs font-semibold text-indigo-600">
                {blueprint.role}
              </span>
            ) : null}
          </div>
          <div className="mt-4 space-y-3 max-h-[380px] overflow-y-auto pr-1">
            {!blueprint ? (
              <p className="text-xs text-[#64748B] py-6 text-center">
                {analysis.targetRole
                  ? `Set "${analysis.targetRole}" as target and the blueprint will map your tested skills against its must-have / good-to-have tiers.`
                  : 'Choose a target role to see its skill requirements broken into must-have, good-to-have and advanced tiers.'}
              </p>
            ) : (
              blueprint.tiers.map((tier) => (
                <div key={tier.key} className="p-3.5 rounded-2xl border border-indigo-100/70 bg-indigo-50/40">
                  <div className="flex items-center justify-between mb-2">
                    <Badge size="xs" color={tier.color}>{tier.label}</Badge>
                    <span className="text-[11px] text-[#64748B] font-semibold">{tier.skills.length} skills</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {tier.skills.length === 0 ? (
                      <span className="text-[11px] text-[#64748B]">None defined</span>
                    ) : (
                      tier.skills.slice(0, 14).map((s) => {
                        const measured = scoreBySkillKey.get(s.trim().toLowerCase());
                        return (
                          <span
                            key={`${tier.key}-${s}`}
                            className={cn(
                              'text-[11px] px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 border font-semibold',
                              measured != null
                                ? 'bg-white text-[#2563EB] border-indigo-200 shadow-2xs'
                                : 'bg-white/80 text-[#475569] border-indigo-100/80',
                            )}
                          >
                            {measured != null && <CheckCircle2 className="w-3 h-3 text-[#16A34A]" />} {s}
                            {measured != null && <span className="font-bold">{Math.round(measured)}%</span>}
                          </span>
                        );
                      })
                    )}
                  </div>
                </div>
              ))
            )}
            {blueprint && blueprint.coreTopics.length > 0 && (
              <div className="p-3.5 rounded-2xl border border-indigo-100/70 bg-indigo-50/40">
                <p className="text-[10px] font-bold text-[#4F46E5] uppercase tracking-wider mb-2">Core Topics</p>
                <div className="flex flex-wrap gap-1.5">
                  {blueprint.coreTopics.slice(0, 16).map((t) => (
                    <Badge key={t} size="xs" color="indigo">{t}</Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* -- Row 2: AI Recommendation Updates -- */}
      <div className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-indigo-100/70">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B5CF6] to-[#D946EF] text-white shadow-2xs">
              <Lightbulb className="w-4 h-4" />
            </div>
            <h3 className="text-base font-extrabold text-[#0F172A]">AI Recommendation Updates</h3>
          </div>
          <span className="rounded-full bg-indigo-50 px-3 py-0.5 text-xs font-semibold text-indigo-600">
            Personalized path
          </span>
        </div>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {AI_RECOMMENDATION_STEPS.map((step) => (
            <div
              key={step.step}
              className="group flex flex-col justify-between rounded-2xl border border-indigo-100/70 bg-gradient-to-br from-indigo-50/60 via-purple-50/40 to-white/90 p-4 transition-all hover:border-indigo-200 hover:shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#4F46E5] border border-indigo-100 shadow-2xs">
                    <step.icon className="w-4 h-4" aria-hidden />
                  </span>
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-600">
                    Step {step.step}
                  </span>
                </div>
                <p className="text-sm font-bold text-[#0F172A]">{step.title}</p>
                <p className="mt-1 text-xs text-[#475569] leading-relaxed">{step.description}</p>
              </div>
              {onNavigateTo && (
                <button
                  type="button"
                  onClick={() => onNavigateTo('test')}
                  className="mt-3 inline-flex items-center gap-1 self-start rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-semibold text-indigo-600 hover:bg-indigo-100 transition-colors cursor-pointer"
                >
                  Practice <ArrowRight className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
"use client";

import { useCallback, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  CircleDashed,
  Compass,
  Lock,
  RefreshCw,
  ShieldCheck,
  Trophy,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/Progress';
import { GlobalLoader } from '@/components/shared/GlobalLoader';
import { cn } from '@/lib/cn';
import toast from 'react-hot-toast';
import { apiErrorMessage } from '@/lib/http';
import { PRACTICE_PASS_SCORE } from '@/lib/testConfig';
import { skillEngineService } from '@/services/skillEngine.service';

import TargetRolePractice, { type TargetRolePracticeStart } from './TargetRolePractice';
import type { SkillEngineSubpage } from './SkillEngineTabs';
import type { SkillTestSessionPayload, TargetRoleCurriculumCategory } from '@/types';

export interface RoadmapSectionProps {
  onNavigateTo?: (subpage: SkillEngineSubpage) => void;
}

const CATEGORY_BADGE: Record<TargetRoleCurriculumCategory, { color: 'accent' | 'purple' | 'info' }> = {
  mustHave: { color: 'accent' },
  coreTopics: { color: 'purple' },
  goodToHave: { color: 'info' },
};

/**
 * Main Target Role Roadmap (CORE RULE 2).
 *
 * The full start-to-end curriculum for the target role, exactly as curated
 * in the blueprint - read-only, never truncated by the user's fed skills,
 * never deleted or overwritten by a test result. Each topic carries its own
 * practice benchmark ledger: 50% in an untimed practice test progresses the
 * topic. Official Skill Skill Scores live exclusively in the Skill Test
 * Area, linked at the bottom.
 */
export default function RoadmapSection({ onNavigateTo }: RoadmapSectionProps) {
  const queryClient = useQueryClient();
  const [practice, setPractice] = useState<TargetRolePracticeStart | null>(null);
  const [startingTopic, setStartingTopic] = useState<string | null>(null);

  const roadmap = useQuery({
    queryKey: ['target-role-roadmap'],
    queryFn: () => skillEngineService.getTargetRoleRoadmap(),
    staleTime: 1000 * 60 * 10,
  });

  const invalidateRoadmap = useCallback((): void => {
    void queryClient.invalidateQueries({ queryKey: ['target-role-roadmap'] });
  }, [queryClient]);

  const startTopic = useCallback(async (topic: string, category: TargetRoleCurriculumCategory): Promise<void> => {
    setStartingTopic(topic);
    try {
      const res = await skillEngineService.startPracticeTest({ topic });
      if ('resumed' in res) {
        // Resolve the personalized recovery payload (questions + saved picks).
        const session = await skillEngineService.getSession(res.sessionId);
        const payload = session as SkillTestSessionPayload;
        const initialAnswers: Record<number, number> = {};
        for (const { questionId, selected } of payload.savedAnswers ?? []) {
          if (typeof questionId === 'number' && typeof selected === 'number') initialAnswers[questionId] = selected;
        }
        setPractice({
          sessionId: res.sessionId,
          skill: res.skill,
          category,
          role: res.role,
          questions: payload.questions ?? [],
          initialAnswers,
        });
      } else {
        setPractice({
          sessionId: res.sessionId,
          skill: res.skill,
          category,
          role: res.config.role,
          questions: res.questions,
        });
      }
    } catch (e) {
      toast.error(await apiErrorMessage(e));
    } finally {
      setStartingTopic(null);
    }
  }, []);

  const retryPractice = useCallback((): void => {
    const current = practice;
    setPractice(null);
    if (current) void startTopic(current.skill, current.category);
  }, [practice, startTopic]);

  const data = roadmap.data;
  if (roadmap.isLoading && !data) {
    return <GlobalLoader label="Loading your Target Role curriculum…" />;
  }

  if (!data) {
    return (
      <div className="rounded-3xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 sm:p-12 shadow-xs text-center flex flex-col items-center gap-3">
        <div className="w-12 h-12 rounded-2xl border border-[#EFF6FF] bg-[#EFF6FF] flex items-center justify-center">
          <Compass className="w-6 h-6 text-[#2563EB]" />
        </div>
        <h3 className="text-base font-bold text-slate-900">No target role set</h3>
        <p className="text-xs text-slate-500 max-w-sm">
          The Target Role curriculum derives from your profile&apos;s target role. Set one in your profile
          settings to unlock the full start-to-end roadmap.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {practice ? (
        <TargetRolePractice
          key={practice.sessionId}
          start={practice}
          onSettled={() => invalidateRoadmap()}
          onRetry={retryPractice}
          onClose={() => setPractice(null)}
        />
      ) : (
        <>
          {/* Target Role Full Final Evaluation (CORE RULE 5: 80% Pass Threshold) */}
          <div
            className={cn(
              "rounded-[20px] border p-5 sm:p-7 shadow-[0_8px_30px_rgba(99,102,241,0.06)]",
              data.fullEvaluation?.passed
                ? "bg-white/90 backdrop-blur-md border-emerald-200/80"
                : "bg-gradient-to-br from-indigo-50/90 via-purple-50/75 to-white/90 border-indigo-100/80"
            )}
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div
                  className={cn(
                    "w-12 h-12 rounded-full flex items-center justify-center shrink-0 shadow-sm",
                    data.fullEvaluation?.passed
                      ? "bg-gradient-to-br from-emerald-500 to-teal-500 text-white"
                      : "bg-gradient-to-br from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white"
                  )}
                >
                  {data.fullEvaluation?.passed ? (
                    <Trophy className="w-6 h-6" />
                  ) : data.fullEvaluation?.attempted ? (
                    <AlertTriangle className="w-6 h-6" />
                  ) : (
                    <Award className="w-6 h-6" />
                  )}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-extrabold text-[#0F172A]">
                      Target Role Full Final Evaluation (50 Marks)
                    </h3>
                    {data.fullEvaluation?.passed ? (
                      <Badge color="green" size="sm" className="gap-1 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Role Mastery Achieved & Completed
                      </Badge>
                    ) : data.fullEvaluation?.attempted ? (
                      <Badge color="yellow" size="sm" className="gap-1 font-semibold">
                        <AlertTriangle className="w-3.5 h-3.5" /> Evaluation Pending - Scored {data.fullEvaluation.score}% (80% Required)
                      </Badge>
                    ) : (
                      <Badge color="accent" size="sm" className="font-semibold">
                        80% Pass Threshold
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-[#475569] mt-1 leading-relaxed max-w-2xl">
                    {data.fullEvaluation?.passed ? (
                      <span>
                        Verified Mastery: Scored <strong>{data.fullEvaluation.marksObtained} Marks ({data.fullEvaluation.score}%)</strong>.
                        Your full curriculum mastery for <strong>{data.targetRole}</strong> is certified and synchronized to your Career Score.
                      </span>
                    ) : data.fullEvaluation?.attempted ? (
                      <span>
                        Attempted: Scored <strong>{data.fullEvaluation.marksObtained} Marks ({data.fullEvaluation.score}%)</strong>.
                        An <strong>80% score (40/50 Marks)</strong> is required to pass and verify role mastery. Review the unmastered modules highlighted below and retake the evaluation.
                      </span>
                    ) : (
                      <span>
                        Comprehensive 50-mark final evaluation assessing all <strong>{data.totalTopics}</strong> topics
                        in <strong>{data.targetRole}</strong>. Scoring ≥80% officially validates Role Mastery and directly powers your Career Score.
                      </span>
                    )}
                  </p>
                </div>
              </div>
              <div className="flex w-full sm:w-auto items-center gap-2.5 self-start lg:self-center shrink-0">
                <Button
                  variant={data.fullEvaluation?.passed ? "secondary" : "gradient"}
                  onClick={() => {
                    sessionStorage.setItem('careersphere.autoStartFinalRole', data.targetRole);
                    onNavigateTo?.('test');
                  }}
                  className="w-full sm:w-auto"
                >
                  {data.fullEvaluation?.passed ? (
                    <>
                      <RefreshCw className="w-4 h-4 mr-1.5" /> Retake Evaluation
                    </>
                  ) : (
                    <>
                      <Trophy className="w-4 h-4 mr-1.5 whitespace-nowrap" />
                      <span className="sm:hidden">Start Final Evaluation</span>
                      <span className="hidden sm:inline">Start Full Final Evaluation (50 Marks · 80% to Pass)</span>
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>

          <div className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge color="accent" className="gap-1"><Compass className="w-3 h-3" /> Main Target Role Roadmap</Badge>
                  <Badge color="gray">{data.totalTopics} topics · start-to-end</Badge>
                </div>
                <h2 className="text-lg font-extrabold text-[#0F172A] mt-2">{data.targetRole}</h2>
                <p className="text-xs text-[#64748B] mt-1 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-[#4F46E5]" />
                  Full permanent curriculum - read-only, never truncated by your skills and never overwritten
                  by test results.
                </p>
              </div>
              <div className="flex flex-col items-end gap-2">
                <div className="flex flex-wrap justify-end gap-2">
                  <Badge color={data.passedTopics > 0 ? 'success' : 'gray'} className="gap-1">
                    <Trophy className="w-3 h-3" /> {data.passedTopics}/{data.totalTopics} topics ≥ {PRACTICE_PASS_SCORE}%
                  </Badge>
                  {averageScoreBadge(data.testedTopics, data.totalTopics)}
                </div>
                <span className="text-[10px] text-[#64748B]">
                  Practice is a {PRACTICE_PASS_SCORE}% benchmark - official scores live in the Skill Test Area.
                </span>
              </div>
            </div>
          </div>

          {data.sections.map((section) => {
            const passedInSection = section.topics.filter((t) => t.practice.passed).length;
            const attemptedInSection = section.topics.filter((t) => t.practice.attempts > 0).length;
            return (
              <div key={section.category} className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)] space-y-4">
                <div className="pb-3 border-b border-indigo-100/70">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge color={CATEGORY_BADGE[section.category].color}>{section.label}</Badge>
                      <span className="text-xs text-[#64748B]">{section.description}</span>
                    </div>
                    <Badge color="gray">
                      {passedInSection}/{section.topics.length} · {attemptedInSection} attempted
                    </Badge>
                  </div>
                  <ProgressBar
                    value={section.topics.length > 0 ? (passedInSection / section.topics.length) * 100 : 0}
                    size="xs"
                    color={passedInSection > 0 ? 'success' : 'accent'}
                    className="mt-3"
                    label={`${section.label} benchmark coverage`}
                  />
                </div>
                <div>
                  <ul className="divide-y divide-indigo-100/60">
                    {section.topics.map((topic) => (
                      <TopicRow
                        key={topic.key}
                        topic={topic}
                        globalOrder={topic.order + 1}
                        starting={startingTopic === topic.topic}
                        disabled={startingTopic !== null}
                        onStart={() => void startTopic(topic.topic, topic.category)}
                      />
                    ))}
                    {section.topics.length === 0 && (
                      <li className="py-4 text-xs text-[#64748B]">No topics in this section for the current blueprint.</li>
                    )}
                  </ul>
                </div>
              </div>
            );
          })}

          <div className="rounded-2xl border border-indigo-100/80 bg-white/90 backdrop-blur-md p-4 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[#64748B] flex items-center gap-2">
                <Lock className="w-3.5 h-3.5 shrink-0 text-indigo-400" />
                Practice results update ONLY the {PRACTICE_PASS_SCORE}% benchmark above.
                Official 100-score mastery loop and the Final Test run in the Skill Test Area.
              </p>
              <Button
                size="sm"
                variant="ai"
                onClick={() => onNavigateTo?.('test')}
              >
                <BookOpen className="w-3.5 h-3.5" /> Go to Skill Test Area
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function averageScoreBadge(tested: number, total: number) {
  if (tested === 0) {
    return (
      <Badge color="gray" className="gap-1">
        <CircleDashed className="w-3 h-3" /> {total} topics ready for practice
      </Badge>
    );
  }
  return (
    <Badge color="success" className="gap-1">
      <CheckCircle2 className="w-3 h-3" /> {tested}/{total} topics attempted
    </Badge>
  );
}

function TopicRow({
  topic,
  globalOrder,
  starting,
  disabled,
  onStart,
}: {
  topic: {
    key: string;
    topic: string;
    practice: {
      bestScore: number;
      attempts: number;
      passed: boolean;
      passedAt: string | null;
      lastScore: number | null;
      lastAttemptAt: string | null;
    };
  };
  globalOrder: number;
  starting: boolean;
  disabled: boolean;
  onStart: () => void;
}) {
  const attempted = topic.practice.attempts > 0;
  return (
    <li className={cn(
      "flex flex-wrap items-center gap-3 py-3 transition-colors rounded-xl px-3 min-w-0",
      !topic.practice.passed && attempted ? "bg-indigo-50/50 border border-indigo-100/80 my-1" : "hover:bg-indigo-50/30"
    )}>
      <span className="text-[11px] tabular-nums font-bold text-[#64748B] w-6 shrink-0">{globalOrder}.</span>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="text-sm font-bold text-[#0F172A] truncate min-w-0">{topic.topic}</p>
          {!topic.practice.passed && (
            <Badge color={attempted ? "yellow" : "gray"} size="xs" className="font-semibold shrink-0">
              {attempted ? "Needs Practice (< 80%)" : "Unmastered"}
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2 mt-1 flex-wrap">
          {topic.practice.passed ? (
            <Badge color="green" size="sm" className="gap-1 shrink-0"><CheckCircle2 className="w-3 h-3" /> Benchmark met</Badge>
          ) : attempted ? (
            <Badge color="yellow" size="sm" className="gap-1 shrink-0"><RefreshCw className="w-3 h-3" /> Retake to reach {PRACTICE_PASS_SCORE}%</Badge>
          ) : (
            <Badge color="gray" size="sm" className="gap-1 shrink-0"><RefreshCw className="w-3 h-3" /> Not attempted</Badge>
          )}
          {attempted && (
            <span className="text-[11px] text-[#64748B] truncate min-w-0">
              Best {topic.practice.bestScore}% · {topic.practice.attempts} {topic.practice.attempts === 1 ? 'attempt' : 'attempts'}
              {topic.practice.lastScore !== null && topic.practice.lastScore !== topic.practice.bestScore
                ? ` · last ${topic.practice.lastScore}%`
                : ''}
            </span>
          )}
        </div>
        {attempted && (
          <ProgressBar
            value={topic.practice.bestScore}
            size="xs"
            color={topic.practice.passed ? 'success' : 'accent'}
            className="mt-2 max-w-xs"
            label={`${topic.topic} practice benchmark`}
          />
        )}
      </div>
      <Button
        size="sm"
        variant={attempted ? "secondary" : "ai"}
        isLoading={starting}
        disabled={disabled && !starting}
        onClick={onStart}
        className="shrink-0 text-xs font-semibold"
      >
        {topic.practice.passed ? 'Re-attend Practice' : 'Practice →'}
      </Button>
    </li>
  );
}

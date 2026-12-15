"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  AlertTriangle,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Flag,
  Gauge,
  History,
  LayoutGrid,
  ListChecks,
  RefreshCw,
  RotateCcw,
  Timer,
  Trophy,
  Target,
  XCircle,
  Hourglass,
  Zap,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar, CircularProgress } from '@/components/ui/Progress';
import { cn } from '@/lib/cn';
import { SKILL_ENGINE_ITEM_MASTER_SCORE } from '@/lib/testConfig';
import { GlobalLoader } from '@/components/shared/GlobalLoader';
import TestCountdown from './TestCountdown';
import useAssessmentFocus from '@/hooks/useAssessmentFocus';
import toast from 'react-hot-toast';
import { apiErrorMessage } from '@/lib/http';
import { skillEngineService } from '@/services/skillEngine.service';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/stores/auth-store';
import { useGamifyStore } from '@/stores/gamify-store';
import { useRouter } from 'next/navigation';
import { CurriculumAndFinalTest } from './CurriculumAndFinalTest';
import { SkillTestInitModal, type InitStage } from './SkillTestInitModal';
import { useActiveSessionStore } from '@/stores/active-session-store';
import type {
  SkillMistakeRow,
  SkillPerformanceRow,
  SkillTestConfig,
  SkillTestHistoryEntry,
  SkillTestQuestionView,
  SkillTestResult,
  SkillTestStartPayload,
  SkillRoadmapView,
} from '@/types';

/* Phase-3 skill tests: strictly sequential 30-question individual tests driven
 * by the persisted Initial Skill Roadmap, then a 50-question final assessment.
 * The server decides which skill is next and derives every status from
 * persisted records - the client never picks a skill, difficulty or length.
 * Refresh-safe: an in-progress session recovers from the backend and PATCH
 * keeps every in-flight selection saved. */
const STORE_PREFIX = 'careersphere.skilltest.session';
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

import type { SkillEngineSubpage } from '@/features/workspace/SkillEngine/components/SkillEngineTabs';

export type { SkillEngineSubpage };

export interface TestSectionProps {
  onNavigateTo?: (subpage: SkillEngineSubpage) => void;
}

export default function TestSection({ onNavigateTo }: TestSectionProps) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const testContainerRef = useRef<HTMLDivElement>(null);

  // ── Roadmap state (GET is read-only; generation is an explicit action) ──
  const roadmapQuery = useQuery<SkillRoadmapView | null>({
    queryKey: ['initial-skill-roadmap'],
    queryFn: () => skillEngineService.getRoadmap().then((r) => r?.roadmap ?? null),
    staleTime: 1000 * 60 * 2,
    gcTime: 1000 * 60 * 30,
    retry: 1,
  });
  const roadmap = roadmapQuery.data ?? null;

  // ── Progressive Roadmap Tracks (Per-User Sequential Roadmap Architecture) ──
  const tracksQuery = useQuery({
    queryKey: ['skill-roadmap-tracks'],
    queryFn: () => skillEngineService.getRoadmapTracks(),
    staleTime: 1000 * 60 * 2,
    gcTime: 1000 * 60 * 30,
    retry: 1,
  });
  const tracksData = tracksQuery.data;
  const roadmapTracks = tracksData?.tracks ?? [];
  const userDefaultRoleId = tracksData?.userDefaultRoleId ?? "1";
  const userDefaultRoleName = tracksData?.userDefaultRoleName ?? roadmap?.targetRole ?? "Full Stack Developer";
  const userProfileSkills = tracksData?.userProfileSkills ?? [];
  const all76Roles = tracksData?.allRoles ?? [];

  const autoInitRef = useRef(false);
  // Auto-initialize roadmap if the user has NO stage roadmaps persisted at
  // all (Stage 1 generation otherwise lives in GET /api/skill-roadmap/tracks,
  // which builds Stage 1 from the full profile skill list). Gating on
  // roadmapTracks prevents racing against the stage auto-generation.
  useEffect(() => {
    if (!roadmapQuery.isLoading && !tracksQuery.isLoading && !roadmap && roadmapTracks.length === 0 && !autoInitRef.current) {
      autoInitRef.current = true;
      const t = setTimeout(() => {
        void skillEngineService.generateInitialRoadmap().then((res) => {
          void queryClient.invalidateQueries({ queryKey: ['initial-skill-roadmap'] });
          if (res?.roadmap) {
            toast.success(`Skill tests ready: ${(res.roadmap.items ?? []).length} assessments available`);
          }
        }).catch(() => {});
      }, 0);
      return () => clearTimeout(t);
    }
  }, [roadmapQuery.isLoading, tracksQuery.isLoading, roadmap, roadmapTracks.length, queryClient]);

  // ── Session state ────────────────────────────────────────────
  const [phase, setPhase] = useState<'setup' | 'taking' | 'results'>('setup');
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [sessionCfg, setSessionCfg] = useState<SkillTestConfig | null>(null);
  const [questions, setQuestions] = useState<SkillTestQuestionView[]>([]);
  const [idx, setIdx] = useState(0);
  /** questionId -> selected option index. */
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [flagged, setFlagged] = useState<Set<number>>(() => new Set());
  const [testDuration, setTestDuration] = useState(0);
  /** Bumped whenever the countdown must re-arm (start / extend-time / recovery). */
  const [timeVersion, setTimeVersion] = useState(0);
  /** Urgent countdown state (<=10s left); drives the progress bar color only. */
  const [timerUrgent, setTimerUrgent] = useState(false);
  const [starting, setStarting] = useState(false);
  const [activeSkillId, setActiveSkillId] = useState<string | null>(null);
  /** Unique Stage ID (InitialSkillRoadmap.id) of the session in flight, so
   *  retakes and recoveries stay scoped to the exact stage they began in. */
  const [activeStageRoadmapId, setActiveStageRoadmapId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [extending, setExtending] = useState(false);
  const [result, setResult] = useState<SkillTestResult | null>(null);
  const [history, setHistory] = useState<SkillTestHistoryEntry[]>([]);
  const [skillPerf, setSkillPerf] = useState<SkillPerformanceRow[]>([]);
  const [diffScores, setDiffScores] = useState<Record<string, number>>({});
  const [mistakeData, setMistakeData] = useState<SkillMistakeRow[]>([]);
  const startEpochRef = useRef<number | null>(null);

  // ── Staged Initialization Progress & Deduplication ──
  const [initStage, setInitStage] = useState<InitStage>(1);
  const [initSkill, setInitSkill] = useState<string>('');
  const [initError, setInitError] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState<boolean>(false);
  const [retryFn, setRetryFn] = useState<(() => void) | null>(null);
  const initLockRef = useRef<boolean>(false);
  // Ref indirection so the custom-test retry registration can reference the
  // callback declared later in this component (react-hooks/immutability).
  const customTestFnRef = useRef<((args: {
    skill: string; count: number; testType: string; isFinal: boolean; isCustom: boolean; cardId: string;
  }) => Promise<void>) | null>(null);

  const [_historyLoading, setHistoryLoading] = useState(false);

  const loadHistory = useCallback(async (): Promise<void> => {
    try {
      setHistoryLoading(true);
      const h = await skillEngineService.getTestHistory(50);
      if (Array.isArray(h)) setHistory(h);
    } catch { /* history is decorative */ } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    skillEngineService.getTestHistory(50)
      .then((h) => { if (mounted && Array.isArray(h)) setHistory(h); })
      .catch(() => { /* history is decorative */ });
    return () => { mounted = false; };
  }, []);

  const answeredCount = Object.keys(answers).length;
  const progressPct = questions.length ? Math.round(((idx + 1) / questions.length) * 100) : 0;

  // ── Server-scored result (single source of truth) ────────────
  const score = result?.score ?? 0;
  const correct = result?.correct ?? 0;
  const wrong = result?.wrong ?? 0;
  const unanswered = result?.unanswered ?? 0;
  const xpEarned = result?.xpEarned ?? 0;
  const review = useMemo(() => (Array.isArray(result?.review) ? result.review : []), [result]);
  const timeUsed = result?.timeSpent ?? null;
  const verdict = score >= 90 ? 'Outstanding!' : score >= 80 ? 'Excellent!' : score >= 60 ? 'Good Job!' : score >= 40 ? 'Keep Practicing' : 'Needs Practice';

  const perTopic = useMemo(() => {
    const map: Record<string, { correct: number; total: number }> = {};
    review.forEach((r) => {
      const key = r.topic || 'General';
      map[key] = map[key] || { correct: 0, total: 1 };
      map[key].total += 1;
      if (r.isCorrect) map[key].correct += 1;
    });
    return map;
  }, [review]);

  const persistActiveSession = (id: number): void => {
    try { sessionStorage.setItem(`${STORE_PREFIX}.active`, JSON.stringify({ id })); } catch { /* ignore */ }
  };
  const readActiveSession = (): { id: number | string } | null => {
    try {
      const raw = sessionStorage.getItem(`${STORE_PREFIX}.active`);
      if (!raw) return null;
      if (raw.startsWith('{')) return JSON.parse(raw) as { id: number | string };
      return { id: raw };
    } catch { return null; }
  };
  const clearActiveSession = (): void => {
    try { sessionStorage.removeItem(`${STORE_PREFIX}.active`); } catch { /* ignore */ }
  };

  const enterTaking = useCallback((payload: SkillTestStartPayload): void => {
    setSessionId(payload.sessionId);
    setSessionCfg(payload.config ?? null);
    setQuestions(payload.questions || []);
    const timeLimit = payload.config?.timeLimitSec ?? 900;
    setAnswers({});
    setFlagged(new Set());
    setIdx(0);
    setResult(null);
    setTestDuration(timeLimit);
    setTimeVersion((v) => v + 1);
    setTimerUrgent(false);
    startEpochRef.current = Date.now();
    setPhase('taking');
    setIsInitializing(false);
    setInitError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Register active session in centralized store
    const testSkill = payload.config?.skill || 'Skill Assessment';
    useActiveSessionStore.getState().registerSession({
      type: 'skill_test',
      id: payload.sessionId,
      title: `${testSkill} (${payload.questions?.length || 30} Qs)`,
      onTerminate: async () => {
        if (payload.sessionId) {
          try {
            await skillEngineService.saveInFlightAnswers(
              payload.sessionId,
              [],
              startEpochRef.current ? Math.round((Date.now() - startEpochRef.current) / 1000) : 0,
            );
          } catch {
            /* ignore */
          }
        }
      },
    });
  }, []);

  // ── Start the next sequential test (server picks the skill) ──
  // Retakes continue inside the SAME stage: the in-flight stage ID captured
  // at start/recovery time wins over the ambiguous "active" roadmap.
  const startSequential = async (target?: { itemOrder?: number }): Promise<void> => {
    if (initLockRef.current || starting) return;
    initLockRef.current = true;
    setStarting(true);
    const targetSkillName = roadmap?.targetRole ? `${roadmap.targetRole} Assessment` : 'Skill Assessment';
    setInitSkill(targetSkillName);
    setInitError(null);
    setIsInitializing(true);
    setInitStage(1); // 1. Initializing your assessment...

    try {
      setInitStage(2); // 2. Preparing skill questions...
      const payload = await skillEngineService.startSequentialTest({
        roadmapId: activeStageRoadmapId ?? roadmap?.roadmapId,
        itemOrder: target?.itemOrder,
      });
      setActiveStageRoadmapId(
        activeStageRoadmapId ?? (roadmap?.roadmapId ? Number(roadmap.roadmapId) : null),
      );

      setInitStage(3); // 3. Validating your test session...
      let finalPayload = payload as SkillTestStartPayload & { resumed?: boolean; skill?: string };
      if (payload && 'resumed' in payload && payload.resumed) {
        if (payload.questions && payload.questions.length > 0) {
          finalPayload = payload;
        } else {
          const recovered = await skillEngineService.getSession(payload.sessionId);
          finalPayload = {
            sessionId: payload.sessionId,
            questions: recovered.questions || [],
            config: {
              skill: recovered.session?.skill ?? payload.skill,
              role: recovered.session?.role ?? roadmap?.targetRole ?? null,
              difficulty: recovered.session?.difficulty ?? 'Mixed',
              totalQuestions: recovered.session?.totalQuestions,
              timeLimitSec: recovered.session?.totalQuestions ? recovered.session.totalQuestions * 30 : 900,
              deadline: recovered.session?.deadline ?? null,
              extensionUsed: recovered.session?.extensionUsed,
              extensionSeconds: recovered.session?.extensionSeconds,
            },
          } as SkillTestStartPayload;
        }
      }

      if (!finalPayload?.questions?.length) {
        throw new Error('No questions available for the next skill yet. Try again shortly.');
      }

      setInitStage(4); // 4. Loading your assessment...
      persistActiveSession(finalPayload.sessionId);
      enterTaking(finalPayload);
      const cfg = finalPayload.config as { skill?: string; itemOrder?: number; total?: number } | undefined;
      toast.success(`Now testing: ${cfg?.skill ?? finalPayload.config?.skill ?? ''} (${(cfg?.itemOrder ?? 0) + 1}/${cfg?.total ?? roadmap?.totalItems ?? '?'})`);
      await queryClient.invalidateQueries({ queryKey: ['initial-skill-roadmap'] });
    } catch (err) {
      const msg = apiErrorMessage(err, 'Could not start the next skill test.');
      setInitError(msg);
      setRetryFn(() => () => void startSequential(target));
      toast.error(msg);
    } finally {
      setStarting(false);
      setTimeout(() => {
        initLockRef.current = false;
      }, 500);
    }
  };

  // ── Start an individual skill test scoped to its OWN Stage roadmap ID ──
  const handleStartIndividualTest = async (trackId: string, skillId: string | number, skillName: string): Promise<void> => {
    if (initLockRef.current || activeSkillId !== null) return;
    initLockRef.current = true;
    const idStr = String(skillId);
    setActiveSkillId(idStr);
    setActiveStageRoadmapId(Number(trackId) || null);
    setInitSkill(skillName);
    setInitError(null);
    setIsInitializing(true);
    setInitStage(1); // 1. Initializing your assessment...

    try {
      setInitStage(2); // 2. Preparing skill questions...
      const payload = await skillEngineService.startSequentialTest({
        roadmapId: Number(trackId) || undefined,
        skill: skillName,
        skillName,
        skillId: Number(skillId),
      });

      setInitStage(3); // 3. Validating your test session...
      let finalPayload = payload as SkillTestStartPayload & { resumed?: boolean; skill?: string };
      if (payload && 'resumed' in payload && payload.resumed) {
        if (payload.questions && payload.questions.length > 0) {
          finalPayload = payload;
        } else {
          const recovered = await skillEngineService.getSession(payload.sessionId);
          finalPayload = {
            sessionId: payload.sessionId,
            questions: recovered.questions || [],
            config: {
              skill: recovered.session?.skill ?? payload.skill ?? skillName,
              role: recovered.session?.role ?? roadmap?.targetRole ?? null,
              difficulty: recovered.session?.difficulty ?? 'Mixed',
              totalQuestions: recovered.session?.totalQuestions,
              timeLimitSec: recovered.session?.totalQuestions ? recovered.session.totalQuestions * 30 : 900,
              deadline: recovered.session?.deadline ?? null,
              extensionUsed: recovered.session?.extensionUsed,
              extensionSeconds: recovered.session?.extensionSeconds,
            },
          } as SkillTestStartPayload;
        }
      }

      if (!finalPayload?.questions?.length) {
        throw new Error(`No questions available for "${skillName}" yet. Try again shortly.`);
      }

      setInitStage(4); // 4. Loading your assessment...
      persistActiveSession(finalPayload.sessionId);
      enterTaking(finalPayload);
      const cfg = finalPayload.config as { skill?: string; itemOrder?: number; total?: number } | undefined;
      toast.success(`Now testing: ${cfg?.skill ?? finalPayload.config?.skill ?? skillName} (${(cfg?.itemOrder ?? 0) + 1}/${cfg?.total ?? roadmap?.totalItems ?? '?'})`);
      await queryClient.invalidateQueries({ queryKey: ['initial-skill-roadmap'] });
    } catch (err) {
      const msg = apiErrorMessage(err, `Could not start test for ${skillName}.`);
      setInitError(msg);
      setRetryFn(() => () => void handleStartIndividualTest(trackId, skillId, skillName));
      toast.error(msg);
    } finally {
      setActiveSkillId(null);
      setTimeout(() => {
        initLockRef.current = false;
      }, 500);
    }
  };

  // ── Start a stage's Finalized 50-Mark Exam (scoped to that stage's ID) ──
  const startFinalAssessment = async (roadmapId?: number, targetRole?: string): Promise<void> => {
    if (initLockRef.current || starting) return;
    initLockRef.current = true;
    setStarting(true);
    setActiveStageRoadmapId(roadmapId ?? null);
    const finalRole = targetRole || roadmap?.targetRole || 'Full Stack Developer';
    setInitSkill(`Finalized 50-Mark Exam: ${finalRole}`);
    setInitError(null);
    setIsInitializing(true);
    setInitStage(1); // 1. Initializing your assessment...

    try {
      setInitStage(2); // 2. Preparing skill questions...
      const payload = await skillEngineService.startFinalAssessment(
        targetRole || roadmap?.targetRole || undefined,
        roadmapId,
      );

      setInitStage(3); // 3. Validating your test session...
      if (!payload?.questions?.length) {
        throw new Error('Not enough questions available for the final assessment yet. Try again shortly.');
      }

      setInitStage(4); // 4. Loading your assessment...
      persistActiveSession(payload.sessionId);
      enterTaking(payload);
      toast.success(`Final Assessment started - ${payload.questions.length} questions!`);
      await queryClient.invalidateQueries({ queryKey: ['initial-skill-roadmap'] });
      await queryClient.invalidateQueries({ queryKey: ['skill-roadmap-tracks'] });
    } catch (err) {
      const msg = apiErrorMessage(err, 'Could not start the final assessment.');
      setInitError(msg);
      setRetryFn(() => () => void startFinalAssessment(roadmapId, targetRole));
      toast.error(msg);
    } finally {
      setStarting(false);
      setTimeout(() => {
        initLockRef.current = false;
      }, 500);
    }
  };

  // ── Start custom-built skill test from the Multi-Skill Builder ──
  const handleStartCustomTest = useCallback(async ({
    skill,
    count,
    testType,
    isFinal,
    isCustom,
    cardId,
  }: {
    skill: string;
    count: number;
    testType: string;
    isFinal: boolean;
    isCustom: boolean;
    cardId: string;
  }): Promise<void> => {
    if (initLockRef.current || activeSkillId !== null) return;
    initLockRef.current = true;
    setActiveSkillId(cardId);
    setActiveStageRoadmapId(null);
    setInitSkill(`${skill} (${count} Questions)`);
    setInitError(null);
    setIsInitializing(true);
    setInitStage(1);

    try {
      setInitStage(2);
      const payload = await skillEngineService.startCustomSkillTest({
        skill,
        count,
        testType,
        isFinal,
        isCustom,
        role: roadmap?.targetRole ?? undefined,
      });

      setInitStage(3);
      if (!payload?.questions?.length) {
        throw new Error(`No questions available for "${skill}" yet. Try another skill.`);
      }

      setInitStage(4);
      persistActiveSession(payload.sessionId);
      enterTaking(payload);
      toast.success(`Starting ${testType} for ${skill} (${payload.questions.length} Questions)`);
      await queryClient.invalidateQueries({ queryKey: ['skill-engine-test-history'] });
    } catch (err) {
      const msg = apiErrorMessage(err, `Could not start test for ${skill}.`);
      setInitError(msg);
      setRetryFn(() => () => void customTestFnRef.current?.({ skill, count, testType, isFinal, isCustom, cardId }));
      toast.error(msg);
    } finally {
      setActiveSkillId(null);
      setTimeout(() => {
        initLockRef.current = false;
      }, 500);
    }
  }, [activeSkillId, roadmap?.targetRole, enterTaking, queryClient]);

  // Keep the retry ref pointing at the latest callback instance.
  useEffect(() => {
    customTestFnRef.current = handleStartCustomTest;
  }, [handleStartCustomTest]);

  // ── First-run roadmap: save chosen skills to the profile, then let the
  // tracks query synchronize Stage 1 with exactly those skills. ──
  const handleSyncProfileSkills = useCallback(
    async ({ targetRoleName, skills }: { targetRoleName: string; skills: string[] }) => {
      await authService.updateProfile({
        target_role: targetRoleName,
        current_skills: skills.map((name) => ({ name, level: "Beginner" })),
      });
      await useAuthStore.getState().fetchProfile();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['skill-roadmap-tracks'] }),
        queryClient.invalidateQueries({ queryKey: ['initial-skill-roadmap'] }),
        queryClient.invalidateQueries({ queryKey: ['target-role-roadmap'] }),
      ]);
    },
    [queryClient],
  );

  // ── Auto-start roadmap evaluation or custom test handed off from Gap Analysis ──
  useEffect(() => {
    try {
      const autoStartRole = sessionStorage.getItem('careersphere.autoStartFinalRole');
      if (autoStartRole && phase === 'setup') {
        sessionStorage.removeItem('careersphere.autoStartFinalRole');
        const timer = setTimeout(() => {
          void handleStartCustomTest({
            skill: autoStartRole,
            count: 50,
            testType: 'Roadmap Evaluation',
            isFinal: true,
            isCustom: false,
            cardId: `role-eval-${autoStartRole.toLowerCase()}`,
          });
        }, 50);
        return () => clearTimeout(timer);
      }

      const customTestRaw = sessionStorage.getItem('careersphere.startCustomTest');
      if (customTestRaw && phase === 'setup') {
        sessionStorage.removeItem('careersphere.startCustomTest');
        try {
          const cfg = JSON.parse(customTestRaw);
          const timer = setTimeout(() => {
            void handleStartCustomTest({
              skill: cfg.skill || 'Mixed',
              count: cfg.count || 10,
              testType: cfg.testType || 'Custom User Skill Test',
              isFinal: Boolean(cfg.isFinal),
              isCustom: true,
              cardId: `custom-test-${Date.now()}`,
            });
          }, 50);
          return () => clearTimeout(timer);
        } catch { /* ignore */ }
      }
    } catch { /* ignore */ }
  }, [phase, handleStartCustomTest]);

  const enterResults = (payload: SkillTestResult): void => {
    clearActiveSession();
    useActiveSessionStore.getState().unregisterSession();
    setResult(payload);
    setSkillPerf(Array.isArray(payload?.skillPerformance) ? payload.skillPerformance : []);
    setDiffScores(payload?.difficultyScores && typeof payload.difficultyScores === 'object' ? payload.difficultyScores : {});
    setMistakeData(Array.isArray(payload?.mistakeAnalysis) ? payload.mistakeAnalysis : []);
    // Rebuild question view from the review so the answer cards stay readable
    if (Array.isArray(payload?.review) && payload.review.length > 0) {
      setQuestions(payload.review.map((r, i) => ({
        id: r.questionId,
        index: r.index ?? i,
        question: r.question,
        options: r.options || [],
        difficulty: r.difficulty || sessionCfg?.difficulty || 'Medium',
        topic: r.topic || r.skill || 'General',
      })));
    }
    setPhase('results');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    void loadHistory();
    void queryClient.invalidateQueries({ queryKey: ['initial-skill-roadmap'] });
    void queryClient.invalidateQueries({ queryKey: ['skill-roadmap-tracks'] });
    void queryClient.invalidateQueries({ queryKey: ['gap-analysis-reports'] });
    void queryClient.invalidateQueries({ queryKey: ['skill-engine-test-history'] });
    void queryClient.invalidateQueries({ queryKey: ['skill-engine-analysis'] });
    void queryClient.invalidateQueries({ queryKey: ['career-score'] });
    void queryClient.invalidateQueries({ queryKey: ['overview-performance'] });
  };

  // Submit once - the backend scores and stores; duplicates are idempotent.
  const finish = useCallback(async (): Promise<void> => {
    if (submitting || !sessionId) return;
    setSubmitting(true);
    try {
      const payload = await skillEngineService.submitTest(sessionId, {
        answers: Object.entries(answers).map(([questionId, selected]) => ({
          questionId: Number(questionId),
          selected,
        })),
        timeSpent: startEpochRef.current ? Math.round((Date.now() - startEpochRef.current) / 1000) : null,
      });
      if (payload?.alreadySubmitted) {
        toast('This test was already submitted - showing the stored result.', { icon: 'ℹ️' });
      }
      if (payload?.roadmapUpdate?.applied) {
        toast.success(
          payload.pass
            ? 'Skill mastered - roadmap item completed at 100%!'
            : `Result saved - retake this skill to reach ${SKILL_ENGINE_ITEM_MASTER_SCORE}%.`,
        );
      }
      if (payload?.adaptiveRoadmap?.created) {
        toast.success(`Focus topics regenerated - custom skill-test roadmap updated to v${payload.adaptiveRoadmap.version}.`, { duration: 4500 });
      }
      // Refresh the gamify snapshot so the sidebar updates immediately.
      useGamifyStore.getState().refreshProgress().catch(() => {});
      enterResults(payload);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not submit the test. Your answers are safe - retry.'));
    } finally {
      setSubmitting(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submitting, sessionId, answers]);

  // Recover an interrupted session after refresh (backend is the source of truth)
  const [recovering, setRecovering] = useState(() => {
    try { return Boolean(readActiveSession()); } catch { return false; }
  });
  useEffect(() => {
    const active = readActiveSession();
    if (!active) return;
    skillEngineService.getSession(active.id)
      .then((payload) => {
        if (payload?.session?.status === 'in_progress' && Array.isArray(payload.questions) && payload.questions.length > 0) {
          setSessionId(payload.session.sessionId);
          // Restore the exact stage this session belongs to (answers.roadmapId).
          const recoveredStageId = Number(payload.session.roadmapId);
          setActiveStageRoadmapId(Number.isInteger(recoveredStageId) && recoveredStageId > 0 ? recoveredStageId : null);
          setSessionCfg({
            skill: payload.session.skill,
            role: payload.session.role,
            difficulty: payload.session.difficulty ?? 'Mixed',
            totalQuestions: payload.session.totalQuestions,
            deadline: payload.deadline ?? null,
            extensionUsed: payload.extensionUsed,
            extensionSeconds: payload.extensionSeconds,
          } as SkillTestConfig);
          setQuestions(payload.questions);
          const saved: Record<number, number> = {};
          for (const { questionId, selected } of payload.savedAnswers || []) saved[questionId] = selected;
          setAnswers(saved);
          setFlagged(new Set());
          setIdx(0);
          setResult(null);
          // Remaining time comes from the authoritative deadline.
          const deadlineMs = payload.session.deadline ? new Date(payload.session.deadline).getTime() : 0;
          const remaining = deadlineMs ? Math.max(0, Math.round((deadlineMs - Date.now()) / 1000)) : 0;
          setTestDuration(remaining);
          setTimeVersion((v) => v + 1);
          setTimerUrgent(false);
          startEpochRef.current = Date.now();
          setPhase('taking');
          useActiveSessionStore.getState().registerSession({
            type: 'skill_test',
            id: payload.session.sessionId,
            title: `${payload.session.skill || 'Skill Assessment'} (${payload.questions.length} Qs)`,
            onTerminate: async () => {
              if (payload.session?.sessionId) {
                try {
                  await skillEngineService.saveInFlightAnswers(
                    payload.session.sessionId,
                    [],
                    startEpochRef.current ? Math.round((Date.now() - startEpochRef.current) / 1000) : 0,
                  );
                } catch {
                  /* ignore */
                }
              }
            },
          });
          if (payload.expired) toast.error('This test ran out of time - submit what you have or start a new one.');
          else toast('Recovered your in-progress test after refresh.', { icon: '🔄' });
        } else if (payload?.session?.status === 'submitted') {
          clearActiveSession();
          enterResults(payload.session as SkillTestResult);
        } else {
          clearActiveSession();
        }
      })
      .catch(() => { clearActiveSession(); })
      .finally(() => setRecovering(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Persist in-flight selections (debounced PATCH) ───────────
  useEffect(() => {
    if (phase !== 'taking' || !sessionId) return;
    const t = window.setTimeout(() => {
      skillEngineService
        .saveInFlightAnswers(
          sessionId,
          Object.entries(answers).map(([questionId, selected]) => ({ questionId: Number(questionId), selected })),
          startEpochRef.current ? Math.round((Date.now() - startEpochRef.current) / 1000) : 0,
        )
        .catch(() => { /* drafts are best-effort */ });
    }, 700);
    return () => window.clearTimeout(t);
  }, [answers, phase, sessionId]);

  const select = (oi: number): void => {
    if (phase !== 'taking') return;
    const q = questions[idx];
    if (!q || oi >= (q.options || []).length) return;
    setAnswers(a => ({ ...a, [q.id]: oi }));
  };
  const toggleFlag = (): void => {
    if (phase !== 'taking') return;
    const qid = questions[idx]?.id;
    if (!qid) return;
    setFlagged(f => {
      const n = new Set(f);
      if (n.has(qid)) n.delete(qid); else n.add(qid);
      return n;
    });
  };
  const goPrev = (): void => {
    if (phase !== 'taking') return;
    setIdx(i => Math.max(0, i - 1));
  };
  const goNext = (): void => {
    if (phase !== 'taking') return;
    setIdx(i => Math.min(questions.length - 1, i + 1));
  };
  const goTo = (i: number): void => {
    if (phase !== 'taking') return;
    setIdx(Math.max(0, Math.min(questions.length - 1, i)));
  };

  // Unanswered questions are allowed - the backend scores them as wrong.
  const submit = (): void => {
    const skipped = questions.length - answeredCount;
    if (skipped > 0) {
      toast(`${skipped} question(s) will be marked wrong. Answer them or submit anyway.`, { icon: '⚠️' });
    }
    finish();
  };

  const newTest = (): void => {
    clearActiveSession();
    useActiveSessionStore.getState().unregisterSession();
    setSessionId(null);
    setSessionCfg(null);
    setQuestions([]);
    setAnswers({});
    setFlagged(new Set());
    setIdx(0);
    setResult(null);
    setActiveStageRoadmapId(null);
    setPhase('setup');
  };

  const backToHome = () => {
    router.push('/dashboard');
  };

  const extendTime = async (): Promise<void> => {
    if (extending || !sessionId) return;
    setExtending(true);
    try {
      const res = await skillEngineService.extendTime(sessionId);
      const deadlineMs = res.deadline ? new Date(res.deadline).getTime() : Date.now() + res.extensionSeconds * 1000;
      const remaining = Math.max(0, Math.round((deadlineMs - Date.now()) / 1000));
      setTestDuration(remaining);
      setTimeVersion((v) => v + 1);
      setTimerUrgent(false);
      setSessionCfg((c) => (c ? { ...c, extensionUsed: true, extensionSeconds: res.extensionSeconds } : c));
      toast.success(`Time extended by ${Math.round(res.extensionSeconds / 60)} minutes.`);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Time extension is unavailable for this session.'));
    } finally {
      setExtending(false);
    }
  };

  // ── Effects ──────────────────────────────────────────────────────────
  // Auto-submit exactly once when the countdown leaf reports timeout.
  const timeoutSubmittedRef = useRef(false);
  const handleTimeOut = useCallback((): void => {
    if (timeoutSubmittedRef.current) return;
    timeoutSubmittedRef.current = true;
    toast.error('Time up! Submitting your test...');
    void finish();
  }, [finish]);
  useEffect(() => {
    if (phase === 'setup') timeoutSubmittedRef.current = false;
  }, [phase]);

  // Tab-switch / blur guard: arms only while a test is being taken.
  const { violations: focusViolations } = useAssessmentFocus({
    active: phase === 'taking',
    onViolation: useCallback(() => {
      toast('Tab switch detected - return to this test window. The timer keeps running.', { icon: '🛡️' });
    }, []),
  });

  useEffect(() => {
    if (phase !== 'taking') return;
    const onKey = (e: KeyboardEvent): void => {
      const q = questions[idx];
      if (e.key >= '1' && e.key <= String(Math.min(6, q?.options?.length || 4))) {
        const oi = Number(e.key) - 1;
        if (q && oi < (q.options || []).length) select(oi);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault(); goPrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault(); goNext();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (idx < questions.length - 1) goNext(); else submit();
      } else if (e.key === 'f' || e.key === 'F') {
        toggleFlag();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, idx, questions, answers, flagged]);

  // Confetti loads off the critical path: the dynamic import keeps the
  // canvas-confetti module out of the SkillEngine chunk entirely.
  useEffect(() => {
    if (phase !== 'results' || score < 70) return;
    let cancelled = false;
    const t = window.setTimeout(() => {
      void import('canvas-confetti').then(({ default: confetti }) => {
        if (cancelled) return;
        confetti({ particleCount: 140, spread: 75, origin: { y: 0.6 } });
      });
    }, 250);
    return () => { cancelled = true; window.clearTimeout(t); };
  }, [phase, score]);

  const currentQ = questions[idx];
  const currentAnswer = currentQ ? answers[currentQ.id] : undefined;
  const cfgLabel = sessionCfg
    ? `${sessionCfg.skill === 'mixed' ? 'Mixed Marathon' : sessionCfg.skill === 'final-assessment' ? 'Final Assessment' : sessionCfg.skill}${sessionCfg.role ? ` · ${sessionCfg.role}` : ''}`
    : 'Skill Test';
  const best = history.length > 0 ? history.reduce((m, h) => Math.max(m, h.score || 0), 0) : 0;
  const extensionAvailable = phase === 'taking' && !sessionCfg?.extensionUsed && testDuration > 0;

  if (recovering && phase === 'setup') {
    return (
      <div className="space-y-5 fade-in">
        <GlobalLoader variant="section" label="Recovering your test…" />
      </div>
    );
  }

  return (
    <div className="space-y-5 fade-in">
      <SkillTestInitModal
        isOpen={isInitializing}
        stage={initStage}
        skillName={initSkill}
        error={initError}
        onRetry={retryFn ?? undefined}
        onCancel={() => {
          setIsInitializing(false);
          setInitError(null);
          initLockRef.current = false;
        }}
      />
      <AnimatePresence mode="wait">
        {phase === 'setup' && (
          <motion.div
            key="setup"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y:  0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25 }}
            className="space-y-5"
          >
            <CurriculumAndFinalTest
              userDefaultRoleId={userDefaultRoleId}
              userDefaultRoleName={userDefaultRoleName}
              userProfileSkills={userProfileSkills}
              all76Roles={all76Roles}
              roadmapTracks={roadmapTracks}
              onStartIndividualTest={(trackId, skillTestId, skillName) => {
                void handleStartIndividualTest(trackId, skillTestId, skillName);
              }}
              onStart50MarkFinalTest={(trackId, targetRole) => {
                void startFinalAssessment(Number(trackId) || undefined, targetRole);
              }}
              onAppendNewTrack={async (newTrack) => {
                await skillEngineService.appendRoadmapTrack(newTrack);
                await queryClient.invalidateQueries({ queryKey: ['skill-roadmap-tracks'] });
                await queryClient.invalidateQueries({ queryKey: ['initial-skill-roadmap'] });
              }}
              onSyncProfileSkills={handleSyncProfileSkills}
              isLoading={tracksQuery.isLoading}
            />
          </motion.div>
        )}
        {phase === 'taking' && questions.length > 0 && (
          <motion.div
            ref={testContainerRef}
            key="taking"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y:  0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25 }}
            className="space-y-5"
          >
            {/* Status bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md px-4 py-3.5 sm:px-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
              <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
                <Badge color="accent" className="gap-1"><BookOpen className="w-3 h-3" /> {cfgLabel}</Badge>
                {sessionCfg?.isFinal && <Badge color="yellow" size="sm">Final · {roadmap?.targetRole || sessionCfg.role}</Badge>}
                {focusViolations > 0 && (
                  <Badge color="yellow" size="sm">{focusViolations} focus {focusViolations === 1 ? 'violation' : 'violations'}</Badge>
                )}
                <span className="text-sm text-[#64748B] tabular-nums whitespace-nowrap">Q <span className="text-[#0F172A] font-bold">{idx + 1}</span>/{questions.length}</span>
              </div>
              <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                <span className="text-xs text-[#64748B] flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-[#4F46E5]" /> <span className="font-bold text-[#0F172A] tabular-nums">{answeredCount}</span>{' '}/{questions.length} answered</span>
                <span className="text-xs text-[#64748B] flex items-center gap-1.5"><Flag className="w-3.5 h-3.5 text-amber-500" /> <span className="tabular-nums font-semibold">{flagged.size}</span></span>
                {extensionAvailable && (
                  <button type="button" onClick={extendTime} disabled={extending}
                    className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-100 inline-flex items-center gap-1 disabled:opacity-50 cursor-pointer">
                    <Hourglass className="w-3.5 h-3.5" /> {extending ? 'Extending…' : 'Extend Time'}
                  </button>
                )}
                {testDuration > 0 && (
                  <TestCountdown
                    durationSec={testDuration}
                    resetKey={timeVersion}
                    onTimeout={handleTimeOut}
                    onUrgent={setTimerUrgent}
                  />
                )}
                {testDuration === 0 && (
                  <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-600">Untimed</span>
                )}
              </div>
            </div>
            <ProgressBar value={progressPct} size="md" color={timerUrgent ? 'danger' : 'accent'} className="rounded-full" />

            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr),290px] gap-5 items-start">
              {/* Question card */}
              <div className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md p-4 sm:p-6 lg:p-8 shadow-[0_8px_30px_rgba(99,102,241,0.06)] min-w-0">
                <div className="flex items-start justify-between gap-3 mb-5 flex-wrap">
                  <div className="flex flex-wrap gap-2">
                    <Badge color="gray" size="sm">{currentQ?.difficulty || 'Medium'}</Badge>
                    {currentQ?.topic && <Badge color="accent" size="sm">{currentQ.topic}</Badge>}
                  </div>
                  <button type="button" onClick={toggleFlag} className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border transition-colors shrink-0 cursor-pointer', currentQ && flagged.has(currentQ.id) ? 'border-amber-200 bg-amber-50 text-amber-700' : 'border-indigo-100 bg-white/90 text-[#475569] hover:text-indigo-700 hover:bg-indigo-50/70')}>
                    <Flag className="w-3.5 h-3.5" /> {currentQ && flagged.has(currentQ.id) ? 'Flagged for review' : 'Mark for review'}
                  </button>
                </div>
                <h3 className="text-lg sm:text-xl font-extrabold text-[#0F172A] leading-snug mb-6 break-words min-w-0 whitespace-pre-line font-sans">{currentQ?.question}</h3>
                <div className="space-y-3">
                  {(currentQ?.options || []).map((opt, oi) => {
                    const chosen = currentAnswer === oi;
                    return (
                      <button key={oi} type="button" onClick={() => { select(oi); }}
                        className={cn('group w-full flex items-start gap-3.5 p-3.5 sm:p-4 rounded-2xl border text-left transition-all min-w-0 cursor-pointer', chosen ? 'border-2 border-indigo-500 bg-indigo-50/75 shadow-sm' : 'border border-indigo-100/80 bg-white/75 hover:border-indigo-300 hover:bg-indigo-50/35')}>
                        <span className={cn('w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-xs font-bold transition-colors mt-0.5', chosen ? 'bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white shadow-xs' : 'border border-indigo-200 bg-white text-[#475569] group-hover:border-indigo-400')}>
                          {LETTERS[oi]}
                        </span>
                        <span className="text-sm font-medium text-[#0F172A] leading-snug break-words min-w-0 flex-1 pt-0.5">{opt}</span>
                        {chosen && <CheckCircle2 className="w-5 h-5 text-[#4F46E5] ml-auto shrink-0 mt-0.5" />}
                      </button>
                    );
                  })}
                </div>
                {/* Footer nav */}
                <div className="flex flex-wrap items-center justify-between gap-3 mt-6 pt-5 border-t border-indigo-100/70">
                  <Button variant="secondary" size="sm" onClick={goPrev} disabled={idx === 0}>
                    <ArrowLeft className="w-4 h-4" /> Previous
                  </Button>
                  <div className="flex items-center gap-2">
                    <Button variant="secondary" size="sm" onClick={toggleFlag} className={cn(currentQ && flagged.has(currentQ.id) ? 'border-amber-200 text-amber-700 bg-amber-50' : '')}>
                      <Flag className="w-3.5 h-3.5" /> {currentQ && flagged.has(currentQ.id) ? 'Flagged' : 'Flag'}
                    </Button>
                    {idx < questions.length - 1 ? (
                      <Button variant="gradient" size="sm" onClick={goNext}>Next <ArrowRight className="w-4 h-4" /></Button>
                    ) : (
                      <Button variant="gradient" size="sm" onClick={submit} disabled={submitting}><ListChecks className="w-4 h-4" /> {submitting ? 'Submitting…' : 'Submit Test'}</Button>
                    )}
                  </div>
                </div>
                <p className="text-[11px] text-[#64748B] mt-4 text-center break-words">Keyboard shortcuts: 1–6 select · ←/→ navigate · F flag · Enter next · scoring is computed server-side</p>
              </div>

              {/* Palette */}
              <div className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md p-4 sm:p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)] lg:sticky lg:top-4 space-y-4 min-w-0">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-extrabold text-[#0F172A] flex items-center gap-2"><LayoutGrid className="w-4 h-4 text-[#4F46E5]" /> Question Palette</p>
                  <button type="button" onClick={newTest} className="text-xs text-[#64748B] hover:text-rose-600 inline-flex items-center gap-1 cursor-pointer font-semibold"><RotateCcw className="w-3 h-3" /> Quit</button>
                </div>
                <div className="grid grid-cols-5 sm:grid-cols-6 lg:grid-cols-5 gap-2 max-h-56 sm:max-h-72 overflow-y-auto pr-1">
                  {questions.map((q, i) => {
                    const answered = answers[q.id] !== undefined;
                    const isCurrent = i === idx;
                    const isFlagged = flagged.has(q.id);
                    return (
                      <button key={q.id || i} type="button" onClick={() => goTo(i)}
                        className={cn('relative h-10 rounded-xl border text-sm font-bold transition-all tabular-nums cursor-pointer', isCurrent ? 'border-transparent bg-gradient-to-br from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white shadow-sm' : answered ? isFlagged ? 'border-amber-200 bg-amber-50 text-amber-700' : 'border-indigo-200 bg-indigo-50 text-indigo-700' : isFlagged ? 'border-amber-200 bg-amber-50/70 text-amber-700' : 'border-indigo-100/80 bg-white/80 text-[#64748B] hover:border-indigo-300')}>
                        {i + 1}
                        {isFlagged && <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-[#F59E0B] border border-white" />}
                      </button>
                    );
                  })}
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px] text-[#64748B]">
                  <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full border border-indigo-200 bg-indigo-100" /> Answered</span>
                  <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full border border-amber-300 bg-amber-100" /> Flagged</span>
                  <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-gradient-to-r from-[#2563EB] to-[#A855F7]" /> Current</span>
                  <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full border border-indigo-100 bg-white" /> Unanswered</span>
                </div>
                <p className="text-[10px] text-[#64748B] leading-relaxed border-t border-indigo-100/70 pt-3">
                  Your selections are saved automatically - a refresh brings you right back with every answer intact.
                </p>
              </div>
            </div>
          </motion.div>
        )}
        {phase === 'results' && questions.length > 0 && (
          <motion.div
            key="results"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y:  0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25 }}
            className="space-y-6 pb-4"
          >
            {/* Hero score */}
            <div className="relative overflow-hidden rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md p-6 sm:p-10 text-center shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
              <div className="absolute -right-24 -top-24 h-56 w-56 rounded-full bg-indigo-400/15 blur-3xl pointer-events-none" aria-hidden />
              <div className="absolute -left-24 -bottom-24 h-56 w-56 rounded-full bg-purple-400/15 blur-3xl pointer-events-none" aria-hidden />
              <div className="relative flex flex-col items-center">
                <CircularProgress value={score} size={140} strokeWidth={12} label="Score" color="accent" />
                <h2 className="mt-4 text-2xl sm:text-3xl font-extrabold text-[#0F172A] leading-snug">{verdict}</h2>
                <p className="text-sm text-[#475569] mt-1">
                  {correct}/{result?.totalQuestions || questions.length} correct · {timeUsed !== null && timeUsed !== undefined ? `${timeUsed}s used` : 'untimed'} · {cfgLabel} · scored on the server
                </p>
                {result?.deadlinePassed && (
                  <Badge color="yellow" className="gap-1 mt-2"><AlertTriangle className="w-3 h-3" /> Submitted after the deadline - answers still scored</Badge>
                )}
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {result?.isFinal ? (
                    <Trophy className="invisible w-0 h-0" aria-hidden />
                  ) : result?.pass ? (
                    <Badge color="green" className="gap-1"><CheckCircle2 className="w-3 h-3" /> Skill mastered - roadmap item completed at 100%</Badge>
                  ) : (
                    <Badge color="yellow" className="gap-1"><AlertTriangle className="w-3 h-3" /> Score below {SKILL_ENGINE_ITEM_MASTER_SCORE}% - retake this test to close the mastery loop</Badge>
                  )}
                  {score >= 60 && <Badge color="green" className="gap-1"><Award className="w-3 h-3" /> Proficiency Badge Earned</Badge>}
                  <Badge color="yellow" className="gap-1"><Zap className="w-3 h-3" /> +{xpEarned} XP</Badge>
                  {best > 0 && <Badge color="accent" className="gap-1"><Trophy className="w-3 h-3" /> Personal Best: {best}%</Badge>}
                  {result?.alreadySubmitted && <Badge color="gray">Stored result (duplicate submit blocked)</Badge>}
                </div>
                {/* 50-Mark Final Test Score & Verification Card */}
                {Boolean(sessionCfg?.isFinal || result?.isFinal || questions.length === 50 || sessionCfg?.testType?.includes('Final') || sessionCfg?.testType === 'Roadmap Evaluation') && (
                  <div className="mt-5 max-w-lg w-full rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/90 via-purple-50/75 to-white/95 p-5 text-center shadow-xs">
                    <div className="flex items-center justify-center gap-2 mb-2">
                      <Trophy className="w-5 h-5 text-[#4F46E5]" />
                      <span className="text-sm font-extrabold text-[#0F172A] uppercase tracking-wide">
                        50-Mark Final Test Assessment Result
                      </span>
                    </div>
                    <div className="text-3xl font-extrabold text-[#2563EB] font-mono my-1.5">
                      {correct} / 50 Marks
                      <span className="text-base font-semibold text-[#64748B] ml-2">({score}%)</span>
                    </div>
                    <div className="mt-2.5 flex justify-center">
                      <Badge
                        color={score >= 80 ? 'green' : 'yellow'}
                        size="md"
                        className="text-xs font-semibold px-3 py-1"
                      >
                        {score >= 80 ? (
                          <span className="flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Passed & Mastery Verified (≥80%)
                          </span>
                        ) : (
                          <span className="flex items-center gap-1.5">
                            <AlertTriangle className="w-4 h-4 text-amber-600" /> Needs Practice - Score ≥ 80% Required to Pass
                          </span>
                        )}
                      </Badge>
                    </div>
                    <p className="text-xs text-[#475569] mt-3">
                      This score immediately updates your <strong>Skill Score</strong> average and master <strong>Career Score</strong>.
                    </p>
                  </div>
                )}
                {/* Gap analysis note (persisted per-test / comprehensive) */}
                {result?.gapAnalysis && (
                  <div className="mt-4 max-w-lg rounded-2xl border border-indigo-100 bg-indigo-50/60 px-4 py-3 text-left">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 mb-1">
                      {result.gapAnalysis.type === 'comprehensive' ? 'Comprehensive Gap Analysis' : 'Per-Test Gap Analysis'} · v{result.gapAnalysis.version}
                    </p>
                    <p className="text-xs text-[#475569] leading-relaxed">{result.gapAnalysis.summary}</p>
                  </div>
                )}
                {/* Regenerated focus topics + backend AI suggestions (auto on every submit) */}
                {result?.aiGapSuggestions && (result.aiGapSuggestions.focusPlan.length > 0 || result.aiGapSuggestions.recommendations.length > 0) && (
                  <div className="mt-3 max-w-xl rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50/85 via-purple-50/65 to-white/90 px-4 py-3.5 text-left">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 mb-2 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-purple-600" /> Regenerated Focus Topics
                      <Badge color="gray" size="xs">{result.aiGapSuggestions.usedAI ? 'engine + AI' : 'deterministic engine'}</Badge>
                    </p>
                    {result.aiGapSuggestions.focusPlan.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {result.aiGapSuggestions.focusPlan.slice(0, 6).map((f, i) => (
                          <Badge key={`${f.skill}-${f.concept}-${i}`} color={f.status === 'weak' ? 'yellow' : 'gray'} size="sm">
                            {f.skill} → {f.concept} ({f.score}%)
                          </Badge>
                        ))}
                      </div>
                    )}
                    {result.aiGapSuggestions.recommendations.length > 0 && (
                      <ul className={cn('space-y-1.5', result.aiGapSuggestions.focusPlan.length > 0 && 'mt-2')}>
                        {result.aiGapSuggestions.recommendations.slice(0, 3).map((r, i) => (
                          <li key={i} className="text-[11px] text-[#475569] leading-relaxed">
                            <span className="font-bold text-[#0F172A]">{r.skill} · {r.concept}:</span> {r.whatToFocusOn}
                          </li>
                        ))}
                      </ul>
                    )}
                    {result?.adaptiveRoadmap?.created && (
                      <p className="mt-2 text-[10px] text-[#64748B] flex items-center gap-1">
                        <RefreshCw className="w-3 h-3 text-indigo-400" /> Custom skill-test roadmap re-focused on these topics - v{result.adaptiveRoadmap.version}.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Master cycle (final assessments only) */}
            {result?.masteryCycle?.evaluated && (
              <div className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
                <div className="flex items-center gap-2 text-sm font-extrabold text-[#0F172A]">
                  <Trophy className={cn('w-4 h-4', result.masteryCycle.achieved ? 'text-[#2563EB]' : 'text-[#64748B]')} />
                  {result.masteryCycle.threshold}% Mastery Cycle {result.masteryCycle.achieved ? '- Achieved & Verified' : '- Loop continues'}
                </div>
                <div className="mt-4 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="rounded-2xl border border-indigo-100/80 bg-white/80 p-3.5">
                      <p className="text-[10px] uppercase tracking-wider text-[#64748B] font-semibold mb-1">Final Score</p>
                      <p className={cn('text-lg font-extrabold tabular-nums', result.masteryCycle.finalMet ? 'text-[#2563EB]' : 'text-[#0F172A]')}>
                        {result.masteryCycle.finalScore}% <span className="text-[10px] font-normal text-[#64748B]">/ {result.masteryCycle.threshold}% required</span>
                      </p>
                    </div>
                    <div className="rounded-2xl border border-indigo-100/80 bg-white/80 p-3.5">
                      <p className="text-[10px] uppercase tracking-wider text-[#64748B] font-semibold mb-1">Essential Skills</p>
                      <p className="text-lg font-extrabold text-[#2563EB]">
                        {result.masteryCycle.essentialsMet ? `All ≥ ${result.masteryCycle.threshold}%` : `Some below ${result.masteryCycle.threshold}%`}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-indigo-100/80 bg-white/80 p-3.5">
                      <p className="text-[10px] uppercase tracking-wider text-[#64748B] font-semibold mb-1">Adaptive Roadmap</p>
                      <p className="text-lg font-extrabold text-[#0F172A]">
                        {result.masteryCycle.achieved
                          ? 'Verified - loop complete'
                          : result.masteryCycle.adaptiveRoadmap?.created
                            ? `v${result.masteryCycle.adaptiveRoadmap.version} regenerated`
                            : 'Up to date'}
                      </p>
                    </div>
                  </div>
                  {!result.masteryCycle.achieved && (
                    <div className="flex items-start gap-2 rounded-2xl border border-indigo-100 bg-indigo-50/70 px-3.5 py-2.5">
                      <AlertTriangle className="mt-0.5 w-4 h-4 shrink-0 text-[#4F46E5]" />
                      <p className="text-xs leading-relaxed text-[#475569]">
                        Final score is below the {result.masteryCycle.threshold}% mastery threshold - your roadmap has been regenerated with the
                        remaining gap topics. Complete the gap modules, then retake the 50-question Final Assessment.
                      </p>
                    </div>
                  )}
                  {result.masteryCycle.essentialStatus.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {result.masteryCycle.essentialStatus.map((e) => (
                        <Badge key={e.skill} color={e.qualifies ? 'green' : e.score == null ? 'gray' : 'yellow'} size="xs" className="gap-1">
                          {e.qualifies ? <CheckCircle2 className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                          {e.skill}: {e.score == null ? 'no evidence' : `${e.score}%`}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                { label: 'Accuracy', value: `${score}%`, icon: Gauge, bg: 'bg-blue-100/80 text-blue-600' },
                { label: 'Correct', value: correct, icon: CheckCircle2, bg: 'bg-emerald-100/80 text-emerald-600' },
                { label: 'Wrong', value: wrong, icon: XCircle, bg: 'bg-rose-100/80 text-rose-600' },
                { label: 'Skipped', value: unanswered, icon: RotateCcw, bg: 'bg-amber-100/80 text-amber-600' },
                { label: 'Time Used', value: timeUsed !== null && timeUsed !== undefined ? `${timeUsed}s` : '—', icon: Timer, bg: 'bg-indigo-100/80 text-indigo-600' },
                { label: 'XP Earned', value: `+${xpEarned}`, icon: Zap, bg: 'bg-purple-100/80 text-purple-600' },
              ].map((stat) => {
                const Icon = stat.icon;
                return (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-indigo-100/80 bg-white/90 backdrop-blur-md p-4 shadow-[0_8px_30px_rgba(99,102,241,0.05)] flex items-center gap-3"
                  >
                    <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-full', stat.bg)}>
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-[#64748B] truncate">{stat.label}</p>
                      <p className="text-lg font-extrabold text-[#0F172A] tabular-nums">{stat.value}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Skill-level performance (server-scored) */}
            {skillPerf.length > 0 && (
              <div className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
                <div className="flex items-center gap-2 text-sm font-extrabold text-[#0F172A]">
                  <Target className="w-4 h-4 text-[#4F46E5]" /> Skill-Level Performance
                </div>
                <div className="mt-4 space-y-4">
                  {skillPerf.map((s) => (
                    <div key={s.skill}>
                      <div className="flex items-center justify-between gap-3 mb-1.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-sm font-bold text-[#0F172A] truncate">{s.skill}</span>
                          {s.level && (
                            <Badge color={s.level === 'strong' ? 'green' : s.level === 'good' ? 'accent' : s.level === 'developing' ? 'yellow' : 'red'} size="xs">
                              {s.level}
                            </Badge>
                          )}
                        </div>
                        <span className="text-xs font-mono font-bold tabular-nums text-[#475569] shrink-0">
                          {s.overallScore}% <span className="opacity-65">({s.correct}/{s.totalQuestions})</span>
                        </span>
                      </div>
                      <ProgressBar
                        value={s.overallScore}
                        size="sm"
                        color="accent"
                      />
                      {(s.basicScore != null || s.intermediateScore != null || s.advancedScore != null) && (
                        <div className="flex flex-wrap gap-3 mt-1.5">
                          {s.basicScore != null && (
                            <span className="text-[10px] text-[#64748B]">Basic <span className="font-semibold text-[#0F172A]">{s.basicScore}%</span></span>
                          )}
                          {s.intermediateScore != null && (
                            <span className="text-[10px] text-[#64748B]">Intermediate <span className="font-semibold text-[#0F172A]">{s.intermediateScore}%</span></span>
                          )}
                          {s.advancedScore != null && (
                            <span className="text-[10px] text-[#64748B]">Advanced <span className="font-semibold text-[#0F172A]">{s.advancedScore}%</span></span>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Difficulty breakdown */}
            {Object.keys(diffScores).length > 0 && (
              <div className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
                <div className="flex items-center gap-2 text-sm font-extrabold text-[#0F172A]">
                  <Gauge className="w-4 h-4 text-[#4F46E5]" /> Difficulty Breakdown
                </div>
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {['basic', 'intermediate', 'advanced'].map((lvl) => {
                    const val = diffScores[lvl];
                    if (val == null) return null;
                    return (
                      <div key={lvl} className="rounded-2xl border border-indigo-100/80 bg-white/80 p-4">
                        <p className="text-[10px] uppercase tracking-wider text-[#64748B] font-bold mb-1.5">{lvl}</p>
                        <p className="text-xl font-extrabold text-[#0F172A] tabular-nums">{val}%</p>
                        <ProgressBar
                          value={val}
                          size="sm"
                          color="accent"
                          className="mt-2"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Mistake analysis */}
            {mistakeData.length > 0 && (
              <div className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
                <div className="flex items-center gap-2 text-sm font-extrabold text-[#0F172A]">
                  <AlertTriangle className="w-4 h-4 text-rose-500" /> Mistake Analysis
                </div>
                <div className="mt-4 space-y-4">
                  {mistakeData.map((m) => (
                    <div key={m.skill}>
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-sm font-bold text-[#0F172A]">{m.skill}</span>
                        <Badge color="red" size="xs">
                          {m.weakTopics.reduce((sum, t) => sum + t.mistakes, 0)} mistakes
                        </Badge>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {m.weakTopics.map((t) => (
                          <span key={t.topic} className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-medium text-[#475569]">
                            {t.topic}
                            <span className="font-bold text-indigo-700">{t.mistakes}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Role readiness */}
            {result?.roleReadiness && (
              <div className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
                <div className="flex items-center gap-2 text-sm font-extrabold text-[#0F172A]">
                  <Trophy className="w-4 h-4 text-[#4F46E5]" /> Role Readiness - {result.roleReadiness.targetRole}
                </div>
                <div className="mt-4 space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs text-[#64748B]">Essential skills coverage</span>
                        <span className="text-sm font-extrabold text-[#0F172A] tabular-nums">
                          {result.roleReadiness.overallReadiness ?? result.roleReadiness.essentialCoverage ?? 0}%
                        </span>
                      </div>
                      <ProgressBar
                        value={result.roleReadiness.overallReadiness ?? result.roleReadiness.essentialCoverage ?? 0}
                        size="sm"
                        color="accent"
                      />
                    </div>
                  </div>
                  {Array.isArray(result.roleReadiness.essentialRows) && result.roleReadiness.essentialRows.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {result.roleReadiness.essentialRows
                        .filter((r) => r.gap > 0)
                        .slice(0, 8)
                        .map((r) => (
                          <Badge key={r.skill} color="red" size="xs" className="gap-1">
                            {r.skill} <span className="opacity-70">-{r.gap}</span>
                          </Badge>
                        ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Topic breakdown */}
            <div className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#0F172A]"><BarChart3 className="w-4 h-4 text-[#4F46E5]" /> Topic Breakdown</div>
              <div className="mt-4 space-y-4">
                {Object.keys(perTopic).length === 0 && (
                  <p className="text-xs text-[#64748B]">No topic data for this test.</p>
                )}
                {Object.entries(perTopic).map(([topic, data]) => (
                  <div key={topic}>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-sm font-semibold text-[#0F172A]">{topic}</span>
                      <span className="text-xs font-mono font-bold tabular-nums text-[#64748B]">{data.correct}/{data.total}</span>
                    </div>
                    <ProgressBar value={data.total ? (data.correct / data.total) * 100 : 0} size="sm" color="accent" />
                  </div>
                ))}
              </div>
            </div>

            {/* Answer review - correct answers come from the server AFTER submission */}
            <div className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#0F172A]"><ListChecks className="w-4 h-4 text-[#4F46E5]" /> Answer Review</div>
              <div className="mt-4 space-y-3">
                {review.length === 0 && (
                  <p className="text-xs text-[#64748B]">No review available for this test.</p>
                )}
                {review.map((r, i) => {
                  const chosen = r.selected;
                  return (
                    <div key={r.questionId || i} className={cn('rounded-2xl border p-4 transition-colors', r.isCorrect ? 'border-emerald-200/80 bg-emerald-50/40' : 'border-rose-200/80 bg-rose-50/40')}>
                      <div className="flex items-center gap-2 mb-2">
                        {r.isCorrect ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> : <XCircle className="w-4 h-4 text-rose-600 shrink-0" />}
                        <span className="text-xs font-bold text-[#64748B] uppercase tracking-wide">Q{i + 1}{r.topic ? ` · ${r.topic}` : ''}</span>
                      </div>
                      <p className="text-sm font-semibold text-[#0F172A] leading-snug mb-2">{r.question}</p>
                      {chosen !== undefined && chosen !== null ? (
                        <p className="text-xs text-[#475569]">Your answer: <span className="text-[#0F172A] font-semibold">{LETTERS[chosen]}. {(r.options || [])[chosen]}</span></p>
                      ) : (
                        <p className="text-xs text-[#64748B] font-medium">Unanswered - no answer selected.</p>
                      )}
                      {!r.isCorrect && <p className="text-xs text-[#2563EB] font-semibold mt-1">Correct answer: {r.correctAnswer}</p>}
                      {r.explanation && <p className="text-xs text-[#475569] leading-relaxed mt-2 border-t border-indigo-100/70 pt-2">{r.explanation}</p>}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Past results */}
            {history.length > 0 && (
              <div className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
                <div className="flex items-center gap-2 text-sm font-extrabold text-[#0F172A]"><History className="w-4 h-4 text-[#4F46E5]" /> Your Test History</div>
                <div className="mt-4 space-y-2.5">
                  {history.slice(0, 5).map((h) => (
                    <div key={h.sessionId} className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border border-indigo-100/70 bg-white/80">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#0F172A] truncate">{h.skill === 'mixed' ? 'Mixed Marathon' : h.skill === 'final-assessment' ? 'Final Assessment' : h.skill}{h.role ? ` · ${h.role}` : ''}</p>
                        <p className="text-[11px] text-[#64748B]">{h.difficulty} · {h.correct}/{h.totalQuestions} correct · {h.submittedAt ? new Date(h.submittedAt).toLocaleDateString() : ''}</p>
                      </div>
                      <Badge color={(h.score ?? 0) >= 70 ? 'green' : (h.score ?? 0) >= 40 ? 'yellow' : 'red'}>{h.score ?? 0}%</Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-wrap justify-center gap-3 pb-4">
              <Button
                variant="ai"
                onClick={() => {
                  newTest();
                  if (onNavigateTo) {
                    onNavigateTo('history');
                  }
                }}
              >
                <History className="w-4 h-4" /> View Test History Ledger
              </Button>
              {result?.isFinal ? (
                <Button variant="secondary" onClick={() => { newTest(); }} disabled={starting}><RefreshCw className="w-4 h-4" /> Back to Assessments</Button>
              ) : result?.pass ? (
                <Button variant="secondary" onClick={() => { newTest(); }} disabled={starting}><RefreshCw className="w-4 h-4" /> Next Skill Test</Button>
              ) : (
                <Button variant="secondary" onClick={() => { void startSequential(); }} disabled={starting}><RefreshCw className="w-4 h-4" /> Retake This Skill</Button>
              )}
              <Button variant="secondary" onClick={backToHome}><ArrowLeft className="w-4 h-4" /> Back to Home</Button>
              <Button variant="secondary" onClick={newTest}><BookOpen className="w-4 h-4" /> All Tests</Button>
              {onNavigateTo && (
                <Button variant="gradient" onClick={() => onNavigateTo('gaps')}><BarChart3 className="w-4 h-4" /> View Gap Analysis</Button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

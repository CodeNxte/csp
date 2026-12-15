"use client";

import { create } from "zustand";
import { aptitudeService } from "@/services/aptitude.service";
import { useGamifyStore } from "@/stores/gamify-store";
import type { CompatError } from "@/services/api";
import type {
  ActiveAptitudeTest,
  AnalyticsCategoryFilter,
  AnalyticsTimeFilter,
  AptitudeCategory,
  AptitudeDifficulty,
  AptitudePracticeMode,
  AptitudeTimeMode,
  AptitudeView,
} from "@/types";
import { INDIVIDUAL_QUESTIONS } from "@/lib/aptitude-pool";

/** Every Aptitude Practice test is exactly 30 questions (Individual) or 50 (Mixed). */
export const QUESTIONS_PER_TEST = INDIVIDUAL_QUESTIONS;

/** Total wall-clock budget for a test, in seconds. 0 = untimed. */
export const TIME_MODE_SECONDS: Record<AptitudeTimeMode, number> = {
  s30: 30,
  s60: 60,
  untimed: 0,
};

export const TIME_MODE_LABELS: Record<AptitudeTimeMode, string> = {
  s30: "30 Seconds",
  s60: "1 Minute",
  untimed: "Untimed",
};

/** A question as returned by the backend on submit, before the frontend mapping. */
export interface RawQuestionResult {
  questionId: number;
  index: number;
  question: string;
  options?: string[];
  isCorrect?: boolean;
  wasUnanswered?: boolean;
  userAnswer?: string | null;
  userAnswerKey?: string | null;
  correctAnswer?: string | null;
  correctAnswerText?: string | null;
  explanation?: string | null;
  topic?: string | null;
  difficulty?: string | null;
}

/** The raw payload returned by POST /api/skill-tests…/submit (aptitude attempt). */
export interface RawAptitudeResult {
  correctCount?: number;
  totalQuestions?: number;
  percentage?: number;
  accuracy?: number;
  wrongCount?: number;
  unansweredCount?: number;
  timeTaken?: number;
  durationMinutes?: number;
  timeMode?: string | null;
  timeLimitSec?: number;
  outOfTime?: boolean;
  passed?: boolean;
  xpEarned?: number;
  topicPerformance?: Record<string, unknown>[];
  wrongAnswers?: { topic?: string }[];
  dashboard?: Record<string, unknown> | null;
  questionResults?: RawQuestionResult[];
  [key: string]: unknown;
}

/** Per-question answer review produced by the backend on submit. */
export interface AptitudeAnswerReview {
  questionId: number;
  index: number;
  question: string;
  options: string[];
  isCorrect: boolean;
  wasUnanswered: boolean;
  selectedOption?: string | null;
  selectedKey?: string | null;
  correctOption?: string | null;
  correctAnswerText?: string | null;
  explanation?: string | null;
  topic?: string | null;
  difficulty?: string | null;
}

/**
 * Result view-model consumed by ResultsView.
 *
 * Deliberately NOT an extension of `AptitudeResultSummary`: that type models the
 * API's score summary, while this is the UI shape built from it in
 * `submitTest` (it renames, defaults and reshapes the server payload).
 */
export interface AptitudeResultView {
  score: number;
  total: number;
  percentage: number;
  accuracy: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  timeTaken: number;
  durationMinutes: number;
  timeMode: AptitudeTimeMode | null;
  timeLimitSec: number;
  outOfTime: boolean;
  passed: boolean;
  mode?: string;
  subtopic?: string | null;
  avgSecondsPerQuestion?: number;
  paceRating?: string;
  topicPerformance: Record<string, unknown>[];
  weakTags: { tag: string; count: number }[];
  answers: AptitudeAnswerReview[];
  dashboard: Record<string, unknown> | null;
  xpEarned: number;
}

export interface AptitudeState {
  // Data
  categories: AptitudeCategory[];
  aptitudeCategories: AptitudeCategory[];
  aptitudeRoles: string[];
  currentTest: ActiveAptitudeTest | null;
  results: AptitudeResultView | null;
  history: Record<string, unknown>[];
  historySummary: Record<string, unknown> | null;
  analytics: Record<string, unknown> | null;
  leaderboard: Record<string, unknown>[];
  practiceMeta: Record<string, unknown> | null;

  // UI state
  view: AptitudeView;
  currentQuestionIndex: number;
  /** questionId -> chosen option text. */
  selectedAnswers: Record<number, string>;
  /** questionId -> whether the question is flagged for review. */
  markedForReview: Record<number, boolean>;
  isSubmitting: boolean;
  isLoading: boolean;
  isCategoriesLoading: boolean;
  isTestLoading: boolean;
  isHistoryLoading: boolean;
  isAnalyticsLoading: boolean;
  isLeaderboardLoading: boolean;
  error: string | null;
  /** Wall-clock start of the active test, used to report `timeTakenSec` on submit. */
  testStartedAt: number | null;

  /** Per-question timer state (30 seconds per question). */
  timePerQuestion: number;
  /** Wall-clock ms when the current question was displayed (timer start). */
  questionStartAt: number | null;

  /** Practice configuration: difficulty, time mode, question count, and practice mode. */
  testConfig: {
    difficulty: AptitudeDifficulty;
    timeMode: AptitudeTimeMode;
    questionCount: number;
    mode: AptitudePracticeMode;
    category: string | null;
    topic: string | null;
    subtopics: string[];
    topics: string[];
    /** Selected category for Individual Topic mode. */
    selectedCategory: string | null;
  };

  // Analytics filters
  analyticsTimeFilter: AnalyticsTimeFilter;
  analyticsCategoryFilter: AnalyticsCategoryFilter;

  fetchCategories: () => Promise<void>;
  fetchAptitudeCategories: () => Promise<AptitudeCategory[]>;
  fetchAptitudeRoles: () => Promise<string[]>;
  fetchTest: () => Promise<ActiveAptitudeTest>;
  submitTest: () => Promise<RawAptitudeResult | undefined>;
  selectAnswer: (questionId: number, option: string) => void;
  toggleReview: (questionId: number) => void;
  nextQuestion: () => void;
  prevQuestion: () => void;
  goToQuestion: (idx: number) => void;
  fetchHistory: () => Promise<void>;
  fetchAnalytics: () => Promise<void>;
  fetchPracticeMeta: () => Promise<Record<string, unknown> | null>;
  /**
   * Patch the practice configuration. Only the keys supplied are changed, so a
   * difficulty change does not reset the time mode and vice versa.
   */
  setTestConfig: (patch: Partial<AptitudeState["testConfig"]>) => void;
  setAnalyticsTimeFilter: (filter: AnalyticsTimeFilter) => void;
  setAnalyticsCategoryFilter: (filter: AnalyticsCategoryFilter) => void;
  setView: (view: AptitudeView) => void;
  reset: () => void;
}

/** Extract a server error message with a caller-supplied fallback. */
function messageOf(err: unknown, fallback: string): string {
  const e = err as CompatError | undefined;
  const msg = e?.response?.data?.message;
  return typeof msg === "string" && msg ? msg : fallback;
}

export const useAptitudeStore = create<AptitudeState>((set, get) => ({
  // Data
  categories: [],
  aptitudeCategories: [], // From /api/aptitude-topics
  aptitudeRoles: [], // From /api/roles
  currentTest: null,
  results: null,
  history: [],
  historySummary: null,
  analytics: null,
  leaderboard: [],
  practiceMeta: null,

  // UI state
  view: "analytics", // analytics | practice | history | test | results
  currentQuestionIndex: 0,
  selectedAnswers: {},
  markedForReview: {},
  isSubmitting: false,
  isLoading: false,
  isCategoriesLoading: false,
  isTestLoading: false,
  isHistoryLoading: false,
  isAnalyticsLoading: false,
  isLeaderboardLoading: false,
  error: null,
  testStartedAt: null,

  // Practice configuration: Mixed (50 questions) or Individual (30 questions).
  testConfig: {
    difficulty: "medium", // easy | medium | hard | mixed
    timeMode: "s30", // s30 | s60 | untimed
    questionCount: 50,
    mode: "MIXED", // MIXED | INDIVIDUAL
    category: null,
    topic: null,
    subtopics: [],
    topics: [], // selected topic names for Individual Topic mode
    selectedCategory: null, // selected category for Individual Topic mode
  },

  // Per-question timer state (30 seconds per question).
  timePerQuestion: 30, // seconds
  questionStartAt: null, // wall-clock ms when current question was displayed

  // Analytics filters
  analyticsTimeFilter: "all", // 7d | 30d | 3m | all
  analyticsCategoryFilter: "overall", // overall | quant | logical | verbal

  // ─── Categories ──────────────────────────────────────────────────────
  fetchCategories: async () => {
    set({ isLoading: true, isCategoriesLoading: true, error: null });
    try {
      // The service unwraps the envelope, so the payload arrives directly.
      const data = await aptitudeService.getCategories();
      const list = Array.isArray(data) ? data : [];
      const cats = list.length
        ? list
        : ((data as { categories?: AptitudeCategory[] } | null)?.categories ?? []);
      set({ categories: cats, isLoading: false, isCategoriesLoading: false });
    } catch (err) {
      set({
        error: messageOf(err, "Failed to load categories"),
        isLoading: false,
        isCategoriesLoading: false,
      });
    }
  },

  // ─── Aptitude Topics (from backend) ───────────────────────────────────
  fetchAptitudeCategories: async () => {
    interface TopicsPayload {
      quantitative_aptitude?: { topics?: Record<string, unknown> };
      logical_reasoning?: { topics?: Record<string, unknown> };
      verbal_ability?: { topics?: Record<string, unknown> };
    }
    try {
      const data = (await aptitudeService.getAptitudeTopics()) as TopicsPayload;
      const categories: AptitudeCategory[] = [];
      if (data && typeof data === "object") {
        if (data.quantitative_aptitude?.topics) {
          categories.push({
            id: "quant",
            slug: "quant",
            name: "Quantitative Aptitude",
            label: "Quantitative Aptitude",
            icon: "🔢",
            topics: Object.keys(data.quantitative_aptitude.topics),
          });
        }
        if (data.logical_reasoning?.topics) {
          categories.push({
            id: "logical",
            slug: "logical",
            name: "Logical Reasoning",
            label: "Logical Reasoning",
            icon: "🧠",
            topics: Object.keys(data.logical_reasoning.topics),
          });
        }
        if (data.verbal_ability?.topics) {
          categories.push({
            id: "verbal",
            slug: "verbal",
            name: "Verbal Ability",
            label: "Verbal Ability",
            icon: "💬",
            topics: Object.keys(data.verbal_ability.topics),
          });
        }
      }
      set({ aptitudeCategories: categories });
      return categories;
    } catch {
      // Silent fail - components will use fallback data
      set({ aptitudeCategories: [] });
      return [];
    }
  },

  fetchAptitudeRoles: async () => {
    try {
      const roles = await aptitudeService.getRoles();
      const rolesArray = Array.isArray(roles) ? roles : [];
      const roleNames = rolesArray
        .map((r) => (r.role ?? r.name) as string | undefined)
        .filter((n): n is string => Boolean(n));
      set({ aptitudeRoles: roleNames });
      return roleNames;
    } catch {
      // Silent fail - components will use fallback data
      set({ aptitudeRoles: [] });
      return [];
    }
  },

  // ─── Test ────────────────────────────────────────────────────────────
  // The server selects exactly 30 questions at random for the requested
  // difficulty and returns the time budget to use for this attempt.
  fetchTest: async () => {
    const { testConfig } = get();
    set({
      isLoading: true,
      isTestLoading: true,
      error: null,
      view: "test",
      currentQuestionIndex: 0,
      selectedAnswers: {},
      markedForReview: {},
      // Timers start only once the test payload actually arrives (below), so
      // network latency can never burn into the wall-clock budget and the
      // deadline can never reset mid-load.
      testStartedAt: null,
      questionStartAt: null,
      results: null,
    });
    try {
      const testData = await aptitudeService.startPractice({
        difficulty: testConfig.difficulty,
        timeMode: testConfig.timeMode,
        questionCount: testConfig.questionCount || QUESTIONS_PER_TEST,
        mode: testConfig.mode,
        category: testConfig.selectedCategory ?? testConfig.category ?? undefined,
        topic: testConfig.topic ?? undefined,
        subtopics: testConfig.subtopics.length > 0 ? testConfig.subtopics : undefined,
        topics: testConfig.topics.length > 0 ? testConfig.topics : undefined,
        selectedCategory: testConfig.selectedCategory ?? undefined,
      });
      // Untimed is 0. The server is authoritative on the budget.
      const timeLimitSec = Number(testData?.timeLimitSec) || 0;
      const timeMode =
        (typeof testData?.timeMode === "string" ? (testData.timeMode as AptitudeTimeMode) : null) ??
        testConfig.timeMode;
      // Per-question seconds follow the selected time mode (s30/s60/untimed),
      // not a hardcoded value, so the "1 Minute" UI option is real.
      const now = Date.now();
      set({
        currentTest: { ...testData, timeLimitSec, timeMode },
        timePerQuestion: TIME_MODE_SECONDS[timeMode] ?? 0,
        // Arm the total-budget clock and the first question's clock together,
        // at the instant the questions are shown (question 0's countdown also
        // starts here - see useAptitude's questionChanged arm).
        testStartedAt: now,
        questionStartAt: now,
        isLoading: false,
        isTestLoading: false,
        error: null,
      });
      return testData;
    } catch (err) {
      // Fall back to the config screen so the message is visible next to the
      // controls that produced it rather than on a blank test view.
      set({
        error: messageOf(err, "Failed to start the test"),
        isLoading: false,
        isTestLoading: false,
        view: "practice",
      });
      throw err;
    }
  },

  // ─── Submit ──────────────────────────────────────────────────────────
  submitTest: async () => {
    const { currentTest, selectedAnswers, testStartedAt } = get();
    if (!currentTest || !currentTest.testId) return undefined;
    if (get().isSubmitting) return undefined; // guard against duplicate submissions

    set({ isSubmitting: true, error: null });
    try {
      // Answer `selectedAnswer` holds the option text (matching the stored
      // options map); the backend resolves it to an option key and grades it
      // against the stored correct answer.
      const answers = (currentTest.questions || []).map((q) => ({
        questionId: q.id,
        selectedAnswer: selectedAnswers[q.id] !== undefined ? selectedAnswers[q.id] : null,
      }));

      // Wall-clock duration of the attempt in seconds. For timed tests the
      // server clamps this to the budget it recorded for the attempt.
      const timeTakenSec = testStartedAt
        ? Math.max(1, Math.round((Date.now() - testStartedAt) / 1000))
        : 0;

      // The service unwraps the envelope, so `result` is the payload itself.
      const result = (await aptitudeService.submitTest(currentTest.testId, {
        answers,
        timeTakenSec,
      })) as unknown as RawAptitudeResult;

      // Use the backend-evaluated questionResults for the detailed review.
      const questionResults = result.questionResults ?? [];

      // Transform to the frontend result shape consumed by ResultsView.
      const wrongAnswers = Array.isArray(result.wrongAnswers) ? result.wrongAnswers : [];
      const transformedResult: AptitudeResultView = {
        score: result.correctCount ?? 0,
        total: result.totalQuestions ?? questionResults.length,
        percentage: result.percentage ?? 0,
        accuracy: result.accuracy ?? 0,
        correctCount: result.correctCount ?? 0,
        wrongCount: result.wrongCount ?? 0,
        unansweredCount: result.unansweredCount ?? 0,
        timeTaken: result.timeTaken ?? timeTakenSec,
        durationMinutes: result.durationMinutes ?? 0,
        timeMode: (result.timeMode as AptitudeTimeMode | null | undefined) ?? currentTest.timeMode ?? null,
        timeLimitSec: result.timeLimitSec ?? currentTest.timeLimitSec ?? 0,
        outOfTime: result.outOfTime === true,
        passed: result.passed ?? (result.percentage ?? 0) >= 60,
        topicPerformance: Array.isArray(result.topicPerformance) ? result.topicPerformance : [],
        weakTags:
          wrongAnswers.length > 0
            ? wrongAnswers.map((w) => ({ tag: w.topic || "General", count: 1 }))
            : [],
        answers: questionResults.map((qr) => ({
          questionId: qr.questionId,
          index: qr.index,
          question: qr.question,
          options: qr.options || [],
          isCorrect: qr.isCorrect === true,
          wasUnanswered: qr.wasUnanswered === true,
          selectedOption: qr.userAnswer ?? null,
          selectedKey: qr.userAnswerKey ?? null,
          correctOption: qr.correctAnswer ?? null,
          correctAnswerText: qr.correctAnswerText ?? null,
          explanation: qr.explanation ?? null,
          topic: qr.topic ?? null,
          difficulty: qr.difficulty ?? null,
        })),
        mode: typeof result.mode === "string" ? result.mode : undefined,
        subtopic: typeof result.subtopic === "string" ? result.subtopic : null,
        avgSecondsPerQuestion: typeof result.avgSecondsPerQuestion === "number" ? result.avgSecondsPerQuestion : undefined,
        paceRating: typeof result.paceRating === "string" ? result.paceRating : undefined,
        dashboard: result.dashboard ?? null,
        xpEarned: result.xpEarned ?? 0,
      };

      set({ results: transformedResult, view: "results", isSubmitting: false, testStartedAt: null });

      // Refresh aptitude analytics + history, then revalidate dashboard data so
      // the updated statistics show without a manual page refresh.
      await Promise.all([get().fetchAnalytics(), get().fetchHistory()]);
      try {
        const { queryClient } = await import("@/lib/query-client");
        queryClient.invalidateQueries({ queryKey: ["aptitude-analytics"] });
        queryClient.invalidateQueries({ queryKey: ["aptitude-history"] });
        queryClient.invalidateQueries({ queryKey: ["user-activities"] });
        queryClient.invalidateQueries({ queryKey: ["dashboard-performance"] });
        queryClient.invalidateQueries({ queryKey: ["career-score"] });
        queryClient.invalidateQueries({ queryKey: ["user-performance"] });
      } catch {
        // Query client is optional at runtime; ignore when unavailable.
      }

      // XP was already awarded server-side inside the submission transaction
      // (validated against the stored questions, so it cannot be spoofed).
      // Only refresh the local gamify state - never award the XP a second time.
      try {
        await useGamifyStore.getState().fetchGamifyData();
      } catch {
        // Gamify state is non-critical; the dashboard refresh above already
        // revalidated the authoritative statistics.
      }

      return result;
    } catch (err) {
      set({ error: messageOf(err, "Failed to submit test"), isSubmitting: false });
      throw err;
    }
  },

  // ─── Answer selection ────────────────────────────────────────────────
  selectAnswer: (questionId, option) => {
    const { selectedAnswers } = get();
    set({ selectedAnswers: { ...selectedAnswers, [questionId]: option } });
  },

  toggleReview: (questionId) => {
    const { markedForReview } = get();
    set({ markedForReview: { ...markedForReview, [questionId]: !markedForReview[questionId] } });
  },

  nextQuestion: () => {
    const { currentTest, currentQuestionIndex, timePerQuestion } = get();
    if (currentQuestionIndex >= (currentTest?.questions.length ?? 0) - 1) return;
    set({
      currentQuestionIndex: currentQuestionIndex + 1,
      // Re-arm the per-question timer on every real question change so the
      // countdown leaf always computes from a fresh absolute deadline.
      ...(timePerQuestion > 0 ? { questionStartAt: Date.now() } : { questionStartAt: null }),
    });
  },

  prevQuestion: () => {
    const { currentQuestionIndex, timePerQuestion } = get();
    if (currentQuestionIndex === 0) return;
    set({
      currentQuestionIndex: currentQuestionIndex - 1,
      ...(timePerQuestion > 0 ? { questionStartAt: Date.now() } : { questionStartAt: null }),
    });
  },

  goToQuestion: (idx) => {
    const { currentQuestionIndex, timePerQuestion } = get();
    if (idx === currentQuestionIndex) return;
    set({
      currentQuestionIndex: idx,
      ...(timePerQuestion > 0 ? { questionStartAt: Date.now() } : { questionStartAt: null }),
    });
  },

  // ─── History & Analytics ─────────────────────────────────────────────
  fetchHistory: async () => {
    set({ isLoading: true, isHistoryLoading: true, error: null });
    try {
      const res = await aptitudeService.getHistory();
      const payload = (res?.data?.data ?? (res as unknown)) as {
        history?: Record<string, unknown>[];
        summary?: Record<string, unknown> | null;
      };
      const history = Array.isArray(payload) ? (payload as unknown as Record<string, unknown>[]) : (payload?.history ?? []);
      set({
        history,
        historySummary: payload?.summary ?? null,
        isLoading: false,
        isHistoryLoading: false,
      });
    } catch (err) {
      set({
        error: messageOf(err, "Failed to load history"),
        isLoading: false,
        isHistoryLoading: false,
      });
    }
  },

  fetchAnalytics: async () => {
    set({ isLoading: true, isAnalyticsLoading: true, error: null });
    try {
      const data = await aptitudeService.getAnalytics();
      set({ analytics: data, isLoading: false, isAnalyticsLoading: false });
    } catch (err) {
      set({
        error: messageOf(err, "Failed to load analytics"),
        isLoading: false,
        isAnalyticsLoading: false,
      });
    }
  },

  /** Practice configuration metadata (pool sizes per difficulty, time modes). */
  fetchPracticeMeta: async () => {
    try {
      const meta = await aptitudeService.getPracticeMeta();
      set({ practiceMeta: meta });
      return meta;
    } catch {
      set({ practiceMeta: null });
      return null;
    }
  },

  setTestConfig: (patch) => {
    set((state) => {
      const next = { ...state.testConfig, ...patch };
      // Keep questionCount strictly synchronized with practice mode
      if (patch.mode) {
        next.questionCount = patch.mode === "MIXED" ? 50 : 30;
      }
      return { testConfig: next };
    });
  },

  setAnalyticsTimeFilter: (filter) => {
    set({ analyticsTimeFilter: filter });
    // Client-side filter simulation
    void get().fetchAnalytics();
  },

  setAnalyticsCategoryFilter: (filter) => {
    set({ analyticsCategoryFilter: filter });
    // Client-side filter simulation
    void get().fetchAnalytics();
  },

  // ─── Navigation ──────────────────────────────────────────────────────
  setView: (view) => set({ view }),

  reset: () =>
    set({
      currentTest: null,
      results: null,
      currentQuestionIndex: 0,
      selectedAnswers: {},
      markedForReview: {},
      view: "analytics",
      error: null,
      testStartedAt: null,
      questionStartAt: null,
      isSubmitting: false,
    }),
}));

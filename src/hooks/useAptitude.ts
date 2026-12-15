"use client";

import { useCallback, useState } from "react";
import { useAptitudeStore } from "@/stores/aptitude-store";
import toast from "react-hot-toast";
import useAssessmentFocus from "@/hooks/useAssessmentFocus";
import type { AptitudeQuestionView } from "@/types";

/**
 * Wires the aptitude store to the countdown clocks, auto-submit and the
 * tab-switch guard.
 *
 * The ticking lives inside TestView's countdown leaves (via
 * `useCountdownClock`): they recompute remaining time from the absolute
 * wall-clock deadlines exposed here, so a delayed tick (background tab,
 * slow main thread) cannot make the display drift, and none of their
 * per-second state ever passes through this hook. Every render of this
 * hook is a real transition (timeout flag, question change, selection).
 */
export function useAptitude() {
  const store = useAptitudeStore();
  const {
    currentTest,
    view,
    currentQuestionIndex,
    selectedAnswers,
    isSubmitting,
    testStartedAt,
    questionStartAt,
    timePerQuestion,
  } = store;

  // Computed per-render values needed by the expiry callbacks below.
  const questions: AptitudeQuestionView[] | undefined = currentTest?.questions;
  const totalQuestions = questions?.length ?? 0;
  const nextQuestion = store.nextQuestion;

  const timeLimitSec = Number(currentTest?.timeLimitSec) || 0;
  const timed = timeLimitSec > 0;

  // ── Absolute wall-clock deadlines (0 = idle, handled by the leaves) ──
  // Test-level deadline, derived from the store's `testStartedAt` (written
  // by `fetchTest`). A new attempt automatically produces a new deadline
  // without syncing local state in an effect.
  const timerDeadlineMs =
    view === "test" && testStartedAt && timed
      ? testStartedAt + timeLimitSec * 1000
      : 0;
  // Per-question timeout flag, reset when the question or test changes.
  // Sentinels (-1 / null) so the FIRST question of a freshly loaded test also
  // counts as "changed" and arms its countdown (index 0 initialized to itself
  // never did, leaving question 1 untimed).
  const [questionTimedOut, setQuestionTimedOut] = useState(false);
  const [lastQuestionIndex, setLastQuestionIndex] = useState(-1);
  const [lastTestId, setLastTestId] = useState<number | null>(null);
  const questionChanged =
    view === "test" &&
    (currentQuestionIndex !== lastQuestionIndex ||
      (currentTest?.testId ?? null) !== lastTestId);

  // Synchronously update the same-component sentinels during render (allowed
  // React pattern) so the timeout flag resets without an extra commit.
  if (questionChanged) {
    setLastQuestionIndex(currentQuestionIndex);
    setLastTestId(currentTest?.testId ?? null);
    setQuestionTimedOut(false);
  }

  // Per-question deadline: wall-clock ms when the question was armed (0 =
  // idle, handled by the leaves). Pure derivation from the store: every
  // question-change action (nextQuestion / prevQuestion / goToQuestion) and
  // `fetchTest` arm `questionStartAt` themselves, so no render-phase store
  // write and no setState-in-effect are needed — and a rendered frame can
  // never observe an expired deadline from a previous question.
  const questionDeadlineMs =
    view === "test" && questionStartAt !== null && timePerQuestion > 0
      ? questionStartAt + timePerQuestion * 1000
      : 0;

  const [isTimedOut, setIsTimedOut] = useState(false);

  // Clear the timed-out flag when a new attempt begins. Same-component
  // render-phase state adjustment (recommended over a setState-in-effect).
  const [lastStartedAt, setLastStartedAt] = useState(testStartedAt);
  if (testStartedAt !== lastStartedAt) {
    setLastStartedAt(testStartedAt);
    setIsTimedOut(false);
  }

  // ── Timer expiry events (fired once per arm by the countdown leaves) ──
  const expireTestTimer = useCallback((): void => {
    setIsTimedOut(true);
    void store.submitTest().catch(() => {});
  }, [store]);

  const expireQuestionTimer = useCallback((): void => {
    setQuestionTimedOut(true);
    // Auto-advance: lock the current answer (the store already holds the
    // latest selection) and move to the next question, or submit if this
    // is the last one.
    const isLast = currentQuestionIndex >= totalQuestions - 1;
    if (isLast) void store.submitTest().catch(() => {});
    else nextQuestion();
  }, [currentQuestionIndex, totalQuestions, nextQuestion, store]);

  // Tab-switch / blur guard: arms only while a live test or full-screen
  // practice session runs, disarms (counter included) everywhere else.
  const { violations: focusViolations } = useAssessmentFocus({
    active: view === "test" || view === "practice",
    onViolation: useCallback(() => {
      toast("Tab switch detected - return to this test window. The timer keeps running.", { icon: "🛡️" });
    }, []),
  });

  const selectAnswer = useCallback(
    (questionId: number, option: string) => {
      if (view !== "test" || isSubmitting) return;
      store.selectAnswer(questionId, option);
    },
    [view, isSubmitting, store],
  );

  const toggleReview = useCallback(
    (questionId: number) => {
      if (view !== "test") return;
      store.toggleReview(questionId);
    },
    [view, store],
  );

  const submitTest = useCallback(async () => {
    try {
      const result = await store.submitTest();
      if (result) toast.success(`Test complete! You scored ${result.percentage}%`);
      return result;
    } catch {
      toast.error("Failed to submit test");
      return undefined;
    }
  }, [store]);

  const currentQuestion =
    view === "test" && questions ? (questions[currentQuestionIndex] ?? null) : null;

  const progress = questions?.length ? ((currentQuestionIndex + 1) / questions.length) * 100 : 0;
  const answeredCount = questions
    ? questions.filter((q) => selectedAnswers[q.id] !== undefined).length
    : 0;
  const reviewCount = questions
    ? questions.filter((q) => store.markedForReview[q.id]).length
    : 0;

  return {
    ...store,
    timed,
    timerDeadlineMs,
    questionDeadlineMs,
    expireTestTimer,
    expireQuestionTimer,
    isTimedOut,
    questionTimedOut,
    focusViolations,
    selectAnswer,
    toggleReview,
    submit: submitTest,
    currentQuestion,
    progress,
    answeredCount,
    reviewCount,
    totalQuestions,
  };
}

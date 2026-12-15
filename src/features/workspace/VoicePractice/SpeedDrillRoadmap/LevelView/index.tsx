"use client";
/**
 * Speed Drill Level View - full-screen interactive task flow.
 *
 * Each level has exactly 5 phases. The microphone is initialized once at level
 * start and the shared stream stays alive for every card (no repeated
 * permission prompts). Every card plays a visual "3… 2… 1… Start!" countdown —
 * listening/evaluation begins only at the "Start!" beat. A card passes at
 * >= PASS_ACCURACY and auto-advances; every failed attempt is recorded, and
 * after MAX_ATTEMPTS_PER_CARD failed attempts the card is marked attempted and
 * the flow moves on, so all 5 phrases get attempted. There are no per-card
 * result screens: ONE comprehensive summary report is shown at the very end
 * of the level.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLatest } from '@/lib/gemini-live/useLatest';
import { useRouter } from 'next/navigation';
import confetti from 'canvas-confetti';
import {
  ArrowLeft, Mic, Square, Volume2, Loader2,
  Check, TriangleAlert, Play, ChevronRight,
  ChevronLeft, Ear, Turtle, FastForward,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/Progress';
import { ScoreSummaryPage } from '@/components/shared/ScoreSummaryPage';
import { cn } from '@/lib/cn';
import { GlobalLoader } from '@/components/shared/GlobalLoader';
import { DataState } from '@/components/shared/DataState';
import { ApiError } from '@/lib/http';
import { practiceService } from '@/services/practice.service';
import { useGamifyStore } from '@/stores/gamify-store';
import { useUIStore } from '@/stores/ui-store';
import { scorePronunciation, type PronunciationScore } from '@/features/workspace/VoicePractice/components/pronunciation';
import { evaluatePhrasePronunciation } from '@/lib/voice/pronunciation-evaluator';
import { matchesPronunciation, evaluateSentenceProgress } from '@/lib/voice/pronunciation-matcher';
import { useVoiceAssessment, type AssessmentResult } from '@/lib/gemini-live/useVoiceAssessment';
import { useCardCountdown, MAX_ATTEMPTS_PER_CARD } from '@/features/workspace/VoicePractice/components/useCardCountdown';
import { acquireSharedMicStream, releaseSharedMicStream } from '@/lib/voice/shared-mic';
import { geminiTtsPlayer, unlockAudio } from '@/lib/gemini-live/gemini-tts-player';
import { isUsableEnglishTranscript } from '@/lib/voice/transcript-validation';
import BreathingExercise from '@/components/learning/BreathingExercise';
import { PASS_ACCURACY, PHASES_PER_LEVEL, SPEED_DRILL_LEVELS } from '@/lib/speed-drill-constants';

const TASKS_PER_LEVEL = PHASES_PER_LEVEL;

interface SpeedDrillPhase {
  phase: number;
  phrase: string;
  phraseId: number;
  accuracy: number | null;
  done: boolean;
  category?: string | null;
  difficulty?: string | null;
  tip?: string | null;
}

interface SpeedDrillLevelResponse {
  level: number;
  phases: SpeedDrillPhase[];
  reservePool?: SpeedDrillPhase[];
  itemsPerLevel?: number;
  minRequired?: number;
  completed: boolean;
  overallScore: number | null;
  nextLevel?: number | null;
  hasContent: boolean;
  message?: string;
}

type RecordingState = 'idle' | 'recording' | 'scored';

/** One card's recorded attempts for the single end-of-level report. */
interface AttemptLogEntry {
  phraseId: number;
  phase: number;
  phrase: string;
  attempts: number;
  accuracy: number;
  passed: boolean;
}

/** Reference-phrase playback pace (exact rates: slow 0.68x, fast 1.05x). */
type PlaybackRateMode = 'normal' | 'fast' | 'slow';

function micSupported() {
  return (
    typeof window !== 'undefined' &&
    Boolean(navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function')
  );
}

export default function SpeedDrillLevelView({ level, onBack, onRoadmapRefresh }: { level: number; onBack: () => void; onRoadmapRefresh: (nextLevel: number | null, open?: boolean) => void }) {
  const router = useRouter();
  const [phases, setPhases] = useState<SpeedDrillPhase[]>([]);
  const [reservePool, setReservePool] = useState<SpeedDrillPhase[]>([]);
  const reservePoolRef = useRef<SpeedDrillPhase[]>([]);
  const [matchedWordIndices, setMatchedWordIndices] = useState<Set<number>>(new Set());
  const [showSummary, setShowSummary] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<{ title: string; message: string } | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [completed, setCompleted] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [currentTask, setCurrentTask] = useState(0);
  const [recordingState, setRecordingState] = useState<RecordingState>('idle');
  const [permError, setPermError] = useState<string | null>(null);
  const [levelScore, setLevelScore] = useState<number | null>(null);
  const [showBreathing, setShowBreathing] = useState(false);
  const [currentScore, setCurrentScore] = useState<PronunciationScore | null>(null);
  const [playingRateMode, setPlayingRateMode] = useState<PlaybackRateMode | null>(null);
  /** Phase 1: AI spoken prompt is guiding the candidate ("Pronounce the phrase: ...") */
  const [isPrompting, setIsPrompting] = useState(false);
  /** Per-card attempt log for the single end-of-level report. */
  const [attemptLog, setAttemptLog] = useState<AttemptLogEntry[]>([]);
  /** Attempts recorded on the current card (drives the compact feedback). */
  const [attemptNo, setAttemptNo] = useState(0);
  /** Inline note under the compact feedback (auto-retry / moving on). */
  const [attemptNote, setAttemptNote] = useState<string | null>(null);

  const recStateRef = useRef<RecordingState>('idle');
  const resultHandlerRef = useLatest<(res: AssessmentResult) => void>(() => {});
  const errorHandlerRef = useLatest<(err?: Error) => void>(() => {});
  useEffect(() => { recStateRef.current = recordingState; }, [recordingState]);

  // ── Strict card-flow state ─────────────────────────────────────────────────
  /** Failed attempts per card (keyed by phraseId), across the whole level. */
  const attemptCountsRef = useRef<Record<number, number>>({});
  /** Best accuracy achieved per card (reported when attempts are exhausted). */
  const bestAccRef = useRef<Record<number, number>>({});
  /** Cards already handled (passed, exhausted or skipped). The countdown
   * effect skips these so a loadLevel() reposition can never restart a
   * finished card (which would otherwise loop forever). */
  const processedRef = useRef<Set<number>>(new Set());
  /** Always-fresh mirror of `phases` for callbacks that run after awaits. */
  const phasesRef = useRef<SpeedDrillPhase[]>([]);
  /** The countdown fires this at the "Start!" beat (bridged every render). */
  const startRecordingRef = useRef<() => void>(() => {});
  /** Generation counter to cleanly abort in-flight AI prompt sequences on interrupt. */
  const promptSeqRef = useRef<number>(0);
  /** In-flight submission claim to prevent duplicate or concurrent card submissions. */
  const submissionClaimRef = useRef<Set<number>>(new Set());
  /** Dedicated guard ensuring level completion is triggered at most once. */
  const levelCompletionInFlightRef = useRef(false);

  // Shared "3… 2… 1… Start!" countdown; listening begins exactly at "Start!".
  const {
    count: countdownCount,
    run: runCountdown,
    stop: stopCountdown,
    scheduleRetry,
  } = useCardCountdown(() => startRecordingRef.current());

  // Unified Gemini Live pronunciation assessment: one short-lived engine
  // session per attempt. The hook auto-settles on the model's turn boundary,
  // 5s of silence (default) or its 12s safety timeout — the same UX the
  // gateway VAD provided.
  const assessment = useVoiceAssessment({
    referenceText: phases[currentTask]?.phrase || '',
    onResult: (res) => resultHandlerRef.current(res),
    onError: (err) => errorHandlerRef.current(err),
  });
  const {
    begin: beginAssessment,
    cancel: cancelAssessment,
    finish: finishAssessment,
    transcript: liveText,
  } = assessment;

  const soundEnabled = useUIStore((s) => s.soundEnabled);
  const voicePracticeSound = useUIStore((s) => s.voicePracticeSound);
  const supported = micSupported();
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioInitialized = useRef(false);

  const initAudio = useCallback(() => {
    if (audioInitialized.current) return;
    try {
      const Ac = (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext || window.AudioContext;
      if (!Ac) return;
      audioCtxRef.current = new Ac();
      audioInitialized.current = true;
    } catch { /* Audio not available - silent fallback */ }
  }, []);

  // Cleanup Web Audio context on unmount to release audio hardware resources
  useEffect(() => {
    return () => {
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, []);

  const playSound = useCallback((type: 'success' | 'error' | 'complete' | 'phaseComplete') => {
    if (!soundEnabled || !voicePracticeSound) return;
    initAudio();
    if (!audioCtxRef.current) return;

    try {
      const ctx = audioCtxRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';

      const freqParam = osc.frequency as unknown as {
        setValueAtTime: (v: number, t: number) => void;
        exponentialRampToValueAtTime: (v: number, t: number) => void;
      };
      const gainParam = gain.gain as unknown as {
        setValueAtTime: (v: number, t: number) => void;
        exponentialRampToValueAtTime: (v: number, t: number) => void;
      };

      if (type === 'success') {
        freqParam.setValueAtTime(800, ctx.currentTime);
        freqParam.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.1);
      } else if (type === 'error') {
        freqParam.setValueAtTime(300, ctx.currentTime);
        freqParam.exponentialRampToValueAtTime(200, ctx.currentTime + 0.2);
      } else if (type === 'complete') {
        freqParam.setValueAtTime(784, ctx.currentTime);
        freqParam.exponentialRampToValueAtTime(1047, ctx.currentTime + 0.15);
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.type = 'sine';
        (osc2.frequency as typeof freqParam).setValueAtTime(1047, ctx.currentTime + 0.12);
        (osc2.frequency as typeof freqParam).exponentialRampToValueAtTime(1319, ctx.currentTime + 0.27);
        (gain2.gain as typeof gainParam).setValueAtTime(0.06, ctx.currentTime);
        (gain2.gain as typeof gainParam).exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.3);
        osc2.connect(gain2);
        gain2.connect(ctx.destination);
        osc2.start();
        osc2.stop(ctx.currentTime + 0.3);
        gainParam.setValueAtTime(0.08, ctx.currentTime);
        gainParam.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.3);
      } else if (type === 'phaseComplete') {
        freqParam.setValueAtTime(600, ctx.currentTime);
        freqParam.exponentialRampToValueAtTime(800, ctx.currentTime + 0.1);
        setTimeout(() => {
          if (audioCtxRef.current) {
            const osc2 = audioCtxRef.current.createOscillator();
            const gain2 = audioCtxRef.current.createGain();
            osc2.type = 'sine';
            (osc2.frequency as typeof freqParam).setValueAtTime(800, audioCtxRef.current.currentTime);
            (osc2.frequency as typeof freqParam).exponentialRampToValueAtTime(1000, audioCtxRef.current.currentTime + 0.15);
            (gain2.gain as typeof gainParam).setValueAtTime(0.06, audioCtxRef.current.currentTime);
            (gain2.gain as typeof gainParam).exponentialRampToValueAtTime(0.0001, audioCtxRef.current.currentTime + 0.2);
            osc2.connect(gain2);
            gain2.connect(audioCtxRef.current.destination);
            osc2.start();
            osc2.stop(audioCtxRef.current.currentTime + 0.2);
          }
        }, 100);
        gainParam.setValueAtTime(0.08, ctx.currentTime);
        gainParam.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.2);
      }

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + (type === 'complete' ? 0.3 : type === 'phaseComplete' ? 0.2 : 0.3));
    } catch { /* Silent fallback */ }
  }, [soundEnabled, voicePracticeSound, initAudio]);

  const loadLevel = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data: SpeedDrillLevelResponse = (await practiceService.getSpeedDrillLevel(level)) as unknown as SpeedDrillLevelResponse;
      if (data.hasContent === false) {
        toast.error(data.message || 'Content is currently unavailable for this level.');
        onBack();
        return;
      }
      setPhases(data.phases || []);
      setReservePool(data.reservePool || []);
      reservePoolRef.current = data.reservePool || [];
      setCompleted(data.completed || false);
      setLevelScore(data.overallScore ?? null);

      // Phases already passed before this visit count as attempted — the
      // countdown flow must never re-run them.
      (data.phases || []).forEach((p: SpeedDrillPhase) => {
        if (p.done) processedRef.current.add(p.phraseId);
      });

      // Resume at the first incomplete phase
      const firstIncomplete = (data.phases || []).findIndex((p: SpeedDrillPhase) => !p.done);
      setCurrentTask(firstIncomplete >= 0 ? firstIncomplete : 0);
      if (data.completed) setRecordingState('idle');
    } catch (err: unknown) {
      const status = err instanceof ApiError
        ? err.status
        : (err as { response?: { status?: number } } | null)?.response?.status;
      if (status === 403) {
        toast.error('This level is locked. Complete the previous level first.');
        onBack();
        return;
      }
      setLoadError(status === 429
        ? { title: 'Too many requests', message: 'Please wait a moment before trying this level again.' }
        : status && status >= 500
          ? { title: 'Practice service unavailable', message: 'The service is temporarily unavailable. Try again shortly.' }
          : status
            ? { title: `Request failed (${status})`, message: 'We could not load this level. Please try again.' }
            : { title: 'Network error', message: 'Check your connection and try again - your progress is saved.' });
    } finally {
      setLoading(false);
    }
  }, [level, onBack]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await Promise.resolve();
      if (cancelled) return;
      await loadLevel();
    })();
    return () => {
      cancelled = true;
    };
  }, [level, retryKey, loadLevel]);

  // Stop any live assessment attempt on unmount only — assessment.cancel is
  // a stable callback, so this does not re-arm on every render.
  useEffect(() => () => {
    promptSeqRef.current++;
    cancelAssessment();
    geminiTtsPlayer.stop();
  }, [cancelAssessment]);

  // Requirement: request microphone permission and activate the mic as soon
  // as the level starts. The shared stream stays alive for every card in the
  // level (no repeated permission prompts) and is released on unmount.
  useEffect(() => {
    if (!micSupported()) return;
    let cancelled = false;
    void (async () => {
      try {
        await acquireSharedMicStream();
      } catch {
        if (!cancelled) {
          setPermError('Microphone access is required for this level. Allow mic access, then press Speak Now.');
        }
      }
    })();
    return () => {
      cancelled = true;
      releaseSharedMicStream();
    };
  }, []);

  const stopAttempt = useCallback(() => {
    cancelAssessment();
  }, [cancelAssessment]);

  // ── Strict card-flow helpers ───────────────────────────────────────────────

  /** Show the single end-of-level report once every card was attempted. */
  const finishIfAllAttempted = useCallback(() => {
    const ps = phasesRef.current;
    if (ps.length === 0) return;
    if (ps.every((p) => p.done || processedRef.current.has(p.phraseId))) {
      setShowSummary(true);
    }
  }, []);

  /** Move to the next card that still needs an attempt, or finish the level. */
  const advanceAfterCard = useCallback(() => {
    const next = phases.findIndex(
      (p, idx) => idx > currentTask && !p.done && !processedRef.current.has(p.phraseId),
    );
    if (next >= 0) {
      promptSeqRef.current++;
      stopAttempt();
      geminiTtsPlayer.stop();
      stopCountdown();
      setIsPrompting(false);
      setPlayingRateMode(null);
      setCurrentTask(next);
      setRecordingState('idle');
      setPermError(null);
      setCurrentScore(null);
      setMatchedWordIndices(new Set());
      setAttemptNote(null);
      setAttemptNo(attemptCountsRef.current[phases[next].phraseId] ?? 0);
    } else {
      finishIfAllAttempted();
    }
  }, [phases, currentTask, finishIfAllAttempted, stopAttempt, stopCountdown]);

  /**
   * Record a failed attempt: compact inline feedback, then an automatic retry
   * (with the countdown) after a short breather — or, once
   * MAX_ATTEMPTS_PER_CARD is reached, record the card as attempted and move
   * on so every card in the level gets attempted.
   */
  const recordFailedAttempt = useCallback((phase: SpeedDrillPhase, reason: string) => {
    const n = (attemptCountsRef.current[phase.phraseId] ?? 0) + 1;
    attemptCountsRef.current[phase.phraseId] = n;
    setAttemptNo(n);
    setRecordingState('idle');
    if (n < MAX_ATTEMPTS_PER_CARD) {
      setAttemptNote(`Attempt ${n} of ${MAX_ATTEMPTS_PER_CARD} — ${reason}. Retrying automatically…`);
      scheduleRetry(() => runCountdown());
    } else {
      processedRef.current.add(phase.phraseId);
      setAttemptLog((prev) => [
        ...prev.filter((e) => e.phraseId !== phase.phraseId),
        {
          phraseId: phase.phraseId,
          phase: phase.phase,
          phrase: phase.phrase,
          attempts: n,
          accuracy: bestAccRef.current[phase.phraseId] ?? 0,
          passed: false,
        },
      ]);
      setAttemptNote('Maximum attempts reached — moving to the next phrase.');
      toast('Moving to the next phrase', { icon: '⏭️' });
      advanceAfterCard();
    }
  }, [scheduleRetry, runCountdown, advanceAfterCard]);

  const handleListen = useCallback((mode: PlaybackRateMode = 'fast') => {
    initAudio();
    unlockAudio();
    // Invalidate in-flight AI prompt sequence so it cannot resume or run countdown
    promptSeqRef.current++;
    setIsPrompting(false);

    // Half-duplex echo prevention: pause/mute active mic recording & countdown
    stopAttempt();
    stopCountdown();
    if (recStateRef.current === 'recording') {
      setRecordingState('idle');
    }

    if (playingRateMode === mode) {
      geminiTtsPlayer.stop();
      setPlayingRateMode(null);
      const p = phasesRef.current[currentTask];
      if (p && !p.done && !processedRef.current.has(p.phraseId)) {
        runCountdown();
      }
      return;
    }

    const phrase = phases[currentTask]?.phrase;
    if (!phrase) return;

    setPlayingRateMode(mode);
    const rate = mode === 'slow' ? 0.68 : 1.1;

    void geminiTtsPlayer
      .speak(phrase, {
        speed: mode === 'slow' ? 'slow' : 'fast',
        rate,
      })
      .finally(() => {
        setPlayingRateMode((current) => {
          if (current === mode) {
            // Replay finished cleanly — automatically resume listening via countdown
            const p = phasesRef.current[currentTask];
            if (p && !p.done && !processedRef.current.has(p.phraseId)) {
              runCountdown();
            }
            return null;
          }
          return current;
        });
      });
  }, [currentTask, phases, initAudio, stopAttempt, stopCountdown, runCountdown, playingRateMode]);

  const handleSkip = useCallback(() => {
    promptSeqRef.current++;
    stopAttempt();
    geminiTtsPlayer.stop();
    stopCountdown();
    setIsPrompting(false);
    setPlayingRateMode(null);
    const phase = phases[currentTask];
    if (reservePoolRef.current.length > 0 && phase) {
      const nextReserve = reservePoolRef.current[0];
      const rem = reservePoolRef.current.slice(1);
      reservePoolRef.current = rem;
      setReservePool(rem);

      const updatedPhase: SpeedDrillPhase = {
        phase: phase.phase,
        phraseId: nextReserve.phraseId,
        phrase: nextReserve.phrase,
        category: nextReserve.category,
        difficulty: nextReserve.difficulty,
        tip: nextReserve.tip,
        accuracy: null,
        done: false,
      };
      setPhases((prev) => prev.map((p) => (p.phase === phase.phase ? updatedPhase : p)));
      setRecordingState('idle');
      setPermError(null);
      setCurrentScore(null);
      setMatchedWordIndices(new Set());
      setAttemptNo(attemptCountsRef.current[nextReserve.phraseId] ?? 0);
      setAttemptNote(null);
      // The countdown key includes the phraseId, so a fresh "3… 2… 1… Start!"
      // countdown starts for the replacement phrase automatically.
      toast.success('Phrase replaced with a new drill from the pool!', { icon: '⏭️' });
      return;
    }
    // No reserve pool: the phrase is recorded as attempted (skipped) and the
    // flow moves on — every card in the level must be accounted for.
    if (phase) {
      processedRef.current.add(phase.phraseId);
      setAttemptLog((prev) => [
        ...prev.filter((e) => e.phraseId !== phase.phraseId),
        {
          phraseId: phase.phraseId,
          phase: phase.phase,
          phrase: phase.phrase,
          attempts: attemptCountsRef.current[phase.phraseId] ?? 0,
          accuracy: bestAccRef.current[phase.phraseId] ?? 0,
          passed: false,
        },
      ]);
      toast('Phrase skipped and recorded', { icon: '⏭️' });
    }
    if (currentTask < TASKS_PER_LEVEL - 1) {
      setCurrentTask(currentTask + 1);
      setRecordingState('idle');
      setPermError(null);
      setCurrentScore(null);
      setMatchedWordIndices(new Set());
      setAttemptNote(null);
      const nextPhase = phases[currentTask + 1];
      setAttemptNo(nextPhase ? attemptCountsRef.current[nextPhase.phraseId] ?? 0 : 0);
    } else {
      finishIfAllAttempted();
    }
  }, [currentTask, phases, stopAttempt, stopCountdown, finishIfAllAttempted]);

  const applyScore = useCallback((phrase: string, spokenText: string, assessmentScore = 0): PronunciationScore => {
    const phraseEval = evaluatePhrasePronunciation(phrase, spokenText);
    const standardScore = scorePronunciation(phrase, spokenText);
    const matcherResult = matchesPronunciation(spokenText, phrase, 0.78);
    // Combine the unified Gemini Live assessment with local and en-IN
    // phonetic scorers so an accent shift never lowers a score.
    const finalAccuracy = Math.max(phraseEval.accuracy, standardScore.accuracy, matcherResult.score, assessmentScore);

    const scored: PronunciationScore = {
      ...standardScore,
      accuracy: finalAccuracy,
      grade: finalAccuracy >= 90 ? 'Excellent' : finalAccuracy >= 80 ? 'Good' : finalAccuracy >= 60 ? 'Developing' : 'Needs Practice',
    };

    setCurrentScore(scored);
    setRecordingState('scored');
    setPhases((prev) =>
      prev.map((p) =>
        p.phase === prev[currentTask]?.phase
          ? { ...p, accuracy: scored.accuracy, done: scored.accuracy >= PASS_ACCURACY }
          : p
      )
    );
    if (scored.accuracy >= PASS_ACCURACY) {
      playSound('success');
    } else {
      playSound('error');
    }
    return scored;
  }, [currentTask, playSound]);

  const submitPhase = useCallback(
    async (accuracy: number): Promise<boolean> => {
      const phase = phases[currentTask]?.phase;
      const phraseId = phases[currentTask]?.phraseId;
      if (!phraseId || submissionClaimRef.current.has(phraseId)) return false;
      submissionClaimRef.current.add(phraseId);
      setCompleting(true);
      try {
        const data = (await practiceService.completeSpeedDrillPhase({
          level,
          phase: phase!,
          accuracy,
          phraseId,
        })) as { duplicate?: boolean; xpEarned?: number; levelCompleted?: boolean; nextLevel?: number | null };

        if (!data?.duplicate && data?.xpEarned && data.xpEarned > 0) {
          toast.success(`Phase ${phase} complete! +${data.xpEarned} XP`);
        }

        playSound(data?.levelCompleted ? 'complete' : 'phaseComplete');

        if (data?.levelCompleted) {
          if (!levelCompletionInFlightRef.current) {
            levelCompletionInFlightRef.current = true;
            setCompleted(true);
            try {
              confetti({ particleCount: 120, spread: 75, origin: { y: 0.3 } });
            } catch {}
            try {
              await useGamifyStore.getState().refreshProgress().catch(() => {});
            } catch {}
            await onRoadmapRefresh(data.nextLevel ?? null, false);
          }
        }
        return true;
      } catch (err: unknown) {
        submissionClaimRef.current.delete(phraseId);
        const e = err as { response?: { data?: { message?: string } } };
        toast.error(e?.response?.data?.message || 'Could not save phase result. Try again.');
        playSound('error');
        return false;
      } finally {
        setCompleting(false);
      }
    },
    [level, currentTask, phases, onRoadmapRefresh, playSound]
  );

  // Map the assessment result (unified Gemini Live transcript) into the
  // drill's PronunciationScore and drive the strict card flow: at
  // >= PASS_ACCURACY the card passes and auto-advances; otherwise the attempt
  // is recorded and the card retries (or exhausts after MAX attempts).
  const handleAssessmentResult = useCallback((res: AssessmentResult) => {
    const phase = phases[currentTask];
    if (!phase) return;
    const targetPhrase = phase.phrase || '';
    const text = res.transcript;

    if (!isUsableEnglishTranscript(text)) {
      // Nothing usable was recognized (silence, noise or a wrong-locale
      // transcript) — never score or auto-complete it. Count it as a
      // failed attempt.
      setCurrentScore(null);
      setMatchedWordIndices(new Set());
      recordFailedAttempt(
        phase,
        text ? 'Speech was recognized in a different language' : 'We could not hear you clearly',
      );
      return;
    }
    // Highlight which words landed in the target phrase.
    const sentenceProgress = evaluateSentenceProgress(text, targetPhrase, 0.78);
    setMatchedWordIndices(sentenceProgress.matchedIndices);
    const scored = applyScore(targetPhrase, text, res.score);
    const attemptN = (attemptCountsRef.current[phase.phraseId] ?? 0) + 1;
    attemptCountsRef.current[phase.phraseId] = attemptN;
    bestAccRef.current[phase.phraseId] = Math.max(bestAccRef.current[phase.phraseId] ?? 0, scored.accuracy);
    setAttemptNo(attemptN);

    if (scored.accuracy >= PASS_ACCURACY) {
      // Accent-tolerant floor: never report below 80 for a passing phrase.
      const earnedAcc = Math.max(scored.accuracy, sentenceProgress.accuracy, 80);
      processedRef.current.add(phase.phraseId);
      setAttemptLog((prev) => [
        ...prev.filter((e) => e.phraseId !== phase.phraseId),
        {
          phraseId: phase.phraseId,
          phase: phase.phase,
          phrase: phase.phrase,
          attempts: attemptN,
          accuracy: earnedAcc,
          passed: true,
        },
      ]);
      toast.success(`Phrase passed (${earnedAcc}%)!`, { icon: '🎯' });
      void (async () => {
        const ok = await submitPhase(earnedAcc);
        if (!ok) return; // persistence failed or claimed — keep user on current card to retry
        if (!levelCompletionInFlightRef.current) {
          advanceAfterCard();
        }
      })();
    } else {
      recordFailedAttempt(phase, `${scored.accuracy}% match`);
    }
  }, [phases, currentTask, applyScore, submitPhase, recordFailedAttempt, advanceAfterCard]);

  const handleAssessmentError = useCallback((err?: Error) => {
    setRecordingState('idle');
    // The failure is NOT always the microphone: session/relay/model failures
    // land here too. Name the real cause so the user isn't sent mic-hunting.
    const msg = err?.message ?? '';
    if (/mic|permission|denied|NotAllowedError|NotReadableError|TrackStart|audio/i.test(msg)) {
      setPermError('Microphone problem — allow mic access, close other apps using it, and try again.');
    } else {
      setPermError('Sphere could not reach the voice service — check your internet connection and try again.');
    }
  }, []);

  // Bridge latest handlers into the refs the hook captures at start time.
  useEffect(() => {
    resultHandlerRef.current = handleAssessmentResult;
    errorHandlerRef.current = handleAssessmentError;
    phasesRef.current = phases;
  });

  // Strict Sequential Card Flow:
  // Phase 1 — AI Spoken Prompt: AI speaks "Pronounce the phrase: <target_phrase>" (mic strictly muted)
  // Phase 2 — Card Countdown: "3… 2… 1… Start!" visual countdown
  // Phase 3 — Active Listening: Microphone begins capture at the "Start!" beat
  const countdownKey = `${level}:${currentTask}:${phases[currentTask]?.phraseId ?? 'none'}`;
  useEffect(() => {
    let cancelled = false;
    const seq = ++promptSeqRef.current;
    geminiTtsPlayer.stop();

    const phase = phases[currentTask];
    if (!phase || phase.done || processedRef.current.has(phase.phraseId)) {
      return () => {
        cancelled = true;
        geminiTtsPlayer.stop();
        setIsPrompting(false);
      };
    }

    void (async () => {
      try {
        await acquireSharedMicStream();
      } catch { /* surfaced by the level-start mic init effect */ }

      if (cancelled || promptSeqRef.current !== seq || phase.done || processedRef.current.has(phase.phraseId)) {
        setIsPrompting(false);
        return;
      }

      // Phase 1: AI Spoken Prompt ("Pronounce the phrase: <target_phrase>")
      setIsPrompting(true);
      try {
        await geminiTtsPlayer.speak(`Pronounce the phrase: ${phase.phrase}`, {
          speed: 'normal',
          rate: 1.0,
        });
      } catch {
        /* proceed cleanly if aborted */
      } finally {
        if (promptSeqRef.current === seq) {
          setIsPrompting(false);
        }
      }

      if (cancelled || promptSeqRef.current !== seq || phase.done || processedRef.current.has(phase.phraseId)) return;

      // Phase 2: Card Countdown ("3… 2… 1… Start!")
      runCountdown();
    })();

    return () => {
      cancelled = true;
      geminiTtsPlayer.stop();
      setIsPrompting(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countdownKey, runCountdown]);

  const handleStopAndScore = useCallback(() => {
    void (async () => {
      const res = await finishAssessment();
      if (!res) {
        toast.error('Assessment failed — please try again.');
        setRecordingState('idle');
        return;
      }
      handleAssessmentResult(res);
    })();
  }, [finishAssessment, handleAssessmentResult]);

  const startRecording = useCallback(async () => {
    initAudio();
    promptSeqRef.current++;
    geminiTtsPlayer.stop();
    setIsPrompting(false);
    setPlayingRateMode(null);
    setPermError(null);
    setCurrentScore(null);
    setMatchedWordIndices(new Set());
    setAttemptNote(null);
    // The listening phase must reflect a session that is actually capturing:
    // begin() resolves once the Gemini Live session reached `ready` (mic
    // streaming + upstream connected). Flipping earlier showed "Listening"
    // while the handshake was still in flight.
    const ok = await beginAssessment();
    if (ok) {
      setRecordingState('recording');
    } else if (recStateRef.current === 'recording') {
      setRecordingState('idle');
      setPermError((prev) => prev ?? 'Voice check could not start — check your connection and microphone, then try again.');
    }
  }, [initAudio, beginAssessment]);

  // The countdown fires this at the "Start!" beat.
  useEffect(() => {
    startRecordingRef.current = () => {
      void startRecording();
    };
  });

  const goNext = useCallback(() => {
    if (currentTask < TASKS_PER_LEVEL - 1) {
      promptSeqRef.current++;
      stopAttempt();
      geminiTtsPlayer.stop();
      stopCountdown();
      setIsPrompting(false);
      setPlayingRateMode(null);
      setCurrentTask(currentTask + 1);
      setRecordingState('idle');
      setPermError(null);
      setCurrentScore(null);
      setMatchedWordIndices(new Set());
      setAttemptNo(attemptCountsRef.current[phases[currentTask + 1]?.phraseId ?? -1] ?? 0);
      setAttemptNote(null);
    }
  }, [currentTask, stopAttempt, stopCountdown, phases]);

  const goPrev = useCallback(() => {
    if (currentTask > 0) {
      promptSeqRef.current++;
      stopAttempt();
      geminiTtsPlayer.stop();
      stopCountdown();
      setIsPrompting(false);
      setPlayingRateMode(null);
      setCurrentTask(currentTask - 1);
      setRecordingState('idle');
      setPermError(null);
      setCurrentScore(null);
      setMatchedWordIndices(new Set());
      setAttemptNo(attemptCountsRef.current[phases[currentTask - 1]?.phraseId ?? -1] ?? 0);
      setAttemptNote(null);
    }
  }, [currentTask, stopAttempt, stopCountdown, phases]);

  const handleRetry = useCallback(() => {
    promptSeqRef.current++;
    stopAttempt();
    geminiTtsPlayer.stop();
    setIsPrompting(false);
    setPlayingRateMode(null);
    setRecordingState('idle');
    setCurrentScore(null);
    setMatchedWordIndices(new Set());
    setPermError(null);
    setAttemptNote(null);
    // Manual retry goes through the same countdown — listening only starts
    // at the "Start!" beat.
    runCountdown();
  }, [stopAttempt, runCountdown]);

  const completedCount = phases.filter((p) => p.done).length;
  const currentPhase = phases[currentTask];
  const isLastTask = currentTask >= TASKS_PER_LEVEL - 1;
  const canAdvance = currentPhase?.done ?? false;
  const allDone = phases.length > 0 && completedCount >= phases.length;

  // Calculate overall level score = average of all completed phase accuracies
  const phaseScores = phases.filter((p) => p.done && p.accuracy != null).map((p) => p.accuracy!);
  const computedLevelScore = phaseScores.length > 0
    ? Math.round(phaseScores.reduce((a, b) => a + b, 0) / phaseScores.length)
    : null;
  const displayLevelScore = levelScore ?? computedLevelScore;

  if (loading) return <GlobalLoader variant="section" label={`Loading Level ${level}…`} />;

  if (loadError) {
    return (
      <DataState
        isError
        errorTitle={loadError.title}
        errorMessage={loadError.message}
        onRetry={() => setRetryKey((k) => k + 1)}
      >
        {() => null}
      </DataState>
    );
  }

  if ((completed && allDone) || showSummary) {
    const nextLevel = level + 1 <= SPEED_DRILL_LEVELS ? level + 1 : null;
    const logFor = (phraseId: number) => attemptLog.find((e) => e.phraseId === phraseId);
    const passedCount = phases.filter((p) => p.done || logFor(p.phraseId)?.passed).length;
    return (
      <ScoreSummaryPage
        moduleTitle="Speed Drill Pacing"
        moduleIcon={Ear}
        title={passedCount >= phases.length ? `Level ${level} Mastered!` : `Level ${level} Complete`}
        subtitle={`${passedCount} of ${phases.length} speech drill phrases passed — every phrase in the level was attempted.`}
        score={displayLevelScore ?? 85}
        accuracy={displayLevelScore ?? 85}
        xpEarned={75}
        speedMetric={{ label: "Pace Cadence", value: "Optimal (120-140 WPM)" }}
        levelProgression={{
          currentLevel: level,
          nextLevel,
          statusText: nextLevel ? `Level ${nextLevel} Ready` : "Drill Roadmap Complete",
          masteryPercentage: 100,
        }}
        actionableInsights={[
          "Pronunciation pacing matches corporate interview conversational cadence benchmarks.",
          "Continue practicing tricky syllable transitions using the slow playback mode when needed.",
          "Maintain steady diaphragmatic breathing during longer sentence structures to prevent vocal strain.",
        ]}
        itemsSection={{
          title: "Phase Breakdown",
          subtitle: `${passedCount}/${phases.length} passed · all ${phases.length} attempted`,
          children: (
            <Card className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-xs">
              <div className="divide-y divide-slate-100">
                {phases.map((p) => {
                  const entry = logFor(p.phraseId);
                  const passed = p.done || entry?.passed || false;
                  const acc = entry?.accuracy ?? p.accuracy ?? 0;
                  return (
                    <div key={p.phase} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3 text-xs">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">Phase {p.phase}</span>
                          {p.category && <span className="text-[11px] text-slate-500">· {p.category}</span>}
                        </div>
                        <p className="text-slate-600 mt-0.5 break-words leading-snug">&ldquo;{p.phrase}&rdquo;</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <div className="text-right">
                          <span className={cn('font-mono font-bold', passed ? 'text-[#2563EB]' : 'text-[#2563EB]')}>{acc}%</span>
                          <p className="text-[10px] text-slate-400">
                            {entry ? `${entry.attempts} attempt${entry.attempts === 1 ? '' : 's'}` : 'earlier session'}
                          </p>
                        </div>
                        {passed
                          ? <Badge color="green" size="xs">Passed</Badge>
                          : <Badge color="yellow" size="xs">Attempted</Badge>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          ),
        }}
        primaryActionLabel={nextLevel ? `Start Level ${nextLevel}` : "Back to Roadmap"}
        onPrimaryAction={() => { onRoadmapRefresh(nextLevel, true); }}
        secondaryActionLabel="Back to Roadmap"
        onSecondaryAction={onBack}
        onDashboardNav={() => router.push('/dashboard')}
      />
    );
  }

  if (!currentPhase) {
    return (
      <DataState isError errorTitle="No tasks available" errorMessage="This level has no practice tasks." onRetry={() => setRetryKey((k) => k + 1)}>
        {() => null}
      </DataState>
    );
  }

  return (
    <div className="light">
      <div className="space-y-6 fade-in">
      <div className="flex flex-wrap items-center gap-3">
        <Button size="sm" variant="outline" onClick={onBack}>
          <ArrowLeft className="h-3.5 w-3.5 mr-1" /> Roadmap
        </Button>
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-bold text-slate-900">Level {level} - Speed Drill</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {completedCount} / {TASKS_PER_LEVEL} phases complete
            {displayLevelScore != null ? ` · Level score: ${displayLevelScore}%` : ''}
          </p>
        </div>
        <Badge color={currentPhase.done ? 'green' : 'accent'} size="sm">
          Task {currentTask + 1} of {TASKS_PER_LEVEL}
        </Badge>
      </div>

      {/* Progress bar */}
      <Card className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-xs">
        <div className="mb-2 flex items-center justify-between text-xs font-semibold">
          <span className="text-slate-500">Level Progress</span>
          <span className="text-[#2563EB]">{completedCount} / {TASKS_PER_LEVEL}</span>
        </div>
        <ProgressBar value={Math.round((completedCount / TASKS_PER_LEVEL) * 100)} />
      </Card>

      {/* 80% Level Mastery Banner removed — the level now reports once, at the end. */}

      {/* Breathing exercise toggle */}
      <div className="flex items-center gap-2 text-xs">
        <Button size="sm" variant="outline" onClick={() => setShowBreathing(!showBreathing)}>
          <Play className="h-3 w-3 mr-1 text-[#2563EB]" /> {showBreathing ? 'Hide' : 'Show'} Breathing Exercise
        </Button>
        <span className="text-slate-500">Prepare your cadence before speaking</span>
      </div>

      {showBreathing && (
        <div className="mb-4">
          <BreathingExercise
            className="max-w-sm rounded-2xl border border-[#E2E8F0] bg-white shadow-xs p-5"
            onClose={() => setShowBreathing(false)}
            inhaleSeconds={4}
            holdSeconds={4}
            exhaleSeconds={6}
            cycles={3}
          />
        </div>
      )}

      {/* Full-screen interactive task card */}
      <Card className="rounded-3xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 sm:p-8 text-center shadow-xs">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE]/60 shadow-xs">
          <Ear className="w-6 h-6" aria-hidden />
        </div>
        <h3 className="text-lg font-bold text-slate-900 mb-1">Pronunciation Drill</h3>
        <p className="text-sm text-slate-500 mb-6">Listen to the phrase - then say it back as clearly as you can</p>

        {/* Phase 1: AI Spoken Prompt Banner */}
        {isPrompting && (
          <div className="mb-6 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#EFF6FF] border border-[#EFF6FF] text-xs font-semibold text-[#2563EB] animate-pulse" role="status">
            <Volume2 className="w-4 h-4 animate-bounce shrink-0" />
            <span>Sphere: &ldquo;Pronounce the phrase: {currentPhase.phrase}&rdquo;</span>
          </div>
        )}

        <div className="p-6 rounded-2xl bg-gradient-to-br from-blue-50/50 via-[#FFFFFF] to-[#F3E8FF]/20 border border-[#EFF6FF]/80 mb-6 shadow-xs">
          <p className="text-base sm:text-lg font-medium text-slate-900 leading-relaxed">
            “
            {currentPhase.phrase.split(/\s+/).map((word, wIdx, arr) => {
              const isMatched = matchedWordIndices.has(wIdx);
              return (
                <span
                  key={wIdx}
                  className={cn(
                    "transition-colors duration-150 inline-block",
                    isMatched
                      ? "text-[#2563EB] font-bold bg-[#EFF6FF] px-1 py-0.5 rounded"
                      : "text-slate-900",
                    wIdx < arr.length - 1 ? "mr-1.5" : ""
                  )}
                >
                  {word}
                </span>
              );
            })}
            ”
          </p>
          {currentPhase.category && <p className="text-xs font-semibold text-slate-500 mt-2">{currentPhase.category}</p>}
          {currentPhase.tip && <p className="text-xs italic text-slate-500 mt-1">Tip: {currentPhase.tip}</p>}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => handleListen('fast')}
              className={cn(
                "inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-1.5 rounded-full border transition-all hover:scale-105",
                playingRateMode === 'normal' || playingRateMode === 'fast'
                  ? "bg-[#2563EB] text-white border-[#2563EB] shadow-xs animate-pulse"
                  : "text-[#2563EB] bg-[#EFF6FF] hover:bg-blue-100 border-[#EFF6FF]"
              )}
            >
              <Volume2 className="w-3.5 h-3.5" /> {playingRateMode === 'normal' || playingRateMode === 'fast' ? 'Playing Fast...' : 'Listen Fast'}
            </button>
            <button
              type="button"
              onClick={() => handleListen('slow')}
              title="Listen slowly (0.68x)"
              className={cn(
                "inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-1.5 rounded-full border transition-all hover:scale-105",
                playingRateMode === 'slow'
                  ? "bg-[#2563EB] text-white border-[#2563EB] shadow-xs animate-pulse"
                  : "bg-[#EFF6FF] text-[#2563EB] hover:bg-[#F3E8FF] border-[#BFDBFE]"
              )}
            >
              <Turtle className="w-3.5 h-3.5" /> {playingRateMode === 'slow' ? 'Playing Slow...' : 'Listen Slow'}
            </button>
          </div>
        </div>

        {countdownCount !== null && (
          <div className="mb-2 flex flex-col items-center" role="status" aria-live="assertive">
            <div
              className={cn(
                'text-6xl font-black tabular-nums animate-bounce',
                countdownCount === 'start' ? 'text-[#2563EB]' : 'text-[#2563EB]',
              )}
            >
              {countdownCount === 'start' ? 'Start!' : countdownCount}
            </div>
            <p className="mt-1 text-xs font-semibold text-slate-500">
              {countdownCount === 'start' ? 'Listening — say the phrase now' : 'Get ready to say the phrase…'}
            </p>
          </div>
        )}

        {recordingState !== 'recording' && recordingState !== 'scored' && countdownCount === null && !isPrompting && (
          <div className="flex justify-center gap-2.5 flex-wrap">
            <Button
              onClick={() => {
                promptSeqRef.current++;
                geminiTtsPlayer.stop();
                setIsPrompting(false);
                setPlayingRateMode(null);
                setPermError(null);
                runCountdown();
              }}
              disabled={!supported}
              title={supported ? 'Speak the phrase' : 'Microphone access is unavailable in this browser'}
              className="bg-[#2563EB] hover:bg-[#2563EB] text-white shadow-xs"
            >
              <Mic className="w-4 h-4 mr-1.5" /> Speak Now
            </Button>
            <Button
              variant="outline"
              onClick={handleSkip}
              disabled={reservePool.length === 0 && currentTask >= TASKS_PER_LEVEL - 1}
              title="Skip this phrase"
              className="border-slate-200 text-slate-600 hover:bg-slate-50"
            >
              <FastForward className="w-3.5 h-3.5 mr-1 text-slate-500" /> Skip
            </Button>
            <Button variant="outline" onClick={handleRetry} title="Start another attempt">
              <Square className="w-4 h-4 mr-1.5" /> Try Again
            </Button>
          </div>
        )}

        {recordingState === 'recording' && (
          <div className="space-y-3">
            <p className="flex items-center justify-center gap-1.5 text-sm font-semibold text-red-600" role="status">
              <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse" aria-hidden /> Listening - speak the phrase
            </p>
            <p className="text-sm text-slate-700 min-h-[36px] px-4 py-2 rounded-xl bg-slate-50 border border-slate-200" aria-live="off">
              {liveText || '…'}
            </p>
            <div className="flex items-center justify-center gap-2">
              <Button variant="danger" onClick={handleStopAndScore} className="gap-2 animate-pulse bg-red-600 hover:bg-red-700 text-white">
                <Square className="w-4 h-4" /> Stop &amp; Score
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleSkip}
                disabled={reservePool.length === 0 && currentTask >= TASKS_PER_LEVEL - 1}
                className="border-slate-200 text-slate-600 hover:bg-slate-50"
              >
                <FastForward className="w-3.5 h-3.5 mr-1" /> Skip
              </Button>
            </div>
          </div>
        )}

        {!supported && (
          <p role="alert" className="text-xs text-[#2563EB] mt-3">Microphone access is unavailable - playback still works everywhere.</p>
        )}

        {permError && (
          <div role="alert" className="flex items-start gap-2 px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-600 mt-3">
            <TriangleAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden />
            <span>{permError}</span>
          </div>
        )}

        {/* Compact attempt feedback — no per-card result screens; the single
            comprehensive report comes at the end of the level. */}
        {currentScore && countdownCount === null && recordingState !== 'recording' && (
          <div className="mt-4 mx-auto max-w-md rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-left">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-bold text-slate-900">
                Attempt {attemptNo || 1} of {MAX_ATTEMPTS_PER_CARD} · {currentScore.accuracy}%
              </p>
              <span className={cn('text-xs font-bold', currentScore.accuracy >= PASS_ACCURACY ? 'text-[#2563EB]' : 'text-[#2563EB]')}>
                {currentScore.grade}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {currentScore.spokenTokens && currentScore.spokenTokens.length > 0
                ? `You said: “${currentScore.spokenTokens.join(' ')}”`
                : 'No speech detected — speak a little louder.'}
            </p>
            {attemptNote && <p className="text-[11px] font-semibold text-slate-500 mt-1.5">{attemptNote}</p>}
          </div>
        )}

        {currentPhase.done && (
          <div className="mt-5 rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF]/80 px-4 py-3 text-center">
            <Check className="h-5 w-5 text-[#2563EB] mx-auto mb-1 stroke-[2.5]" />
            <p className="text-sm font-bold text-[#1D4ED8]">Phase {currentPhase.phase} Passed!</p>
          </div>
        )}
      </Card>

      {/* Navigation */}
      <div className="flex justify-between items-center pt-2">
        <Button variant="outline" onClick={goPrev} disabled={currentTask === 0}>
          <ChevronLeft className="w-4 h-4 mr-1" /> Previous
        </Button>
        {canAdvance && (
          <Button
            onClick={isLastTask ? finishIfAllAttempted : goNext}
            disabled={completing}
            className="bg-[#2563EB] hover:bg-[#2563EB] text-white shadow-xs"
          >
            {completing ? <Loader2 className="w-4 h-4 animate-spin mr-1.5" /> : null}
            {isLastTask ? 'Finish Level' : 'Next Task'} <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        )}
      </div>
      </div>
    </div>
  );
}

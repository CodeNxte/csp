"use client";
/**
 * Vocabulary Level View - full-screen interactive task flow.
 *
 * Each level has exactly 10 words. The microphone is initialized once at level
 * start and the shared stream stays alive for every card (no repeated
 * permission prompts). Every card plays a visual "3… 2… 1… Start!" countdown —
 * listening/evaluation begins only at the "Start!" beat. A word passes at
 * >= 80% accuracy (persisted via markWordStudied) and auto-advances; every
 * failed attempt is recorded, and after MAX_ATTEMPTS_PER_CARD failed attempts
 * the card is marked attempted and the flow moves on, so all 10 words get
 * attempted. There are no per-card result screens: ONE comprehensive summary
 * report is shown at the very end of the level (level completion is submitted
 * only when enough words passed).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLatest } from '@/lib/gemini-live/useLatest';
import { useRouter } from 'next/navigation';
import confetti from 'canvas-confetti';
import {
  ArrowLeft, Mic, Square, Volume2, Loader2,
  Check, TriangleAlert, Play, ChevronRight,
  ChevronLeft, BookOpen, Turtle, FastForward,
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
import { type PronunciationScore } from '@/features/workspace/VoicePractice/components/pronunciation';
import { evaluatePhoneticMatch } from '@/lib/voice/pronunciation-evaluator';
import { matchesPronunciation } from '@/lib/voice/pronunciation-matcher';
import { isUsableEnglishTranscript } from '@/lib/voice/transcript-validation';
import { useVoiceAssessment, type AssessmentResult } from '@/lib/gemini-live/useVoiceAssessment';
import { useCardCountdown, MAX_ATTEMPTS_PER_CARD } from '@/features/workspace/VoicePractice/components/useCardCountdown';
import { acquireSharedMicStream, releaseSharedMicStream } from '@/lib/voice/shared-mic';
import { geminiTtsPlayer, unlockAudio } from '@/lib/gemini-live/gemini-tts-player';
import { LiveTranscriptPanel, type TranscriptStatus } from '@/features/workspace/VoicePractice/components/LiveTranscriptPanel';
import BreathingExercise from '@/components/learning/BreathingExercise';
import { ITEMS_PER_LEVEL } from '@/lib/vocabulary-constants';

const PASS_ACCURACY = 80;
const TASKS_PER_LEVEL = ITEMS_PER_LEVEL;

interface VocabWord {
  item: number;
  wordId: number;
  word: string;
  meaning: string | null;
  example: string | null;
  pronunciation: string | null;
  tamilMeaning?: string | null;
  difficulty: string | null;
  category: string | null;
  done: boolean;
}

interface VocabLevelResponse {
  level: number;
  items: VocabWord[];
  reservePool?: VocabWord[];
  itemsPerLevel: number;
  completed: boolean;
  levelScore: number | null;
  nextLevel: number | null;
  hasContent: boolean;
  message?: string;
}

type RecordingState = 'idle' | 'recording' | 'scored';

/** One card's recorded attempts for the single end-of-level report. */
interface AttemptLogEntry {
  wordId: number;
  word: string;
  attempts: number;
  accuracy: number;
  passed: boolean;
}

/** Reference-word playback pace (exact rates: slow 0.68x, fast 1.05x). */
type PlaybackRateMode = 'normal' | 'fast' | 'slow';

function micSupported() {
  return (
    typeof window !== 'undefined' &&
    Boolean(navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function')
  );
}

interface VocabularyLevelViewProps {
  level: number;
  onBack: () => void;
  onRoadmapRefresh: (nextLevel: number | null, open?: boolean) => void;
}

export default function VocabularyLevelView({ level, onBack, onRoadmapRefresh }: VocabularyLevelViewProps) {
  const router = useRouter();
  const [words, setWords] = useState<VocabWord[]>([]);
  const [reservePool, setReservePool] = useState<VocabWord[]>([]);
  const reservePoolRef = useRef<VocabWord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<{ title: string; message: string } | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [completed, setCompleted] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [total, setTotal] = useState(0);
  const [nextLevel, setNextLevel] = useState<number | null>(null);
  const [currentTask, setCurrentTask] = useState(0);
  const [recordingState, setRecordingState] = useState<RecordingState>('idle');
  // Independent transcription display state (display-only; never read by scoring).
  const [settledTranscript, setSettledTranscript] = useState<string | null>(null);
  const [transcribing, setTranscribing] = useState(false);
  const [permError, setPermError] = useState<string | null>(null);
  const [levelScore, setLevelScore] = useState<number | null>(null);
  const [showSummary, setShowSummary] = useState(false);
  const [showBreathing, setShowBreathing] = useState(false);
  const [currentScore, setCurrentScore] = useState<PronunciationScore | null>(null);
  const [listened, setListened] = useState(false);
  const [playingRateMode, setPlayingRateMode] = useState<PlaybackRateMode | null>(null);
  /** Phase 1: AI spoken prompt is guiding the candidate ("Pronounce the word: ...") */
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
  /** Failed attempts per card, across the whole level. */
  const attemptCountsRef = useRef<Record<string, number>>({});
  /** Best accuracy achieved per card (reported when attempts are exhausted). */
  const bestAccRef = useRef<Record<string, number>>({});
  /** Cards already handled (passed, exhausted or skipped). The countdown
   * effect skips these so a reposition can never restart a finished card. */
  const processedRef = useRef<Set<string>>(new Set());
  /** Always-fresh mirror of `words` for callbacks that run after awaits. */
  const wordsRef = useRef<VocabWord[]>([]);
  /** The countdown fires this at the "Start!" beat (bridged every render). */
  const startRecordingRef = useRef<() => void>(() => {});
  /** Generation counter to cleanly abort in-flight AI prompt sequences on interrupt. */
  const promptSeqRef = useRef<number>(0);
  /** Guards double level-finish (report + completion call). */
  const levelFinishedRef = useRef(false);
  /** In-flight submission claim to prevent duplicate or concurrent card submissions. */
  const submissionClaimRef = useRef<Set<string>>(new Set());
  /** Dedicated guard ensuring level completion is triggered at most once. */
  const levelCompletionInFlightRef = useRef(false);
  /** Bridged handleCompleteLevel (defined later in the component). */
  const completeLevelRef = useRef<() => void>(() => {});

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
    referenceText: words[currentTask]?.word || '',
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
    } catch { /* Audio not available */ }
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

  const playSound = useCallback((type: 'success' | 'error') => {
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
      } else {
        freqParam.setValueAtTime(300, ctx.currentTime);
        freqParam.exponentialRampToValueAtTime(200, ctx.currentTime + 0.2);
      }

      gainParam.setValueAtTime(0.1, ctx.currentTime);
      gainParam.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    } catch { /* Silent fallback */ }
  }, [soundEnabled, voicePracticeSound, initAudio]);

  const loadLevel = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data: VocabLevelResponse = await practiceService.getVocabLevel(level) as unknown as VocabLevelResponse;
      if (data.hasContent === false) {
        toast.error(data.message || 'Content is currently unavailable for this level.');
        onBack();
        return;
      }
      setWords(data.items || []);
      setReservePool(data.reservePool || []);
      reservePoolRef.current = data.reservePool || [];
      setTotal(data.itemsPerLevel || TASKS_PER_LEVEL);
      setCompleted(data.completed || false);
      setLevelScore(data.levelScore ?? null);
      setNextLevel(data.nextLevel ?? null);
      levelFinishedRef.current = false;

      // Words already studied before this visit count as attempted — the
      // countdown flow must never re-run them.
      (data.items || []).forEach((w: VocabWord) => {
        if (w.done) processedRef.current.add(w.word.toLowerCase());
      });

      // Resume at the first incomplete item
      const firstIncomplete = (data.items || []).findIndex((w: VocabWord) => !w.done);
      setCurrentTask(firstIncomplete >= 0 ? firstIncomplete : 0);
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
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level, retryKey]);

  // Stop any live assessment attempt and abort any running TTS on unmount.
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
          setPermError('Microphone access is required for this level. Allow mic access, then press Pronounce Now.');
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

  /**
   * Show the single end-of-level report once every card was attempted, and
   * submit level completion only when enough words passed (the server
   * requires >= 80% studied; otherwise the report still shows).
   */
  const finishIfAllAttempted = useCallback(() => {
    if (levelFinishedRef.current) return;
    const ws = wordsRef.current;
    if (ws.length === 0) return;
    if (!ws.every((w) => w.done || processedRef.current.has(w.word.toLowerCase()))) return;
    levelFinishedRef.current = true;
    setShowSummary(true);
    const minRequired = Math.ceil(TASKS_PER_LEVEL * 0.8);
    const passedCount = ws.filter((w) => w.done).length;
    if (passedCount >= minRequired) {
      completeLevelRef.current();
    }
  }, []);

  /** Move to the next card that still needs an attempt, or finish the level. */
  const advanceAfterCard = useCallback(() => {
    const next = words.findIndex(
      (w, idx) => idx > currentTask && !w.done && !processedRef.current.has(w.word.toLowerCase()),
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
      setCurrentScore(null);
      setPermError(null);
      setListened(false);
      setSettledTranscript(null);
      setAttemptNote(null);
      setAttemptNo(attemptCountsRef.current[words[next].word.toLowerCase()] ?? 0);
    } else {
      finishIfAllAttempted();
    }
  }, [words, currentTask, finishIfAllAttempted, stopAttempt, stopCountdown]);

  /**
   * Record a failed attempt: compact inline feedback, then an automatic retry
   * (with the countdown) after a short breather — or, once
   * MAX_ATTEMPTS_PER_CARD is reached, record the card as attempted and move
   * on so every card in the level gets attempted.
   */
  const recordFailedAttempt = useCallback((word: string, reason: string) => {
    const key = word.toLowerCase();
    const n = (attemptCountsRef.current[key] ?? 0) + 1;
    attemptCountsRef.current[key] = n;
    setAttemptNo(n);
    setRecordingState('idle');
    if (n < MAX_ATTEMPTS_PER_CARD) {
      setAttemptNote(`Attempt ${n} of ${MAX_ATTEMPTS_PER_CARD} — ${reason}. Retrying automatically…`);
      scheduleRetry(() => runCountdown());
    } else {
      processedRef.current.add(key);
      setAttemptLog((prev) => [
        ...prev.filter((e) => e.word.toLowerCase() !== key),
        {
          wordId: wordsRef.current[currentTask]?.wordId ?? 0,
          word,
          attempts: n,
          accuracy: bestAccRef.current[key] ?? 0,
          passed: false,
        },
      ]);
      setAttemptNote('Maximum attempts reached — moving to the next word.');
      toast('Moving to the next word', { icon: '⏭️' });
      advanceAfterCard();
    }
  }, [scheduleRetry, runCountdown, advanceAfterCard, currentTask]);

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
      const w = wordsRef.current[currentTask];
      if (w && !w.done && !processedRef.current.has(w.word.toLowerCase())) {
        runCountdown();
      }
      return;
    }

    const word = words[currentTask]?.word;
    if (!word) return;

    setListened(true);
    setPlayingRateMode(mode);
    const rate = mode === 'slow' ? 0.68 : 1.1;

    void geminiTtsPlayer
      .speak(word, {
        speed: mode === 'slow' ? 'slow' : 'fast',
        rate,
      })
      .finally(() => {
        setPlayingRateMode((current) => {
          if (current === mode) {
            // Replay finished cleanly — automatically resume listening via countdown
            const w = wordsRef.current[currentTask];
            if (w && !w.done && !processedRef.current.has(w.word.toLowerCase())) {
              runCountdown();
            }
            return null;
          }
          return current;
        });
      });
  }, [currentTask, words, initAudio, stopAttempt, stopCountdown, runCountdown, playingRateMode]);

  /** Persist the word as studied. Resolves true only when the server accepted. */
  const markDone = useCallback(async (method: string, targetWordData?: VocabWord): Promise<boolean> => {
    setRecordingState('idle');
    const wordData = targetWordData ?? words[currentTask];
    if (!wordData) return false;
    const key = wordData.word.toLowerCase();
    if (submissionClaimRef.current.has(key)) return false;
    submissionClaimRef.current.add(key);
    setCompleting(true);
    try {
      await practiceService.markWordStudied(wordData.word);
      toast.success(
        method === 'self'
          ? `"${wordData.word}" practiced - well done!`
          : `"${wordData.word}" completed!`,
      );
      setWords((prev) => prev.map((w) => (w.item === wordData.item ? { ...w, done: true } : w)));
      return true;
    } catch (err: unknown) {
      submissionClaimRef.current.delete(key);
      const e = err as { response?: { status?: number; data?: { message?: string } } };
      const locked = e?.response?.status === 403;
      toast.error(
        locked
          ? 'This session is locked. Complete the previous level first.'
          : (e?.response?.data?.message || 'Could not save your progress. Try again.'),
      );
      setRecordingState('scored');
      return false;
    } finally {
      setCompleting(false);
    }
  }, [currentTask, words]);

  const applyScore = useCallback((targetWord: string, spokenText: string, assessmentScore = 0): PronunciationScore => {
    const match = evaluatePhoneticMatch(targetWord, spokenText);
    const matcher = matchesPronunciation(spokenText, targetWord, 0.78);
    // Combine the local phonetic scorer, the fuzzy en-IN matcher, and the
    // unified Gemini Live assessment score so an accent shift never lowers a score.
    const accuracy = Math.max(match.score, matcher.score, assessmentScore);
    const isMatched = match.matched || matcher.matched || assessmentScore >= 78;

    const scored: PronunciationScore = {
      accuracy,
      grade: accuracy >= 90 ? 'Excellent' : accuracy >= 80 ? 'Good' : accuracy >= 60 ? 'Developing' : 'Needs Practice',
      correct: isMatched ? [0] : [],
      missed: isMatched ? [] : [0],
      extra: [],
      fillers: 0,
      wpm: 120,
      targetTokens: [targetWord],
      spokenTokens: matcher.bestMatch ? [matcher.bestMatch] : match.bestSpokenWord ? [match.bestSpokenWord] : [],
    };

    setCurrentScore(scored);
    setRecordingState('scored');
    if (scored.accuracy >= PASS_ACCURACY) {
      playSound('success');
    } else {
      playSound('error');
    }
    return scored;
  }, [playSound]);

  // Map the assessment result (unified Gemini Live transcript) into the
  // level view's PronunciationScore and drive the strict card flow: at
  // >= 80% the word is persisted and auto-advances; otherwise the attempt is
  // recorded and the card retries (or exhausts after MAX attempts).
  const handleAssessmentResult = useCallback((res: AssessmentResult) => {
    setTranscribing(false);
    const currentWordData = words[currentTask];
    if (!currentWordData) return;
    const targetWord = currentWordData.word;
    const key = targetWord.toLowerCase();
    const text = res.transcript;

    if (!isUsableEnglishTranscript(text)) {
      // Nothing usable was recognized (silence, noise or a wrong-locale
      // transcript) — never score or auto-complete it. Count it as a
      // failed attempt.
      setSettledTranscript('');
      setCurrentScore(null);
      recordFailedAttempt(
        targetWord,
        text ? 'Speech was recognized in a different language' : 'We could not hear the word clearly',
      );
      return;
    }
    setSettledTranscript(text);
    const scored = applyScore(targetWord, text, res.score);
    const attemptN = (attemptCountsRef.current[key] ?? 0) + 1;
    attemptCountsRef.current[key] = attemptN;
    bestAccRef.current[key] = Math.max(bestAccRef.current[key] ?? 0, scored.accuracy);
    setAttemptNo(attemptN);

    if (scored.accuracy >= PASS_ACCURACY) {
      void (async () => {
        const ok = await markDone('stt', currentWordData);
        if (!ok) return; // persistence failed or claimed — the user retries this card
        processedRef.current.add(key);
        setAttemptLog((prev) => [
          ...prev.filter((e) => e.word.toLowerCase() !== key),
          {
            wordId: currentWordData.wordId,
            word: targetWord,
            attempts: attemptN,
            accuracy: scored.accuracy,
            passed: true,
          },
        ]);
        if (!levelFinishedRef.current && !levelCompletionInFlightRef.current) {
          advanceAfterCard();
        }
      })();
    } else {
      recordFailedAttempt(targetWord, `${scored.accuracy}% match`);
    }
  }, [words, currentTask, applyScore, markDone, recordFailedAttempt, advanceAfterCard]);

  const handleAssessmentError = useCallback((err?: Error) => {
    setTranscribing(false);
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

  // Bridge the handlers into the assessment options declared above. Assigned
  // in an effect (declared after useLatest's own) so they always win.
  useEffect(() => {
    resultHandlerRef.current = handleAssessmentResult;
    errorHandlerRef.current = handleAssessmentError;
    wordsRef.current = words;
  });

  // Strict Sequential Card Flow:
  // Phase 1 — AI Spoken Prompt: AI speaks "Pronounce the word: <target_word>" (mic strictly muted)
  // Phase 2 — Card Countdown: "3… 2… 1… Start!" visual countdown
  // Phase 3 — Active Listening: Microphone begins capture at the "Start!" beat
  const countdownKey = `${level}:${currentTask}:${words[currentTask]?.word ?? 'none'}`;
  useEffect(() => {
    let cancelled = false;
    const seq = ++promptSeqRef.current;
    geminiTtsPlayer.stop();

    const w = words[currentTask];
    if (!micSupported() || !w || w.done || processedRef.current.has(w.word.toLowerCase())) {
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

      if (cancelled || promptSeqRef.current !== seq || w.done || processedRef.current.has(w.word.toLowerCase())) {
        setIsPrompting(false);
        return;
      }

      // Phase 1: AI Spoken Prompt ("Pronounce the word: <target_word>")
      setIsPrompting(true);
      try {
        await geminiTtsPlayer.speak(`Pronounce the word: ${w.word}`, {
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

      if (cancelled || promptSeqRef.current !== seq || w.done || processedRef.current.has(w.word.toLowerCase())) return;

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
    setTranscribing(true);
    void (async () => {
      const res = await finishAssessment();
      setTranscribing(false);
      if (!res) {
        toast.error('Assessment failed — please try again.');
        setRecordingState('idle');
        return;
      }
      handleAssessmentResult(res);
    })();
  }, [finishAssessment, handleAssessmentResult]);

  const handleSkip = useCallback(() => {
    promptSeqRef.current++;
    stopAttempt();
    geminiTtsPlayer.stop();
    stopCountdown();
    setIsPrompting(false);
    setPlayingRateMode(null);
    const currentWordData = words[currentTask];
    if (reservePoolRef.current.length > 0 && currentWordData) {
      const nextReserve = reservePoolRef.current[0];
      const rem = reservePoolRef.current.slice(1);
      reservePoolRef.current = rem;
      setReservePool(rem);

      const updatedWord: VocabWord = {
        item: currentWordData.item,
        wordId: nextReserve.wordId || nextReserve.item || (currentWordData.wordId ?? 0),
        word: nextReserve.word,
        meaning: nextReserve.meaning ?? null,
        example: nextReserve.example ?? null,
        pronunciation: nextReserve.pronunciation ?? null,
        tamilMeaning: nextReserve.tamilMeaning ?? null,
        difficulty: nextReserve.difficulty ?? null,
        category: nextReserve.category ?? null,
        done: false,
      };
      setWords((prev) => prev.map((w) => (w.item === currentWordData.item ? updatedWord : w)));
      setRecordingState('idle');
      setCurrentScore(null);
      setPermError(null);
      setListened(false);
      setSettledTranscript(null);
      setAttemptNo(attemptCountsRef.current[updatedWord.word.toLowerCase()] ?? 0);
      setAttemptNote(null);
      // The countdown key includes the word, so a fresh "3… 2… 1… Start!"
      // countdown starts for the replacement word automatically.
      toast.success(`Word replaced with "${nextReserve.word}" from pool!`, { icon: '⏭️' });
      return;
    }
    // No reserve pool: the word is recorded as attempted (skipped) and the
    // flow moves on — every card in the level must be accounted for.
    if (currentWordData) {
      const key = currentWordData.word.toLowerCase();
      processedRef.current.add(key);
      setAttemptLog((prev) => [
        ...prev.filter((e) => e.word.toLowerCase() !== key),
        {
          wordId: currentWordData.wordId,
          word: currentWordData.word,
          attempts: attemptCountsRef.current[key] ?? 0,
          accuracy: bestAccRef.current[key] ?? 0,
          passed: false,
        },
      ]);
      toast('Word skipped and recorded', { icon: '⏭️' });
    }
    if (currentTask < TASKS_PER_LEVEL - 1) {
      setCurrentTask(currentTask + 1);
      setRecordingState('idle');
      setCurrentScore(null);
      setPermError(null);
      setListened(false);
      setSettledTranscript(null);
      setAttemptNote(null);
      const nextWord = words[currentTask + 1];
      setAttemptNo(nextWord ? attemptCountsRef.current[nextWord.word.toLowerCase()] ?? 0 : 0);
    } else {
      finishIfAllAttempted();
    }
  }, [currentTask, words, stopAttempt, stopCountdown, finishIfAllAttempted]);

  const startRecording = useCallback(async () => {
    initAudio();
    promptSeqRef.current++;
    geminiTtsPlayer.stop();
    setIsPrompting(false);
    setPlayingRateMode(null);
    setPermError(null);
    setCurrentScore(null);
    setSettledTranscript(null);
    setTranscribing(false);
    setAttemptNote(null);
    // Listening phase only once the session is truly capturing (see LevelView).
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
      setCurrentScore(null);
      setPermError(null);
      setListened(false);
      setSettledTranscript(null);
      const nextWord = words[currentTask + 1];
      setAttemptNo(nextWord ? attemptCountsRef.current[nextWord.word.toLowerCase()] ?? 0 : 0);
      setAttemptNote(null);
    }
  }, [currentTask, stopAttempt, stopCountdown, words]);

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
      setCurrentScore(null);
      setPermError(null);
      setListened(false);
      setSettledTranscript(null);
      const previousWord = words[currentTask - 1];
      setAttemptNo(previousWord ? attemptCountsRef.current[previousWord.word.toLowerCase()] ?? 0 : 0);
      setAttemptNote(null);
    }
  }, [currentTask, stopAttempt, stopCountdown, words]);

  const handleRetry = useCallback(() => {
    promptSeqRef.current++;
    stopAttempt();
    geminiTtsPlayer.stop();
    setIsPrompting(false);
    setPlayingRateMode(null);
    setRecordingState('idle');
    setCurrentScore(null);
    setPermError(null);
    setSettledTranscript(null);
    setAttemptNote(null);
    // Manual retry goes through the same countdown — listening only starts
    // at the "Start!" beat.
    if (micSupported()) runCountdown();
  }, [stopAttempt, runCountdown]);

  const handleCompleteLevel = useCallback(async () => {
    if (levelCompletionInFlightRef.current) return;
    levelCompletionInFlightRef.current = true;
    setCompleting(true);
    try {
      const res = await practiceService.completeVocabLevel(level);
      const data = res as { duplicate?: boolean; xpEarned?: number; nextLevel?: number | null; levelScore?: number | null };
      if (!data?.duplicate && data?.xpEarned && data.xpEarned > 0) {
        toast.success(`Level ${level} completed! +${data.xpEarned} XP earned.`);
      } else {
        toast.success(`Level ${level} completed! Next level unlocked.`);
      }
      setCompleted(true);
      setNextLevel(data?.nextLevel ?? (level + 1 <= 10 ? level + 1 : null));
      try { confetti({ particleCount: 120, spread: 75, origin: { y: 0.3 } }); } catch { /* celebratory only */ }
      try { await useGamifyStore.getState().refreshProgress().catch(() => {}); } catch { /* progress sync is non-critical */ }
      await onRoadmapRefresh(data?.nextLevel ?? null, false);
    } catch (err: unknown) {
      levelCompletionInFlightRef.current = false;
      const e = err as { response?: { data?: { message?: string } } };
      toast.error(e?.response?.data?.message || 'Could not complete the level. Try again.');
    } finally {
      setCompleting(false);
    }
  }, [level, onRoadmapRefresh]);

  // The level-finish helper runs after awaits, so it calls completion through
  // a ref bridged every render (avoiding declaration-order dependencies).
  useEffect(() => {
    completeLevelRef.current = () => {
      void handleCompleteLevel();
    };
  });

  const completedCount = words.filter((w) => w.done).length;
  const currentWord = words[currentTask];
  const isLastTask = currentTask >= TASKS_PER_LEVEL - 1;
  const canAdvance = currentWord?.done ?? false;

  // Overall level score = percentage of items completed
  const computedLevelScore = words.length > 0 ? Math.round((completedCount / words.length) * 100) : null;
  const displayLevelScore = levelScore ?? computedLevelScore;
  const allDone = words.length > 0 && completedCount >= words.length;

  // NOTE: the old mid-level "80% mastery" auto-complete effect was removed —
  // the level now reports and completes once, at the very end.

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
    const logFor = (word: string) => attemptLog.find((e) => e.word.toLowerCase() === word.toLowerCase());
    const passedCount = words.filter((w) => w.done).length;
    return (
      <ScoreSummaryPage
        moduleTitle="Vocabulary Mastery"
        moduleIcon={BookOpen}
        title={passedCount >= words.length ? `Level ${level} Mastered!` : `Level ${level} Complete`}
        subtitle={`${passedCount} of ${words.length} target terms pronounced with high phonetic accuracy — every word in the level was attempted. Level progression saved.`}
        score={displayLevelScore ?? 100}
        accuracy={displayLevelScore ?? 100}
        xpEarned={50}
        levelProgression={{
          currentLevel: level,
          nextLevel,
          statusText: nextLevel ? `Level ${nextLevel} Ready` : "Roadmap Complete",
          masteryPercentage: Math.round((passedCount / Math.max(words.length, 1)) * 100),
        }}
        actionableInsights={[
          "Consistent daily vocabulary practice strengthens both passive recognition and active conversational fluency.",
          "Try incorporating newly acquired terms into your upcoming mock interview responses or speed drills.",
          "Revisit tricky phonetics periodically to reinforce long-term auditory and muscle memory.",
        ]}
        itemsSection={{
          title: "Vocabulary Term Breakdown",
          subtitle: `${passedCount}/${words.length} passed · all ${words.length} attempted`,
          children: (
            <Card className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-xs">
              <div className="divide-y divide-slate-100">
                {words.map((w) => {
                  const entry = logFor(w.word);
                  const acc = entry?.accuracy ?? (w.done ? displayLevelScore ?? 100 : 0);
                  return (
                    <div key={w.item} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3 text-xs">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">{w.word}</span>
                          {w.pronunciation && <span className="text-[11px] text-slate-500">/{w.pronunciation}/</span>}
                        </div>
                        {w.meaning && <p className="text-slate-600 mt-0.5">{w.meaning}</p>}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <div className="text-right">
                          <span className={cn('font-mono font-bold', w.done ? 'text-[#2563EB]' : 'text-[#2563EB]')}>{acc}%</span>
                          <p className="text-[10px] text-slate-400">
                            {entry ? `${entry.attempts} attempt${entry.attempts === 1 ? '' : 's'}` : 'earlier session'}
                          </p>
                        </div>
                        {w.done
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
        primaryActionLabel={nextLevel ? `Proceed to Level ${nextLevel}` : "Back to Roadmap"}
        onPrimaryAction={nextLevel ? () => onRoadmapRefresh(nextLevel, true) : onBack}
        secondaryActionLabel="Back to Roadmap"
        onSecondaryAction={onBack}
        onDashboardNav={() => router.push('/dashboard')}
      />
    );
  }

  if (!currentWord) {
    return (
      <DataState isError errorTitle="No words available" errorMessage="This level has no practice words." onRetry={() => setRetryKey((k) => k + 1)}>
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
          <h2 className="text-xl font-bold text-slate-900">Level {level} - Vocabulary</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {completedCount} / {TASKS_PER_LEVEL} words complete
            {displayLevelScore != null ? ` · Level score: ${displayLevelScore}%` : ''}
          </p>
        </div>
        <Badge color={currentWord.done ? 'green' : 'accent'} size="sm">
          Task {currentTask + 1} of {TASKS_PER_LEVEL}
        </Badge>
      </div>

      {/* Progress bar */}
      <Card className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-xs">
        <div className="mb-2 flex items-center justify-between text-xs font-semibold">
          <span className="text-slate-500">Vocabulary Progress</span>
          <span className="text-[#2563EB]">{completedCount} / {TASKS_PER_LEVEL} Completed</span>
        </div>
        <ProgressBar value={total ? Math.round((completedCount / total) * 100) : 0} />
      </Card>

      {/* 80% Level Mastery Banner removed — the level now reports once, at the end. */}

      {/* Breathing exercise toggle */}
      <div className="flex items-center gap-2 text-xs">
        <Button size="sm" variant="outline" onClick={() => setShowBreathing(!showBreathing)}>
          <Play className="h-3 w-3 mr-1 text-[#2563EB]" /> {showBreathing ? 'Hide' : 'Show'} Breathing Exercise
        </Button>
        <span className="text-slate-500">Prepare before speaking</span>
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
          <BookOpen className="w-6 h-6" aria-hidden />
        </div>
        <h3 className="text-lg font-bold text-slate-900 mb-1">Vocabulary Practice</h3>
        <p className="text-sm text-slate-500 mb-6">Listen to the word - then say it back as clearly as you can</p>

        {/* Phase 1: AI Spoken Prompt Banner */}
        {isPrompting && (
          <div className="mb-6 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#EFF6FF] border border-[#EFF6FF] text-xs font-semibold text-[#2563EB] animate-pulse" role="status">
            <Volume2 className="w-4 h-4 animate-bounce shrink-0" />
            <span>Sphere: &ldquo;Pronounce the word: {currentWord.word}&rdquo;</span>
          </div>
        )}

        <div className="p-6 rounded-2xl bg-gradient-to-br from-blue-50/50 via-[#FFFFFF] to-[#F3E8FF]/20 border border-[#EFF6FF]/80 mb-6 shadow-xs">
          <div className="space-y-2">
            <p className="text-2xl sm:text-3xl font-bold text-slate-900 leading-relaxed">“{currentWord.word}”</p>
            {currentWord.pronunciation && <p className="text-xs text-slate-500">/{currentWord.pronunciation}/</p>}
            {currentWord.meaning && (
              <p className="text-sm text-slate-700 mt-1">
                <span className="font-semibold text-slate-900">Meaning: </span>{currentWord.meaning}
              </p>
            )}
            {currentWord.example && <p className="text-xs italic text-slate-500 mt-1">&quot;{currentWord.example}&quot;</p>}
            {currentWord.tamilMeaning && (
              <p className="text-xs text-slate-500 mt-1">
                <span className="font-semibold text-slate-900">Tamil: </span>{currentWord.tamilMeaning}
              </p>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5 text-[10px]">
            {currentWord.category && <span className="rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-slate-600">{currentWord.category}</span>}
            {currentWord.difficulty && <span className="rounded-full bg-[#EFF6FF] border border-[#BFDBFE] px-2.5 py-0.5 font-semibold text-[#2563EB]">{currentWord.difficulty}</span>}
            <span className="rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-xs text-slate-500">
              Item {currentTask + 1} of {TASKS_PER_LEVEL}
            </span>
          </div>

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
              {countdownCount === 'start' ? 'Listening — say the word now' : 'Get ready to say the word…'}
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
                if (micSupported()) runCountdown();
              }}
              disabled={!supported}
              title={supported ? 'Pronounce the word' : 'Microphone access is unavailable in this browser'}
              className="bg-[#2563EB] hover:bg-[#2563EB] text-white shadow-xs"
            >
              <Mic className="w-4 h-4 mr-1.5" /> Pronounce Now
            </Button>
            <Button
              variant="outline"
              onClick={handleSkip}
              disabled={reservePool.length === 0 && currentTask >= TASKS_PER_LEVEL - 1}
              title="Skip this word"
              className="border-slate-200 text-slate-600 hover:bg-slate-50"
            >
              <FastForward className="w-3.5 h-3.5 mr-1 text-slate-500" /> Skip
            </Button>
            <Button variant="outline" onClick={handleRetry} title="Start another attempt">
              <Square className="w-4 h-4 mr-1.5" /> Try Again
            </Button>
            {!supported && (
              <Button
                variant="outline"
                onClick={() => markDone('self')}
                disabled={completing || !listened}
                title="Mark as practiced (no mic)"
              >
                I said it aloud - mark practiced
              </Button>
            )}
          </div>
        )}

        {recordingState === 'recording' && (
          <div className="space-y-3">
            <p className="flex items-center justify-center gap-1.5 text-sm font-semibold text-red-600" role="status">
              <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse" aria-hidden /> Listening - say “{currentWord.word}”
            </p>
            <div className="flex items-center justify-center gap-2">
              <Button variant="danger" onClick={handleStopAndScore} className="gap-2 animate-pulse bg-red-600 hover:bg-red-700 text-white">
                <Square className="w-4 h-4" /> Stop &amp; Check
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
          <p className="text-[11px] text-slate-500 mt-3">
            Microphone access isn&apos;t available in this browser{listened ? '' : ' - tap Listen first, repeat the word aloud,'} then mark it practiced.
          </p>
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

        {currentWord.done && (
          <div className="mt-5 rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF]/80 px-4 py-3 text-center">
            <Check className="h-5 w-5 text-[#2563EB] mx-auto mb-1 stroke-[2.5]" />
            <p className="text-sm font-bold text-[#1D4ED8]">Word Completed!</p>
          </div>
        )}
      </Card>

      {/* Independent live-transcription layer: display-only, never read by scoring. */}
      <LiveTranscriptPanel
        status={(
          transcribing ? 'processing'
            : recordingState === 'recording' ? 'listening'
              : settledTranscript !== null || recordingState === 'scored' ? 'done'
                : 'idle'
        ) as TranscriptStatus}
        text={settledTranscript !== null ? settledTranscript : liveText}
      />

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

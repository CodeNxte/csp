"use client";
import { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, Pause, Play, Square, ArrowLeft, TriangleAlert, Lock, CheckCircle2, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { MicrophoneModal, type MicStatus } from '@/components/ui/MicrophoneModal';
import { cn } from '@/lib/cn';
import {
  SPEAKING_MIN_TIME,
  SPEAKING_MAX_TIME,
  MIN_TRANSCRIPT_WORDS,
  DRAFT_KEY_PREFIX,
} from '@/features/workspace/VoicePractice/components/speaking/speakingScenarios';
import type { SpeakingScenario } from '@/features/workspace/VoicePractice/components/speaking/speakingScenarios';
import { useSpeakingScenarioTimer } from '@/hooks/useSpeakingScenarioTimer';
import { isUsableEnglishTranscript, sanitizeEnglishTranscript } from '@/lib/voice/transcript-validation';
import { ENGLISH_ONLY_INSTRUCTION } from '@/lib/english-only';
import { useGeminiLive } from '@/lib/gemini-live/useGeminiLive';
import type { VoiceTurn } from '@/types';

const BAR_HEIGHTS = [14, 26, 18, 32, 22, 36, 16, 28, 20, 34, 24, 30];

interface RecordingInitial {
  transcript?: string | VoiceTurn[];
  elapsed?: number;
  updatedAt?: string;
}

interface RecordingResult {
  transcript: string | VoiceTurn[];
  durationSeconds?: number;
  completionKey?: string;
}

function micSupported() {
  return (
    typeof window !== 'undefined' &&
    Boolean(navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function')
  );
}

/** The engine always negotiates the AUDIO modality — keep the model silent.
 * The engine also prepends the immutable English-only rule at the wire level;
 * it is repeated here so this persona is self-contained. */
const RECORDER_INSTRUCTION =
  `You are a speech transcription recorder. Listen silently and transcribe the user's speech accurately. Do not speak, do not reply, and never generate audio or commentary of your own. ${ENGLISH_ONLY_INSTRUCTION}`;

export default function RecordingView({ scenario, initial, onComplete, onBack }: {
  scenario: SpeakingScenario;
  initial: RecordingInitial | null;
  onComplete: (result: RecordingResult) => void | Promise<void>;
  onBack: () => void;
}) {
  const [supported] = useState(micSupported);
  const [phase, setPhase] = useState<'idle' | 'recording' | 'paused'>('idle');
  const [permError, setPermError] = useState<string | null>(null);
  const finalRef = useRef(typeof initial?.transcript === 'string' ? initial.transcript : '');
  const [finalText, setFinalText] = useState(typeof initial?.transcript === 'string' ? initial.transcript : '');
  const [interim, setInterim] = useState('');
  const phaseRef = useRef(phase);
  const doneRef = useRef(false);
  const foreignScriptWarnedRef = useRef(false);
  const doFinishRef = useRef<(bypassMin?: boolean) => void>(() => {});

  const [micOpen, setMicOpen] = useState(true);
  const micStatus: MicStatus = permError ? 'muted' : 'listening';
  const hideMicModalRef = useRef<() => void>(() => {});
  useEffect(() => {
    hideMicModalRef.current = () => setMicOpen(false);
  }, []);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const fullTranscript = `${finalText}${interim ? ` ${interim}` : ''}`.trim();

  const timer = useSpeakingScenarioTimer({
    minDurationSeconds: SPEAKING_MIN_TIME,
    maxDurationSeconds: SPEAKING_MAX_TIME,
    initialElapsed: initial?.elapsed || 0,
    onAutoSubmit: () => {
      toast('5-minute time limit reached. Auto-submitting evaluation...', { icon: '⏱️' });
      doFinishRef.current(true);
    },
    onMinDurationReached: () => {
      toast.success('2-minute minimum reached! Stop & Submit is now unlocked.');
    },
  });

  const { pauseTimer, startTimer } = timer;
  const elapsedRef = useRef(timer.elapsed);
  useEffect(() => {
    elapsedRef.current = timer.elapsed;
  }, [timer.elapsed]);

  // Unified Gemini Live session: built-in mic capture + input transcription.
  // A fresh session is opened per start/continue; pause stops it. Fragments
  // of the user's speech accumulate into finalRef exactly like before.
  const session = useGeminiLive({
    taskType: 'HIGH_STABILITY',
    systemInstruction: RECORDER_INSTRUCTION,
    onUserTranscript: (t) => {
      const text = sanitizeEnglishTranscript(t.text ?? '');
      if (!text || doneRef.current) return;
      // Wrong-locale guard: some builds recognize in the device language.
      // Never append such text to the English transcript.
      if (!isUsableEnglishTranscript(text)) {
        if (!foreignScriptWarnedRef.current) {
          foreignScriptWarnedRef.current = true;
          toast.error('Speech was recognized in a different language — your transcript may miss those words. Check your browser voice/input language if this keeps happening.');
        }
        return;
      }
      finalRef.current = `${finalRef.current} ${text}`.trim();
      setFinalText(finalRef.current);
      hideMicModalRef.current();
    },
    onError: () => {
      setPermError('Microphone access was denied or the voice session failed. Allow microphone use, then press Continue.');
      setPhase('paused');
      pauseTimer();
    },
  });

  const stopSession = useCallback(() => {
    session.stop();
  }, [session]);

  const startSession = useCallback(() => {
    if (!micSupported()) return;
    void session.start();
  }, [session]);

  const saveDraft = useCallback(() => {
    try {
      const text = `${finalRef.current} ${interim}`.trim();
      if (!text && elapsedRef.current === 0) return;
      localStorage.setItem(`${DRAFT_KEY_PREFIX}${scenario.id}`, JSON.stringify({
        transcript: text, elapsed: elapsedRef.current, updatedAt: new Date().toISOString(),
      }));
    } catch { /* noop */ }
  }, [scenario.id, interim]);

  const doFinish = useCallback((bypassMin = false) => {
    if (doneRef.current) return;
    const currentElapsed = elapsedRef.current;
    if (!bypassMin && currentElapsed < SPEAKING_MIN_TIME) {
      toast.error(`Minimum 2-minute requirement: please continue speaking for ${SPEAKING_MIN_TIME - currentElapsed} more seconds.`);
      return;
    }
    const text = `${finalRef.current} ${interim}`.trim();
    const words = text ? text.split(/\s+/).length : 0;
    if (words < MIN_TRANSCRIPT_WORDS) {
      doneRef.current = false;
      toast.error('Please speak naturally throughout the session before evaluation.');
      return;
    }
    doneRef.current = true;
    stopSession();
    pauseTimer();
    setPhase('idle');
    toast.success('Session complete! Evaluating communication score...');
    onComplete({ transcript: text, durationSeconds: currentElapsed });
  }, [interim, stopSession, onComplete, pauseTimer]);

  useEffect(() => {
    doFinishRef.current = doFinish;
  }, [doFinish]);

  useEffect(() => {
    if (phase !== 'recording' && phase !== 'paused') return undefined;
    const t = setInterval(saveDraft, 10000);
    return () => clearInterval(t);
  }, [phase, saveDraft]);

  // Hard teardown on unmount only — session.stop is a stable callback.
  useEffect(() => () => {
    session.stop();
  }, [session.stop]);

  const handleStart = () => {
    if (!supported) return;
    setPermError(null);
    doneRef.current = false;
    setPhase('recording');
    startTimer();
    startSession();
  };

  const handlePause = () => {
    stopSession();
    pauseTimer();
    setInterim('');
    setPhase('paused');
    saveDraft();
  };

  const handleContinue = () => {
    setPermError(null);
    setPhase('recording');
    startTimer();
    startSession();
  };

  const wordCount = fullTranscript ? fullTranscript.split(/\s+/).length : 0;
  const active = phase === 'recording';
  const isLocked = !timer.canManualStop;

  return (
    <div className="space-y-6 fade-in max-w-4xl mx-auto">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3">
        <Button
          variant="outline"
          size="sm"
          onClick={() => { saveDraft(); onBack(); }}
          className="rounded-xl border-slate-200 bg-white hover:bg-slate-50 font-bold text-slate-700"
        >
          <ArrowLeft className="w-4 h-4 mr-1 text-slate-500" /> Scenarios
        </Button>
        <span className="inline-flex items-center rounded-lg border border-[#EFF6FF] bg-[#EFF6FF] px-3 py-1 text-xs font-bold text-[#2563EB]">
          {scenario.category} · {scenario.difficulty}
        </span>
      </div>

      <div className="text-center">
        <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">{scenario.title}</h2>
        <p className="text-xs font-medium text-slate-500 mt-1.5 max-w-lg mx-auto">
          Speaking Practice Session (Min 2 min / Max 5 min). Speak continuously to generate your comprehensive Communication Score.
        </p>
      </div>

      {permError && (
        <div role="alert" className="flex items-start gap-3 px-5 py-3.5 rounded-2xl bg-red-50 border border-red-200 text-sm font-semibold text-red-800 shadow-xs">
          <TriangleAlert className="w-5 h-5 shrink-0 mt-0.5 text-red-600" aria-hidden />
          <span>{permError}</span>
        </div>
      )}

      {/* Main Studio Console */}
      <Card className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-6 sm:p-8 text-center shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
        {/* Timer & Real-Time Countdown */}
        <div className="flex flex-col items-center justify-center">
          <p className="text-4xl sm:text-5xl font-mono font-extrabold text-[#0F172A] tracking-tight" aria-live="off">
            {timer.formattedElapsed} <span className="text-base text-[#94A3B8] font-bold">/ 05:00</span>
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 mt-2">
            <span className="text-xs font-semibold text-[#475569] flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#2563EB]" />
              Auto-submit in: <strong className="text-[#2563EB] font-mono">{timer.formattedRemaining}</strong>
            </span>
            <span className="text-indigo-200 font-bold">·</span>
            <span className="text-xs text-[#64748B] font-medium">
              Min 2 min required to submit
            </span>
          </div>
        </div>

        {/* Lock Status Indicator */}
        {isLocked && phase !== 'idle' ? (
          <div className="inline-flex items-center gap-2 text-xs font-bold text-[#4F46E5] bg-indigo-50 border border-indigo-100 rounded-full py-1.5 px-4 mt-3">
            <Lock className="w-3.5 h-3.5" />
            <span>2-Minute Minimum Active: {timer.formattedMinRemaining} before submission unlocks</span>
          </div>
        ) : !isLocked ? (
          <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-700 bg-emerald-100/80 rounded-full py-1.5 px-4 mt-3">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>2 Minutes Complete — Stop &amp; Submit unlocked or continue until 05:00</span>
          </div>
        ) : null}

        {/* Unified brand progress bar track with 2-min threshold indicator */}
        <div className="relative max-w-md mx-auto mt-4">
          <div
            className="h-2.5 rounded-full bg-indigo-100/70 overflow-hidden"
            role="progressbar"
            aria-valuenow={Math.round(timer.progressPercent)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Recording progress"
          >
            <div
              className="h-full bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] transition-all duration-700 rounded-full"
              style={{ width: `${timer.progressPercent}%` }}
            />
          </div>
          {/* 2-minute unlock marker line (120s / 300s = 40%) */}
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-indigo-400/70 pointer-events-none"
            style={{ left: '40%' }}
            title="2-minute submission unlock threshold"
          />
        </div>

        {/* Visualizer Sound Waves (Cobalt-to-Violet gradient bars) */}
        <div className="flex items-end justify-center gap-1.5 h-14 mt-6" aria-hidden>
          {BAR_HEIGHTS.map((h, i) => (
            <span
              key={i}
              className={cn(
                'w-1.5 rounded-full transition-all',
                active
                  ? 'bg-gradient-to-t from-[#2563EB] via-[#6366F1] to-[#A855F7] animate-bounce'
                  : 'bg-indigo-100/80',
              )}
              style={{ height: `${active ? h : 8}px`, animationDelay: `${i * 90}ms`, animationDuration: '0.9s' }}
            />
          ))}
        </div>
        <p className="text-xs font-semibold mt-3 h-4" role="status">
          {active ? (
            <span className="text-[#2563EB]">
              {isLocked ? '● Recording in progress — speak continuously' : '● Recording — Stop & Submit anytime or speak until 05:00'}
            </span>
          ) : phase === 'paused' ? (
            <span className="text-[#6D28D9]">Paused (Session progress saved)</span>
          ) : (
            <span className="text-[#64748B]">Press Start Speaking to begin your 2–5 minute drill</span>
          )}
        </p>

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-center gap-3 mt-5">
          {phase === 'idle' && (
            <button
              type="button"
              disabled={!supported}
              onClick={handleStart}
              title={supported ? 'Start speaking' : 'Microphone not supported'}
              className="inline-flex items-center justify-center gap-2.5 h-14 px-8 rounded-full bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white font-bold text-sm shadow-lg shadow-indigo-500/30 hover:-translate-y-0.5 transition-all disabled:opacity-50 cursor-pointer"
            >
              <Mic className="w-5 h-5" />
              <span>Start Speaking Session</span>
            </button>
          )}
          {phase === 'recording' && (
            <>
              <Button variant="secondary" pill icon={Pause} onClick={handlePause} size="lg">
                Pause
              </Button>
              <Button
                variant={isLocked ? 'secondary' : 'gradient'}
                pill
                size="lg"
                icon={isLocked ? Lock : Square}
                disabled={isLocked}
                onClick={() => doFinish()}
                title={isLocked ? `Locked: ${timer.minRemaining}s remaining before you can submit` : "Stop and generate your Voice Scenario Report"}
              >
                {isLocked ? `Locked (${timer.formattedMinRemaining})` : "Stop & Submit"}
              </Button>
            </>
          )}
          {phase === 'paused' && (
            <>
              <Button variant="gradient" pill size="lg" icon={Play} onClick={handleContinue}>
                Continue Speaking
              </Button>
              <Button
                variant={isLocked ? 'secondary' : 'gradient'}
                pill
                size="lg"
                icon={isLocked ? Lock : Square}
                disabled={isLocked}
                onClick={() => doFinish()}
                title={isLocked ? `Locked: ${timer.minRemaining}s remaining before you can submit` : "Stop and generate your Voice Scenario Report"}
              >
                {isLocked ? `Locked (${timer.formattedMinRemaining})` : "Stop & Submit"}
              </Button>
            </>
          )}
        </div>
        {!supported && (
          <p role="alert" className="text-xs font-semibold text-rose-600 mt-3">Voice input isn&apos;t available in this browser. Please use a browser with microphone support.</p>
        )}
      </Card>

      {/* Live transcript */}
      <Card className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
        <div className="flex items-center justify-between mb-3 border-b border-indigo-100/70 pb-3">
          <h3 className="text-sm font-bold text-[#0F172A]">Live Speech Transcript</h3>
          <span className="rounded-full bg-indigo-50 px-3 py-0.5 text-xs font-bold text-indigo-600 tabular-nums">
            {wordCount} words captured
          </span>
        </div>
        <div aria-live="off" className="min-h-[100px] max-h-60 overflow-y-auto text-sm text-[#1E293B] leading-relaxed whitespace-pre-wrap font-medium">
          {fullTranscript || <span className="text-[#94A3B8] italic font-normal">Your transcribed speech will appear here in real-time as you speak…</span>}
        </div>
      </Card>

      {/* Instant microphone status popup */}
      <MicrophoneModal
        open={micOpen}
        status={micStatus}
        title={micStatus === 'muted' ? undefined : `Mic live · ${scenario.title}`}
        onClose={() => setMicOpen(false)}
      />
    </div>
  );
}

"use client";
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLatest } from '@/lib/gemini-live/useLatest';
import { Volume2, Mic, Square, Check, TriangleAlert, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/cn';
import { practiceService } from '@/services/practice.service';
import { scorePronunciation } from '@/features/workspace/VoicePractice/components/pronunciation';
import { geminiTtsPlayer } from '@/lib/gemini-live/gemini-tts-player';
import { useVoiceAssessment, type AssessmentResult } from '@/lib/gemini-live/useVoiceAssessment';
import { matchesPronunciation } from '@/lib/voice/pronunciation-matcher';
import { isUsableEnglishTranscript } from '@/lib/voice/transcript-validation';
import { LiveTranscriptPanel, type TranscriptStatus } from '@/features/workspace/VoicePractice/components/LiveTranscriptPanel';
import { useUIStore } from '@/stores/ui-store';
import type { PlanWord } from '../types';

export const PASS_ACCURACY = 80;

function micSupported() {
  return (
    typeof window !== 'undefined' &&
    Boolean(navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function')
  );
}

function speakWord(text: string) {
  void geminiTtsPlayer.speak(text);
}

interface VocabularyWordCardProps {
  index: number;
  entry: PlanWord & { done?: boolean };
  active: boolean;
  onActiveChange: (word: string) => void;
  onCompleted: (word: string) => void;
  onSkip?: (word: string) => void;
  level: number;
}

export default function VocabularyWordCard({ index, entry, active, onActiveChange, onCompleted, onSkip }: VocabularyWordCardProps) {
  const { word, meaning, example, pronunciation, difficulty, category, done } = entry;
  const [phase, setPhase] = useState<'idle' | 'recording' | 'scored' | 'posting'>('idle');
  const [result, setResult] = useState<{ accuracy: number; spoken: string } | null>(null);
  const [permError, setPermError] = useState<string | null>(null);
  const [listened, setListened] = useState(false);
  // Independent transcription display state (display-only; never read by scoring).
  const [settledTranscript, setSettledTranscript] = useState<string | null>(null);
  const [transcribing, setTranscribing] = useState(false);

  const savedForRef = useRef<{ accuracy: number; spoken: string } | null>(null);
  const resultHandlerRef = useLatest<(res: AssessmentResult) => void>(() => {});
  const errorHandlerRef = useLatest<(err?: Error) => void>(() => {});
  const phaseRef = useRef(phase);
  useEffect(() => { phaseRef.current = phase; }, [phase]);

  // Unified Gemini Live assessment session. Cards mount as a list, so each
  // attempt opens its own short-lived engine session lazily: one per word
  // the user actually records a pronunciation on. Handlers are late-bound
  // through refs because they are declared below the hook.
  const assessment = useVoiceAssessment({
    referenceText: word,
    onResult: (res) => resultHandlerRef.current(res),
    onError: (err) => errorHandlerRef.current(err),
  });

  const soundEnabled = useUIStore((s) => s.soundEnabled);
  const voicePracticeSound = useUIStore((s) => s.voicePracticeSound);
  const supported = micSupported();

  // Audio context initialized only after user interaction
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioInitialized = useRef(false);

  const initAudio = useCallback(() => {
    if (audioInitialized.current) return;
    try {
      const Ac = (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext || window.AudioContext;
      if (!Ac) return;
      audioCtxRef.current = new Ac();
      audioInitialized.current = true;
    } catch {
      // Audio not available
    }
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
    } catch {}
  }, [soundEnabled, voicePracticeSound, initAudio]);

  const markDone = useCallback(async (method: string) => {
    setPhase('posting');
    try {
      await practiceService.markWordStudied(word);
      toast.success(
        method === 'self'
          ? `"${word}" practiced - well done!`
          : `"${word}" completed!`,
      );
      onCompleted(word);
    } catch (err: unknown) {
      const e = err as { response?: { status?: number; data?: { message?: string } } };
      const locked = e?.response?.status === 403;
      toast.error(
        locked
          ? 'This session is locked. Complete the previous day first.'
          : (e?.response?.data?.message || 'Could not save your progress. Try again.'),
      );
      setPhase('scored');
    }
  }, [word, onCompleted]);

  const stopAttempt = useCallback(() => {
    assessment.cancel();
  }, [assessment]);

  useEffect(() => {
    if (!active && phaseRef.current === 'recording') {
      stopAttempt();
      setPhase('idle');
    }
  }, [active, stopAttempt]);

  // Cleanup on unmount only — assessment.cancel is a stable callback.
  useEffect(() => () => assessment.cancel(), [assessment.cancel]);

  const handleListen = useCallback(() => {
    stopAttempt();
    if (phaseRef.current === 'recording') {
      setPhase('idle');
    }
    initAudio();
    setListened(true);
    speakWord(word);
  }, [word, initAudio, stopAttempt]);

  // Map the assessment result (unified Gemini Live transcript) into the
  // card's result shape, combining it with the local scorers.
  const handleAssessmentResult = useCallback((res: AssessmentResult) => {
    setTranscribing(false);
    const text = res.transcript;
    if (!isUsableEnglishTranscript(text)) {
      // Nothing usable was recognized (silence, noise or a
      // wrong-locale transcript) — never score or auto-complete it.
      setSettledTranscript('');
      toast.error(
        text
          ? 'Speech was recognized in a different language — please speak the word again.'
          : 'We could not hear the word clearly — please try again.',
      );
      setPhase('idle');
      return;
    }
    setSettledTranscript(text);
    const local = scorePronunciation(word, text);
    const matcher = matchesPronunciation(text, word, 0.78);
    // Combine the Gemini Live transcript score with the local/en-IN scorers.
    const accuracy = Math.max(res.score, local.accuracy, matcher.score);
    setResult({ accuracy, spoken: text });
    setPhase('scored');
    playSound(accuracy >= 78 ? 'success' : 'error');
    if (accuracy >= 78) {
      toast.success(`"${word}" pronounced accurately (${accuracy}%)!`, { icon: '🎯' });
      void markDone('stt');
    }
  }, [word, playSound, markDone]);

  const handleAssessmentError = useCallback((err?: Error) => {
    setTranscribing(false);
    setPhase('idle');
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
  });

  const startRecording = useCallback(async () => {
    onActiveChange(word);
    initAudio();
    setPermError(null);
    savedForRef.current = null;
    setResult(null);
    setSettledTranscript(null);
    setTranscribing(false);
    // Listening phase only once the session is truly capturing (see LevelView).
    const ok = await assessment.begin();
    if (ok) {
      setPhase('recording');
    } else if (phaseRef.current === 'recording') {
      setPhase('idle');
      setPermError((prev) => prev ?? 'Voice check could not start — check your connection and microphone, then try again.');
    }
  }, [word, onActiveChange, initAudio, assessment]);

  const stopAndScore = useCallback(() => {
    setTranscribing(true);
    void (async () => {
      const res = await assessment.finish();
      setTranscribing(false);
      if (!res) {
        toast.error('Assessment failed — please try again.');
        setPhase('idle');
        return;
      }
      handleAssessmentResult(res);
    })();
  }, [assessment, handleAssessmentResult]);

  const handleSkip = useCallback(async () => {
    if (!onSkip) return;
    stopAttempt();
    setPhase('idle');
    setResult(null);
    setSettledTranscript(null);
    onSkip(word);
  }, [word, onSkip, stopAttempt]);
  void handleSkip;

  const passed = phase === 'scored' && result && result.accuracy >= PASS_ACCURACY;
  const liveText = assessment.transcript;

  return (
    <Card className={cn('rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-xs transition-colors', done && 'border-[#BFDBFE] bg-[#EFF6FF]/30')}>
      <div className="flex items-start gap-3.5">
        <span className={cn(
          'flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold shadow-xs',
          done ? 'bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE]' : 'bg-[#EFF6FF] text-[#2563EB] border border-[#EFF6FF]/80',
        )}>
          {done ? <Check className="h-4 w-4 stroke-[2.5]" /> : index + 1}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold text-slate-900">{word}</h3>
            {pronunciation && <span className="text-xs text-slate-500">/{pronunciation}/</span>}
            {done && <Badge color="green" size="xs">Completed</Badge>}
          </div>
          <p className="mt-1 text-sm text-slate-700">
            <span className="font-semibold text-slate-900">Meaning: </span>
            {meaning || 'Meaning coming soon.'}
          </p>
          {example && <p className="mt-1 text-xs italic text-slate-500">&quot;{example}&quot;</p>}
          {entry.tamilMeaning && (
            <p className="mt-1 text-xs text-slate-500">
              <span className="font-semibold text-slate-900">Tamil: </span>
              {entry.tamilMeaning}
            </p>
          )}
          <div className="mt-2.5 flex flex-wrap gap-1.5 text-[10px]">
            {category && <span className="rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-slate-600 font-medium">{category}</span>}
            {difficulty && <span className="rounded-full bg-[#EFF6FF] border border-[#BFDBFE] px-2.5 py-0.5 font-semibold text-[#2563EB]">{difficulty}</span>}
            {!done && (
              <span className="rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-xs text-slate-500">
                Item {index + 1} of 10
              </span>
            )}
          </div>
        </div>
      </div>

      {!done && (
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={handleListen}>
              <Volume2 className="h-3.5 w-3.5 mr-1" /> Listen
            </Button>
            {supported ? (
              phase === 'recording' ? (
                <Button size="sm" variant="danger" onClick={stopAndScore} className="bg-red-600 hover:bg-red-700 text-white">
                  <Square className="h-3.5 w-3.5 mr-1" /> Stop &amp; Check
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={startRecording}
                  disabled={phase === 'posting'}
                  className="bg-[#2563EB] hover:bg-[#2563EB] text-white shadow-xs"
                >
                  {phase === 'posting' ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : <Mic className="h-3.5 w-3.5 mr-1" />}
                  {result && !passed ? 'Pronounce Again' : 'Pronounce'}
                </Button>
              )
            ) : (
              <Button
                size="sm"
                variant="outline"
                onClick={() => markDone('self')}
                disabled={phase === 'posting' || !listened}
              >
                I said it aloud - mark practiced
              </Button>
            )}
          </div>

          {!supported && (
            <p className="text-[11px] text-slate-500">
              Microphone access isn&apos;t available in this browser{listened ? '' : ' - tap Listen first, repeat the word aloud,'} then mark it practiced.
            </p>
          )}

          {phase === 'recording' && (
            <div className="rounded-xl border border-red-200 bg-red-50/50 px-3.5 py-2" role="status" aria-live="polite">
              <p className="flex items-center gap-2 text-xs font-semibold text-red-600">
                <span className="h-2 w-2 animate-pulse rounded-full bg-red-600" /> Listening… say &quot;{word}&quot;
              </p>
            </div>
          )}

          {permError && (
            <p className="flex items-center gap-1.5 text-xs text-red-600" role="alert">
              <TriangleAlert className="h-3.5 w-3.5" /> {permError}
            </p>
          )}

          {phase === 'scored' && result && !passed && (
            <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF]/60 px-3.5 py-2.5" role="status">
              <p className="text-xs font-bold text-[#1D4ED8]">Try Again</p>
              <p className="mt-0.5 text-xs text-slate-600">
                {result.spoken
                  ? `We heard "${result.spoken}" - `
                  : 'We could not hear you - '}
                your pronunciation needs improvement.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Independent live-transcription layer: display-only, never read by scoring. */}
      <LiveTranscriptPanel
        status={(
          transcribing ? 'processing'
            : phase === 'recording' ? 'listening'
              : settledTranscript !== null || phase === 'scored' ? 'done'
                : 'idle'
        ) as TranscriptStatus}
        text={settledTranscript !== null ? settledTranscript : liveText}
      />
    </Card>
  );
}

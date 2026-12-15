"use client";
/**
 * VideoInterviewRoom - the face-to-face, hands-free avatar interview stage.
 *
 * Fully rebuilt around the unified Gemini Live voice engine (useHandsFreeVoice):
 *  - NO text input by default, NO manual send, NO manual mic button (STT runs
 *    hidden inside the live session).
 *  - ONE Gemini Live WebSocket session carries all voice I/O: scripted
 *    interviewer turns fetched live from the backend (`nextTurn`) are spoken
 *    natively by the session, and the candidate's mic streams straight back
 *    with live input transcriptions — full duplex, barge-in handled by the
 *    engine's `interrupted` signal.
 *  - Each spoken answer is auto-committed (brief interviewer acknowledgment
 *    turn or 2.5s continuous silence), then the next turn is generated LIVE
 *    by the backend from the actual conversation, never a pre-generated array.
 *  - Bottom bar is exactly: status pill · camera toggle · End Interview.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { TriangleAlert, Loader2, Volume2, Clock, Infinity as InfinityIcon } from 'lucide-react';
import toast from 'react-hot-toast';
import { cn } from '@/lib/cn';
import { Button } from '@/components/ui/Button';
import AiAvatar from './AiAvatar';
import CandidateStage from './CandidateStage';
import StageControls from './StageControls';
import useHandsFreeVoice, { type VoicePhase } from './useHandsFreeVoice';
import type { ResumeProfile } from './resumeProfile';
import type { InterviewSessionKind, InterviewTurnRequest, InterviewTurnResponse } from '@/types';
import { useActiveSessionStore } from '@/stores/active-session-store';

/** One answer record for the wrapper / report (matches persisted shape). */
export interface VoiceAnswerRecord {
  index: number;
  question: string;
  answer: string;
  answeredAt: string;
  skipped?: boolean;
}

/** Fetches the next dynamic AI turn (mock or resume route behind it). */
export type NextTurnFn = (
  request: InterviewTurnRequest,
) => Promise<InterviewTurnResponse | null | undefined>;

export interface VideoInterviewRoomProps {
  /** Interview config echo (role / type / difficulty / tone). */
  config: StageConfig;
  sessionId: number | string | null;
  /** Which backend the dynamic turns come from. */
  sessionKind: InterviewSessionKind;
  /** Fetches the next AI turn from the server. */
  nextTurn: NextTurnFn;
  resumeProfile?: ResumeProfile | null;
  onFinish: (answers: VoiceAnswerRecord[], spokenQuestions: { question: string }[]) => Promise<void>;
  /** Method syntax: legacy wrappers call `onCancel?.()` with no args. */
  onCancel?: (answers?: VoiceAnswerRecord[]) => void;
  submitting?: boolean;
}

interface HistoryTurn {
  role: 'interviewer' | 'candidate';
  text: string;
}

const INTERVIEWER = { name: 'Sphere' } as const;

export const MOCK_TIME_LIMIT_SECONDS = 900; // 15 minutes fixed time limit for standard mock interviews
export const MOCK_TOTAL_QUESTIONS = 10; // Exactly 10 sequential questions

/**
 * One in-flight turn request per session id. StrictMode's dev-only double
 * mount creates two room instances with separate refs, so the dedupe lives
 * at module scope: a racing caller awaits the same turn instead of failing
 * (the stale instance's voice calls are alive-guarded no-ops after cleanup).
 */
const inflightTurns = new Map<string, Promise<InterviewTurnResponse | null>>();

/** Shape of the config echo the wrappers forward (all fields optional). */
export interface StageConfig {
  interviewType?: string;
  role?: string;
  difficulty?: string;
  experienceCategory?: string;
  tone?: string;
}

const SILENT_NUDGE =
  "I didn't catch that just then - take your time, I'm listening whenever you're ready.";

export default function VideoInterviewRoom({
  config, sessionId, sessionKind, nextTurn, onFinish, onCancel, submitting,
}: VideoInterviewRoomProps) {
  const label = String(config?.role || 'Software Engineer');

  const [cameraOn, setCameraOn] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [fatalError, setFatalError] = useState<string | null>(null);
  const [finishing, setFinishing] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [caption, setCaption] = useState('');
  const [answeredCount, setAnsweredCount] = useState(0);
  const [manualInputActive, setManualInputActive] = useState(false);
  const [manualDraft, setManualDraft] = useState('');

  // ── Flow refs ────────────────────────────────────────────────────────
  const finishingRef = useRef(false);
  const turnCountRef = useRef(0);
  const openQuestionRef = useRef('');
  const lastRequestRef = useRef<InterviewTurnRequest | null>(null);
  const answersRef = useRef<VoiceAnswerRecord[]>([]);
  const historyRef = useRef<HistoryTurn[]>([]);

  // Voice callbacks are routed through refs so the recognition engine
  // never captures a stale closure mid-session.
  const commitAnswerRef = useRef<(transcript: string) => void>(() => undefined);
  const silentAttemptRef = useRef<() => void>(() => undefined);

  const voice = useHandsFreeVoice({
    onCommitAnswer: (transcript) => commitAnswerRef.current(transcript),
    onSilentAttempt: () => silentAttemptRef.current(),
    interviewerPersona: [
      `The candidate is interviewing for the ${label} role`,
      config?.interviewType ? `(${config.interviewType} interview)` : '',
      config?.tone ? `Interviewer tone: ${config.tone}.` : '',
      config?.difficulty ? `Difficulty: ${config.difficulty}.` : '',
    ]
      .filter(Boolean)
      .join('. '),
    onError: (kind) => {
      if (kind === 'mic') {
        setNotice(
          'Microphone access is blocked for this site. Allow the mic to speak your answers, or use the response box below.',
        );
        setManualInputActive(true);
      } else if (kind === 'recognition') {
        setNotice(
          'The live voice session could not connect. You can type your responses below to complete your interview.',
        );
        setManualInputActive(true);
      } else if (kind === 'autoplay') {
        setNotice(
          'Browser audio was paused by autoplay policy. Click anywhere to listen to Sphere.',
        );
      }
    },
  });

  useEffect(() => {
    const timer = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // ── Ending the session ───────────────────────────────────────────────

  const finish = useCallback(async () => {
    if (finishingRef.current) return;
    finishingRef.current = true;
    setFinishing(true);
    useActiveSessionStore.getState().unregisterSession();
    voice.shutdown();
    const answers = answersRef.current;
    if (answers.length > 0) {
      const spoken = historyRef.current
        .filter((h) => h.role === 'interviewer')
        .map((h) => ({ question: h.text }));
      try {
        await onFinish(answers, spoken);
      } finally {
        setFinishing(false);
      }
    } else {
      setFinishing(false);
      onCancel?.();
    }
  }, [onCancel, onFinish, voice]);

  // 15-minute fixed time limit enforcement for standard mock interview
  useEffect(() => {
    if (sessionKind === 'mock' && seconds >= MOCK_TIME_LIMIT_SECONDS && !finishingRef.current) {
      toast('15-minute time limit reached. Auto-submitting your mock interview evaluation...', { icon: '⏱️' });
      void finish();
    }
  }, [seconds, sessionKind, finish]);

  const endNow = useCallback(() => {
    void finish();
  }, [finish]);

  // ── The interview loop ───────────────────────────────────────────────

  const pushHistory = (turn: HistoryTurn) => {
    historyRef.current.push(turn);
    if (historyRef.current.length > 24) {
      historyRef.current.splice(0, historyRef.current.length - 24);
    }
  };

  const speakTurn = useCallback(
    async (turn: InterviewTurnResponse) => {
      openQuestionRef.current = turn.question ?? turn.text;
      setCaption(turn.text);
      pushHistory({ role: 'interviewer', text: turn.text });
      await voice.speak(turn.text);
      if (turn.done) {
        await finish();
      } else {
        voice.resumeListening();
      }
    },
    [finish, voice],
  );

  const fetchTurn = useCallback(
    async (request: InterviewTurnRequest): Promise<InterviewTurnResponse | null> => {
      // Races (double mount in dev, retry while a call is in flight) share
      // the same pending turn rather than failing with a spurious fatal.
      const key = sessionId == null ? '' : String(sessionId);
      if (!key) return null;
      const shared = inflightTurns.get(key);
      if (shared) return shared;
      const pending = (async () => {
        for (let attempt = 0; attempt < 3; attempt += 1) {
          try {
            const outcome = await nextTurn(request);
            if (outcome && typeof outcome.text === 'string' && outcome.text.trim().length > 0) {
              return { ...outcome, text: outcome.text.replace(/\s+/g, ' ').trim() };
            }
            return null;
          } catch {
            if (attempt >= 2) return null;
            await new Promise((resolve) => setTimeout(resolve, 700));
          }
        }
        return null;
      })();
      inflightTurns.set(key, pending);
      try {
        return await pending;
      } finally {
        if (inflightTurns.get(key) === pending) inflightTurns.delete(key);
      }
    },
    [nextTurn, sessionId],
  );

  const openingTurn = useCallback(async () => {
    if (finishingRef.current) return;
    if (!sessionId) {
      setFatalError('This interview session lost its id - please start again from the setup screen.');
      return;
    }
    setNotice(null);
    const request: InterviewTurnRequest = { answeredCount: 0, latestUserAnswer: null, conversationHistory: [] };
    lastRequestRef.current = request;
    const turn = await fetchTurn(request);
    if (!turn) {
      setFatalError('The interviewer engine could not open the conversation. Please retry or end the session.');
      return;
    }
    await speakTurn(turn);
  }, [fetchTurn, sessionId, speakTurn]);

  const commitAnswer = useCallback(
    (transcript: string) => {
      if (finishingRef.current) return;
      const text = transcript.trim();
      void (async () => {
        const answered = turnCountRef.current + 1;
        answersRef.current.push({
          index: turnCountRef.current,
          question: openQuestionRef.current,
          answer: text,
          answeredAt: new Date().toISOString(),
          skipped: text ? undefined : true,
        });
        if (text) pushHistory({ role: 'candidate', text: text.slice(0, 1200) });

        const request: InterviewTurnRequest = {
          answeredCount: answered,
          latestUserAnswer: text,
          conversationHistory: historyRef.current.slice(-12),
        };
        lastRequestRef.current = request;
        const turn = await fetchTurn(request);
        if (!turn) {
          setFatalError(
            'The live turn could not be generated after several attempts - your latest answer is kept locally. Retry the turn or end to get a partial report.',
          );
          return;
        }
        turnCountRef.current = answered;
        setAnsweredCount(answersRef.current.length);
        await speakTurn(turn);
      })();
    },
    [fetchTurn, speakTurn],
  );

  // Latest-callback bridge: the voice engine was constructed once with stable
  // wrappers, while those wrappers resolve to handlers capturing fresh state.
  useEffect(() => {
    commitAnswerRef.current = commitAnswer;
    silentAttemptRef.current = () => {
      // Silence (not a submitted answer): a soft local nudge, no server call,
      // and the question stays open for the candidate.
      void voice.speak(SILENT_NUDGE).then(() => voice.resumeListening());
    };
  });

  const retryOrResume = useCallback(() => {
    setFatalError(null);
    if (lastRequestRef.current && answersRef.current.length > 0) {
      void (async () => {
        const turn = await fetchTurn(lastRequestRef.current as InterviewTurnRequest);
        if (!turn) return;
        turnCountRef.current = Math.max(turnCountRef.current, lastRequestRef.current?.answeredCount ?? 0);
        await speakTurn(turn);
      })();
    } else {
      void openingTurn();
    }
  }, [fetchTurn, openingTurn, speakTurn]);

  // ── Start the session exactly once per mount. ────────────────────────

  useEffect(() => {
    useActiveSessionStore.getState().registerSession({
      type: 'interview',
      id: sessionId,
      title: `${label} (${sessionKind === 'mock' ? 'Mock Interview' : 'Resume Interview'})`,
      onTerminate: async () => {
        try {
          voice.shutdown();
        } catch {
          /* ignore */
        }
        onCancel?.(answersRef.current);
      },
    });

    const kick = window.setTimeout(() => {
      void openingTurn();
    }, 0);
    return () => {
      window.clearTimeout(kick);
      useActiveSessionStore.getState().unregisterSession();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(
    () => () => {
      try {
        useActiveSessionStore.getState().unregisterSession();
        voice.shutdown();
      } catch {
        /* already down */
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  // ── Render ───────────────────────────────────────────────────────────

  const phaseForStage: VoicePhase =
    fatalError ? 'CLOSED' : voice.phase === 'IDLE' ? 'AI_THINKING' : voice.phase;
  const listening = phaseForStage === 'USER_LISTENING';

  // Session timing & question progression calculations:
  // - Mock interview: 15-minute countdown (900s) & 10 sequential questions
  // - Resume interview: unlimited open dialogue
  const remainingMockSeconds = Math.max(0, MOCK_TIME_LIMIT_SECONDS - seconds);
  const mockCountdownMinutes = `${String(Math.floor(remainingMockSeconds / 60)).padStart(2, '0')}:${String(remainingMockSeconds % 60).padStart(2, '0')}`;
  const elapsedMinutes = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  const isMockUrgent = sessionKind === 'mock' && remainingMockSeconds <= 120;

  return (
    <div className="light">
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Face-to-face AI interview"
        onClick={() => {
          if (voice.autoplayBlocked) void voice.unblockAudio();
        }}
        className={cn(
          'fixed inset-0 z-[999] w-full h-dvh max-h-dvh flex flex-col overflow-hidden text-[#0F172A]',
          'bg-gradient-to-br from-[#F5F7FF] via-indigo-50/75 to-purple-50/85',
        )}
      >
      {/* Autoplay policy unblock banner */}
      {voice.autoplayBlocked && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-50 animate-bounce">
          <button
            type="button"
            onClick={() => void voice.unblockAudio()}
            className="flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white font-semibold text-sm shadow-xl shadow-indigo-500/30 transition-all active:scale-95 cursor-pointer"
          >
            <Volume2 className="w-4 h-4 text-white animate-pulse" />
            <span>Click to enable AI interviewer voice</span>
          </button>
        </div>
      )}

      {/* Top strip: session identity & progress controls */}
      <header className="flex z-10 w-full flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 sm:px-6 lg:px-10 py-2.5 sm:py-3 border-b border-indigo-100/80 bg-white/85 backdrop-blur-md text-xs sm:text-sm text-[#475569] shadow-[0_4px_20px_rgba(99,102,241,0.05)] shrink-0">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <span className="inline-flex h-2 w-2 shrink-0 rounded-full bg-[#16A34A] animate-pulse" aria-hidden />
          <span className="font-extrabold tracking-tight text-[#0F172A] text-sm whitespace-nowrap">
            Career<span className="text-[#2563EB]">Sphere</span><span className="text-[#6D28D9]">AI</span>
          </span>
          <span className="text-indigo-200 hidden xs:inline">·</span>
          <span className="max-w-[25vw] sm:max-w-xs truncate rounded-full bg-white/90 px-3 py-0.5 text-[10px] sm:text-xs font-semibold text-[#1E293B] border border-indigo-100">
            {label}
          </span>
          <span className="hidden md:inline-flex items-center text-[11px] font-semibold text-[#6D28D9] bg-purple-50/90 border border-purple-100 px-3 py-0.5 rounded-full">
            {sessionKind === 'mock' ? 'Mock Interview (15m)' : 'Resume Grounded'}
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {sessionKind === 'mock' ? (
            <>
              {/* Question progress */}
              <div className="flex items-center gap-2 sm:gap-2.5 bg-white/90 border border-indigo-100 px-3 sm:px-3.5 py-1 rounded-full shadow-2xs">
                <span className="text-[10px] sm:text-xs font-bold text-[#0F172A] whitespace-nowrap">
                  Q <strong className="text-[#2563EB]">{Math.min(MOCK_TOTAL_QUESTIONS, answeredCount + 1)}</strong>
                  <span className="text-[#94A3B8]">/{MOCK_TOTAL_QUESTIONS}</span>
                </span>
                <div
                  className="w-12 sm:w-28 h-2 rounded-full bg-indigo-100/80 overflow-hidden"
                  role="progressbar"
                  aria-valuenow={answeredCount}
                  aria-valuemin={0}
                  aria-valuemax={MOCK_TOTAL_QUESTIONS}
                >
                  <div
                    className="h-full bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] transition-all duration-500 rounded-full"
                    style={{ width: `${Math.min(100, (answeredCount / MOCK_TOTAL_QUESTIONS) * 100)}%` }}
                  />
                </div>
              </div>

              {/* Countdown Timer */}
              <div
                className={cn(
                  'flex items-center gap-1 sm:gap-1.5 px-3 sm:px-3.5 py-1 rounded-full text-[10px] sm:text-xs font-mono font-bold tabular-nums border transition-colors whitespace-nowrap shadow-2xs',
                  isMockUrgent
                    ? 'bg-rose-100/80 border-rose-200 text-rose-700 animate-pulse'
                    : 'bg-white/90 border-indigo-100 text-[#0F172A]',
                )}
              >
                <Clock className="w-3 sm:w-3.5 h-3 sm:h-3.5 text-[#2563EB] shrink-0" />
                <span>{mockCountdownMinutes}</span>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/90 border border-indigo-100 text-xs font-bold text-[#0F172A] whitespace-nowrap">
                <span>Turn</span>
                <strong className="text-[#2563EB]">{answeredCount + 1}</strong>
              </div>

              <div className="flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-mono font-semibold tabular-nums bg-white/90 border border-indigo-100 text-[#0F172A] whitespace-nowrap shadow-2xs">
                <InfinityIcon className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                <span>{elapsedMinutes}</span>
              </div>
            </>
          )}
        </div>
      </header>

      {/* Face-to-face Frosted Bento Stage Container */}
      <div className="relative flex min-h-0 flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 py-2 sm:py-4">
        <div className="relative flex w-full flex-1 flex-col md:flex-row items-center justify-center gap-6 lg:gap-16 rounded-[24px] border border-white/90 bg-white/80 backdrop-blur-md px-4 sm:px-8 py-6 shadow-[0_12px_40px_rgba(99,102,241,0.08)] overflow-y-auto">
          {/* AI Interviewer Avatar Section */}
          <div className="relative flex shrink-0 items-center justify-center pt-6 md:pt-0">
            <div className="relative transform scale-90 sm:scale-100 lg:scale-105 transition-transform duration-500">
              <AiAvatar
                phase={phaseForStage}
                name={INTERVIEWER.name}
                role={sessionKind === 'resume' ? 'Resume-Grounded Interviewer' : 'AI Interviewer'}
              />
            </div>
          </div>

          {/* Candidate Video / Audio Stage Section (top-right circular PiP on < md, side-by-side on md+) */}
          <div className="contents md:flex md:shrink-0 md:items-center md:justify-center">
            <CandidateStage
              cameraOn={cameraOn}
              micLevel={voice.micLevel}
              listening={listening}
              liveTranscript={voice.liveTranscript}
            />
          </div>
        </div>
      </div>

      {/* Bottom Frosted Live Transcript & AI Caption Strip */}
      <div className="mx-auto mb-2 w-full max-w-4xl px-3 sm:px-6 space-y-2 shrink-0">
        {voice.liveTranscript && (
          <div className="rounded-2xl border border-white/90 bg-white/90 backdrop-blur-md px-4 py-2.5 shadow-[0_8px_24px_rgba(99,102,241,0.06)]">
            <div className="mb-1 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#2563EB]">
              <span
                className={cn(
                  'inline-block h-1.5 w-1.5 rounded-full animate-pulse',
                  listening ? 'bg-emerald-500' : 'bg-slate-300',
                )}
                aria-hidden
              />
              Live Transcript · You
            </div>
            <p
              aria-live="polite"
              className="max-h-[54px] overflow-y-auto text-xs leading-relaxed text-[#1E293B] break-words"
            >
              {voice.liveTranscript}
            </p>
          </div>
        )}

        <div
          className={cn(
            'mx-auto min-h-[2.75rem] max-h-20 overflow-y-auto rounded-2xl border border-white/90 bg-white/90 backdrop-blur-md px-4 sm:px-6 py-2.5 text-center text-xs sm:text-sm font-medium leading-relaxed text-[#1E293B] shadow-[0_8px_24px_rgba(99,102,241,0.06)] transition-opacity duration-500',
            caption ? 'opacity-100' : 'opacity-75',
            listening && 'avatar-caption-float',
          )}
          aria-live="polite"
        >
          {listening && (
            <span className="mr-2 inline-block h-2 w-2 -translate-y-px rounded-full bg-emerald-500 align-middle animate-pulse" />
          )}
          {caption || 'Speak your answer when ready.'}
        </div>
      </div>

      {/* Soft notices: mic blocked / dictation unsupported */}
      {notice && (
        <div className="relative mx-auto mb-2 w-full max-w-2xl px-4 sm:px-6 shrink-0">
          <div className="flex items-start gap-2 rounded-2xl border border-indigo-200 bg-indigo-50/90 backdrop-blur-md px-4 py-2.5 text-xs text-[#1E1B4B] shadow-xs">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
            <span>{notice}</span>
          </div>
        </div>
      )}

      {/* Fallback Text Input Mode */}
      {manualInputActive && (
        <div className="relative z-20 mx-auto mb-2 w-full max-w-3xl px-4 sm:px-6 shrink-0">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!manualDraft.trim() || submitting || finishing) return;
              const draft = manualDraft;
              setManualDraft('');
              commitAnswer(draft);
            }}
            className="flex items-center gap-2 rounded-full border border-indigo-100 bg-white/95 backdrop-blur-md p-1.5 pl-4 shadow-[0_8px_24px_rgba(99,102,241,0.08)]"
          >
            <input
              type="text"
              value={manualDraft}
              onChange={(e) => setManualDraft(e.target.value)}
              placeholder="Type your response here…"
              className="flex-1 min-w-0 bg-transparent py-1.5 text-xs sm:text-sm text-[#0F172A] placeholder-[#94A3B8] focus:outline-none"
            />
            <Button
              type="submit"
              size="sm"
              variant="gradient"
              pill
              disabled={!manualDraft.trim() || phaseForStage === 'AI_SPEAKING' || phaseForStage === 'AI_THINKING'}
            >
              Submit
            </Button>
          </form>
        </div>
      )}

      {/* Bottom bar controls */}
      <div className="relative z-10 mx-auto mb-2 sm:mb-3 w-full max-w-3xl px-4 sm:px-6 pb-[max(0.5rem,env(safe-area-inset-bottom))] shrink-0">
        <StageControls
          phase={phaseForStage}
          cameraOn={cameraOn}
          onToggleCamera={() => setCameraOn((v) => !v)}
          onEnd={endNow}
          endDisabled={finishing || Boolean(submitting)}
        />
      </div>

      {/* Operational error overlay */}
      {fatalError && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#F5F7FF]/85 px-4 backdrop-blur-md">
          <div className="w-full max-w-md rounded-[20px] border border-white/90 bg-white/95 p-6 text-center shadow-[0_12px_36px_rgba(99,102,241,0.12)]">
            <TriangleAlert className="mx-auto mb-3 h-8 w-8 text-amber-500" />
            <p className="text-sm leading-relaxed text-[#1E293B]">{fatalError}</p>
            <div className="mt-5 flex items-center justify-center gap-3">
              <Button variant="secondary" size="sm" pill onClick={retryOrResume}>
                Retry this turn
              </Button>
              <Button
                size="sm"
                variant="danger"
                pill
                onClick={() => {
                  voice.shutdown();
                  void finish();
                }}
              >
                End Interview
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Wrap-up overlay */}
      {(finishing || submitting) && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#F5F7FF]/85 backdrop-blur-md">
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-white/90 bg-white/90 px-8 py-6 text-[#0F172A] shadow-lg">
            <Loader2 className="h-8 w-8 animate-spin text-[#2563EB]" />
            <p className="text-sm font-bold">Scoring your interview…</p>
          </div>
        </div>
      )}

      {/* Screen-reader mirrors */}
      <span className="sr-only" aria-live="polite">
        {`${answeredCount} answered so far`}
      </span>
    </section>
  </div>
);
}

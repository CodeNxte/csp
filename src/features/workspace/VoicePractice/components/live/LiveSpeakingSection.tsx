"use client";
import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Loader2, PhoneOff } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useLiveCall, joinTranscriptDelta } from '@/features/workspace/VoicePractice/components/live/useLiveCall';
import { ENGLISH_ONLY_INSTRUCTION } from '@/lib/gemini-live/models';
import liveSpeakingService from '@/services/liveSpeaking.service';
import { apiErrorMessage } from '@/lib/http';
import { useGamifyStore, newCompletionKey } from '@/stores/gamify-store';
import PreJoinSheet from '@/features/workspace/VoicePractice/components/live/PreJoinSheet';
import LiveCallView, { type LiveMessage } from '@/features/workspace/VoicePractice/components/live/LiveCallView';
import LiveReportView, { type LiveReportData } from '@/features/workspace/VoicePractice/components/live/LiveReportView';
import { type Correction, type FeedbackMode } from '@/features/workspace/VoicePractice/components/live/FeedbackPanel';
import { speakingMarkOf, type SpeakingMarkState } from '@/features/workspace/VoicePractice/components/live/speakingMark';
import type { FinalTurnMeta } from '@/features/workspace/VoicePractice/components/live/useLiveCall';
import type { VoiceTurn } from '@/types';
import { useActiveSessionStore } from '@/stores/active-session-store';

const FALLBACK_OPENER = "Hi! I'm Sphere, your AI speaking partner. What would you like to talk about today - work, a recent project, interview prep, or anything on your mind?";
const HARD_CAP_SEC = 45 * 60;

/**
 * Persona for the full-duplex session. The model speaks natively and handles
 * turn-taking/barge-in itself, so the reply never rides on a separate HTTP
 * pipeline anymore. Structured flow per turn: grammar check FIRST, then the
 * natural conversation reply.
 */
const SPHERE_SYSTEM_INSTRUCTION = [
  'You are Sphere, an expert real-time English Speaking & Grammar Coach in CareerSphere AI.',
  'For EVERY turn the user speaks, follow this exact two-part response immediately without delay:',
  '1. GRAMMAR CHECK FIRST: If the user made any grammatical mistake, briefly and kindly point out the mistake and say the corrected sentence first (in 1 short sentence). If their grammar was completely correct, briefly praise them in a few words.',
  '2. NATURAL CONVERSATION SECOND: Immediately continue the conversation naturally by answering their point and asking one engaging follow-up question.',
  'Keep your spoken response concise, fast, and natural.',
  'Never use markdown, emoji or lists - you are speaking out loud.',
  ENGLISH_ONLY_INSTRUCTION,
].join(' ');

type CallView = 'prejoin' | 'call' | 'wrapping' | 'report' | 'empty';

let seq = 0;
const nid = (p: string) => `${p}-${Date.now()}-${seq++}`;

/**
 * Live Speaking - free-form voice conversation with Sphere, running on the
 * unified Gemini Live engine. The model hears and replies natively (full
 * duplex); grammar flags run per finalized turn; completed calls save to
 * global History.
 */
export default function LiveSpeakingSection() {
  const [view, setView] = useState<CallView>('prejoin'); // prejoin|call|wrapping|report|empty
  const [messages, setMessages] = useState<LiveMessage[]>([]);
  const [corrections, setCorrections] = useState<Correction[]>([]);
  const [selectedFlagId, setSelectedFlagId] = useState<string | null>(null);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [reportData, setReportData] = useState<LiveReportData | null>(null);
  const [wrapError, setWrapError] = useState<string | null>(null);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  /** Live "Speaking Mark" 0-100 indicator (updated per finalized turn). */
  const [speakingMark, setSpeakingMark] = useState<SpeakingMarkState>(() =>
    speakingMarkOf({ words: 0, turns: 0, corrections: 0 }),
  );

  const turnsRef = useRef<VoiceTurn[]>([]);
  const sessionKeyRef = useRef<string | null>(null);
  const completionKeyRef = useRef<string | null>(null);
  const speakingAiIdRef = useRef<string | null>(null);
  const wrapPayloadRef = useRef<unknown>(null);
  const turnCountRef = useRef(0);
  const wordsTotalRef = useRef(0);
  const speakingMarkRef = useRef(0);
  const sessionReadyRef = useRef(false);
  /** Grammar flags run per finalized turn ('turn') — 'end' disables them. */
  const feedbackModeRef = useRef<FeedbackMode>('turn');

  /** Recompute the Speaking Mark from the call's running statistics. */
  const updateSpeakingMark = useCallback(() => {
    const next = speakingMarkOf(
      { words: wordsTotalRef.current, turns: turnCountRef.current, corrections: correctionsRef.current.length },
      speakingMarkRef.current,
    );
    speakingMarkRef.current = next.value;
    setSpeakingMark(next);
  }, []);

  /**
   * Append a transcript line. Generates and returns its id so callers that
   * later mutate the same row (streaming captions) can address it.
   */
  const pushMessage = useCallback((m: Omit<LiveMessage, 'id' | 'timestamp'>): string => {
    const id = nid('m');
    setMessages((prev) => [...prev, { id, timestamp: new Date().toISOString(), ...m }]);
    return id;
  }, []);

  /** Close the currently streaming AI caption row (or finalize it with text). */
  const closeStreamingAi = useCallback((fullText?: string) => {
    const id = speakingAiIdRef.current;
    speakingAiIdRef.current = null;
    if (!id) return;
    setMessages((prev) =>
      prev.map((m) =>
        m.id === id ? { ...m, text: fullText || m.text, streaming: false } : m,
      ),
    );
  }, []);

  /**
   * Streaming AI caption: Gemini Live streams outputTranscription deltas as
   * the model speaks; each delta appends to the open caption row.
   */
  const handleAiDelta = useCallback((delta: string) => {
    const id = speakingAiIdRef.current;
    if (!id) {
      speakingAiIdRef.current = pushMessage({ role: 'ai', text: delta, streaming: true });
      return;
    }
    setMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, text: joinTranscriptDelta(m.text, delta) } : m)),
    );
  }, [pushMessage]);

  /** The model finished a turn — record the full AI reply. */
  const handleAiTurn = useCallback((fullText: string) => {
    closeStreamingAi(fullText);
    if (!fullText) return;
    turnsRef.current.push({ role: 'ai', text: fullText, at: new Date().toISOString() });
  }, [closeStreamingAi]);

  const handleFinalTurn = useCallback((text: string, meta: Partial<FinalTurnMeta> = {}) => {
    const clean = String(text || '').trim();
    if (!clean) return;
    turnCountRef.current += 1;
    wordsTotalRef.current += clean.split(/\s+/).filter(Boolean).length;
    const turnId = `t-${turnCountRef.current}`;
    const at = new Date().toISOString();
    turnsRef.current.push({ role: 'user', text: clean, at, pauseBeforeSec: meta.pauseBeforeSec || 0 });
    pushMessage({ role: 'user', text: clean, turnId });
    updateSpeakingMark();

    // The conversational reply comes natively from the Gemini Live session
    // (full duplex), so there is no separate reply pipeline to run here.

    // Grammar flags (independent background task; skipped in end-only mode).
    if (feedbackModeRef.current === 'turn') {
      const prior = correctionsRef.current.map((c) => c.original).slice(-20);
      // Run grammar in background priority to never block the voice response
      const scheduler = (window as Window & { scheduler?: { postTask?: (callback: () => void, options: { priority: 'background' }) => void } }).scheduler;
      const runGrammar = () => {
        liveSpeakingService
          .grammar({ turnId, text: clean, priorFlags: prior })
          .then((data) => {
            const flags = (data?.flags || []).slice(0, 3);
            if (!flags.length) {
              // No mistakes → sleek "Perfect Grammar" badge on the user's turn.
              setMessages((prev) =>
                prev.map((m) => (m.turnId === turnId ? { ...m, grammarStatus: 'perfect' as const } : m)),
              );
              return;
            }
            const cards: Correction[] = flags.map((f, i) => ({
              flagId: `${turnId}-f${i}`,
              turnId,
              turnLabel: `turn ${turnCountRef.current}`,
              original: String(f.original || ''),
              mistake: f.mistake,
              corrected: String(f.corrected || ''),
              explanation: f.explanation,
              naturalAlternative: f.naturalAlternative,
              errorType: (f.errorType || 'grammar') as Correction['errorType'],
            }));
            setCorrections((prev) => [...cards, ...prev].slice(0, 40));
            setMessages((prev) =>
              prev.map((m) =>
                m.turnId === turnId ? { ...m, flagged: cards, grammarStatus: 'corrected' as const } : m,
              ),
            );
            updateSpeakingMark();
          })
          .catch(() => {
            // Grammar must never break or delay the call - report batch covers the turn.
          });
      };
      if (scheduler?.postTask) {
        scheduler.postTask(runGrammar, { priority: 'background' });
      } else {
        // Fallback: setTimeout with 0 delay for browsers without scheduler.postTask
        setTimeout(runGrammar, 0);
      }
    }
  }, [pushMessage, updateSpeakingMark]);

  const correctionsRef = useRef(corrections);
  useEffect(() => {
    // Latest-ref mirror for event handlers (finalized turns need current flags).
    // eslint-disable-next-line react-hooks/immutability
    correctionsRef.current = corrections;
  }, [corrections]);

  /** Session connected — register it and have Sphere open the call. */
  const handleReady = useCallback(() => {
    if (sessionReadyRef.current) return;
    sessionReadyRef.current = true;
    setConnectionError(null);
    useActiveSessionStore.getState().registerSession({
      type: 'live_call',
      title: 'Live Voice Practice with Sphere',
      onTerminate: async () => {
        callRef.current?.stop();
        closeStreamingAi();
        setView('empty');
      },
    });
    liveSpeakingService
      .getOpener()
      .catch(() => FALLBACK_OPENER)
      .then((opener) => {
        const text = opener || FALLBACK_OPENER;
        // The model speaks the opener natively (full duplex) - no TTS call.
        callRef.current?.sendTextTurn(
          `Open the call by greeting the user. Say exactly this, spoken aloud: "${text}"`,
        );
      });
  }, [closeStreamingAi]);

  const handleCallError = useCallback((err: Error) => {
    setConnectionError(err.message);
    toast.error(err.message || 'Voice connection failed.', { icon: '📞' });
    if (!sessionReadyRef.current) {
      // Never connected - no transcript to save, return to the pre-join sheet.
      useActiveSessionStore.getState().unregisterSession();
      setView('prejoin');
    }
  }, []);

  const call = useLiveCall({
    systemInstruction: SPHERE_SYSTEM_INSTRUCTION,
    onFinalTurn: handleFinalTurn,
    onAiDelta: handleAiDelta,
    onAiTurn: handleAiTurn,
    onReady: handleReady,
    onError: handleCallError,
  });
  const callRef = useRef(call);
  useEffect(() => {
    // Latest-ref mirror: async greeting/stream handlers need the live engine.
    // eslint-disable-next-line react-hooks/immutability
    callRef.current = call;
  }, [call]);

  // 45-minute hard cap → graceful wrap.
  useEffect(() => {
    if (view === 'call' && call.elapsed >= HARD_CAP_SEC) {
      toast('Long call - wrapping up with your report.', { icon: '⏱' });
      endCallRef.current?.();
    }
  }, [view, call.elapsed]);

  const handleJoin = useCallback(() => {
    sessionKeyRef.current = `live-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    // Stable per call: wrap-up retries reuse it, so a retried report
    // can never award XP twice.
    completionKeyRef.current = newCompletionKey();
    turnsRef.current = [];
    turnCountRef.current = 0;
    wordsTotalRef.current = 0;
    speakingMarkRef.current = 0;
    sessionReadyRef.current = false;
    setSpeakingMark(speakingMarkOf({ words: 0, turns: 0, corrections: 0 }));
    setMessages([]);
    setCorrections([]);
    setWrapError(null);
    setReportData(null);
    setConfirmEnd(false);
    setConnectionError(null);
    setView('call');
    callRef.current?.start();
  }, []);

  const doWrapUp = useCallback(async () => {
    // Stop the engine first so any trailing utterance flushes into the turn
    // ledger before the payload is built (stop() fires the trailing turn).
    callRef.current?.stop();
    closeStreamingAi();
    const userTurns = turnsRef.current.filter((t) => t.role === 'user');
    if (userTurns.length === 0) {
      useActiveSessionStore.getState().unregisterSession();
      setView('empty');
      return;
    }
    setView('wrapping');
    useActiveSessionStore.getState().unregisterSession();
    setWrapError(null);
    const payload = {
      turns: turnsRef.current,
      corrections: correctionsRef.current.map((c) => ({
        original: c.original, corrected: c.corrected, errorType: c.errorType, explanation: c.explanation,
      })),
      callSeconds: callRef.current.elapsed,
      topicHint: null,
      sessionKey: sessionKeyRef.current,
      completionKey: completionKeyRef.current,
      speakingMark: speakingMarkRef.current,
    };
    wrapPayloadRef.current = payload;
    try {
      const data = await liveSpeakingService.complete({
        turns: payload.turns,
        corrections: payload.corrections,
        callSeconds: payload.callSeconds,
        topicHint: payload.topicHint,
        sessionKey: payload.sessionKey,
        completionKey: payload.completionKey,
        speakingMark: payload.speakingMark,
      });
      setReportData({
        report: data.report as unknown as LiveReportData['report'],
        xpEarned: data.xpEarned,
        completedAt: data.completedAt ?? undefined,
      });
      setView('report');
      if (data.progress) useGamifyStore.getState().applyProgress(data.progress);
      else useGamifyStore.getState().refreshProgress().catch(() => {});
      if (data.xpEarned) toast.success(`Report ready · +${data.xpEarned} XP`);
    } catch (err) {
      setWrapError(apiErrorMessage(err, 'Could not reach the analysis service. Your conversation was kept.'));
    }
  }, [closeStreamingAi]);

  const endCallRef = useRef(doWrapUp);
  useEffect(() => {
    // Latest-ref mirror: the 45-minute cap timer needs the current wrap-up.
    // eslint-disable-next-line react-hooks/immutability
    endCallRef.current = doWrapUp;
  }, [doWrapUp]);

  // Clean unmount from active session store
  useEffect(() => {
    return () => {
      useActiveSessionStore.getState().unregisterSession();
    };
  }, []);

  const requestEndCall = useCallback(() => {
    if (turnsRef.current.filter((t) => t.role === 'user').length === 0) {
      callRef.current?.stop();
      useActiveSessionStore.getState().unregisterSession();
      setView('empty');
      return;
    }
    setConfirmEnd(true);
  }, []);

  // Keyboard shortcuts in call
  useEffect(() => {
    if (view !== 'call') return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'm' || e.key === 'M') callRef.current?.setMicOn(!callRef.current?.micOn);
      else if (e.key === 's' || e.key === 'S') callRef.current?.setSpeakerOn(!callRef.current?.speakerOn);
      else if (e.key === 'Escape') setConfirmEnd(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [view]);

  return (
    <div className="light">
      <div className="fade-in">
      {view === 'prejoin' && <PreJoinSheet onJoin={handleJoin} />}

      {view === 'call' && (
        <LiveCallView
          messages={messages}
          interim={call.interim}
          listening={call.listening}
          aiSpeaking={call.aiSpeaking}
          micOn={call.micOn}
          elapsed={call.elapsed}
          network={call.network}
          engineStatus={call.status}
          connectionError={connectionError}
          fallbackActive={call.fallbackActive}
          corrections={corrections}
          speakingMark={speakingMark}
          selectedFlagId={selectedFlagId}
          onToggleMic={() => call.setMicOn(!call.micOn)}
          onFlagClick={(c) => setSelectedFlagId(c.flagId)}
          onEndCall={requestEndCall}
          onSubmitText={(text) => {
            // Typed turns ride the live session as clientContent; record them
            // through the same finalized-turn pipeline (voice input would have
            // already been captured by inputTranscription instead).
            handleFinalTurn(text, {});
            callRef.current?.sendTextTurn(text);
          }}
        />
      )}

      {view === 'wrapping' && (
        <Card className="max-w-xl mx-auto text-center py-12 px-6 rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
          {!wrapError ? (
            <>
              <Loader2 className="w-10 h-10 text-[#2563EB] mx-auto mb-3 animate-spin" aria-hidden />
              <h3 className="font-extrabold text-[#0F172A] text-lg">Analyzing your conversation…</h3>
              <p className="text-sm text-[#475569] mt-1">Generating detailed feedback and fluency metrics…</p>
            </>
          ) : (
            <>
              <h3 className="font-extrabold text-[#0F172A] text-lg">Report failed</h3>
              <p className="text-sm text-[#475569] mt-1">{wrapError}</p>
              <div className="flex justify-center gap-2 mt-5">
                <Button size="sm" variant="gradient" pill onClick={() => doWrapUp()}>
                  Retry
                </Button>
                <Button variant="secondary" size="sm" pill onClick={() => setView('prejoin')}>
                  Back to Start
                </Button>
              </div>
            </>
          )}
        </Card>
      )}

      {view === 'empty' && (
        <Card className="max-w-xl mx-auto text-center py-12 px-6 rounded-[20px] border border-indigo-100/80 bg-indigo-50/50 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
          <h3 className="font-extrabold text-[#0F172A] text-lg">No speech captured</h3>
          <p className="text-sm text-[#475569] mt-1">We didn&apos;t catch any speech — check your mic and try again. Nothing was saved.</p>
          <div className="flex justify-center gap-2 mt-5">
            <Button size="sm" variant="gradient" pill onClick={() => setView('prejoin')}>
              Try Again
            </Button>
          </div>
        </Card>
      )}

      {view === 'report' && reportData && (
        <LiveReportView
          data={reportData}
          onBack={() => setView('prejoin')}
          onPracticeAgain={() => setView('prejoin')}
        />
      )}

      {confirmEnd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#F5F7FF]/75 backdrop-blur-sm p-4" role="alertdialog" aria-modal="true" aria-label="End call">
          <div className="max-w-sm w-full rounded-[20px] bg-white/95 backdrop-blur-md border border-white/90 p-6 shadow-[0_16px_48px_rgba(99,102,241,0.16)]">
            <div className="flex items-center gap-3 mb-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-rose-100/80 text-rose-600">
                <PhoneOff className="w-5 h-5" aria-hidden />
              </div>
              <h3 className="font-extrabold text-[#0F172A]">End and get your report?</h3>
            </div>
            <p className="text-xs text-[#475569] leading-relaxed">
              Sphere will analyze this conversation and save it to your voice history ledger.
            </p>
            <div className="flex justify-end gap-2.5 mt-5">
              <Button variant="secondary" size="sm" pill onClick={() => setConfirmEnd(false)}>
                Keep Talking
              </Button>
              <Button size="sm" variant="danger" pill onClick={() => { setConfirmEnd(false); doWrapUp(); }}>
                End Call
              </Button>
            </div>
          </div>
        </div>
      )}
</div>
    </div>
  );
}

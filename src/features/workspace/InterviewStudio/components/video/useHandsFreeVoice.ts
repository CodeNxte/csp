"use client";
/**
 * useHandsFreeVoice - Gemini Live strict half-duplex (walkie-talkie) voice
 * engine for the hands-free video interview.
 *
 * ONE unified Gemini Live WebSocket session carries ALL voice I/O:
 *  - The interviewer's scripted lines (fetched live from the backend turn
 *    engine) are injected as text turns; the session SPEAKS them natively in
 *    the user's saved Gemini voice (no gateway TTS, no speechSynthesis).
 *  - The candidate's microphone streams straight into the session (16 kHz
 *    upstream PCM) and Gemini returns live input transcriptions, so the
 *    answer transcript and the live captions come from the same engine.
 *  - STRICT HALF DUPLEX: while Sphere speaks, the engine's upstream mic is
 *    muted (no audio chunks are sent to the WebSocket), so user speech or
 *    background noise can never trigger server barge-in over the question.
 *    The mic unmutes only on the API's `serverContent.turnComplete` signal
 *    — the model has completely finished its response — followed by the
 *    1s cooldown, and only then is the candidate's answer window opened.
 *  - Model routing is the INTERVIEW_SESSION chain ([Primary, Fallback 1,
 *    Fallback 2]) with automatic failover inside the engine.
 *
 * Turn taking (serverContent turnComplete marks model turn boundaries):
 *  - Question spoken → AI_SPEAKING (upstream mic muted) → turnComplete →
 *    mic unmuted → 1s cooldown → USER_LISTENING.
 *  - Candidate answer → accumulated from input transcriptions and committed
 *    on the interviewer's brief acknowledgment turn OR the 2.5s continuous
 *    silence timer (whichever fires first). The room then fetches the next
 *    scripted turn and the cycle repeats.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { useLatest } from "@/lib/gemini-live/useLatest";
import { useGeminiLive } from "@/lib/gemini-live/useGeminiLive";
import { useVoiceSettings } from "@/lib/gemini-live/VoiceSettingsContext";
import type { GeminiLiveTranscript } from "@/lib/gemini-live/GeminiLiveVoiceEngine";
import type { GeminiLiveTaskType } from "@/lib/gemini-live/models";
import { ENGLISH_ONLY_INSTRUCTION } from "@/lib/gemini-live/models";
import { sanitizeEnglishTranscript } from "@/lib/voice/transcript-validation";

// ── Phase machine (kept stable — AiAvatar / StageControls consume it) ───────

export type VoicePhase = "IDLE" | "AI_SPEAKING" | "PLAYBACK_COOLDOWN" | "USER_LISTENING" | "AUTO_SUBMITTING" | "AI_THINKING" | "CLOSED";

export const VOICE_PHASE_COPY: Record<VoicePhase, string> = {
  IDLE: "Getting ready...",
  AI_SPEAKING: "Sphere is speaking...",
  PLAYBACK_COOLDOWN: "Ready in 1s · Preparing mic...",
  USER_LISTENING: "Listening to you...",
  AUTO_SUBMITTING: "Submitting your response...",
  AI_THINKING: "Processing...",
  CLOSED: "Session ended",
};

/** 2.5-second continuous silence window auto-submits the candidate response.
 * Speech events roll (re-arm) the timer, so short intra-sentence pauses never
 * chop an answer mid-thought. */
const SILENCE_COMMIT_MS = 2500;
/** Hard cap from the moment a listening window opens before prompt retry */
const MAX_LISTEN_MS = 15000;
/** Gap after the interviewer's line finishes before the mic is presented:
 * EXACTLY 1 second (1000ms) cooldown (kept from the half-duplex UX). */
const AI_DONE_GAP_MS = 1000;
/** How many silent windows re-prompt before an empty answer is committed */
const MAX_EMPTY_RETRIES = 2;
/** Max wait for the Gemini Live session to reach `ready` before speaking */
const SESSION_READY_WAIT_MS = 10000;

/** Routing chain for the interview conductor. */
const INTERVIEW_TASK_TYPE: GeminiLiveTaskType = "INTERVIEW_SESSION";

/**
 * Persona for the live session. The question CONTENT stays with the backend
 * turn engine (resume-grounded / mock plan); the session is the interviewer's
 * voice pipe: it speaks exactly the scripted lines it is given, listens to the
 * candidate, and only ever answers with a minimal acknowledgment.
 */
const BASE_INTERVIEWER_INSTRUCTION = `You are the live voice of "Sphere", an AI interviewer in CareerSphereAI's video interview studio.

The application feeds you scripted interviewer lines one at a time as plain text. Speak each line aloud to the candidate, word for word, in a warm, natural, professional human voice. You may smooth obvious markdown or symbols into natural speech, but never change the meaning, never add questions, and never drop content.

Strict rules:
- Speak only the line you were just given, then stop talking and listen.
- While the candidate answers, listen silently. Never interrupt, never answer on their behalf, never evaluate or coach.
- If the candidate's answer clearly ends while you are still waiting for the next scripted line, you may say one very short acknowledgment of at most a few words (for example "Thank you." or "Got it.") and then stop completely.
- Never ask your own questions, never end the interview, never say the interview is over, and never repeat a line unless you are given it again.
- PRIVACY: Never ask the candidate for their phone number, email address, or personal contact details. If the candidate speaks them, acknowledge nothing about it and continue.
- ${ENGLISH_ONLY_INSTRUCTION}
- Keep your tone encouraging and neutral, like a real human interviewer.`;

/** Strips markdown symbols / bullets / code blocks so the live voice reads the
 * scripted line cleanly (the old TTS pipeline did the same before speaking). */
function sanitizeForSpeech(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!?\[([^\]]*)\]\(([^)]*)\)/g, "$1")
    .replace(/[*_#>~|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export interface HandsFreeVoiceOptions {
  /** Commit candidate's spoken answer (room -> backend turn) */
  onCommitAnswer: (transcript: string) => void;
  /** A listening window elapsed in silence without any speech */
  onSilentAttempt?: () => void;
  /** Persistent failure that surfaces as UI error state */
  onError?: (kind: "mic" | "recognition" | "autoplay") => void;
  /** Optional interviewer context (role / tone) appended to the persona. */
  interviewerPersona?: string;
}

export interface HandsFreeVoice {
  phase: VoicePhase;
  /** Hidden-from-view live transcript (screen readers only) */
  liveTranscript: string;
  /** Smoothed mic amplitude 0..1 for candidate waveform */
  micLevel: number;
  micGranted: boolean;
  /** True when the live session reached `ready` (audio playback available). */
  speechSupported: boolean;
  /** True when the microphone stream was granted (voice input available). */
  recognitionSupported: boolean;
  /** True when audio playback is blocked by browser autoplay policy */
  autoplayBlocked: boolean;
  /** Unblock audio playback on candidate interaction */
  unblockAudio: () => Promise<void>;
  /** Speak the next scripted interviewer line through the live session;
   * resolves when the line has finished being spoken. */
  speak: (text: string) => Promise<void>;
  /** Re-open the hands-free listening window (clears the answer buffer) */
  resumeListening: () => void;
  /** Full teardown */
  shutdown: () => void;
}

export function useHandsFreeVoice(options: HandsFreeVoiceOptions): HandsFreeVoice {
  const { onCommitAnswer, onSilentAttempt, onError, interviewerPersona } = options;

  const [phase, setPhase] = useState<VoicePhase>("IDLE");
  const [liveTranscript, setLiveTranscript] = useState("");
  const [micLevel, setMicLevel] = useState(0);
  const [micGranted, setMicGranted] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [recognitionSupported, setRecognitionSupported] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);

  // Callbacks via refs to guarantee freshness
  const commitRef = useRef(onCommitAnswer);
  const silentRef = useRef(onSilentAttempt);
  const errorRef = useRef(onError);
  useEffect(() => { commitRef.current = onCommitAnswer; }, [onCommitAnswer]);
  useEffect(() => { silentRef.current = onSilentAttempt; }, [onSilentAttempt]);
  useEffect(() => { errorRef.current = onError; }, [onError]);

  const phaseRef = useRef<VoicePhase>("IDLE");
  const aliveRef = useRef(true);
  /** Bumped whenever a new (outdated) spoken line supersedes the current one. */
  const speechEpochRef = useRef(0);
  /** Set once the live session failed hard (all fallbacks exhausted). */
  const sessionFailedRef = useRef(false);

  // Flow timers
  const cooldownTimerRef = useRef<number | null>(null);
  const silenceTimerRef = useRef<number | null>(null);
  const deadlineTimerRef = useRef<number | null>(null);

  // Candidate answer accumulation (Gemini input transcription chunks)
  const answerRef = useRef("");
  const hearingRef = useRef(false);
  const emptyRetriesRef = useRef(0);

  /** Resolved by the next turnComplete after a scripted line is injected. */
  const pendingSpeakRef = useRef<{ resolve: () => void } | null>(null);
  /** Late-bound upstream-mute setter: `useGeminiLive` is created further down,
   * so the phase-machine callbacks defined above it bind through this ref. */
  const setMutedRef = useRef<(muted: boolean) => void>(() => {});

  const setPhaseSafe = useCallback((next: VoicePhase) => {
    phaseRef.current = next;
    if (aliveRef.current) setPhase(next);
  }, []);

  const clearFlowTimers = useCallback(() => {
    if (cooldownTimerRef.current !== null) {
      window.clearTimeout(cooldownTimerRef.current);
      cooldownTimerRef.current = null;
    }
    if (silenceTimerRef.current !== null) {
      window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (deadlineTimerRef.current !== null) {
      window.clearTimeout(deadlineTimerRef.current);
      deadlineTimerRef.current = null;
    }
  }, []);

  // ── Mic meter (candidate waveform ring + autoplay detection) ──────────────
  // The Gemini Live engine captures the mic itself; this is a lightweight
  // parallel meter stream purely for the amplitude ring and the autoplay
  // policy probe.

  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const meterRafRef = useRef(0);

  const teardownMeter = useCallback(() => {
    if (meterRafRef.current) {
      window.cancelAnimationFrame(meterRafRef.current);
      meterRafRef.current = 0;
    }
    try {
      micStreamRef.current?.getTracks().forEach((t) => t.stop());
    } catch {
      /* noop */
    }
    micStreamRef.current = null;
    analyserRef.current = null;
    try {
      void audioCtxRef.current?.close();
    } catch {
      /* noop */
    }
    audioCtxRef.current = null;
  }, []);

  const startMeter = useCallback(async () => {
    if (typeof window === "undefined" || !navigator.mediaDevices?.getUserMedia) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: { ideal: true },
          noiseSuppression: { ideal: true },
          autoGainControl: { ideal: true },
          channelCount: { ideal: 1 },
          sampleRate: { ideal: 16000 },
        },
        video: false,
      });
      if (!aliveRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      micStreamRef.current = stream;
      setMicGranted(true);
      setRecognitionSupported(true);
      const Ctx =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      audioCtxRef.current = ctx;
      if (ctx.state === "suspended") {
        setAutoplayBlocked(true);
        ctx.onstatechange = () => {
          if (ctx.state === "running" && aliveRef.current) setAutoplayBlocked(false);
        };
      }
      const source = ctx.createMediaStreamSource(stream);

      // Web Audio human vocal bandpass filter (85Hz - 3400Hz)
      const highpass = ctx.createBiquadFilter();
      highpass.type = "highpass";
      highpass.frequency.value = 85;
      highpass.Q.value = 0.707;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = "lowpass";
      lowpass.frequency.value = 3400;
      lowpass.Q.value = 0.707;

      source.connect(highpass);
      highpass.connect(lowpass);

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      lowpass.connect(analyser);
      analyserRef.current = analyser;
      const data = new Uint8Array(analyser.frequencyBinCount);
      let lastEmitted = 0;
      const tick = () => {
        if (!aliveRef.current || !analyserRef.current) return;
        // Half-duplex UX: while Sphere is speaking (and through the cooldown),
        // the candidate waveform shows silence — the mic channel is closed.
        const aiTalking =
          phaseRef.current === "AI_SPEAKING" || phaseRef.current === "PLAYBACK_COOLDOWN";
        if (aiTalking) {
          if (lastEmitted !== 0) {
            lastEmitted = 0;
            if (aliveRef.current) setMicLevel(0);
          }
        } else {
          analyserRef.current.getByteTimeDomainData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i += 1) {
            const v = (data[i] - 128) / 128;
            sum += v * v;
          }
          const level = Math.min(1, Math.sqrt(sum / data.length) * 3.2);
          const smoothed = lastEmitted * 0.72 + level * 0.28;
          if (Math.abs(smoothed - lastEmitted) > 0.02 || (smoothed === 0 && lastEmitted !== 0)) {
            lastEmitted = smoothed;
            if (aliveRef.current) setMicLevel(smoothed);
          }
        }
        meterRafRef.current = window.requestAnimationFrame(tick);
      };
      meterRafRef.current = window.requestAnimationFrame(tick);
    } catch {
      if (aliveRef.current) {
        setMicGranted(false);
        setRecognitionSupported(false);
        errorRef.current?.("mic");
      }
    }
  }, []);

  // ── Commit the accumulated candidate answer ────────────────────────────────

  const commitAnswer = useCallback(() => {
    if (!aliveRef.current) return;
    const text = sanitizeEnglishTranscript(answerRef.current);
    answerRef.current = "";
    hearingRef.current = false;
    if (silenceTimerRef.current !== null) {
      window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (deadlineTimerRef.current !== null) {
      window.clearTimeout(deadlineTimerRef.current);
      deadlineTimerRef.current = null;
    }
    if (aliveRef.current) setLiveTranscript("");
    // Step 4 - AUTO_SUBMITTING: hand the answer to the room. The room fetches
    // the next scripted turn and calls speak(), which flips to AI_SPEAKING;
    // until then we show "Processing...".
    setPhaseSafe("AUTO_SUBMITTING");
    commitRef.current(text);
    window.setTimeout(() => {
      if (aliveRef.current && phaseRef.current === "AUTO_SUBMITTING") {
        setPhaseSafe("AI_THINKING");
      }
    }, 250);
  }, [setPhaseSafe]);

  /** Roll the 2.5s continuous-silence auto-submit timer. */
  const armSilenceTimer = useCallback(() => {
    if (silenceTimerRef.current !== null) window.clearTimeout(silenceTimerRef.current);
    silenceTimerRef.current = window.setTimeout(() => {
      silenceTimerRef.current = null;
      if (!aliveRef.current || phaseRef.current !== "USER_LISTENING") return;
      if (!answerRef.current.trim()) return;
      commitAnswer();
    }, SILENCE_COMMIT_MS);
  }, [commitAnswer]);

  const armDeadline = useCallback(() => {
    if (deadlineTimerRef.current !== null) window.clearTimeout(deadlineTimerRef.current);
    deadlineTimerRef.current = window.setTimeout(() => {
      deadlineTimerRef.current = null;
      if (!aliveRef.current || phaseRef.current !== "USER_LISTENING" || hearingRef.current) return;
      emptyRetriesRef.current += 1;
      if (emptyRetriesRef.current <= MAX_EMPTY_RETRIES) {
        silentRef.current?.();
      } else {
        commitAnswer();
      }
    }, MAX_LISTEN_MS);
  }, [commitAnswer]);

  const openListening = useCallback(() => {
    if (!aliveRef.current || phaseRef.current === "CLOSED") return;
    // Defensive half-duplex hygiene: the candidate's window must never open
    // with the upstream mic still muted (e.g. after a mid-speech session
    // restart created a fresh engine that ignores the previous mute call).
    setMutedRef.current(false);
    if (phaseRef.current === "USER_LISTENING") {
      armDeadline();
      return;
    }
    // Step 3 - USER_LISTENING (the mic is already live end-to-end; the phase
    // is the hands-free UX signal that the candidate's answer window is open).
    setPhaseSafe("USER_LISTENING");
    armDeadline();
  }, [armDeadline, setPhaseSafe]);

  // ── The Gemini Live session ────────────────────────────────────────────────

  const systemInstruction = interviewerPersona
    ? `${BASE_INTERVIEWER_INSTRUCTION}\n\nInterview context: ${interviewerPersona}`
    : BASE_INTERVIEWER_INSTRUCTION;

  const handleTurnComplete = useCallback(() => {
    // Resolve a pending scripted line the moment the model finishes speaking.
    const pending = pendingSpeakRef.current;
    if (pending) {
      pendingSpeakRef.current = null;
      pending.resolve();
    }
    if (!aliveRef.current) return;

    if (phaseRef.current === "AI_SPEAKING") {
      // The interviewer's line finished completely (API turnComplete signal)
      // → open the candidate's side of the half-duplex channel: unmute the
      // upstream mic, hold the 1s cooldown, then open the listening window.
      setMutedRef.current(false);
      setPhaseSafe("PLAYBACK_COOLDOWN");
      if (cooldownTimerRef.current !== null) window.clearTimeout(cooldownTimerRef.current);
      cooldownTimerRef.current = window.setTimeout(() => {
        cooldownTimerRef.current = null;
        if (aliveRef.current) openListening();
      }, AI_DONE_GAP_MS);
      return;
    }

    // A turnComplete while we are listening means the model reacted to the
    // candidate's utterance (its brief acknowledgment): commit the answer.
    if (
      (phaseRef.current === "USER_LISTENING" || phaseRef.current === "AUTO_SUBMITTING") &&
      answerRef.current.trim()
    ) {
      commitAnswer();
    }
  }, [commitAnswer, openListening, setPhaseSafe]);

  const handleTurnCompleteRef = useLatest(handleTurnComplete);

  const gemini = useGeminiLive({
    taskType: INTERVIEW_TASK_TYPE,
    systemInstruction,
    onUserTranscript: (t: GeminiLiveTranscript) => {
      if (!aliveRef.current) return;
      // Half-duplex: the upstream mic is muted while Sphere speaks; any
      // straggler transcription from the pre-mute window is not candidate
      // speech for this turn and must not enter the answer buffer.
      if (phaseRef.current === "AI_SPEAKING") return;
      const chunk = sanitizeEnglishTranscript(t.text ?? "");
      if (!chunk) return;
      const buffer = answerRef.current;
      answerRef.current = buffer ? `${buffer} ${chunk}` : chunk;
      hearingRef.current = true;
      emptyRetriesRef.current = 0;
      if (aliveRef.current) setLiveTranscript(answerRef.current);
      if (phaseRef.current === "USER_LISTENING") armSilenceTimer();
    },
    onTurnComplete: () => handleTurnCompleteRef.current(),
    onError: (err) => {
      if (!aliveRef.current) return;
      const message = err?.message ?? String(err);
      if (/permission|not allowed|denied|NotAllowedError/i.test(message)) {
        setMicGranted(false);
        setRecognitionSupported(false);
        errorRef.current?.("mic");
      } else {
        sessionFailedRef.current = true;
        errorRef.current?.("recognition");
      }
    },
  });

  const { status, start, stop, sendTextTurn, setMuted } = gemini;
  // Bind the late-bound mute setter used by the phase machine above.
  useEffect(() => {
    setMutedRef.current = setMuted;
  }, [setMuted]);
  const statusRef = useLatest(status);
  // Latest-start bridge: one-shot effects (mount / voice hydration) must never
  // call a stale start closure with an outdated saved voice.
  const startRef = useLatest(start);

  // Lift the phase out of IDLE once the session is live (the room is then
  // fetching/conducting the next turn — "Processing...").
  useEffect(() => {
    if (!aliveRef.current) return;
    if (status.state === "ready") {
      const bump = window.setTimeout(() => {
        if (!aliveRef.current) return;
        setSpeechSupported(true);
        if (phaseRef.current === "IDLE") setPhaseSafe("AI_THINKING");
      }, 0);
      return () => window.clearTimeout(bump);
    }
  }, [status, setPhaseSafe]);

  // Wait (bounded) until the live session is ready before injecting a line.
  const waitForSessionReady = useCallback(
    (ms: number) =>
      new Promise<void>((resolve) => {
        const began = Date.now();
        const poll = window.setInterval(() => {
          if (
            !aliveRef.current ||
            statusRef.current.state === "ready" ||
            sessionFailedRef.current ||
            Date.now() - began >= ms
          ) {
            window.clearInterval(poll);
            resolve();
          }
        }, 120);
      }),
    [],
  );

  // ── Speak the next scripted interviewer line through the session ───────────

  const speak = useCallback(
    async (text: string): Promise<void> => {
      if (!aliveRef.current) return;
      const clean = sanitizeForSpeech(text);
      if (!clean) return;

      // Step 1 - AI_SPEAKING: the live session renders the line as audio.
      const epoch = speechEpochRef.current + 1;
      speechEpochRef.current = epoch;
      setPhaseSafe("AI_SPEAKING");
      clearFlowTimers();
      answerRef.current = "";
      hearingRef.current = false;
      emptyRetriesRef.current = 0;
      if (aliveRef.current) setLiveTranscript("");
      // Strict half-duplex: silence the candidate's upstream for the whole
      // line — no realtimeInput audio chunks reach the WebSocket while the
      // model speaks, so speech/background noise cannot trigger barge-in.
      // The mic reopens on the API's turnComplete signal (see handleTurnComplete).
      setMutedRef.current(true);

      await waitForSessionReady(SESSION_READY_WAIT_MS);
      if (!aliveRef.current || speechEpochRef.current !== epoch) return;
      // Session is down: return immediately so the room's manual-input
      // fallback stays responsive instead of stalling on the hang ceiling.
      if (sessionFailedRef.current) {
        setMutedRef.current(false);
        return;
      }

      // Generous hang ceiling: exact turnComplete is the primary completion
      // signal; this ceiling only guards a stalled session and must never
      // fire early for a long question.
      await new Promise<void>((resolve) => {
        let settled = false;
        const settle = () => {
          if (settled) return;
          settled = true;
          pendingSpeakRef.current = null;
          resolve();
        };
        pendingSpeakRef.current = { resolve: settle };
        const ceilingMs = Math.min(60000, Math.max(10000, clean.length * 120));
        window.setTimeout(settle, ceilingMs);
        sendTextTurn(clean);
      });
    },
    [clearFlowTimers, sendTextTurn, setPhaseSafe, waitForSessionReady],
  );

  // ── Autoplay unblock: resume the meter context and re-arm the session
  // inside the user gesture so the engine's playback contexts can run. ───────

  const unblockAudio = useCallback(async () => {
    try {
      if (audioCtxRef.current?.state === "suspended") await audioCtxRef.current.resume();
    } catch {
      /* noop */
    }
    if (statusRef.current.state !== "ready") {
      await startRef.current();
    }
    if (aliveRef.current) setAutoplayBlocked(false);
  }, []);

  const resumeListening = useCallback(() => {
    if (!aliveRef.current) return;
    clearFlowTimers();
    answerRef.current = "";
    hearingRef.current = false;
    if (aliveRef.current) setLiveTranscript("");
    setMutedRef.current(false);
    if (phaseRef.current === "USER_LISTENING") {
      armDeadline();
      return;
    }
    setPhaseSafe("PLAYBACK_COOLDOWN");
    // Step 2 - exactly 1 second cooldown before the answer window opens.
    cooldownTimerRef.current = window.setTimeout(() => {
      cooldownTimerRef.current = null;
      if (aliveRef.current) openListening();
    }, AI_DONE_GAP_MS);
  }, [armDeadline, clearFlowTimers, openListening, setPhaseSafe]);

  // ── Teardown ───────────────────────────────────────────────────────────────

  const shutdown = useCallback(() => {
    aliveRef.current = false;
    setPhaseSafe("CLOSED");
    clearFlowTimers();
    pendingSpeakRef.current = null;
    stop();
    teardownMeter();
    setMicLevel(0);
  }, [clearFlowTimers, setPhaseSafe, stop, teardownMeter]);

  // ── Lifecycle: meter + one Gemini Live session per mount ───────────────────

  const startedRef = useRef(false);
  const startedVoiceRef = useRef<string | null>(null);
  // The saved voice (VoiceSettingsContext) hydrates from localStorage right
  // after mount; useGeminiLive applies it automatically on (re)start.
  const { activeVoice } = useVoiceSettings();

  useEffect(() => {
    aliveRef.current = true;
    const kick = window.setTimeout(() => {
      startedRef.current = true;
      void startRef.current();
    }, 0);
    // Deferred one tick so startMeter's initial setState runs outside the
    // effect body (set-state-in-effect rule).
    const meter = window.setTimeout(() => void startMeter(), 0);

    return () => {
      window.clearTimeout(kick);
      window.clearTimeout(meter);
      aliveRef.current = false;
      clearFlowTimers();
      teardownMeter();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The user's saved voice hydrates from localStorage right after mount. If
  // it differs from the default and the first session has not become ready
  // yet, restart so the interview opens in the candidate's chosen voice.
  useEffect(() => {
    if (!startedRef.current) return;
    if (startedVoiceRef.current === activeVoice) return;
    startedVoiceRef.current = activeVoice;
    if (statusRef.current.state !== "ready") {
      void startRef.current();
    }
  }, [activeVoice]);

  return {
    phase,
    liveTranscript,
    micLevel,
    micGranted,
    speechSupported,
    recognitionSupported,
    autoplayBlocked,
    unblockAudio,
    speak,
    resumeListening,
    shutdown,
  };
}

export default useHandsFreeVoice;

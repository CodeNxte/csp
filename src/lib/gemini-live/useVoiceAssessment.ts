"use client";

/**
 * CareerSphereAI — Shared voice assessment hook for pronunciation drills.
 *
 * Replaces the old gateway `assess.*` flow (useGatewayAssessment) with a
 * short-lived Gemini Live session per attempt:
 *   begin() → the engine opens (mic capture + 16 kHz upstream is built in),
 *             user speech is transcribed via inputTranscription fragments,
 *   settle  → on the model's turn boundary, on the silence timeout, on the
 *             safety timeout, or when the caller calls finish(),
 *   stop()  → the accumulated transcript is scored against the reference
 *             text with evaluatePhrasePronunciation + matchesPronunciation
 *             and surfaced through onResult.
 *
 * The engine always requests the AUDIO modality, so the system instruction
 * keeps the model silent — it is a recorder, not a conversation partner.
 *
 * Retry logic and [Primary, F1, F2] failover live inside the engine; this
 * hook only orchestrates one attempt at a time and always cleans up.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { GeminiLiveVoiceEngine, type GeminiLiveStatus } from "./GeminiLiveVoiceEngine";
import { useVoiceSettings } from "./VoiceSettingsContext";
import { useLatest } from "./useLatest";
import type { GeminiLiveTaskType } from "./models";
import { ENGLISH_ONLY_INSTRUCTION } from "./models";
import { peekSharedMicStream } from "@/lib/voice/shared-mic";
import {
  evaluatePhrasePronunciation,
} from "@/lib/voice/pronunciation-evaluator";
import { matchesPronunciation } from "@/lib/voice/pronunciation-matcher";
import { isUsableEnglishTranscript, sanitizeEnglishTranscript } from "@/lib/voice/transcript-validation";

/** How the attempt ended (useful for UX copy and guards). */
export type VoiceAssessmentEndReason =
  | "turn-complete" // engine reported a turn boundary
  | "silence" // no new transcript fragment for silenceTimeoutMs
  | "safety" // hard timeout (safetyTimeoutMs) elapsed
  | "manual"; // caller invoked finish()

export interface AssessmentResult {
  /** Full user utterance for the attempt (fragments joined with spaces). */
  transcript: string;
  /** Reference matched (score >= 78). */
  matched: boolean;
  /** 0-100 best of the phrase evaluator and the accent-tolerant matcher. */
  score: number;
  /** Evaluator detail shape ({ usable, phrase, matcher } or failure info). */
  details: unknown;
  reason: VoiceAssessmentEndReason;
}

export interface VoiceAssessmentOptions {
  /** Reference text the user is asked to pronounce/say. */
  referenceText: string;
  /** Routing chain selector (drills default to HIGH_STABILITY). */
  taskType?: GeminiLiveTaskType;
  /** Override the silent-recorder instruction (rarely needed). */
  systemInstruction?: string;
  /** Auto-settle after this many ms without a new transcript fragment. Default 5s; 0 disables. */
  silenceTimeoutMs?: number;
  /** Hard cap for a whole attempt. Default 12s; 0 disables. */
  safetyTimeoutMs?: number;
  onResult?: (result: AssessmentResult) => void;
  onError?: (error: Error) => void;
}

export interface VoiceAssessmentApi {
  status: GeminiLiveStatus;
  isActive: boolean;
  /** Live-accumulated user transcript for the current/last attempt. */
  transcript: string;
  /** Open a fresh attempt. Resolves true once the session is ready. */
  begin: () => Promise<boolean>;
  /** Stop and score. Resolves the result (also delivered via onResult). */
  finish: () => Promise<AssessmentResult | null>;
  /** Abort the attempt without scoring. */
  cancel: () => void;
}

const SILENCE_TIMEOUT_MS = 5000;
const SAFETY_TIMEOUT_MS = 12000;
const MATCH_THRESHOLD = 78;

const ASSESSMENT_INSTRUCTION =
  "You are a speech assessment recorder. Listen silently and transcribe the user's speech accurately. Do not speak, do not reply, and never generate audio or commentary of your own. " +
  ENGLISH_ONLY_INSTRUCTION;

interface Deferred<T> {
  resolve: (value: T) => void;
}

function deferred<T>(): Deferred<T> & { promise: Promise<T> } {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

export function useVoiceAssessment(options: VoiceAssessmentOptions): VoiceAssessmentApi {
  const {
    referenceText,
    taskType = "HIGH_STABILITY",
    systemInstruction = ASSESSMENT_INSTRUCTION,
    silenceTimeoutMs = SILENCE_TIMEOUT_MS,
    safetyTimeoutMs = SAFETY_TIMEOUT_MS,
    onResult,
    onError,
  } = options;

  const { activeVoice, resolveChain } = useVoiceSettings();

  const [status, setStatus] = useState<GeminiLiveStatus>({ state: "idle" });
  const [transcript, setTranscript] = useState("");

  const engineRef = useRef<GeminiLiveVoiceEngine | null>(null);
  const attemptRef = useRef(0);
  const settledRef = useRef(true);
  const fragmentsRef = useRef<string[]>([]);
  const lastResultRef = useRef<AssessmentResult | null>(null);
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const safetyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Latest-option refs so callbacks never go stale without re-creating engines.
  const referenceRef = useLatest(referenceText);
  const onResultRef = useLatest(onResult);
  const onErrorRef = useLatest(onError);
  const silenceMsRef = useLatest(silenceTimeoutMs);
  const safetyMsRef = useLatest(safetyTimeoutMs);
  const voiceRef = useLatest(activeVoice);
  const chainRef = useLatest(resolveChain(taskType));

  const clearTimers = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (safetyTimerRef.current) {
      clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
  }, []);

  // Late-bound settle pointer: declared up-front so the timer callbacks can
  // reference it; the actual settle() is assigned into it by an effect after
  // its definition below.
  const settleRef = useLatest<((reason: VoiceAssessmentEndReason) => AssessmentResult | null) | null>(null);

  const restartSilenceTimer = useCallback(() => {
    if (silenceMsRef.current <= 0) return;
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    silenceTimerRef.current = setTimeout(() => {
      if (!settledRef.current) settleRef.current?.("silence");
    }, silenceMsRef.current);
  }, []);

  const restartSafetyTimer = useCallback(() => {
    if (safetyMsRef.current <= 0) return;
    if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current);
    safetyTimerRef.current = setTimeout(() => {
      if (!settledRef.current) settleRef.current?.("safety");
    }, safetyMsRef.current);
  }, []);

  // ── Scoring ───────────────────────────────────────────────────────────────
  const evaluate = useCallback((rawTranscript: string, reason: VoiceAssessmentEndReason): AssessmentResult => {
    const raw = rawTranscript.trim();
    // Script guardrail: scoring and reports only ever see Latin-script English.
    // Mixed fragments keep their English words; pure foreign script becomes "".
    const text = sanitizeEnglishTranscript(raw);
    const reference = referenceRef.current;

    if (!isUsableEnglishTranscript(text)) {
      // Silence, noise or a wrong-locale/foreign-script transcript: never
      // score or auto-complete it.
      return {
        transcript: text,
        matched: false,
        score: 0,
        reason,
        details: {
          usable: false,
          failureReason: raw ? "unusable-transcript" : "no-speech",
          phrase: null,
          matcher: null,
        },
      };
    }

    const phrase = evaluatePhrasePronunciation(reference, text);
    const matcher = matchesPronunciation(text, reference, MATCH_THRESHOLD);
    const score = Math.max(phrase.accuracy, matcher.score);
    return {
      transcript: text,
      matched: score >= MATCH_THRESHOLD,
      score,
      reason,
      details: { usable: true, phrase, matcher },
    };
  }, []);

  // Settle the current attempt: stop the engine and score what was heard.
  const settle = useCallback(
    (reason: VoiceAssessmentEndReason): AssessmentResult | null => {
      if (settledRef.current) return lastResultRef.current;
      settledRef.current = true;
      clearTimers();

      const engine = engineRef.current;
      engineRef.current = null;
      if (engine) {
        try {
          engine.stop();
        } catch {
          /* already stopped */
        }
      }

      const result = evaluate(fragmentsRef.current.join(" "), reason);
      setTranscript(result.transcript);
      setStatus((s) => (s.state === "idle" ? s : { state: "stopped" }));
      lastResultRef.current = result;
      onResultRef.current?.(result);
      return result;
    },
    [clearTimers, evaluate],
  );

  // Keep the late-bound settle pointer fresh (runs after useLatest's own
  // effect, so the final value each render is the settle() callback).
  useEffect(() => {
    settleRef.current = settle;
  }, [settle, settleRef]);

  // Abort: no scoring, no result callback.
  const abort = useCallback(() => {
    clearTimers();
    settledRef.current = true;
    const engine = engineRef.current;
    engineRef.current = null;
    if (engine) {
      try {
        engine.stop();
      } catch {
        /* already stopped */
      }
    }
  }, [clearTimers]);

  const begin = useCallback(async (): Promise<boolean> => {
    // Any previous attempt is cancelled first — one attempt at a time.
    abort();
    const attempt = ++attemptRef.current;
    settledRef.current = false;
    fragmentsRef.current = [];
    lastResultRef.current = null;
    setTranscript("");
    setStatus({ state: "connecting" });

    const readiness = deferred<boolean>();

    const engine = new GeminiLiveVoiceEngine({
      taskType,
      preferredModel: chainRef.current[0],
      voiceName: voiceRef.current,
      systemInstruction,
      // Reuse the level's shared mic stream when one is active (no repeated
      // getUserMedia / permission prompts between cards).
      sharedStream: peekSharedMicStream(),
      onStatusChange: (s) => {
        if (attemptRef.current !== attempt) return;
        setStatus(s);
        if (s.state === "ready") {
          restartSilenceTimer();
          restartSafetyTimer();
          readiness.resolve(true);
        } else if (s.state === "disconnected" && !settledRef.current) {
          // Graceful server close with no failover left — the attempt died.
          readiness.resolve(false);
        }
      },
      onTranscript: (t) => {
        if (attemptRef.current !== attempt || settledRef.current) return;
        if (t.sender !== "user" || !t.text?.trim()) return;
        const clean = sanitizeEnglishTranscript(t.text);
        if (!clean) return;
        // inputTranscription arrives in fragments — accumulate all of them.
        fragmentsRef.current.push(clean);
        setTranscript(fragmentsRef.current.join(" ").trim());
        restartSilenceTimer();
      },
      onTurnComplete: () => {
        if (attemptRef.current !== attempt) return;
        settle("turn-complete");
      },
      onLog: () => {},
      onError: (err) => {
        if (attemptRef.current !== attempt) return;
        if (!settledRef.current) {
          onErrorRef.current?.(err);
          readiness.resolve(false);
        }
      },
    });
    engineRef.current = engine;

    try {
      await engine.start();
    } catch (err) {
      // Mic permission denied / hardware failure.
      if (attemptRef.current === attempt && !settledRef.current) {
        onErrorRef.current?.(err instanceof Error ? err : new Error(String(err)));
        readiness.resolve(false);
      }
    }

    const ok = await readiness.promise;
    // If the attempt failed (or was cancelled while awaiting), stop here.
    if (attemptRef.current !== attempt) return false;
    if (!ok && !settledRef.current) {
      abort();
      setStatus({ state: "disconnected" });
      return false;
    }
    return ok;
  }, [abort, restartSafetyTimer, restartSilenceTimer, settle, systemInstruction, taskType]);

  const finish = useCallback(async (): Promise<AssessmentResult | null> => {
    return settle("manual");
  }, [settle]);

  const cancel = useCallback(() => {
    abort();
    setStatus((s) => (s.state === "idle" ? s : { state: "stopped" }));
  }, [abort]);

  // Hard teardown on unmount.
  useEffect(() => {
    return () => {
      clearTimers();
      settledRef.current = true;
      engineRef.current?.stop();
      engineRef.current = null;
    };
  }, [clearTimers]);

  return {
    status,
    isActive: status.state === "connecting" || status.state === "ready",
    transcript,
    begin,
    finish,
    cancel,
  };
}

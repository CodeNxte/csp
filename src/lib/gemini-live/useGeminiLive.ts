"use client";

/**
 * CareerSphereAI — React hook around GeminiLiveVoiceEngine.
 *
 * Every voice feature (Live Speaking, Interview, Coaching calls, drills,
 * previews) runs through this hook so lifecycle/cleanup rules are identical:
 *  - the engine is stopped on unmount and on page unload,
 *  - status/transcript/log/error callbacks stay in React state,
 *  - the user's saved voice + routing preference from VoiceSettingsContext
 *    are applied automatically.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { GeminiLiveVoiceEngine, type GeminiLiveStatus, type GeminiLiveTranscript } from "./GeminiLiveVoiceEngine";
import { useVoiceSettings } from "./VoiceSettingsContext";
import { useLatest } from "./useLatest";
import { sanitizeEnglishTranscript } from "@/lib/voice/transcript-validation";
import type { GeminiLiveTaskType, GeminiVoiceName } from "./models";

/**
 * Rolling transcript cap. A long call can produce thousands of fragments;
 * keeping them all in React state grows memory and re-render cost without
 * bound. Persisted turns (if any) are owned by the caller's onTurnComplete.
 */
const MAX_TRANSCRIPT_ENTRIES = 500;

export interface UseGeminiLiveOptions {
  /** Routing chain selector (screen/need based). */
  taskType: GeminiLiveTaskType;
  /** Persona/system instruction for the session. */
  systemInstruction?: string;
  /** Override the user's saved voice (e.g. one-shot TTS preview). */
  voiceName?: GeminiVoiceName | string;
  /** React to a finalized user utterance (scoring hooks, mock controls...). */
  onUserTranscript?: (transcript: GeminiLiveTranscript) => void;
  /** React to AI output text. */
  onAiTranscript?: (transcript: GeminiLiveTranscript) => void;
  /** Fired when the model finishes a turn (user utterance complete → scoring). */
  onTurnComplete?: () => void;
  /** Fatal error after all fallbacks failed. */
  onError?: (error: Error) => void;
}

export interface UseGeminiLiveResult {
  status: GeminiLiveStatus;
  isActive: boolean;
  isReady: boolean;
  isMuted: boolean;
  transcripts: GeminiLiveTranscript[];
  logs: string[];
  error: Error | null;
  start: () => Promise<void>;
  stop: () => void;
  toggleMute: () => void;
  /** Force the upstream mic state (half-duplex UX: mute while the AI speaks). */
  setMuted: (muted: boolean) => void;
  sendTextTurn: (text: string) => void;
  clearTranscripts: () => void;
  /** Stable accessor for the live engine instance (advanced integrations). */
  getEngine: () => GeminiLiveVoiceEngine | null;
}

export function useGeminiLive(options: UseGeminiLiveOptions): UseGeminiLiveResult {
  const {
    taskType,
    systemInstruction = "You are a helpful, natural-sounding voice assistant.",
    voiceName,
    onUserTranscript,
    onAiTranscript,
    onTurnComplete,
    onError,
  } = options;

  const { settings, resolveChain } = useVoiceSettings();

  const [status, setStatus] = useState<GeminiLiveStatus>({ state: "idle" });
  const [transcripts, setTranscripts] = useState<GeminiLiveTranscript[]>([]);
  const [logs, setLogs] = useState<string[]>([]);
  const [error, setError] = useState<Error | null>(null);
  const [isMuted, setIsMuted] = useState(false);

  const engineRef = useRef<GeminiLiveVoiceEngine | null>(null);
  const startRequestedRef = useRef(false);

  // Keep latest listeners without re-creating the engine.
  const userCbRef = useLatest(onUserTranscript);
  const aiCbRef = useLatest(onAiTranscript);
  const turnCbRef = useLatest(onTurnComplete);
  const errCbRef = useLatest(onError);
  const siRef = useLatest(systemInstruction);

  // Resolve the effective [Primary, F1, F2] chain with the user's preference.
  const chain = resolveChain(taskType);
  const chainRef = useLatest(chain);

  const effectiveVoice = (voiceName ?? settings.voiceName) as string;

  const stop = useCallback(() => {
    startRequestedRef.current = false;
    engineRef.current?.stop();
  }, []);

  const start = useCallback(async () => {
    setError(null);
    startRequestedRef.current = true;
    engineRef.current?.stop();

    const engine = new GeminiLiveVoiceEngine({
      taskType,
      preferredModel: chainRef.current[0],
      voiceName: effectiveVoice,
      systemInstruction: siRef.current,
      onStatusChange: (s) => setStatus(s),
      onTranscript: (t) => {
        // Central script guardrail: no consumer (captions, drills, interviews)
        // can receive a non-Latin transcript, even if the model leaks one.
        const text = sanitizeEnglishTranscript(t.text ?? "");
        if (!text) return;
        const clean: GeminiLiveTranscript = { ...t, text };
        setTranscripts((prev) => {
          const next = [...prev, clean];
          return next.length > MAX_TRANSCRIPT_ENTRIES
            ? next.slice(-MAX_TRANSCRIPT_ENTRIES)
            : next;
        });
        if (clean.sender === "user") userCbRef.current?.(clean);
        else aiCbRef.current?.(clean);
      },
      onTurnComplete: () => turnCbRef.current?.(),
      onLog: (msg) => setLogs((prev) => [...prev.slice(-200), msg]),
      onError: (err) => {
        setError(err);
        errCbRef.current?.(err);
      },
    });
    engineRef.current = engine;
    try {
      await engine.start();
    } catch (err) {
      // Mic permission denied / hardware failure — surface without crashing.
      const e = err instanceof Error ? err : new Error(String(err));
      setError(e);
      setStatus({ state: "disconnected" });
      startRequestedRef.current = false;
    }
  }, [taskType, effectiveVoice]);

  const toggleMute = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const next = !engine.isMuted();
    engine.setMuted(next);
    setIsMuted(next);
  }, []);

  const setMuted = useCallback((muted: boolean) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setMuted(muted);
    setIsMuted(muted);
  }, []);

  const sendTextTurn = useCallback((text: string) => {
    engineRef.current?.sendTextTurn(text);
  }, []);

  const clearTranscripts = useCallback(() => setTranscripts([]), []);

  const getEngine = useCallback(() => engineRef.current, []);

  // Hard teardown on unmount.
  useEffect(() => {
    const engineRefLocal = engineRef;
    const unload = () => engineRefLocal.current?.stop();
    window.addEventListener("beforeunload", unload);
    return () => {
      window.removeEventListener("beforeunload", unload);
      engineRefLocal.current?.stop();
      engineRefLocal.current = null;
    };
  }, []);

  return {
    status,
    isActive: status.state === "connecting" || status.state === "ready",
    isReady: status.state === "ready",
    isMuted,
    transcripts,
    logs,
    error,
    start,
    stop,
    toggleMute,
    setMuted,
    sendTextTurn,
    clearTranscripts,
    getEngine,
  };
}

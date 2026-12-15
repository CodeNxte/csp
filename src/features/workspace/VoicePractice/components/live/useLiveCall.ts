"use client";
/**
 * useLiveCall - Live Speaking half-duplex (walkie-talkie) voice call engine.
 *
 * Rewritten on the unified Gemini Live WebSocket engine:
 *  - The engine captures the mic continuously (16 kHz upstream) and plays the
 *    model's 24 kHz PCM natively — there is no separate recorder, VAD,
 *    transcriber, recognizer or TTS stack to manage.
 *  - STRICT HALF DUPLEX: while Sphere replies, the upstream mic is muted (no
 *    audio chunks are sent to the WebSocket); it unmutes only on the API's
 *    `serverContent.turnComplete` signal — the model has completely finished
 *    its response. User speech/background noise can therefore never barge in
 *    over the reply (the server-side `interrupted` signal stays supported for
 *    safety, but noise no longer reaches the model at all).
 *  - User speech streams in from Gemini's inputTranscription; a user turn is
 *    finalized on serverContent.turnComplete. English-only policy: non-English
 *    transcription fragments are dropped (see isUsableEnglishTranscript).
 *  - Failover across [Primary, Fallback 1, Fallback 2] happens automatically;
 *    the UI reflects the live model through `status`.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { useGeminiLive } from "@/lib/gemini-live/useGeminiLive";
import { useVoiceSettings } from "@/lib/gemini-live/VoiceSettingsContext";
import { useLatest } from "@/lib/gemini-live/useLatest";
import { isUsableEnglishTranscript, sanitizeEnglishTranscript } from "@/lib/voice/transcript-validation";
import type { GeminiLiveStatus } from "@/lib/gemini-live/GeminiLiveVoiceEngine";
import type { GeminiLiveTaskType } from "@/lib/gemini-live/models";

/** Coarse connectivity, used for the call header indicator. */
export type NetworkStatus = "online" | "offline";

/** Context supplied alongside a finalized user turn. */
export interface FinalTurnMeta {
  /** Always 0 — the server handles turn pacing in full duplex. */
  pauseBeforeSec: number;
  /** True when the turn was flushed by stop() rather than by turn completion. */
  trailing?: boolean;
}

export interface LiveCallOptions {
  /** Routing chain selector (default: VOICE_PRACTICE). */
  taskType?: GeminiLiveTaskType;
  /** Persona/system instruction for the session. */
  systemInstruction?: string;
  /** Fired once a user turn is complete. */
  onFinalTurn?: (text: string, meta: FinalTurnMeta) => void;
  /** Streaming AI speech text (outputTranscription deltas — live captions). */
  onAiDelta?: (delta: string) => void;
  /** The model finished a turn; the full AI reply text is provided. */
  onAiTurn?: (text: string) => void;
  /** Session connected & ready (once per start). */
  onReady?: () => void;
  /** Fatal error after all fallbacks failed (or mic setup failed). */
  onError?: (error: Error) => void;
}

/**
 * Merge one streaming transcript delta into an accumulator. Deltas can split
 * mid-word, so a space is inserted only when neither side already carries one.
 */
export function joinTranscriptDelta(acc: string, delta: string): string {
  const piece = String(delta ?? "");
  if (!piece) return acc;
  if (!acc) return piece;
  if (acc.endsWith(" ") || piece.startsWith(" ")) return acc + piece;
  return `${acc} ${piece}`;
}

export function useLiveCall({
  taskType = "VOICE_PRACTICE",
  systemInstruction,
  onFinalTurn,
  onAiDelta,
  onAiTurn,
  onReady,
  onError,
}: LiveCallOptions = {}) {
  const [micOn, setMicOnState] = useState(true);
  const [speakerOn, setSpeakerOnState] = useState(true);
  const [aiSpeaking, setAiSpeaking] = useState(false);
  const [interim, setInterim] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [live, setLive] = useState(false);
  const [network, setNetwork] = useState<NetworkStatus>(
    typeof navigator !== "undefined" && navigator.onLine ? "online" : "offline",
  );

  // Latest-ref mirrors for engine event handlers.
  const onFinalTurnRef = useLatest(onFinalTurn);
  const onAiDeltaRef = useLatest(onAiDelta);
  const onAiTurnRef = useLatest(onAiTurn);
  const onReadyRef = useLatest(onReady);
  const onErrorRef = useLatest(onError);

  /** User utterance accumulated since the last turn completion. */
  const userAccRef = useRef("");
  /** AI reply text accumulated since the last turn completion. */
  const aiAccRef = useRef("");
  /** True from the first AI reply delta until turnComplete (half-duplex gate). */
  const aiSpeakingRef = useRef(false);
  /** Manual mic toggle (user-controlled); never overridden by half-duplex. */
  const micOnRef = useRef(true);
  /** Guards onReady firing once per start. */
  const readyFiredRef = useRef(false);

  const gemini = useGeminiLive({
    taskType,
    systemInstruction: systemInstruction ?? "You are a helpful, natural-sounding voice assistant.",
    onUserTranscript: (t) => {
      // Half-duplex: the upstream mic is muted while Sphere replies; any
      // straggler transcription from the pre-mute window is not the
      // candidate's current turn.
      if (aiSpeakingRef.current) return;
      const chunk = sanitizeEnglishTranscript(t.text ?? "");
      if (!chunk) return;
      // lang='en-US' policy: drop fragments recognized in another language
      // (Gemini Live transcription has no language selector — see models.ts).
      if (!isUsableEnglishTranscript(chunk)) return;
      userAccRef.current = joinTranscriptDelta(userAccRef.current, chunk);
      setInterim(userAccRef.current);
    },
    onAiTranscript: (t) => {
      // Outgoing guardrail: live captions never render non-Latin script.
      const delta = sanitizeEnglishTranscript(t.text ?? "");
      if (!delta) return;
      const startingAiTurn = !aiAccRef.current.trim();
      aiAccRef.current = joinTranscriptDelta(aiAccRef.current, delta);
      onAiDeltaRef.current?.(delta);
      if (startingAiTurn && !aiSpeakingRef.current) {
        // Half-duplex: the model began replying — close the user's channel
        // until it has completely finished.
        setAiSpeaking(true);
        applyUpstreamMute(true);
      }
    },
    onTurnComplete: () => {
      const aiText = aiAccRef.current.trim();
      aiAccRef.current = "";
      if (aiText) onAiTurnRef.current?.(aiText);
      const userText = userAccRef.current.trim();
      userAccRef.current = "";
      setInterim("");
      // Half-duplex: the model has completely finished its response — only
      // now does the user's mic reopen (walkie-talkie handover).
      setAiSpeaking(false);
      applyUpstreamMute(false);
      if (userText) onFinalTurnRef.current?.(userText, { pauseBeforeSec: 0 });
    },
    onError: (err) => {
      onErrorRef.current?.(err);
      // A dead session must never leave the upstream muted.
      applyUpstreamMute(false);
    },
  });

  const {
    status,
    isActive,
    getEngine,
    start: startGemini,
    stop: stopGemini,
    sendTextTurn: sendGeminiTextTurn,
  } = gemini;

  /** Resolve the upstream mute state: closed while the AI speaks, or when the
   * user manually mics off. Called at every half-duplex transition. (Defined
   * after the hook; the event closures above only run after mount.) */
  const applyUpstreamMute = useCallback(
    (aiSpeaking: boolean) => {
      aiSpeakingRef.current = aiSpeaking;
      getEngine()?.setMuted(!micOnRef.current || aiSpeaking);
    },
    [getEngine],
  );

  // The chain's primary model is needed to detect an active fallback while
  // ready (the ready status carries model+voice but not the role label).
  const { resolveChain } = useVoiceSettings();
  const chain = resolveChain(taskType);
  const primaryModel = chain[0];

  // Fire onReady exactly once per start, once the session is truly connected.
  useEffect(() => {
    if (status.state === "ready") {
      if (!readyFiredRef.current) {
        readyFiredRef.current = true;
        onReadyRef.current?.();
      }
    } else if (status.state === "idle" || status.state === "stopped") {
      readyFiredRef.current = false;
    }
  }, [status, onReadyRef]);

  // True while the session runs on a fallback model instead of the primary.
  const fallbackActive =
    !!status.model && status.model !== primaryModel;
  const activeEngine = status.model ?? undefined;

  // "Sphere is speaking" follows the real playback queue (barge-in drains it).
  useEffect(() => {
    if (!isActive) {
      const reset = setTimeout(() => setAiSpeaking(false), 0);
      return () => clearTimeout(reset);
    }
    const t = setInterval(() => {
      const engine = getEngine();
      const next = !!engine && engine.queuedPlaybackSeconds() > 0;
      // Return the previous value when unchanged so React bails out of the
      // re-render instead of re-rendering every 200ms for an idle session.
      setAiSpeaking((prev) => (prev === next ? prev : next));
    }, 200);
    return () => clearInterval(t);
  }, [isActive, getEngine]);

  // Call clock.
  useEffect(() => {
    if (!live || network === "offline") return undefined;
    const t = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [live, network]);

  useEffect(() => {
    const on = () => setNetwork("online");
    const off = () => setNetwork("offline");
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  const start = useCallback(() => {
    userAccRef.current = "";
    aiAccRef.current = "";
    readyFiredRef.current = false;
    aiSpeakingRef.current = false;
    micOnRef.current = true;
    setInterim("");
    setElapsed(0);
    setMicOnState(true);
    setAiSpeaking(false);
    setLive(true);
    void startGemini();
  }, [startGemini]);

  const stop = useCallback(() => {
    setLive(false);
    stopGemini();
    aiSpeakingRef.current = false;
    setAiSpeaking(false);
    setInterim("");
    // Flush the trailing (unfinalized) user utterance exactly once.
    const userText = userAccRef.current.trim();
    userAccRef.current = "";
    if (userText && onFinalTurnRef.current) {
      onFinalTurnRef.current(userText, { pauseBeforeSec: 0, trailing: true });
    }
  }, [stopGemini, onFinalTurnRef]);

  const setMicOn = useCallback(
    (v: boolean) => {
      micOnRef.current = v;
      setMicOnState(v);
      const engine = getEngine();
      engine?.setMuted(!v || aiSpeakingRef.current);
    },
    [getEngine],
  );

  const setSpeakerOn = useCallback((v: boolean) => {
    setSpeakerOnState(v);
  }, []);

  /** Manual barge-in helper — the server also interrupts automatically. */
  const interrupt = useCallback(() => {
    getEngine()?.stopScheduledAudio();
  }, [getEngine]);

  /** Inject a typed text turn; the model replies with speech natively. */
  const sendTextTurn = useCallback(
    (text: string) => {
      sendGeminiTextTurn(text);
    },
    [sendGeminiTextTurn],
  );

  return {
    live,
    micOn,
    speakerOn,
    listening: live && micOn && gemini.isReady && !aiSpeaking,
    aiSpeaking,
    interim,
    elapsed,
    network,
    status: status as GeminiLiveStatus,
    fallbackActive,
    activeEngine,
    start,
    stop,
    interrupt,
    setMicOn,
    setSpeakerOn,
    sendTextTurn,
  };
}

export default useLiveCall;

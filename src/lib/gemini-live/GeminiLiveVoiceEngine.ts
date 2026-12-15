"use client";

/**
 * CareerSphereAI — Unified Gemini Live (BidiGenerateContent) Voice Engine.
 *
 * Locked protocol (v1beta):
 *   - setup            → sent immediately on WS open (model + voice + system instruction)
 *   - realtimeInput    → ONLY { audio: { mimeType: "audio/pcm;rate=16000", data: <b64> } }
 *   - setupComplete    → session is gated until this arrives (6s timeout → fallback)
 *   - serverContent    → input/output transcriptions, modelTurn audio parts, interrupted
 *
 * The browser connects to the same-origin relay (server/live-relay.mjs) which
 * dials wss://generativelanguage.googleapis.com/ws/...v1beta... with the
 * server-only GEMINI_API_KEY. Frames pass through byte-for-byte both ways, so
 * the wire protocol below is exactly the Google v1beta BidiGenerateContent
 * protocol.
 *
 * Failover: model chain = [Primary, Fallback 1, Fallback 2]. Any open error,
 * timeout before setupComplete, or error close (1006/1007/1008/1011) walks the
 * chain automatically without user interaction.
 */

import {
  DEFAULT_GEMINI_VOICE,
  PLAYBACK_SAMPLE_RATE,
  REALTIME_AUDIO_MIME,
  type GeminiLiveModelId,
  type GeminiLiveTaskType,
  type GeminiVoiceName,
  resolveModelChain,
} from "./models";
import { withEnglishOnlyVoice, sanitizeEnglishText } from "@/lib/english-only";
import { sanitizePII } from "@/lib/privacySanitizer";

export interface GeminiLiveStatus {
  state: "idle" | "connecting" | "ready" | "disconnected" | "stopped";
  model?: string;
  role?: string;
  voice?: string;
}

export interface GeminiLiveTranscript {
  sender: "user" | "ai";
  text: string;
  timestamp: number;
}

interface LiveTicketResponse {
  success?: boolean;
  data?: { ticket?: string; relayUrl?: string };
  message?: string;
}

export type GeminiLiveLogger = (message: string) => void;
export type GeminiLiveStatusListener = (status: GeminiLiveStatus) => void;
export type GeminiLiveTranscriptListener = (transcript: GeminiLiveTranscript) => void;
export type GeminiLiveErrorListener = (error: Error) => void;

export interface GeminiLiveVoiceEngineOptions {
  apiKey?: string;
  taskType?: GeminiLiveTaskType;
  preferredModel?: string | null;
  voiceName?: GeminiVoiceName | string;
  systemInstruction?: string;
  /** Override the relay path (default: /api/voice/live-ws on the current origin). */
  relayEndpoint?: string;
  /**
   * Reuse a caller-owned MediaStream (shared-mic holder) instead of capturing
   * a fresh one. The engine will NOT stop the caller's tracks on stop() —
   * the owner releases the stream when the level ends.
   */
  sharedStream?: MediaStream | null;
  onStatusChange?: GeminiLiveStatusListener;
  onTranscript?: GeminiLiveTranscriptListener;
  onTurnComplete?: () => void;
  onLog?: GeminiLiveLogger;
  onError?: GeminiLiveErrorListener;
}

/** WebSocket close codes that trigger automatic failover. */
const FAILOVER_CLOSE_CODES = new Set([1006, 1007, 1008, 1011]);
const SETUP_TIMEOUT_MS = 6000;
const MAX_CONSECUTIVE_MALFORMED_FRAMES = 3;
/** Bound on the ticket request so voice setup can never hang indefinitely. */
const TICKET_TIMEOUT_MS = 8000;
/** Mid-session reconnects are bounded; the chain reset alone is not enough. */
const MAX_RECONNECT_ATTEMPTS = 5;
const RECONNECT_BASE_DELAY_MS = 500;
const RECONNECT_MAX_DELAY_MS = 8000;
/** A session that stayed up this long resets the rapid-drop counter. */
const RECONNECT_STABLE_MS = 30_000;
/** Browser mic error names that never recover on retry. */
const PERMANENT_MIC_ERRORS = new Set([
  "NotAllowedError",
  "SecurityError",
  "NotFoundError",
  "DevicesNotFoundError",
  "NotSupportedError",
  "TypeError",
]);
/** Device-lock errors that are expected to clear after a short backoff. */
const TRANSIENT_MIC_ERRORS = new Set([
  "NotReadableError",
  "TrackStartError",
  "AbortError",
  "OverconstrainedError",
  "InvalidStateError",
]);
/** Mic frames buffered while the setup handshake is in flight. 1024-sample
 * frames at a 48 kHz input rate are ≈21 ms each, so 96 frames ≈ 2 seconds —
 * enough to cover the handshake without buffering stale speech forever. */
const MAX_PRECONNECT_FRAMES = 96;

export class GeminiLiveVoiceEngine {
  readonly taskType: GeminiLiveTaskType;
  voiceName: string;
  systemInstruction: string;
  onStatusChange: GeminiLiveStatusListener;
  onTranscript: GeminiLiveTranscriptListener;
  onTurnComplete: () => void;
  onLog: GeminiLiveLogger;
  onError: GeminiLiveErrorListener;

  // [Primary, Fallback 1, Fallback 2]
  modelChain: GeminiLiveModelId[];
  currentModelIndex = 0;
  activeModel: string | null = null;

  protected ws: WebSocket | null = null;
  protected stream: MediaStream | null = null;
  protected ctx: AudioContext | null = null;
  protected source: MediaStreamAudioSourceNode | null = null;
  protected processor: ScriptProcessorNode | null = null;
  protected muteGain: GainNode | null = null;
  protected audioContextOut: AudioContext | null = null;
  protected nextPlayTime = 0;
  protected connected = false;
  protected manualStop = false;
  protected muted = false;
  /** Mic frames captured while the setup handshake was still in flight. */
  protected preConnectFrames: Float32Array[] = [];
  protected preConnectFramesDropped = 0;
  protected firstChunkLogged = false;
  protected activeAudioNodes: AudioBufferSourceNode[] = [];
  protected setupTimeout: ReturnType<typeof setTimeout> | null = null;
  protected reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  protected reconnectAttempts = 0;
  protected connectedAt = 0;
  protected malformedFrameCount = 0;
  protected relayEndpoint: string;
  protected apiKey?: string;
  protected sharedStream: MediaStream | null = null;

  constructor({
    apiKey,
    taskType = "VOICE_PRACTICE",
    preferredModel = null,
    voiceName = DEFAULT_GEMINI_VOICE,
    systemInstruction = "You are a helpful, natural-sounding voice assistant.",
    relayEndpoint,
    sharedStream = null,
    onStatusChange = () => {},
    onTranscript = () => {},
    onTurnComplete = () => {},
    onLog = () => {},
    onError = () => {},
  }: GeminiLiveVoiceEngineOptions) {
    this.apiKey = apiKey;
    this.taskType = taskType;
    this.voiceName = voiceName;
    this.systemInstruction = systemInstruction;
    this.onStatusChange = onStatusChange;
    this.onTranscript = onTranscript;
    this.onTurnComplete = onTurnComplete;
    this.onLog = onLog;
    this.onError = onError;
    this.relayEndpoint = relayEndpoint || "";
    this.sharedStream = sharedStream;

    // Build [Primary, Fallback 1, Fallback 2] queue
    this.modelChain = resolveModelChain(taskType, preferredModel);

    this.currentModelIndex = 0;
    this.nextPlayTime = 0;
    this.connected = false;
    this.manualStop = false;
    this.activeAudioNodes = [];
  }

  // ── Relay URL (ticket is short-lived and scoped to one connection) ────────
  protected async buildRelayUrl(): Promise<string> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TICKET_TIMEOUT_MS);
    try {
      const response = await fetch("/api/voice/live-ticket", {
        method: "POST",
        cache: "no-store",
        credentials: "same-origin",
        signal: controller.signal,
      });

      let payload: LiveTicketResponse;
      try {
        payload = (await response.json()) as LiveTicketResponse;
      } catch {
        throw new Error("Voice session authorization returned an invalid response.");
      }

      if (!response.ok || !payload?.success || !payload.data?.ticket || !payload.data.relayUrl) {
        throw new Error(payload?.message || "Could not authorize a live voice connection.");
      }
      const url = new URL(this.relayEndpoint || payload.data.relayUrl);
      url.searchParams.set("ticket", payload.data.ticket);
      return url.toString();
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        throw new Error("Voice session authorization timed out. Please try again.");
      }
      throw err;
    } finally {
      clearTimeout(timeout);
    }
  }

  // ── Base64 helpers ─────────────────────────────────────────────────────────
  b64(bytes: Uint8Array): string {
    let s = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      s += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return btoa(s);
  }

  fromB64(s: string): Uint8Array {
    const bin = atob(s);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  // ── PCM math (locked — do not alter) ───────────────────────────────────────
  downsampleTo16k(float32: Float32Array, inputRate: number): Float32Array {
    if (inputRate === 16000) return float32;
    const ratio = inputRate / 16000;
    const length = Math.floor(float32.length / ratio);
    const result = new Float32Array(length);
    for (let i = 0; i < length; i++) {
      const start = Math.floor(i * ratio);
      const end = Math.min(Math.floor((i + 1) * ratio), float32.length);
      let sum = 0;
      for (let j = start; j < end; j++) sum += float32[j];
      result[i] = sum / Math.max(1, end - start);
    }
    return result;
  }

  floatTo16BitPCM(float32: Float32Array): Uint8Array {
    const out = new Int16Array(float32.length);
    for (let i = 0; i < float32.length; i++) {
      const s = Math.max(-1, Math.min(1, float32[i]));
      out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return new Uint8Array(out.buffer);
  }

  // ── Playback scheduling (locked 24 kHz pipeline) ───────────────────────────
  stopScheduledAudio(): void {
    for (const node of this.activeAudioNodes) {
      try {
        node.stop();
        node.disconnect();
      } catch {
        /* already stopped */
      }
    }
    this.activeAudioNodes = [];
    if (this.audioContextOut) {
      this.nextPlayTime = this.audioContextOut.currentTime;
    }
  }

  playPcm(base64: string): void {
    if (!this.audioContextOut) return;
    const bytes = this.fromB64(base64);
    const pcm = new Int16Array(bytes.buffer, bytes.byteOffset, Math.floor(bytes.byteLength / 2));
    const buffer = this.audioContextOut.createBuffer(1, pcm.length, PLAYBACK_SAMPLE_RATE);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < pcm.length; i++) channel[i] = pcm[i] / 32768;

    const node = this.audioContextOut.createBufferSource();
    node.buffer = buffer;
    node.connect(this.audioContextOut.destination);
    node.onended = () => {
      this.activeAudioNodes = this.activeAudioNodes.filter((n) => n !== node);
    };
    this.activeAudioNodes.push(node);

    const now = this.audioContextOut.currentTime;
    this.nextPlayTime = Math.max(this.nextPlayTime, now + 0.04);
    node.start(this.nextPlayTime);
    this.nextPlayTime += buffer.duration;
  }

  /** Seconds of AI audio still queued for playback (barge-in UI support). */
  queuedPlaybackSeconds(): number {
    if (!this.audioContextOut) return 0;
    return Math.max(0, this.nextPlayTime - this.audioContextOut.currentTime);
  }

  // ── Realtime input (locked: realtimeInput.audio ONLY) ──────────────────────

  /**
   * True while the mic capture chain is actively feeding this session: the
   * input AudioContext is running and the ScriptProcessor is wired. Used by
   * callers to verify audio is actually being captured (not a leftover
   * muted/frozen state from a previous attempt).
   */
  isCapturingAudio(): boolean {
    return (
      !!this.ctx &&
      this.ctx.state === "running" &&
      !!this.processor &&
      typeof this.processor.onaudioprocess === "function" &&
      !!this.stream &&
      this.stream.getAudioTracks().some((t) => t.readyState === "live" && !t.muted)
    );
  }

  sendAudio(float32: Float32Array): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    if (!this.connected) {
      // The UI flips to its listening phase the moment a session starts, but
      // the setup handshake takes ~1-3s. Dropping frames here silently ate the
      // first words of every Speed Drill / Vocabulary attempt ("voice not
      // heard"). Buffer the speech (bounded) and flush on setupComplete — the
      // relay buffers upstream frames symmetrically.
      if (this.ctx) {
        if (this.preConnectFrames.length < MAX_PRECONNECT_FRAMES) {
          this.preConnectFrames.push(float32);
        } else {
          this.preConnectFramesDropped += 1;
        }
      }
      return;
    }
    if (this.muted || !this.ctx) return;
    if (!this.firstChunkLogged) {
      this.firstChunkLogged = true;
      this.onLog("[OK] Your microphone is streaming to Sphere…");
    }
    const pcm = this.floatTo16BitPCM(this.downsampleTo16k(float32, this.ctx.sampleRate));
    this.ws.send(
      JSON.stringify({
        realtimeInput: {
          audio: {
            mimeType: REALTIME_AUDIO_MIME,
            data: this.b64(pcm),
          },
        },
      }),
    );
  }

  /**
   * Inject a text turn (used by AI Voice preview & one-shot TTS). The model
   * responds with AUDIO per generationConfig.responseModalities.
   */
  sendTextTurn(text: string): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN || !this.connected) return;
    // Text turns are AI-bound too: same English-only + PII contract as prompts.
    const safeText = sanitizePII(sanitizeEnglishText(text), { redactIds: true });
    if (!safeText) return;
    this.ws.send(
      JSON.stringify({
        clientContent: {
          turns: [{ role: "user", parts: [{ text: safeText }] }],
          turnComplete: true,
        },
      }),
    );
  }

  /** Stop sending mic audio while keeping the session alive. */
  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  // ── Audio hardware ─────────────────────────────────────────────────────────

  /**
   * Acquire a live mic stream with retry for transient device-lock errors.
   *
   * When the previous consumer (another drill attempt, the interview meter,
   * a just-settled assessment session) releases its tracks, browsers surface
   * NotReadableError / AbortError / TrackStartError / OverconstrainedError for
   * a short window even though the hardware is fine. A short backoff and a
   * re-request succeed in that window. Permission and device-absence errors
   * never recover on retry, so those fail fast with the original error.
   * Frozen/locked streams (every track already `ended`) are dropped and
   * re-requested instead of being reused.
   */
  protected async acquireMicStream(): Promise<MediaStream> {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      throw new Error("Microphone capture is not available in this browser.");
    }
    const constraints: MediaStreamConstraints = {
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    };
    let lastErr: unknown = null;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      if (attempt > 0) {
        await new Promise((resolve) => setTimeout(resolve, 300 * attempt));
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        const audioTracks = stream.getAudioTracks();
        if (audioTracks.length > 0 && audioTracks.every((t) => t.readyState === "ended")) {
          // Frozen/locked stream: useless to the session — release and retry.
          stream.getTracks().forEach((t) => t.stop());
          lastErr = new Error("Microphone track ended immediately (frozen or locked device).");
          continue;
        }
        return stream;
      } catch (err) {
        lastErr = err;
        const name = (err as { name?: string } | null)?.name ?? "";
        if (PERMANENT_MIC_ERRORS.has(name)) {
          throw err instanceof Error
            ? err
            : new Error(`Microphone permission denied or device not found: ${String(err)}`);
        }
        if (!TRANSIENT_MIC_ERRORS.has(name)) {
          // Unrecognized browser error: retry within the same bounded loop
          // rather than failing on a name we simply did not enumerate.
          this.onLog(`[WARN] Unexpected microphone error "${name || "unknown"}" — retrying…`);
        }
        // Transient device-lock: fall through to the backoff retry.
      }
    }
    throw lastErr instanceof Error ? lastErr : new Error("Could not access the microphone.");
  }

  async initAudioHardware(): Promise<void> {
    if (typeof window === "undefined") throw new Error("Audio hardware requires a browser context.");
    if (this.sharedStream) {
      // Caller-owned stream (shared-mic holder): adopt it as-is; the owner
      // handles acquisition/release, so no getUserMedia and no track stops.
      this.stream = this.sharedStream;
    }
    if (this.stream && this.stream !== this.sharedStream) {
      // Reuse the stream only while at least one audio track is still live;
      // an ended/frozen track set is released so a fresh capture is acquired.
      const liveTracks = this.stream.getAudioTracks().filter((t) => t.readyState === "live");
      if (liveTracks.length === 0) {
        this.stream.getTracks().forEach((t) => t.stop());
        this.stream = null;
      }
    }
    if (!this.stream) {
      this.stream = await this.acquireMicStream();
    }    if (!this.ctx) {
      const w = window as unknown as { AudioContext: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
      this.ctx = new (w.AudioContext || w.webkitAudioContext)();
      this.source = this.ctx.createMediaStreamSource(this.stream);
      this.processor = this.ctx.createScriptProcessor(1024, 1, 1);
      this.muteGain = this.ctx.createGain();
      this.muteGain.gain.value = 0;
      this.source.connect(this.processor);
      this.processor.connect(this.muteGain);
      this.muteGain.connect(this.ctx.destination);
      this.processor.onaudioprocess = (e) => this.sendAudio(e.inputBuffer.getChannelData(0));
    }
    // The ScriptProcessor only fires while the context is RUNNING. A context
    // left suspended by autoplay policy or a prior teardown silently stops all
    // mic capture ("user's voice not heard") — resume it and keep retrying on
    // state transitions until it runs.
    if (this.ctx.state !== "running") {
      try {
        await this.ctx.resume();
      } catch {
        /* resume may fail outside a user gesture; onstatechange retries */
      }
      this.ctx.onstatechange = () => {
        if (this.ctx && this.ctx.state === "running") {
          this.ctx.onstatechange = null;
        } else if (this.ctx && this.ctx.state === "suspended" && !this.manualStop) {
          try {
            void this.ctx.resume();
          } catch {
            /* retried on the next state change */
          }
        }
      };
    }
    // Leftover muted/frozen tracks from an earlier consumer: verify the
    // capture path is live and surface it in the session log otherwise.
    const liveTracks = this.stream.getAudioTracks().filter((t) => t.readyState === "live");
    liveTracks.forEach((track) => {
      track.onended = () => this.onLog("[WARN] Microphone track ended — rejoin the session.");
      track.onmute = () => this.onLog("[WARN] Microphone is muted at the system level — check your device.");
    });
    if (liveTracks.length === 0 || liveTracks.every((t) => t.muted)) {
      this.onLog("[WARN] Microphone tracks are muted or ended — your voice may not be heard.");
    }
    if (!this.audioContextOut) {
      const w = window as unknown as { AudioContext: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
      this.audioContextOut = new (w.AudioContext || w.webkitAudioContext)({
        sampleRate: PLAYBACK_SAMPLE_RATE,
      });
      await this.audioContextOut.resume();
    }
  }

  // ── Lifecycle ──────────────────────────────────────────────────────────────
  async start(): Promise<void> {
    this.manualStop = false;
    this.currentModelIndex = 0;
    this.reconnectAttempts = 0;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    await this.initAudioHardware();
    this.connectWithCurrentModel();
  }

  async connectWithCurrentModel(): Promise<void> {
    if (this.manualStop) return;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    const activeModel = this.modelChain[this.currentModelIndex];
    this.activeModel = activeModel;

    // Internal only: model ids/roles never reach the UI (branding policy — the
    // assistant is always "Sphere"; model routing/failover is silent).
    this.onStatusChange({ state: "connecting", model: activeModel });
    this.onLog("[INFO] Connecting to Sphere…");

    let ws: WebSocket;
    try {
      const relayUrl = await this.buildRelayUrl();
      if (this.manualStop) return;
      ws = new WebSocket(relayUrl);
    } catch (err) {
      this.onLog(`[ERROR] Live connection setup failed: ${String(err)}`);
      this.triggerFallback();
      return;
    }
    this.ws = ws;

    this.setupTimeout = setTimeout(() => {
      if (!this.connected && !this.manualStop) {
        this.onLog("[WARN] Sphere is taking a moment — switching to a backup connection…");
        this.triggerFallback();
      }
    }, SETUP_TIMEOUT_MS);

    ws.onopen = () => {
      if (this.manualStop || this.ws !== ws) return;
      const setup = {
        setup: {
          model: `models/${activeModel}`,
          generationConfig: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: this.voiceName },
              },
            },
          },
          // Native real-time transcription: both sides stream as the words are
          // spoken (no secondary API call, no post-turn processing).
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          // English-only is injected at the wire level so no caller — including
          // the default assistant — can ever open a session without the rule.
          systemInstruction: {
            parts: [{ text: withEnglishOnlyVoice(this.systemInstruction) }],
          },
        },
      };
      ws.send(JSON.stringify(setup));
    };

    ws.onmessage = (event) => this.handleMessage(event, activeModel);

    ws.onerror = () => {
      this.onLog("[WARN] Connection hiccup — trying again…");
    };

    ws.onclose = (e) => {
      const current = this.ws === ws;

      // Invalidate this socket's handlers even when it is stale, so it can
      // never invoke a callback after a newer connection replaced it. Timer
      // and reconnect logic below only apply to the current socket.
      ws.onopen = null;
      ws.onmessage = null;
      ws.onerror = null;
      ws.onclose = null;
      if (!current) return;

      if (this.setupTimeout) clearTimeout(this.setupTimeout);
      this.setupTimeout = null;
      this.ws = null;
      if (this.manualStop) return;

      if (!this.connected) {
        this.onLog("[WARN] Connection did not open — trying the next one…");
        this.triggerFallback();
      } else if (FAILOVER_CLOSE_CODES.has(e.code)) {
        this.onLog("[WARN] Connection dropped — reconnecting Sphere automatically…");
        this.connected = false;
        // Unexpected error close mid-session → restart the chain from Primary,
        // but bound the attempts and back off instead of reconnecting forever.
        // A session that had been stable for a while gets a fresh budget.
        if (Date.now() - this.connectedAt >= RECONNECT_STABLE_MS) {
          this.reconnectAttempts = 0;
        }
        this.currentModelIndex = 0;
        this.scheduleReconnect();
      } else {
        this.connected = false;
        this.onStatusChange({ state: "disconnected", model: activeModel });
      }
    };
  }

  /** Detach and close the active socket; no handler survives this call. */
  protected detachSocket(): void {
    const ws = this.ws;
    if (!ws) return;
    ws.onopen = null;
    ws.onmessage = null;
    ws.onerror = null;
    ws.onclose = null;
    this.ws = null;
    try {
      if (ws.readyState < WebSocket.CLOSING) ws.close();
    } catch {
      /* already closed */
    }
  }

  /** Bounded exponential-backoff reconnect after a mid-session drop. */
  protected scheduleReconnect(): void {
    if (this.manualStop) return;
    if (this.reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
      this.onLog("[ERROR] Sphere could not recover the connection. Please start a new session.");
      this.onError(new Error("Sphere lost the connection. Please try again."));
      this.stop();
      return;
    }

    const attempt = this.reconnectAttempts;
    this.reconnectAttempts += 1;
    const delay = Math.min(RECONNECT_MAX_DELAY_MS, RECONNECT_BASE_DELAY_MS * 2 ** attempt);
    this.onStatusChange({ state: "connecting", model: this.modelChain[0] });
    this.onLog(
      `[WARN] Reconnecting Sphere in ${(delay / 1000).toFixed(1)}s (attempt ${attempt + 1}/${MAX_RECONNECT_ATTEMPTS})…`,
    );

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (this.manualStop) return;
      this.currentModelIndex = 0;
      void this.connectWithCurrentModel();
    }, delay);
  }

  triggerFallback(): void {
    if (this.setupTimeout) clearTimeout(this.setupTimeout);
    this.setupTimeout = null;
    // Stale pre-connect speech captured on the failed attempt must not leak
    // into the retried connection.
    this.preConnectFrames = [];
    this.preConnectFramesDropped = 0;
    this.detachSocket();

    if (this.currentModelIndex + 1 < this.modelChain.length) {
      this.currentModelIndex += 1;
      this.connectWithCurrentModel();
    } else {
      const errMsg = "Sphere could not connect. Please check your internet connection and try again.";
      this.onLog("[ERROR] Sphere could not connect right now. Please try again shortly.");
      this.onError(new Error(errMsg));
      this.stop();
    }
  }

  async handleMessage(event: MessageEvent, activeModel: string): Promise<void> {
    let raw = "";
    try {
      if (typeof event.data === "string") raw = event.data;
      else if (event.data instanceof Blob) raw = await event.data.text();
      else if (event.data instanceof ArrayBuffer) raw = new TextDecoder().decode(event.data);
    } catch {
      this.handleMalformedFrame();
      return;
    }

    let msg: Record<string, unknown>;
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        this.handleMalformedFrame();
        return;
      }
      msg = parsed as Record<string, unknown>;
    } catch {
      this.handleMalformedFrame();
      return;
    }
    this.malformedFrameCount = 0;

    if (msg.setupComplete) {
      if (this.setupTimeout) clearTimeout(this.setupTimeout);
      this.setupTimeout = null;
      this.connected = true;
      this.connectedAt = Date.now();
      this.firstChunkLogged = false;
      // Flush the speech captured during the handshake so the candidate's
      // first words are transcribed, not dropped.
      const buffered = this.preConnectFrames.splice(0);
      const dropped = this.preConnectFramesDropped;
      this.preConnectFramesDropped = 0;
      for (const frame of buffered) {
        this.sendAudio(frame);
      }

      if (dropped > 0) {
        this.onLog(`[WARN] Mic buffer overflow — ${dropped} early frame(s) dropped.`);
      }
      // Internal only: never render model ids in the UI.
      this.onStatusChange({ state: "ready", model: activeModel, voice: this.voiceName });
      this.onLog(`[OK] Sphere connected (Voice: ${this.voiceName})`);
      return;
    }

    if (msg.serverContent) {
      const sc = msg.serverContent as {
        inputTranscription?: { text?: string };
        outputTranscription?: { text?: string };
        modelTurn?: { parts?: Array<{ text?: string; thought?: boolean; inlineData?: { mimeType?: string; data?: string } }> };
        interrupted?: boolean;
        turnComplete?: boolean;
      };
      if (sc.inputTranscription?.text) {
        const safeUserText = sanitizeEnglishText(sc.inputTranscription.text);
        if (safeUserText) {
          this.onTranscript({ sender: "user", text: safeUserText, timestamp: Date.now() });
        }
      }
      if (sc.outputTranscription?.text) {
        const safeAiText = sanitizeEnglishText(sc.outputTranscription.text);
        if (safeAiText) {
          this.onTranscript({ sender: "ai", text: safeAiText, timestamp: Date.now() });
        }
      }
      if (sc.modelTurn?.parts) {
        for (const part of sc.modelTurn.parts) {
          if (part.inlineData?.data && (part.inlineData.mimeType || "").includes("audio")) {
            this.playPcm(part.inlineData.data);
          }
          if (part.text && !part.thought) {
            const safeAiPart = sanitizeEnglishText(part.text);
            if (safeAiPart) {
              this.onTranscript({ sender: "ai", text: safeAiPart, timestamp: Date.now() });
            }
          }
        }
      }
      if (sc.interrupted) {
        this.stopScheduledAudio();
      }
      if (sc.turnComplete) {
        this.onTurnComplete();
      }
      return;
    }

    if (msg.error) {
      // Upstream diagnostics stay in the console; the UI only sees friendly copy.
      console.warn("[sphere-session] upstream error:", JSON.stringify(msg.error));
      if (!this.connected) this.triggerFallback();
      else this.onError(new Error("Sphere hit a connection problem. Reconnecting…"));
    }
  }

  protected handleMalformedFrame(): void {
    this.malformedFrameCount += 1;
    this.onLog(`[WARN] Received malformed voice relay data (${this.malformedFrameCount}/${MAX_CONSECUTIVE_MALFORMED_FRAMES}).`);
    if (this.malformedFrameCount < MAX_CONSECUTIVE_MALFORMED_FRAMES) return;

    this.malformedFrameCount = 0;
    if (!this.connected) {
      this.triggerFallback();
      return;
    }

    try {
      this.ws?.close(1011, "malformed relay data");
    } catch {
      this.triggerFallback();
    }
  }

  isSessionConnected(): boolean {
    return this.connected && !!this.ws && this.ws.readyState === WebSocket.OPEN;
  }

  // ── Teardown (call on component unmount / page unload) ─────────────────────
  stop(): void {
    this.manualStop = true;
    this.connected = false;
    this.connectedAt = 0;
    this.muted = false;
    this.preConnectFrames = [];
    this.preConnectFramesDropped = 0;
    if (this.setupTimeout) clearTimeout(this.setupTimeout);
    this.setupTimeout = null;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.stopScheduledAudio();

    if (this.processor) {
      this.processor.disconnect();
      this.processor.onaudioprocess = null;
      this.processor = null;
    }
    if (this.source) {
      this.source.disconnect();
      this.source = null;
    }
    if (this.muteGain) {
      this.muteGain.disconnect();
      this.muteGain = null;
    }
    if (this.stream) {
      // Never stop a caller-owned shared stream — the level owner releases it.
      if (this.stream !== this.sharedStream) {
        this.stream.getTracks().forEach((t) => t.stop());
      }
      this.stream = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    if (this.audioContextOut) {
      this.audioContextOut.close().catch(() => {});
      this.audioContextOut = null;
    }
    this.detachSocket();
    this.onStatusChange({ state: "stopped" });
  }
}

/** Same-origin relay endpoint (ws:// in dev, wss:// behind HTTPS). */
export function defaultRelayUrl(endpoint = "/api/voice/live-ws"): string {
  if (typeof window === "undefined") return endpoint;
  const { protocol, host } = window.location;
  const scheme = protocol === "https:" ? "wss:" : "ws:";
  return `${scheme}//${host}${endpoint}`;
}

"use client";

/**
 * CareerSphereAI — Universal One-Shot Speech & TTS Player.
 *
 * Supports two playback engines:
 * 1. Primary Engine: Browser Web Speech API (`window.speechSynthesis`)
 *    - Instantaneous zero-latency playback.
 *    - Exact dual-speed playback rates:
 *      * Listen Slow: 0.68x (clearly articulated for phonetic pronunciation)
 *      * Listen Fast: 1.05x (crisp, natural English speech)
 *    - Strictly locked to English voices (`en-US` / `en-IN` prioritized).
 *    - Complete isolation from microphone capture (never calls getUserMedia;
 *      zero device contention or NotReadableError with active shared mic).
 *    - Half-duplex safe: cancels instantly on stop() or interrupt.
 *
 * 2. Secondary Engine: Gemini Live Voice Engine (WebSocket 24 kHz PCM)
 *    - Used by AI Voice Settings to audition Sphere neural voices (Puck, Charon, Aoede, etc.).
 *    - Uses a silent MediaStream track to avoid requesting microphone hardware when only
 *      output is needed.
 *    - Waits for audio chunks before draining so sessions never abort prematurely.
 *
 * Exposes `unlockAudio()` to prime browser audio on user gesture.
 */

import { GeminiLiveVoiceEngine } from "./GeminiLiveVoiceEngine";
import { DEFAULT_GEMINI_VOICE, type GeminiVoiceName } from "./models";
import { sanitizeEnglishText } from "@/lib/english-only";

export type TtsSpeed = "slow" | "fast" | "normal";

export interface TtsSpeakOptions {
  voice?: GeminiVoiceName;
  speed?: TtsSpeed;
  rate?: number; // e.g. 0.68 for slow, 1.05 for fast/normal
  pitch?: number;
  engine?: "auto" | "speechSynthesis" | "geminiLive";
  systemInstruction?: string;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (err?: unknown) => void;
}

interface ActiveGeminiUtterance {
  engine: GeminiLiveVoiceEngine;
  drainCheck: ReturnType<typeof setInterval> | null;
  failSafe: ReturnType<typeof setTimeout> | null;
}

const DRAIN_POLL_MS = 200;
const DRAIN_GRACE_MS = 300;
const FAIL_SAFE_MS = 45_000;

// Cached English voice for SpeechSynthesis
let cachedEnglishVoice: SpeechSynthesisVoice | null = null;

function getBestEnglishVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;

  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return null;

  if (cachedEnglishVoice && voices.includes(cachedEnglishVoice)) {
    return cachedEnglishVoice;
  }

  // 1. High-quality natural / neural English voices
  const naturalEn = voices.find(
    (v) =>
      (v.lang.startsWith("en-") || v.lang === "en") &&
      /natural|google|neural|samantha|karen|daniel|guy|aria|jenny|oliver/i.test(v.name),
  );
  if (naturalEn) {
    cachedEnglishVoice = naturalEn;
    return naturalEn;
  }

  // 2. en-US voice
  const enUs = voices.find((v) => v.lang === "en-US" || v.lang === "en_US");
  if (enUs) {
    cachedEnglishVoice = enUs;
    return enUs;
  }

  // 3. en-IN voice
  const enIn = voices.find((v) => v.lang === "en-IN" || v.lang === "en_IN");
  if (enIn) {
    cachedEnglishVoice = enIn;
    return enIn;
  }

  // 4. Any English voice
  const anyEn = voices.find((v) => v.lang.toLowerCase().startsWith("en"));
  if (anyEn) {
    cachedEnglishVoice = anyEn;
    return anyEn;
  }

  // Do not cache non-English voice as fallback
  return null;
}

if (typeof window !== "undefined" && "speechSynthesis" in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    cachedEnglishVoice = null;
    cachedEnglishVoice = getBestEnglishVoice();
  };
}

/**
 * Helper to produce a silent MediaStream without requesting mic hardware,
 * used when Gemini Live only needs to play audio.
 */
function createSilentMediaStream(): MediaStream | null {
  if (typeof window === "undefined") return null;
  try {
    const Ac =
      (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext ||
      window.AudioContext;
    if (!Ac) return null;
    const ctx = new Ac();
    const dest = ctx.createMediaStreamDestination();
    return dest.stream;
  } catch {
    return null;
  }
}

/**
 * Prime audio and speech synthesis during a user gesture (e.g. click)
 * to satisfy browser autoplay restrictions.
 */
export function unlockAudio(): void {
  if (typeof window === "undefined") return;
  try {
    if ("speechSynthesis" in window) {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    }
  } catch {
    /* ignore gesture prime errors */
  }
}

class GeminiTtsPlayer {
  private geminiUtterance: ActiveGeminiUtterance | null = null;
  private activeUtterance: SpeechSynthesisUtterance | null = null;
  private activeCleanup: (() => void) | null = null;
  private voice: GeminiVoiceName = DEFAULT_GEMINI_VOICE;

  /** Select the voice used by subsequent utterances (AI Voice Settings). */
  setVoice(voice: GeminiVoiceName): void {
    this.voice = voice;
  }

  getVoice(): GeminiVoiceName {
    return this.voice;
  }

  isSpeaking(): boolean {
    if (this.geminiUtterance !== null) return true;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      return window.speechSynthesis.speaking;
    }
    return false;
  }

  /** Cancel any active playback immediately. */
  stop(): void {
    const cleanup = this.activeCleanup;
    this.activeCleanup = null;
    this.activeUtterance = null;
    if (typeof window !== "undefined") {
      delete (window as unknown as { __cs_active_utterance?: SpeechSynthesisUtterance }).__cs_active_utterance;
    }

    // 1. Cancel browser SpeechSynthesis and ensure it is not left paused
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
      } catch {
        /* ignore */
      }
    }

    if (cleanup) {
      try {
        cleanup();
      } catch {
        /* ignore */
      }
    }

    // 2. Stop Gemini Live engine session
    const current = this.geminiUtterance;
    if (current) {
      this.geminiUtterance = null;
      if (current.drainCheck) clearInterval(current.drainCheck);
      if (current.failSafe) clearTimeout(current.failSafe);
      try {
        current.engine.stop();
      } catch {
        /* ignore */
      }
    }
  }

  /**
   * Speak text in strict English.
   *
   * Automatically selects the appropriate engine:
   * - Fast local SpeechSynthesis for drills (word/phrase playback, rate control, AI prompt).
   * - Gemini Live when explicitly requested (e.g. Settings voice preview).
   */
  speak(
    text: string,
    voiceOrOptions?: GeminiVoiceName | TtsSpeakOptions,
    systemInstruction?: string,
  ): Promise<void> {
    this.stop();

    const spokenText = sanitizeEnglishText(text);
    if (!spokenText) return Promise.resolve();

    let options: TtsSpeakOptions = {};
    if (typeof voiceOrOptions === "string") {
      options = { voice: voiceOrOptions, engine: "geminiLive" };
    } else if (voiceOrOptions && typeof voiceOrOptions === "object") {
      options = voiceOrOptions;
    }

    if (systemInstruction && !options.systemInstruction) {
      options.systemInstruction = systemInstruction;
    }

    // Determine target engine:
    // If rate/speed is explicitly specified, or engine is 'speechSynthesis', use Web Speech.
    // If engine is 'geminiLive', use Gemini Live.
    // Default to Web Speech for zero latency and flawless speed control.
    const useGeminiLive =
      options.engine === "geminiLive" &&
      typeof window !== "undefined" &&
      !("speechSynthesis" in window ? false : false);

    if (useGeminiLive) {
      return this.speakWithGeminiLive(spokenText, options);
    }

    return this.speakWithSpeechSynthesis(spokenText, options);
  }

  /**
   * Primary dual-speed engine: Web Speech API.
   * Rates:
   *  - Slow: 0.68x (clearly articulated for phonetic pronunciation, 0.65x-0.7x range)
   *  - Fast: 1.1x (crisp, natural English speech, 1.0x-1.15x range)
   */
  private speakWithSpeechSynthesis(text: string, options: TtsSpeakOptions): Promise<void> {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return Promise.resolve();
    }

    return new Promise<void>((resolve) => {
      let settled = false;
      let failSafeTimer: ReturnType<typeof setTimeout> | null = null;

      const cleanup = () => {
        if (!settled) {
          settled = true;
          if (failSafeTimer) clearTimeout(failSafeTimer);
          if (this.activeCleanup === cleanup) this.activeCleanup = null;
          this.activeUtterance = null;
          if (typeof window !== "undefined") {
            delete (window as unknown as { __cs_active_utterance?: SpeechSynthesisUtterance }).__cs_active_utterance;
          }
          options.onEnd?.();
          resolve();
        }
      };

      this.activeCleanup = cleanup;

      // Cancel previous playback and ensure synthesizer is not left paused
      try {
        window.speechSynthesis.cancel();
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
      } catch {
        /* ignore */
      }

      const utterance = new SpeechSynthesisUtterance(text);
      const voice = getBestEnglishVoice();
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang || "en-US";
      } else {
        utterance.lang = "en-US";
      }

      // Calculate speed rate:
      // Listen Slow: 0.68x (clearly articulated)
      // Listen Fast: 1.1x (crisp, natural English)
      let rate = 1.0;
      if (options.rate != null && options.rate > 0) {
        rate = options.rate;
      } else if (options.speed === "slow") {
        rate = 0.68;
      } else if (options.speed === "fast") {
        rate = 1.1;
      } else if (options.speed === "normal") {
        rate = 1.0;
      }

      utterance.rate = Math.max(0.5, Math.min(2.0, rate));
      utterance.pitch = options.pitch ?? 1.0;
      utterance.volume = 1.0;

      utterance.onstart = () => {
        options.onStart?.();
      };

      utterance.onend = () => {
        cleanup();
      };

      utterance.onerror = (e) => {
        if (e.error !== "interrupted" && e.error !== "canceled") {
          options.onError?.(e);
        }
        cleanup();
      };

      this.activeUtterance = utterance;
      // Prevent GC in Chromium
      if (typeof window !== "undefined") {
        (window as unknown as { __cs_active_utterance?: SpeechSynthesisUtterance }).__cs_active_utterance = utterance;
      }

      try {
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
        window.speechSynthesis.speak(utterance);
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
      } catch (err) {
        options.onError?.(err);
        cleanup();
      }

      // Proportional fail-safe timeout so playback promises never hang
      const estSeconds = Math.max(4, Math.ceil(text.length / 7 / rate) + 3);
      failSafeTimer = setTimeout(() => {
        if (this.activeUtterance === utterance) {
          cleanup();
        }
      }, estSeconds * 1000);
    });
  }

  /**
   * Secondary engine: Gemini Live Voice Engine (auditioning Sphere voices).
   */
  private speakWithGeminiLive(text: string, options: TtsSpeakOptions): Promise<void> {
    return new Promise<void>((resolve) => {
      let settled = false;
      let active: ActiveGeminiUtterance | null = null;
      let hasReceivedAudio = false;
      let turnCompleted = false;

      const cleanup = () => {
        if (active?.drainCheck) clearInterval(active.drainCheck);
        if (active?.failSafe) clearTimeout(active.failSafe);
        this.geminiUtterance = null;
        if (!settled) {
          settled = true;
          options.onEnd?.();
          resolve();
        }
      };

      const selectedVoice = options.voice ?? this.voice;
      const silentStream = createSilentMediaStream();

      const engine = new GeminiLiveVoiceEngine({
        taskType: "HIGH_STABILITY",
        voiceName: selectedVoice,
        sharedStream: silentStream,
        systemInstruction:
          options.systemInstruction ??
          "You are a text-to-speech reader. Speak the given text exactly as written in clear, natural English, in one short turn. Never add commentary or switch languages.",
        onStatusChange: (status) => {
          if (status.state === "ready") {
            options.onStart?.();
            engine.sendTextTurn(text);
          } else if (status.state === "stopped" || status.state === "disconnected") {
            cleanup();
          }
        },
        onTurnComplete: () => {
          turnCompleted = true;
        },
        onLog: () => {},
        onError: (err) => {
          options.onError?.(err);
          engine.stop();
          cleanup();
        },
      });

      active = { engine, drainCheck: null, failSafe: null };
      this.geminiUtterance = active;

      // Drain check: only complete once audio actually played and playback buffer drained
      active.drainCheck = setInterval(() => {
        const queued = engine.queuedPlaybackSeconds();
        if (queued > 0) {
          hasReceivedAudio = true;
        }

        if ((hasReceivedAudio || turnCompleted) && queued <= 0) {
          setTimeout(() => {
            if (this.geminiUtterance === active) engine.stop();
            cleanup();
          }, DRAIN_GRACE_MS);
        }
      }, DRAIN_POLL_MS);

      active.failSafe = setTimeout(() => {
        if (this.geminiUtterance === active) engine.stop();
        cleanup();
      }, FAIL_SAFE_MS);

      engine.start().catch((err) => {
        options.onError?.(err);
        engine.stop();
        cleanup();
      });
    });
  }
}

export const geminiTtsPlayer = new GeminiTtsPlayer();

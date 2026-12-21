"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SPHERE_VOICES, type SphereVoice } from "@/lib/gemini-live/VoiceSettingsContext";

interface SpeechRecognitionResultItem {
  isFinal: boolean;
  0: { transcript: string };
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultItem>;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechCtor;
    webkitSpeechRecognition?: SpeechCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

/**
 * Browser Web Speech TTS playback honoring Sphere Voice persona + rate.
 */
export function speakText(
  text: string,
  options?: { voice?: SphereVoice; rate?: number; onEnd?: () => void },
): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  const clean = text.trim();
  if (!clean) return false;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(clean);
    const rate = options?.rate ?? 1.0;
    utter.rate = Math.max(0.7, Math.min(1.4, rate));

    const voiceIdx = Math.max(0, SPHERE_VOICES.findIndex((v) => v.id === options?.voice));
    const sysVoices = window.speechSynthesis.getVoices().filter((v) => v.lang.startsWith("en"));
    if (sysVoices.length > 0) {
      utter.voice = sysVoices[voiceIdx % sysVoices.length];
    }
    if (options?.onEnd) {
      utter.onend = options.onEnd;
      utter.onerror = options.onEnd;
    }
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    return false;
  }
}

export function stopSpeaking() {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      /* ignore */
    }
  }
}

export function useSpeechDictation(onTranscript?: (finalText: string) => void) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [interimText, setInterimText] = useState("");
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const callbackRef = useRef(onTranscript);

  useEffect(() => {
    callbackRef.current = onTranscript;
  }, [onTranscript]);

  useEffect(() => {
    queueMicrotask(() => {
      setSupported(Boolean(getSpeechRecognitionCtor()));
    });
  }, []);

  const stop = useCallback(() => {
    try {
      recRef.current?.stop();
    } catch {
      /* ignore */
    }
    recRef.current = null;
    setListening(false);
    setInterimText("");
  }, []);

  const start = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return false;
    try {
      recRef.current?.stop();
    } catch {
      /* ignore */
    }
    const rec = new Ctor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "en-US";
    rec.onresult = (event) => {
      let finalChunk = "";
      let interimChunk = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const txt = res[0]?.transcript || "";
        if (res.isFinal) finalChunk += `${txt} `;
        else interimChunk += txt;
      }
      setInterimText(interimChunk.trim());
      if (finalChunk.trim() && callbackRef.current) {
        callbackRef.current(finalChunk.trim());
      }
    };
    rec.onerror = () => {
      setListening(false);
      setInterimText("");
    };
    rec.onend = () => {
      setListening(false);
      setInterimText("");
    };
    recRef.current = rec;
    try {
      rec.start();
      setListening(true);
      return true;
    } catch {
      setListening(false);
      return false;
    }
  }, []);

  const toggle = useCallback(() => {
    if (listening) {
      stop();
      return false;
    }
    return start();
  }, [listening, start, stop]);

  useEffect(() => {
    return () => {
      try {
        recRef.current?.stop();
      } catch {
        /* ignore */
      }
    };
  }, []);

  return { supported, listening, interimText, start, stop, toggle };
}

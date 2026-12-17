"use client";

import React, { createContext, useContext, useState, useEffect, type ReactNode } from "react";

export type SphereVoice =
  | "Aoede"
  | "Kore"
  | "Puck"
  | "Charon"
  | "Fenrir"
  | "Leda"
  | "Orus"
  | "Zephyr";

export const SPHERE_VOICES: { id: SphereVoice; tone: string; desc: string }[] = [
  { id: "Aoede", tone: "Warm & Clear", desc: "Balanced conversational coach voice" },
  { id: "Kore", tone: "Crisp & Structured", desc: "Ideal for technical interviews" },
  { id: "Puck", tone: "Energetic & Fast", desc: "Great for speed drills and warmups" },
  { id: "Charon", tone: "Calm & Deep", desc: "Executive presence for mock panels" },
  { id: "Fenrir", tone: "Direct & Focused", desc: "Concise interview follow-ups" },
  { id: "Leda", tone: "Gentle & Encouraging", desc: "Confidence-building speaking drills" },
  { id: "Orus", tone: "Authoritative", desc: "Senior engineering & architecture rounds" },
  { id: "Zephyr", tone: "Light & Natural", desc: "Everyday English fluency practice" },
];

interface VoiceSettingsState {
  voice: SphereVoice;
  setVoice: (voice: SphereVoice) => void;
  speechRate: number;
  setSpeechRate: (rate: number) => void;
  routingMode: "auto" | "browser" | "live";
  setRoutingMode: (mode: "auto" | "browser" | "live") => void;
}

const VoiceSettingsContext = createContext<VoiceSettingsState | null>(null);

const STORAGE_KEY = "careersphere.voice.settings.v1";

export function VoiceSettingsProvider({ children }: { children: ReactNode }) {
  const [voice, setVoiceState] = useState<SphereVoice>("Aoede");
  const [speechRate, setSpeechRate] = useState(1.0);
  const [routingMode, setRoutingMode] = useState<"auto" | "browser" | "live">("auto");

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<VoiceSettingsState>;
          if (parsed.voice) setVoiceState(parsed.voice);
          if (typeof parsed.speechRate === "number") setSpeechRate(parsed.speechRate);
          if (parsed.routingMode) setRoutingMode(parsed.routingMode);
        }
      } catch {
        // ignore storage errors
      }
    });
  }, []);

  const setVoice = (next: SphereVoice) => {
    setVoiceState(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ voice: next, speechRate, routingMode }));
      localStorage.setItem("sphere_selected_voice", next);
    } catch {
      // ignore
    }
  };

  return (
    <VoiceSettingsContext.Provider
      value={{ voice, setVoice, speechRate, setSpeechRate, routingMode, setRoutingMode }}
    >
      {children}
    </VoiceSettingsContext.Provider>
  );
}

export function useVoiceSettings() {
  const ctx = useContext(VoiceSettingsContext);
  if (!ctx) {
    return {
      voice: "Aoede" as SphereVoice,
      setVoice: () => {},
      speechRate: 1.0,
      setSpeechRate: () => {},
      routingMode: "auto" as const,
      setRoutingMode: () => {},
    };
  }
  return ctx;
}

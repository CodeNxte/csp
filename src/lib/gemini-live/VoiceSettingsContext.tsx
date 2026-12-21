"use client";

/**
 * CareerSphereAI — AI Voice Settings context.
 *
 * Holds the user's selected AI voice and Gemini Live routing preference:
 *  - "auto"    → Smart Auto-Routing (Recommended): each feature uses its own
 *                task-based [Primary, Fallback 1, Fallback 2] chain.
 *  - "manual"  → the user's preferred primary model, still with 2 automatic
 *                fallbacks behind the scenes. There is deliberately NO
 *                "custom model ID" option — only the curated, verified-alive models.
 *
 * Persistence: localStorage (works for every feature immediately) + best-effort
 * sync into the authenticated user's profile state so a fresh device restores
 * the same choices.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  DEFAULT_GEMINI_VOICE,
  isGeminiVoiceName,
  type GeminiLiveModelId,
  type GeminiLiveTaskType,
  type GeminiVoiceName,
  resolveModelChain,
} from "./models";
import { geminiTtsPlayer } from "./gemini-tts-player";

export type VoiceRoutingMode = "auto" | "manual";
export type SphereVoice = GeminiVoiceName;
export type SphereEngineRoutingMode = "auto" | "browser" | "live";

export interface VoiceSettings {
  voiceName: GeminiVoiceName;
  routingMode: VoiceRoutingMode;
  /** Only used when routingMode === "manual". */
  preferredModel: GeminiLiveModelId | null;
}

export interface SphereVoiceOption {
  id: SphereVoice;
  tone: string;
  desc: string;
}

export const SPHERE_VOICES: SphereVoiceOption[] = [
  { id: "Aoede", tone: "Warm & Clear", desc: "Balanced conversational coach voice" },
  { id: "Kore", tone: "Crisp & Structured", desc: "Ideal for technical interviews" },
  { id: "Puck", tone: "Energetic & Fast", desc: "Great for speed drills and warmups" },
  { id: "Charon", tone: "Calm & Deep", desc: "Executive presence for mock panels" },
  { id: "Fenrir", tone: "Direct & Focused", desc: "Concise interview follow-ups" },
  { id: "Leda", tone: "Gentle & Encouraging", desc: "Confidence-building speaking drills" },
  { id: "Orus", tone: "Authoritative", desc: "Senior engineering & architecture rounds" },
  { id: "Zephyr", tone: "Light & Natural", desc: "Everyday English fluency practice" },
];

const DEFAULT_SETTINGS: VoiceSettings = {
  voiceName: DEFAULT_GEMINI_VOICE,
  routingMode: "auto",
  preferredModel: null,
};

const STORAGE_KEY = "careersphere.voice.settings.v1";
/** Canonical plain-key voice choice (read by every Sphere voice feature). */
export const SPHERE_VOICE_KEY = "sphere_selected_voice";
const ENGINE_STORAGE_KEY = "careersphere.voice.engine.v1";

export const DEFAULT_TASK_FOR_FEATURE: Record<string, GeminiLiveTaskType> = {
  live_speaking: "VOICE_PRACTICE",
  interview: "INTERVIEW_SESSION",
  coaching: "CAREER_COACHING",
  drills: "HIGH_STABILITY",
  oneshot_tts: "HIGH_STABILITY",
};

interface VoiceSettingsContextValue {
  // Legacy Sphere voice persona surface (SettingsPage / SpeechControls / InterviewStudio / ...)
  voice: SphereVoice;
  setVoice: (voice: SphereVoice) => void;
  speechRate: number;
  setSpeechRate: (rate: number) => void;
  routingMode: SphereEngineRoutingMode;
  setRoutingMode: (mode: SphereEngineRoutingMode) => void;
  // Settings surface
  settings: VoiceSettings;
  setVoiceName: (voice: GeminiVoiceName) => void;
  setModelRoutingMode: (mode: VoiceRoutingMode) => void;
  setPreferredModel: (model: GeminiLiveModelId | null) => void;
  resetSettings: () => void;
  /** Resolved [Primary, Fallback 1, Fallback 2] chain for a task. */
  resolveChain: (taskType: GeminiLiveTaskType) => GeminiLiveModelId[];
  /** The voice every voice feature should use. */
  activeVoice: GeminiVoiceName;
}

const VoiceSettingsContext = createContext<VoiceSettingsContextValue | null>(null);

function sanitize(raw: unknown): VoiceSettings {
  if (!raw || typeof raw !== "object") return DEFAULT_SETTINGS;
  const obj = raw as Partial<VoiceSettings>;
  return {
    voiceName: isGeminiVoiceName(obj.voiceName) ? obj.voiceName : DEFAULT_SETTINGS.voiceName,
    // Routing is handled silently by Sphere — legacy "manual" preferences are
    // deliberately ignored so no model choice ever leaks back into the UI.
    routingMode: "auto",
    preferredModel: null,
  };
}

export function VoiceSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<VoiceSettings>(DEFAULT_SETTINGS);
  // Legacy Sphere voice persona surface (SettingsPage, SpeechControls, InterviewStudio, ...).
  const [speechRate, setSpeechRateState] = useState(1.0);
  const [engineRouting, setEngineRoutingState] = useState<SphereEngineRoutingMode>("auto");
  const hydratedRef = useRef(false);

  // Hydrate from localStorage on mount (client only). The setState here is a
  // deliberate hydration step: the initial server render must stay defaults,
  // and the store is updated once we can read the external localStorage system.
  useEffect(() => {
    try {
      let next: VoiceSettings = DEFAULT_SETTINGS;
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) next = sanitize(JSON.parse(raw));
      // `sphere_selected_voice` (plain voice name) is the canonical voice key;
      // it wins over the voice stored inside the settings blob.
      const sphereVoice = window.localStorage.getItem(SPHERE_VOICE_KEY);
      if (sphereVoice && isGeminiVoiceName(sphereVoice)) {
        next = { ...next, voiceName: sphereVoice };
      }
      if (next !== DEFAULT_SETTINGS) {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- one-shot hydration from an external store
        setSettings(next);
      }
      // Legacy engine settings (speechRate + engine routing mode).
      try {
        const rawEngine = window.localStorage.getItem(ENGINE_STORAGE_KEY);
        if (rawEngine) {
          const parsed = JSON.parse(rawEngine) as { speechRate?: number; routingMode?: string };
          if (typeof parsed.speechRate === "number") setSpeechRateState(parsed.speechRate);
          if (parsed.routingMode === "auto" || parsed.routingMode === "browser" || parsed.routingMode === "live") {
            setEngineRoutingState(parsed.routingMode as SphereEngineRoutingMode);
          }
        }
      } catch {
        /* ignore corrupted engine storage */
      }
    } catch {
      /* corrupted storage → keep defaults */
    }
    hydratedRef.current = true;
  }, []);

  // Persist legacy engine settings (speechRate + engine routing mode).
  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      window.localStorage.setItem(ENGINE_STORAGE_KEY, JSON.stringify({ speechRate, routingMode: engineRouting }));
    } catch {
      /* storage full/unavailable → in-memory settings still apply */
    }
  }, [speechRate, engineRouting]);

  // Persist on every change (after hydration): the settings blob plus the
  // plain `sphere_selected_voice` key every feature reads.
  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      window.localStorage.setItem(SPHERE_VOICE_KEY, settings.voiceName);
    } catch {
      /* storage full/unavailable → in-memory settings still apply */
    }
  }, [settings]);

  // Keep the one-shot TTS singleton on the user's selected Sphere voice so
  // every read-aloud surface (vocabulary words, feedback panels, Content
  // Studio) speaks with the Settings choice automatically.
  useEffect(() => {
    geminiTtsPlayer.setVoice(settings.voiceName);
  }, [settings.voiceName]);

  const setVoiceName = useCallback((voice: GeminiVoiceName) => {
    setSettings((s) => (s.voiceName === voice ? s : { ...s, voiceName: voice }));
  }, []);

  const setModelRoutingMode = useCallback((mode: VoiceRoutingMode) => {
    setSettings((s) =>
      s.routingMode === mode ? s : { ...s, routingMode: mode, preferredModel: mode === "auto" ? null : s.preferredModel },
    );
  }, []);

  const setPreferredModel = useCallback((model: GeminiLiveModelId | null) => {
    setSettings((s) =>
      s.preferredModel === model ? s : { ...s, preferredModel: model, routingMode: model ? "manual" : "auto" },
    );
  }, []);

  // Legacy surface setters.
  const setVoice = useCallback((voice: SphereVoice) => {
    setVoiceName(voice);
  }, [setVoiceName]);

  const setSpeechRate = useCallback((rate: number) => {
    setSpeechRateState(rate);
  }, []);

  const setEngineRoutingMode = useCallback((mode: SphereEngineRoutingMode) => {
    setEngineRoutingState(mode);
  }, []);

  const resetSettings = useCallback(() => setSettings(DEFAULT_SETTINGS), []);

  const resolveChain = useCallback(
    (taskType: GeminiLiveTaskType) =>
      resolveModelChain(
        taskType,
        settings.routingMode === "manual" ? settings.preferredModel : null,
      ),
    [settings.routingMode, settings.preferredModel],
  );

  const value = useMemo<VoiceSettingsContextValue>(
    () => ({
      // Legacy Sphere voice persona surface
      voice: settings.voiceName,
      setVoice,
      speechRate,
      setSpeechRate,
      routingMode: engineRouting,
      setRoutingMode: setEngineRoutingMode,
      // Settings surface
      settings,
      setVoiceName,
      setModelRoutingMode,
      setPreferredModel,
      resetSettings,
      resolveChain,
      activeVoice: settings.voiceName,
    }),
    [settings, setVoiceName, setModelRoutingMode, setPreferredModel, resetSettings, resolveChain, setVoice, setSpeechRate, setEngineRoutingMode, speechRate, engineRouting],
  );

  return <VoiceSettingsContext.Provider value={value}>{children}</VoiceSettingsContext.Provider>;
}

export function useVoiceSettings(): VoiceSettingsContextValue {
  const ctx = useContext(VoiceSettingsContext);
  if (!ctx) throw new Error("useVoiceSettings must be used inside <VoiceSettingsProvider>.");
  return ctx;
}

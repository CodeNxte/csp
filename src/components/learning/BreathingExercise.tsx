"use client";
/**
 * Guided breathing exercise – calm, accessible, respects reduced-motion.
 * Cycles through Inhale -> Hold -> Exhale with configurable durations.
 * Includes sound on/off control and smooth animations.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, Timer, X, Activity, Volume2, VolumeX, Settings } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { useUIStore } from "@/stores/ui-store";

interface BreathingExerciseProps {
  className?: string;
  onClose?: () => void;
  inhaleSeconds?: number;
  holdSeconds?: number;
  exhaleSeconds?: number;
  cycles?: number;
}

interface BreathingStage {
  label: string;
  subLabel: string;
  color: string;
  emoji: string;
}

const STAGES: BreathingStage[] = [
  { label: "Inhale", subLabel: "Breathe in slowly", color: "text-accent", emoji: "??" },
  { label: "Hold", subLabel: "Hold your breath", color: "text-warning", emoji: "??" },
  { label: "Exhale", subLabel: "Breathe out slowly", color: "text-success", emoji: "??" },
];

const DEFAULT_INHALE = 4;
const DEFAULT_HOLD = 4;
const DEFAULT_EXHALE = 6;
const DEFAULT_CYCLES = 5;

export default function BreathingExercise({
  className,
  onClose,
  inhaleSeconds = DEFAULT_INHALE,
  holdSeconds = DEFAULT_HOLD,
  exhaleSeconds = DEFAULT_EXHALE,
  cycles = DEFAULT_CYCLES,
}: BreathingExerciseProps) {
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [cycle, setCycle] = useState(0);
  const [stageIndex, setStageIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(inhaleSeconds);
  const [completed, setCompleted] = useState(false);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioInitialized = useRef(false);
  const soundEnabled = useUIStore((s) => s.soundEnabled);
  const voicePracticeSound = useUIStore((s) => s.voicePracticeSound);
  const setSoundEnabled = useUIStore((s) => s.setSoundEnabled);
  const setVoicePracticeSound = useUIStore((s) => s.setVoicePracticeSound);

  const stageTime = useCallback(() => {
    switch (stageIndex) {
      case 0: return inhaleSeconds;
      case 1: return holdSeconds;
      case 2: return exhaleSeconds;
      default: return inhaleSeconds;
    }
  }, [stageIndex, inhaleSeconds, holdSeconds, exhaleSeconds]);

  const initAudio = useCallback(() => {
    if (audioInitialized.current) return;
    try {
      const Ac = (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext || window.AudioContext;
      if (!Ac) return;
      audioCtxRef.current = new Ac();
      audioInitialized.current = true;
    } catch {
      // Audio not available – silent fallback
    }
  }, []);

  const playTone = useCallback((freq: number, durationMs: number) => {
    if (!soundEnabled || !voicePracticeSound) return;
    initAudio();
    if (!audioCtxRef.current) return;

    try {
      const ctx = audioCtxRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      const freqParam = osc.frequency as unknown as {
        setValueAtTime: (v: number, t: number) => void;
        exponentialRampToValueAtTime: (v: number, t: number) => void;
      };
      const gainParam = gain.gain as unknown as {
        setValueAtTime: (v: number, t: number) => void;
        exponentialRampToValueAtTime: (v: number, t: number) => void;
      };

      freqParam.setValueAtTime(freq, ctx.currentTime);
      freqParam.exponentialRampToValueAtTime(freq * 0.8, ctx.currentTime + durationMs / 1000);
      gainParam.setValueAtTime(0.05, ctx.currentTime);
      gainParam.exponentialRampToValueAtTime(0.0001, ctx.currentTime + durationMs / 1000);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + durationMs / 1000);
    } catch {
      /* audio unavailable – silent fallback */
    }
  }, [soundEnabled, voicePracticeSound, initAudio]);

  const advanceStage = useCallback(() => {
    if (stageIndex < STAGES.length - 1) {
      setStageIndex((i) => i + 1);
      playTone(500, 150);
    } else {
      if (cycle < cycles - 1) {
        setCycle((c) => c + 1);
        setStageIndex(0);
        playTone(600, 200);
      } else {
        setIsRunning(false);
        setCompleted(true);
        playTone(800, 400);
      }
    }
  }, [stageIndex, cycle, cycles, playTone]);

  const tick = useCallback(() => {
    if (!isRunning || isPaused) return;
    setTimeLeft((t) => {
      if (t > 1) return t - 1;
      advanceStage();
      return 0;
    });
  }, [isRunning, isPaused, advanceStage]);

  // Timer loop
  useEffect(() => {
    if (!isRunning || isPaused) {
      if (timerRef.current) clearTimeout(timerRef.current);
      return;
    }
    timerRef.current = setTimeout(tick, 1000);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [isRunning, isPaused, tick]);

  // Sync timeLeft when stage changes
  useEffect(() => {
    const t = setTimeout(() => setTimeLeft(stageTime()), 0);
    return () => clearTimeout(t);
  }, [stageIndex, stageTime]);

  // Stage transition when timeLeft hits 0
  useEffect(() => {
    if (!isRunning || isPaused || timeLeft > 0) return;
    const t = setTimeout(() => advanceStage(), 0);
    return () => clearTimeout(t);
  }, [timeLeft, isRunning, isPaused, advanceStage]);

  const start = () => {
    initAudio();
    setIsRunning(true);
    setIsPaused(false);
    setCompleted(false);
    setCycle(0);
    setStageIndex(0);
    setTimeLeft(inhaleSeconds);
    playTone(700, 200);
  };

  const pause = () => setIsPaused((p) => !p);

  const reset = () => {
    setIsRunning(false);
    setIsPaused(false);
    setCycle(0);
    setStageIndex(0);
    setTimeLeft(inhaleSeconds);
    setCompleted(false);
  };

  const stage = STAGES[stageIndex];
  const reducesMotion = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  // Animation classes – smooth transitions that respect reduced motion
  const breatheIn = reducesMotion ? "" : "animate-[scale_1.2_smooth-in-out_infinite]";
  const breatheHold = reducesMotion ? "" : "animate-pulse";
  const breatheOut = reducesMotion ? "" : "animate-[scale_0.8_smooth-in-out_infinite]";

  return (
    <div className={cn("max-w-md w-full space-y-4", className)}>
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-text">Guided Breathing</h3>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSoundEnabled(!soundEnabled)}
            aria-label={soundEnabled ? "Mute sounds" : "Enable sounds"}
            title={soundEnabled ? "Mute all sounds" : "Enable all sounds"}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setVoicePracticeSound(!voicePracticeSound)}
            aria-label={voicePracticeSound ? "Mute breathing sounds" : "Enable breathing sounds"}
            title={voicePracticeSound ? "Mute breathing exercise sounds" : "Enable breathing exercise sounds"}
          >
            <Settings className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close breathing exercise">
            <X className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {completed ? (
        <div className="rounded-2xl border border-success/30 bg-success/5 p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success/10">
            <Activity className="h-6 w-6 text-success" aria-hidden />
          </div>
          <h4 className="mt-3 text-base font-bold text-text">Breathing Complete</h4>
          <p className="text-xs text-muted">You completed {cycles} breathing cycles.</p>
          <div className="mt-3 flex flex-col gap-2">
            <Button size="sm" onClick={reset} className="mx-auto">
              <Timer className="w-3 h-3 mr-1.5" /> Start Again
            </Button>
            {onClose && (
              <Button size="sm" variant="outline" onClick={onClose} className="mx-auto">
                Close
              </Button>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="rounded-2xl border border-border p-6 text-center relative overflow-hidden min-h-[220px] flex items-center justify-center">
            <div
              className={cn(
                "absolute inset-0 flex items-center justify-center transition-all duration-700 ease-in-out",
                stageIndex === 0 && breatheIn,
                stageIndex === 1 && breatheHold,
                stageIndex === 2 && breatheOut,
              )}
            >
              <div
                className={cn(
                  "rounded-full transition-all duration-700",
                  stageIndex === 0 && "h-24 w-24 bg-accent/20",
                  stageIndex === 1 && "h-20 w-20 bg-warning/20",
                  stageIndex === 2 && "h-28 w-28 bg-success/20",
                )}
              />
            </div>

            <div className="relative z-10 flex flex-col items-center">
              <div className="text-6xl font-bold text-text mb-1">{timeLeft}</div>
              <div className="text-xs font-semibold text-muted uppercase tracking-wider">
                {stage.label}
              </div>
              <div className="text-[10px] text-muted mt-0.5">{stage.subLabel}</div>
              <div className="mt-4 text-xs text-muted">
                Cycle {Math.min(cycle + 1, cycles)} of {cycles}
              </div>
            </div>
          </div>

          <div className="flex justify-center gap-3">
            {!isRunning && (
              <Button gradient onClick={start} className="flex-1">
                <Play className="w-4 h-4 mr-1.5" /> Start
              </Button>
            )}
            {isRunning && !isPaused && (
              <Button variant="outline" onClick={pause} className="flex-1">
                <Pause className="w-4 h-4 mr-1.5" /> Pause
              </Button>
            )}
            {isRunning && isPaused && (
              <Button variant="outline" onClick={pause} className="flex-1">
                <Play className="w-4 h-4 mr-1.5" /> Resume
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={reset}>
              <Timer className="w-3 h-3 mr-1" /> Reset
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
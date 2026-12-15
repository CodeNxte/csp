"use client";

import Image from "next/image";
import { Loader2, Volume2, MicOff, Pause, Sparkles } from "lucide-react";
import { cn } from "@/lib/cn";

export type SphereAvatarState =
  | "idle"
  | "listening"
  | "thinking"
  | "speaking"
  | "muted"
  | "paused";

export interface SphereAvatarProps {
  state: SphereAvatarState;
  size?: "sm" | "md" | "lg" | "xl";
  showStatusPill?: boolean;
  statusText?: string;
  showSoundWaves?: boolean;
  className?: string;
}

const SIZE_CONFIGS = {
  sm: {
    container: "h-20 w-20",
    avatar: "h-16 w-16",
    ring1: "h-20 w-20",
    ring2: "h-24 w-24",
    waveHeight: "h-6",
    waveWidth: "w-0.5",
    logoSize: 42,
  },
  md: {
    container: "h-32 w-32 sm:h-36 sm:w-36",
    avatar: "h-28 w-28 sm:h-32 sm:w-32",
    ring1: "h-36 w-36 sm:h-40 sm:w-40",
    ring2: "h-44 w-44 sm:h-48 sm:w-48",
    waveHeight: "h-10",
    waveWidth: "w-1",
    logoSize: 84,
  },
  lg: {
    container: "h-40 w-40 sm:h-44 sm:w-44",
    avatar: "h-36 w-36 sm:h-40 sm:w-40",
    ring1: "h-44 w-44 sm:h-48 sm:w-48",
    ring2: "h-52 w-52 sm:h-56 sm:w-56",
    waveHeight: "h-12",
    waveWidth: "w-1",
    logoSize: 110,
  },
  xl: {
    container: "h-48 w-48 sm:h-56 sm:w-56",
    avatar: "h-44 w-44 sm:h-52 sm:w-52",
    ring1: "h-56 w-56 sm:h-64 sm:w-64",
    ring2: "h-64 w-64 sm:h-72 sm:w-72",
    waveHeight: "h-14",
    waveWidth: "w-1.5",
    logoSize: 140,
  },
};

const SOUND_WAVE_HEIGHTS_LEFT = [30, 65, 45, 85];
const SOUND_WAVE_HEIGHTS_RIGHT = [85, 45, 65, 30];

export function SphereAvatar({
  state,
  size = "md",
  showStatusPill = true,
  statusText,
  showSoundWaves = true,
  className,
}: SphereAvatarProps) {
  const cfg = SIZE_CONFIGS[size] || SIZE_CONFIGS.md;
  const isListening = state === "listening";
  const isThinking = state === "thinking";
  const isSpeaking = state === "speaking";
  const isMuted = state === "muted";
  const isPaused = state === "paused";

  // Derive elegant status pill details
  const getPillContent = () => {
    if (statusText) {
      return {
        icon: <span className="h-2 w-2 rounded-full bg-[#2563EB] animate-pulse" />,
        text: statusText,
        classes: "bg-[#2563EB]/10 border-[#2563EB]/25 text-[#2563EB]",
      };
    }
    if (isThinking) {
      return {
        icon: <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2563EB]" />,
        text: "Sphere is thinking...",
        classes: "bg-[#2563EB]/10 border-[#2563EB]/25 text-[#2563EB]",
      };
    }
    if (isSpeaking) {
      return {
        icon: <Volume2 className="w-3.5 h-3.5 text-[#2563EB] animate-pulse" />,
        text: "Sphere is responding...",
        classes: "bg-[#2563EB]/15 border-[#2563EB]/30 text-[#2563EB]",
      };
    }
    if (isListening) {
      return {
        icon: <span className="h-2 w-2 rounded-full bg-[#2563EB] animate-pulse" />,
        text: "Sphere is listening...",
        classes: "bg-[#2563EB]/10 border-[#2563EB]/25 text-[#2563EB]",
      };
    }
    if (isMuted) {
      return {
        icon: <MicOff className="w-3.5 h-3.5 text-[#2563EB]" />,
        text: "Microphone Muted",
        classes: "bg-[#EFF6FF] border-[#BFDBFE] text-[#1D4ED8]",
      };
    }
    if (isPaused) {
      return {
        icon: <Pause className="w-3.5 h-3.5 text-slate-500" />,
        text: "Session Paused",
        classes: "bg-slate-100 border-slate-200 text-slate-600",
      };
    }
    return {
      icon: <Sparkles className="w-3.5 h-3.5 text-[#2563EB]" />,
      text: "Sphere is ready",
      classes: "bg-[#F8FAFC] border-slate-200/80 text-slate-700",
    };
  };

  const pill = getPillContent();

  return (
    <div className={cn("flex flex-col items-center justify-center select-none", className)}>
      {/* ── Status Pill Above Avatar ── */}
      {showStatusPill && (
        <div className="mb-4">
          <div
            className={cn(
              "inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-semibold shadow-xs transition-all duration-300",
              pill.classes,
            )}
          >
            {pill.icon}
            <span>{pill.text}</span>
          </div>
        </div>
      )}

      {/* ── Main Container with Interactive Aura Rings & CareerSphereAI Logo ── */}
      <div className="relative flex items-center justify-center">
        {/* Left Sound Wave Bars (AI Speaking) */}
        {showSoundWaves && isSpeaking && (
          <div
            className={cn(
              "absolute -left-8 sm:-left-12 flex items-center gap-1",
              cfg.waveHeight,
            )}
            aria-hidden
          >
            {SOUND_WAVE_HEIGHTS_LEFT.map((h, i) => (
              <span
                key={i}
                style={{ height: `${h}%` }}
                className={cn(
                  "rounded-full bg-gradient-to-t from-[#2563EB] via-[#6D28D9] to-[#D946EF] animate-pulse duration-700",
                  cfg.waveWidth,
                )}
              />
            ))}
          </div>
        )}

        {/* Outer Aura Rings based on state */}
        {isListening && (
          <>
            <span
              className={cn(
                "absolute rounded-full bg-[#2563EB]/15 animate-ping [animation-duration:2.5s]",
                cfg.ring1,
              )}
            />
            <span
              className={cn(
                "absolute rounded-full border-2 border-[#2563EB]/40 animate-pulse [animation-duration:2s]",
                cfg.ring2,
              )}
            />
          </>
        )}

        {isThinking && (
          <>
            <span
              className={cn(
                "absolute rounded-full border-2 border-dashed border-[#6D28D9]/60 animate-spin [animation-duration:6s]",
                cfg.ring1,
              )}
            />
            <span
              className={cn(
                "absolute rounded-full bg-[#8B5CF6]/15 animate-pulse [animation-duration:1.5s]",
                cfg.ring2,
              )}
            />
          </>
        )}

        {isSpeaking && (
          <>
            <span
              className={cn(
                "absolute rounded-full bg-[#6D28D9]/18 animate-ping [animation-duration:2.8s]",
                cfg.ring1,
              )}
            />
            <span
              className={cn(
                "absolute rounded-full border-2 border-[#D946EF]/45 animate-pulse [animation-duration:1.8s]",
                cfg.ring2,
              )}
            />
          </>
        )}

        {/* Core CareerSphereAI Logo Container */}
        <div
          className={cn(
            "relative rounded-full flex items-center justify-center p-3 sm:p-4 bg-white transition-all duration-300 shadow-xl border-4 overflow-hidden",
            cfg.avatar,
            isListening && "border-[#2563EB] shadow-[#2563EB]/30 ring-4 ring-[#2563EB]/20 scale-105",
            isThinking && "border-[#6D28D9] shadow-[#6D28D9]/35 ring-4 ring-[#8B5CF6]/25",
            isSpeaking && "border-[#6D28D9] shadow-[#D946EF]/35 ring-4 ring-[#6D28D9]/25 scale-105",
            (isMuted || isPaused || (!isListening && !isThinking && !isSpeaking)) &&
              "border-[#E2E8F0] bg-white",
          )}
        >
          {/* Subtle Ambient Radial Glow inside logo container */}
          <div
            className={cn(
              "absolute inset-0 rounded-full transition-opacity duration-500 pointer-events-none",
              isListening
                ? "bg-gradient-to-br from-[#2563EB]/10 via-transparent to-transparent opacity-100"
                : isSpeaking
                ? "bg-gradient-to-br from-[#2563EB]/12 via-[#6D28D9]/10 to-[#D946EF]/12 opacity-100"
                : isThinking
                ? "bg-gradient-to-br from-[#8B5CF6]/15 via-transparent to-transparent opacity-100"
                : "opacity-0",
            )}
            aria-hidden
          />

          {/* Official CareerSphereAI Logo */}
          <div className="relative w-full h-full flex items-center justify-center">
            <Image
              src="/Logo.png"
              alt="CareerSphereAI Logo"
              width={cfg.logoSize}
              height={cfg.logoSize}
              priority
              className={cn(
                "w-full h-full object-contain transition-transform duration-500 drop-shadow-sm",
                isSpeaking && "scale-105 animate-pulse",
                isListening && "scale-102",
              )}
            />
          </div>
        </div>

        {/* Right Sound Wave Bars (AI Speaking) */}
        {showSoundWaves && isSpeaking && (
          <div
            className={cn(
              "absolute -right-8 sm:-right-12 flex items-center gap-1",
              cfg.waveHeight,
            )}
            aria-hidden
          >
            {SOUND_WAVE_HEIGHTS_RIGHT.map((h, i) => (
              <span
                key={i}
                style={{ height: `${h}%` }}
                className={cn(
                  "rounded-full bg-gradient-to-t from-[#2563EB] via-[#6D28D9] to-[#D946EF] animate-pulse duration-700",
                  cfg.waveWidth,
                )}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default SphereAvatar;

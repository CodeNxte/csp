"use client";

import { Mic, MicOff, AudioLines } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { cn } from "@/lib/cn";

export type MicStatus = "listening" | "muted" | "processing";

const STATUS_COPY: Record<MicStatus, { title: string; subtitle: string }> = {
  listening: {
    title: "Listening…",
    subtitle: "Your microphone is live. Speak naturally - we transcribe in real time.",
  },
  muted: {
    title: "Microphone muted",
    subtitle: "We can't hear you yet. Allow microphone access in your browser to continue.",
  },
  processing: {
    title: "Preparing your session…",
    subtitle: "Connecting the audio engine and microphone - just a moment.",
  },
};

/** Number of animated equalizer bars. */
const BARS = [0.55, 0.9, 0.65, 1, 0.5, 0.85, 0.6, 0.95, 0.45, 0.75, 0.55, 0.8];

export interface MicrophoneModalProps {
  open: boolean;
  /** Current microphone/session status. */
  status: MicStatus;
  /** Optional override for the headline (defaults per status). */
  title?: string;
  /** Optional override for the subtitle (defaults per status). */
  subtitle?: string;
  /** Called when the user dismisses or Escape is pressed. */
  onClose: () => void;
  className?: string;
}

/**
 * MicrophoneModal - instant, unobtrusive status popup for speech surfaces.
 *
 * Opens the moment a session starts (voice practice, speaking mock, AI
 * interview) and reports live microphone state (Listening / Muted /
 * Processing) with an animated #2563EB + #2563EB equalizer wave.
 */
export function MicrophoneModal({ open, status, title, subtitle, onClose, className }: MicrophoneModalProps) {
  const copy = STATUS_COPY[status];
  const isProcessing = status === "processing";
  const muted = status === "muted";

  const StatusIcon = muted ? MicOff : isProcessing ? AudioLines : Mic;
  const iconColor = muted ? "bg-slate-100 text-slate-400" : isProcessing ? "bg-[#2563EB]/10 text-[#2563EB]" : "bg-[#2563EB]/10 text-[#2563EB]";
  const ringColor = muted ? "ring-slate-200" : isProcessing ? "ring-[#2563EB]/30" : "ring-[#2563EB]/30";
  const waveColor = muted ? "bg-slate-300" : isProcessing ? "bg-[#2563EB]" : "bg-[#2563EB]";

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      className={className}
    >
      <div className="flex flex-col items-center text-center py-3" role="status" aria-live="polite">
        {/* Avatar ring + equalizer wave */}
        <div className={cn("relative mb-5 flex h-20 w-20 items-center justify-center rounded-2xl ring-1", iconColor, ringColor)}>
          {status !== "processing" && (
            <span
              className={cn(
                "absolute inset-0 rounded-2xl animate-ping opacity-20",
                muted ? "bg-slate-200" : isProcessing ? "bg-[#2563EB]" : "bg-[#2563EB]",
              )}
              aria-hidden
            />
          )}
          <StatusIcon className={cn("h-8 w-8 relative", muted && "opacity-70")} aria-hidden />
        </div>

        {/* Animated equalizer bars */}
        <div className="flex h-10 w-full max-w-[220px] items-center justify-center gap-1.5" aria-hidden>
          {BARS.map((scale, i) => (
            <span
              key={i}
              className={cn("w-1.5 rounded-full origin-center mic-wave-bar", waveColor, muted ? "opacity-50" : "opacity-90")}
              style={{
                height: `${scale * 100}%`,
                animationDelay: `${i * 0.09}s`,
                animationPlayState: muted ? "paused" : "running",
              }}
            />
          ))}
        </div>

        {/* Status text */}
        <h3 className="mt-4 text-lg font-bold tracking-tight text-slate-900">{title || copy.title}</h3>
        <p className="mt-1.5 max-w-[280px] text-sm text-slate-600 leading-relaxed">
          {subtitle || copy.subtitle}
        </p>

        {/* Soft dismiss - the popup never blocks the session itself */}
        <button
          type="button"
          onClick={onClose}
          className="mt-5 text-xs font-semibold text-[#2563EB] transition-colors hover:text-[#2563EB]/80"
        >
          Continue in background
        </button>
      </div>
    </Modal>
  );
}

export default MicrophoneModal;

"use client";
/**
 * CandidateStage - the candidate's half of the face-to-face stage.
 *
 * Desktop (md+): full side-by-side webcam tile with mic-driven waveform ring,
 * plus a warm avatar fallback when the camera is off or permission was denied.
 *
 * Mobile (<768px): a compact picture-in-picture "You" circle floating in the
 * stage corner (top-right) while the animated Sphere logo owns the center.
 *
 * The live interim transcript mirror stays screen-reader-only here; the
 * visible real-time "You" transcript bar lives in VideoInterviewRoom, docked
 * below the stage. Speech capture itself runs unchanged in the background.
 */

import { useEffect, useRef, useState } from 'react';
import { VideoOff } from 'lucide-react';
import { acquirePreviewStream, stopStream } from './mediaHelpers';
import { cn } from '@/lib/cn';

export interface CandidateStageProps {
  cameraOn: boolean;
  /** Smoothed mic amplitude 0..1 from the hands-free engine. */
  micLevel: number;
  /** True while the engine holds the floor open for the candidate. */
  listening: boolean;
  /** Hidden-from-sight live transcript (screen readers only). */
  liveTranscript: string;
}

function WaveformBars({ level, listening }: { level: number; listening: boolean }) {
  const bars = [0.75, 1, 0.6, 0.9, 0.5];
  const drive = listening ? Math.max(level, 0.08) : 0.12;
  return (
    <div aria-hidden className="flex items-end gap-1 h-8">
      {bars.map((base, i) => (
        <span
          key={i}
          className={cn('waveform-bar w-1.5 rounded-full bg-emerald-400/90', !listening && 'bg-emerald-400/40')}
          style={{
            height: `${Math.max(6, 30 * base * Math.max(drive, 0.12))}px`,
            animationDelay: `${i * 120}ms`,
            transition: 'height 120ms ease-out',
          }}
        />
      ))}
    </div>
  );
}

export default function CandidateStage({ cameraOn, micLevel, listening, liveTranscript }: CandidateStageProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (cameraOn) {
      acquirePreviewStream({ video: true }).then((stream) => {
        if (cancelled) {
          stopStream(stream);
          return;
        }
        if (!stream) {
          setFailed(true);
          return;
        }
        setFailed(false);
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => undefined);
        }
      });
    } else {
      stopStream(streamRef.current);
      streamRef.current = null;
    }
    return () => {
      cancelled = true;
      stopStream(streamRef.current);
      streamRef.current = null;
    };
  }, [cameraOn]);

  const initials = 'You';
  return (
    <div
      className={cn(
        // Mobile PiP: compact floating "You" circle anchored stage top-right.
        'absolute right-3 top-3 z-20 sm:right-4 sm:top-4',
        // Desktop: returns to the side-by-side flex flow.
        'md:relative md:right-auto md:top-auto',
        'flex flex-col items-center',
      )}
    >
      <div
        className={cn(
          'relative overflow-hidden rounded-full transition-all duration-300',
          // Spec PiP size on mobile (<768px); full frosted stage tile on md+.
          'h-16 w-16 border-2 bg-white/90 shadow-[0_8px_24px_rgba(99,102,241,0.18)]',
          'md:h-48 md:w-48 md:border-4 md:border-white/95 md:shadow-[0_12px_36px_rgba(99,102,241,0.14)] lg:h-56 lg:w-56',
          listening
            ? 'border-emerald-400 ring-4 ring-emerald-400/20'
            : 'border-indigo-200 ring-2 ring-indigo-100/80',
        )}
      >
        {cameraOn && !failed ? (
          <video
            ref={videoRef}
            muted
            playsInline
            autoPlay
            className="h-full w-full object-cover -scale-x-100"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-indigo-50/90 via-purple-50/75 to-white/95">
            {cameraOn && failed ? <VideoOff className="hidden md:block h-6 w-6 text-[#64748B]" aria-hidden /> : null}
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] via-[#6D28D9] to-[#D946EF] shadow-md md:h-20 md:w-20">
              <span className="text-xs font-extrabold text-white md:text-2xl">{initials}</span>
            </div>
          </div>
        )}
      </div>

      {/* Mic-reactive waveform ring (desktop tile only - the PiP circle stays minimal) */}
      <div className="mt-3 hidden md:block">
        <WaveformBars level={micLevel} listening={listening} />
      </div>

      <span className="mt-1.5 hidden rounded-full bg-white/90 border border-indigo-100 px-3 py-0.5 text-xs font-bold text-[#0F172A] shadow-2xs md:inline-block">
        You
      </span>

      {/* Background speech-to-text runs invisibly; this is the a11y mirror. */}
      <p aria-live="polite" className="sr-only">
        {liveTranscript}
      </p>
    </div>
  );
}

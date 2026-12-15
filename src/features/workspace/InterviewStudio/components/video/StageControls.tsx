"use client";
/**
 * StageControls - the only chrome on the interview stage.
 *
 * Exactly three things live here, per the hands-free contract: the status
 * pill (engine phase), the camera toggle, and End Interview. No mic button,
 * no send button, no transcript panel.
 */

import { Video, VideoOff, PhoneOff } from 'lucide-react';
import { cn } from '@/lib/cn';
import { VOICE_PHASE_COPY, type VoicePhase } from './useHandsFreeVoice';

export interface StageControlsProps {
  phase: VoicePhase;
  cameraOn: boolean;
  onToggleCamera: () => void;
  onEnd: () => void;
  endDisabled?: boolean;
}

const PILL_STYLE: Record<VoicePhase, { wrapper: string; dot: string }> = {
  IDLE: { wrapper: 'bg-indigo-50/80 text-[#475569]', dot: 'bg-slate-400' },
  AI_SPEAKING: { wrapper: 'bg-purple-100/75 text-[#6D28D9]', dot: 'bg-[#6D28D9] animate-pulse' },
  PLAYBACK_COOLDOWN: { wrapper: 'bg-indigo-50 text-[#2563EB]', dot: 'bg-[#2563EB] animate-pulse' },
  USER_LISTENING: { wrapper: 'bg-emerald-100/80 text-emerald-700', dot: 'bg-emerald-600 animate-pulse' },
  AUTO_SUBMITTING: { wrapper: 'bg-indigo-50 text-[#2563EB]', dot: 'bg-[#2563EB] animate-pulse' },
  AI_THINKING: { wrapper: 'bg-purple-100/75 text-[#6D28D9]', dot: 'bg-[#8B5CF6] animate-pulse' },
  CLOSED: { wrapper: 'bg-indigo-50/70 text-[#64748B]', dot: 'bg-slate-400' },
};

export default function StageControls({
  phase,
  cameraOn,
  onToggleCamera,
  onEnd,
  endDisabled,
}: StageControlsProps) {
  const style = PILL_STYLE[phase] ?? PILL_STYLE.IDLE;
  return (
    // Stacks vertically on narrow phones (320px+) so the status pill and the
    // action buttons never clip, then becomes a single pill bar from sm up.
    <div className="pointer-events-auto flex w-full max-w-xl flex-col gap-2 rounded-[24px] border border-white/90 bg-white/90 backdrop-blur-md p-2.5 shadow-[0_8px_30px_rgba(99,102,241,0.10)] sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:rounded-full sm:p-2 sm:pl-4">
      {/* Status pill */}
      <div
        className={cn(
          'flex min-w-0 w-full sm:w-auto items-center gap-2.5 rounded-full px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors',
          style.wrapper,
        )}
        role="status"
        aria-live="polite"
      >
        <span className={cn('inline-block h-2 w-2 shrink-0 rounded-full', style.dot)} />
        <span className="truncate">{VOICE_PHASE_COPY[phase]}</span>
      </div>

      {/* Camera toggle + End Interview */}
      <div className="flex w-full sm:w-auto items-stretch sm:items-center gap-2">
        <button
          type="button"
          onClick={onToggleCamera}
          aria-pressed={cameraOn}
          aria-label={cameraOn ? 'Turn camera off' : 'Turn camera on'}
          className={cn(
            'flex flex-1 sm:flex-none h-11 sm:h-10 items-center justify-center gap-2 rounded-full px-4 text-xs sm:text-sm font-semibold transition-all shrink-0 cursor-pointer border',
            cameraOn
              ? 'bg-indigo-50 text-indigo-700 border-indigo-100 hover:bg-indigo-100/80'
              : 'bg-rose-100/85 text-rose-700 border-rose-200 hover:bg-rose-200/80',
          )}
        >
          {cameraOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
          <span className="sm:hidden">{cameraOn ? 'Camera On' : 'Camera Off'}</span>
        </button>

        {/* End Interview in Soft Rose Pill */}
        <button
          type="button"
          onClick={onEnd}
          disabled={endDisabled}
          className={cn(
            'flex flex-1 sm:flex-none items-center justify-center gap-2 rounded-full bg-rose-100 text-rose-700 border border-rose-200 px-4 sm:px-5 h-11 sm:h-10 text-xs sm:text-sm font-bold transition-all hover:bg-rose-200/85 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer',
          )}
        >
          <PhoneOff className="h-4 w-4" />
          End Interview
        </button>
      </div>
    </div>
  );
}

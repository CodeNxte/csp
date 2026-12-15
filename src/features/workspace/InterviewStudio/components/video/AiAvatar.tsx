"use client";

import { cn } from '@/lib/cn';
import type { VoicePhase } from './useHandsFreeVoice';
import { SphereAvatar, type SphereAvatarState } from '@/components/voice/SphereAvatar';

export interface AiAvatarProps {
  phase: VoicePhase;
  /** Name shown in the tile label. */
  name: string;
  /** Role line shown under the name. */
  role?: string;
  className?: string;
}

function mapPhaseToState(phase: VoicePhase): SphereAvatarState {
  switch (phase) {
    case 'USER_LISTENING':
      return 'listening';
    case 'AI_THINKING':
    case 'AUTO_SUBMITTING':
      return 'thinking';
    case 'AI_SPEAKING':
      return 'speaking';
    case 'CLOSED':
      return 'paused';
    case 'PLAYBACK_COOLDOWN':
    case 'IDLE':
    default:
      return 'idle';
  }
}

export default function AiAvatar({ phase, name, role, className }: AiAvatarProps) {
  const avatarState = mapPhaseToState(phase);
  const speaking = avatarState === 'speaking';
  const listening = avatarState === 'listening';
  const thinking = avatarState === 'thinking';

  return (
    <div className={cn('relative flex flex-col items-center justify-center', className)}>
      <SphereAvatar
        state={avatarState}
        size="xl"
        showStatusPill={true}
        showSoundWaves={true}
      />

      {/* Name plate */}
      <div className="mt-4 flex flex-col items-center gap-1 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white/90 px-3.5 py-1 shadow-2xs">
          <span
            className={cn(
              'inline-block h-2 w-2 rounded-full transition-colors',
              speaking
                ? 'bg-[#6D28D9] animate-pulse'
                : listening
                ? 'bg-emerald-500 animate-pulse'
                : thinking
                ? 'bg-[#2563EB] animate-spin'
                : 'bg-slate-300',
            )}
          />
          <span className="text-sm font-bold text-[#0F172A] tracking-wide">{name}</span>
        </div>
        {role && <span className="text-xs text-[#64748B] font-medium">{role}</span>}
      </div>
    </div>
  );
}

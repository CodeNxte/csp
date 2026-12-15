"use client";

/**
 * AI Voice Settings — pick the voice Sphere speaks with.
 *
 *  - Voice: 8 official voices with one-shot live preview ("Test Voice").
 *  - Connection quality is handled automatically and silently by Sphere
 *    (best engine + two automatic backups) — nothing technical is shown here.
 *  - Persisted via VoiceSettingsContext (localStorage + shared app state).
 */

import { useState } from 'react';
import { AudioLines, Play, Square, Check, RotateCcw, Mic } from 'lucide-react';
import toast from 'react-hot-toast';
import { CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { geminiTtsPlayer } from '@/lib/gemini-live/gemini-tts-player';
import { useVoiceSettings } from '@/lib/gemini-live/VoiceSettingsContext';
import { GEMINI_VOICES, type GeminiVoiceName } from '@/lib/gemini-live/models';
import { cn } from '@/lib/cn';

const PREVIEW_SENTENCE =
  'Hello! This is your CareerSphere AI voice. I am here to help you practice, prepare, and grow.';

export function VoiceTab() {
  const { settings, setVoiceName, resetSettings } = useVoiceSettings();
  const [previewingVoice, setPreviewingVoice] = useState<GeminiVoiceName | null>(null);

  const previewVoice = async (voice: GeminiVoiceName) => {
    if (previewingVoice) {
      geminiTtsPlayer.stop();
      setPreviewingVoice(null);
      if (previewingVoice === voice) return;
    }
    setPreviewingVoice(voice);
    try {
      await geminiTtsPlayer.speak(PREVIEW_SENTENCE, voice);
    } catch {
      toast.error('Voice preview failed. Check your connection and try again.');
    } finally {
      setPreviewingVoice(null);
    }
  };

  const selectVoice = (voice: GeminiVoiceName) => {
    setVoiceName(voice);
    toast.success(`${voice} is now Sphere's voice`, { icon: '🎙️' });
  };

  return (
    <div className="space-y-6">
      {/* Sphere voice selection */}
      <div className="rounded-[20px] border border-indigo-100/80 bg-indigo-50/45 p-5">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] to-[#8B5CF6] text-white shadow-sm">
              <AudioLines className="h-5 w-5" />
            </span>
            <div>
              <CardTitle className="text-base font-extrabold text-[#0F172A]">AI Voice Settings (Sphere Voice)</CardTitle>
              <p className="text-xs text-[#475569]">
                Sphere speaks with this voice everywhere: Voice Practice, Live Call, Mock Interview &amp; AI Coaching.
              </p>
            </div>
          </div>
          <Badge color="info">{settings.voiceName}</Badge>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {GEMINI_VOICES.map((voice) => {
            const selected = settings.voiceName === voice.name;
            const previewing = previewingVoice === voice.name;
            return (
              <div
                key={voice.name}
                className={cn(
                  'flex items-center gap-3 rounded-2xl border bg-white/95 p-3.5 transition-all duration-200',
                  selected
                    ? 'border-indigo-400 ring-2 ring-indigo-500/20 shadow-[0_6px_20px_rgba(99,102,241,0.1)]'
                    : 'border-indigo-100/80 hover:border-indigo-200',
                )}
              >
                <button
                  type="button"
                  onClick={() => selectVoice(voice.name)}
                  className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                  aria-pressed={selected}
                >
                  <span
                    className={cn(
                      'flex h-9 w-9 shrink-0 items-center justify-center rounded-full',
                      selected
                        ? 'bg-gradient-to-br from-[#2563EB] to-[#6D28D9] text-white'
                        : 'bg-indigo-50 text-[#4F46E5]',
                    )}
                  >
                    {selected ? <Check className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 text-sm font-bold text-[#0F172A]">
                      {voice.label}
                      {voice.isDefault && (
                        <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-600">
                          Default
                        </span>
                      )}
                    </span>
                    <span className="block truncate text-xs text-[#64748B]">{voice.description}</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => previewVoice(voice.name)}
                  className={cn(
                    'flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors',
                    previewing
                      ? 'border-indigo-200 bg-indigo-50 text-[#2563EB]'
                      : 'border-indigo-100 text-[#64748B] hover:border-indigo-300 hover:text-[#2563EB]',
                  )}
                  aria-label={`Test ${voice.label} voice`}
                  title="Test Voice"
                >
                  {previewing ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                </button>
              </div>
            );
          })}
        </div>

        {/* Connection quality note (technical routing stays invisible) */}
        <p className="mt-4 flex items-start gap-2 text-[11px] text-[#475569]">
          <span className="mt-1 flex h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
          <span>
            Sphere automatically selects the clearest available voice stream — your chosen voice and preferences persist across modules.
          </span>
        </p>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => {
            resetSettings();
            toast.success("Sphere's voice reset to default");
          }}
          className="flex cursor-pointer items-center gap-2 rounded-full border border-indigo-100 bg-white/90 px-4 py-2 text-xs font-semibold text-[#475569] transition-colors hover:bg-indigo-50 hover:text-[#0F172A]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset to defaults
        </button>
      </div>
    </div>
  );
}

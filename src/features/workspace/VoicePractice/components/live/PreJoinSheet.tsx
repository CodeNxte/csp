"use client";
import { useEffect, useState } from 'react';
import { Mic, Volume2, PhoneCall, RefreshCw, Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { geminiTtsPlayer } from '@/lib/gemini-live/gemini-tts-player';
import { SphereAvatar } from '@/components/voice/SphereAvatar';

export type MicPermission = 'probing' | 'granted' | 'denied' | 'unavailable';

export interface PreJoinResult {
  mic: MicPermission;
}

export interface PreJoinSheetProps {
  onJoin: (result: PreJoinResult) => void;
  joining?: boolean;
}

/** Probe mic access directly; tracks are stopped immediately after. */
async function probeMicPermission(): Promise<MicPermission> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    return 'unavailable';
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((t) => t.stop());
    return 'granted';
  } catch (err) {
    if (err instanceof DOMException && (err.name === 'NotAllowedError' || err.name === 'SecurityError')) {
      return 'denied';
    }
    return 'unavailable';
  }
}

export default function PreJoinSheet({ onJoin, joining }: PreJoinSheetProps) {
  const [mic, setMic] = useState<MicPermission>('probing');
  const [runId, setRunId] = useState(0);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setMic('probing');
      const r = await probeMicPermission();
      if (!cancelled) setMic(r);
    })();
    return () => {
      cancelled = true;
    };
  }, [runId]);

  const blocked = mic === 'denied' || mic === 'unavailable';

  const testSpeaker = () => {
    setTesting(true);
    geminiTtsPlayer
      .speak('Hi! This is how I will sound on our call.')
      .catch(() => {})
      .finally(() => setTesting(false));
  };

  return (
    <div className="max-w-xl mx-auto space-y-6 fade-in py-4">
      <div className="flex justify-center pt-1">
        <SphereAvatar state="idle" size="md" showStatusPill={false} showSoundWaves={false} />
      </div>

      <div className="text-center">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] tracking-tight">Call Sphere, your speaking partner</h2>
        <p className="text-sm font-medium text-[#475569] mt-2 leading-relaxed">
          Talk about anything — work, projects, or interviews. Interrupt anytime while real-time grammar coaching helps inline.
        </p>
      </div>

      <div className="rounded-[20px] bg-white/90 backdrop-blur-md border border-white/90 p-6 sm:p-7 shadow-[0_8px_30px_rgba(99,102,241,0.06)] space-y-4">
        <div className="flex items-center justify-between py-2 border-b border-indigo-100/70">
          <span className="flex items-center gap-2.5 text-sm font-bold text-[#0F172A]">
            <Mic className="w-4 h-4 text-[#2563EB]" aria-hidden /> Microphone Input
          </span>
          {mic === 'probing' ? (
            <Loader2 className="w-4 h-4 animate-spin text-[#64748B]" aria-label="Checking microphone" />
          ) : mic === 'granted' ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-100/80 px-3 py-0.5 rounded-full">
              <CheckCircle2 className="w-3.5 h-3.5" /> Ready
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 bg-rose-100/80 px-3 py-0.5 rounded-full">
              <XCircle className="w-3.5 h-3.5" /> {mic === 'denied' ? 'Blocked' : 'Unavailable'}
            </span>
          )}
        </div>
        <div className="flex items-center justify-between py-2 border-b border-indigo-100/70">
          <span className="flex items-center gap-2.5 text-sm font-bold text-[#0F172A]">
            <Volume2 className="w-4 h-4 text-[#6D28D9]" aria-hidden /> Live Voice Engine
          </span>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 bg-indigo-50 px-3 py-0.5 rounded-full">
            <CheckCircle2 className="w-3.5 h-3.5" /> Sphere AI · Full-duplex
          </span>
        </div>
        <div className="pt-1 flex justify-between items-center">
          <button
            type="button"
            onClick={() => setRunId((i) => i + 1)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2563EB] hover:underline cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Re-run checks
          </button>
          <Button
            variant="secondary"
            size="xs"
            pill
            onClick={testSpeaker}
            disabled={testing}
          >
            <Volume2 className="w-3.5 h-3.5 mr-1 text-[#2563EB]" /> {testing ? 'Testing Audio…' : 'Hear Sphere’s Voice'}
          </Button>
        </div>
      </div>

      {blocked ? (
        <div role="alert" className="px-5 py-4 rounded-2xl bg-rose-50/90 border border-rose-200 text-xs font-semibold text-rose-700">
          {mic === 'denied'
            ? 'Live Speaking needs microphone access — Sphere cannot hear you without it. Enable the mic in your browser settings and re-run the checks.'
            : 'No microphone was found on this device. Connect or enable a microphone and re-run the checks.'}
        </div>
      ) : (
        <Button
          size="lg"
          variant="gradient"
          pill
          fullWidth
          isLoading={joining}
          onClick={() => onJoin({ mic })}
          className="h-12"
        >
          <PhoneCall className="w-4 h-4 mr-2" />
          {joining ? 'Connecting to Room…' : 'Start Live Speaking Call'}
        </Button>
      )}
      <p className="text-xs text-[#64748B] font-medium text-center">
        Only text transcripts are saved for analysis — audio is never stored.
      </p>
    </div>
  );
}

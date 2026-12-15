"use client";
import { Loader2, Mic, Quote } from 'lucide-react';
import { sanitizeEnglishTranscript } from '@/lib/english-only';

/**
 * LiveTranscriptPanel — an independent, presentational UI layer that shows the
 * recognized speech below a voice-practice surface.
 *
 * CRITICAL CONTRACT: this panel is display-only. It must never receive (and
 * never influence) any scoring state. Vocabulary recognition, validation and
 * automatic-tick logic are entirely independent of what this panel renders —
 * scoring code may ignore the panel's existence completely.
 */

export type TranscriptStatus = 'idle' | 'listening' | 'processing' | 'done';

interface LiveTranscriptPanelProps {
  status: TranscriptStatus;
  /** Committed/final transcript text (finalRef or the settled ASR result). */
  text: string;
  /** In-flight partial text while listening (browser interim results). */
  interim?: string;
  /** Optional hint, e.g. which ASR engine produced the text. */
  engineHint?: string;
}

const STATUS_COPY: Record<TranscriptStatus, string> = {
  idle: 'Idle',
  listening: 'Listening',
  processing: 'Processing',
  done: 'Final',
};

export function LiveTranscriptPanel({ status, text, interim, engineHint }: LiveTranscriptPanelProps) {
  const cleanText = sanitizeEnglishTranscript(text);
  const cleanInterim = sanitizeEnglishTranscript(interim ?? '');
  const hasText = Boolean(cleanText.trim() || cleanInterim.trim());

  return (
    <div
      className="mt-4 rounded-2xl border border-slate-200 bg-white/70 px-4 py-3"
      data-testid="live-transcript-panel"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
          <Quote className="w-3.5 h-3.5 text-slate-400" aria-hidden />
          Live transcription
        </p>
        <span className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500" role="status">
          {status === 'listening' && (
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" aria-hidden />
          )}
          {status === 'processing' && <Loader2 className="w-3 h-3 animate-spin text-[#2563EB]" aria-hidden />}
          {status === 'done' && !hasText && <Mic className="w-3 h-3 text-slate-400" aria-hidden />}
          {STATUS_COPY[status]}
          {engineHint ? <span className="text-slate-400">· {engineHint}</span> : null}
        </span>
      </div>

      <div aria-live="polite" role="log" className="min-h-[28px] mt-1.5">
        {status === 'idle' && !hasText && (
          <p className="text-sm text-slate-400">Your speech will appear here as text once you start speaking.</p>
        )}

        {status === 'processing' && !hasText && (
          <p className="text-sm text-slate-500">Processing your speech…</p>
        )}

        {status === 'done' && !hasText && (
          <p className="text-sm text-slate-400">Nothing was recognized in the last attempt.</p>
        )}

        {hasText && (
          <p className="text-sm leading-relaxed">
            <span className="text-slate-800">{cleanText}</span>
            {cleanInterim ? (
              <span className="text-slate-400 italic"> {cleanInterim}</span>
            ) : null}
          </p>
        )}

        {status === 'listening' && !hasText && (
          <p className="text-sm text-slate-500">Listening…</p>
        )}
      </div>
    </div>
  );
}

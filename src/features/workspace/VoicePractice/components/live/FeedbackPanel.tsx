"use client";
import { Volume2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { geminiTtsPlayer } from '@/lib/gemini-live/gemini-tts-player';

/** Categories of spoken-language error the coach can flag. */
export type CorrectionErrorType =
  | 'tense'
  | 'agreement'
  | 'article'
  | 'preposition'
  | 'grammar'
  | 'structure'
  | 'clarity';

/** When notes become visible. */
export type FeedbackMode = 'turn' | 'end';

export interface Correction {
  /** Stable id used for selection. */
  flagId: string;
  /** What the user actually said. */
  original: string;
  /** Description of mistake detected. */
  mistake?: string;
  /** The grammatically corrected wording. */
  corrected: string;
  /** Why the correction is better. */
  explanation?: string;
  /** More natural or professional alternative. */
  naturalAlternative?: string;
  errorType: CorrectionErrorType;
  /** e.g. "Turn 3". */
  turnLabel?: string;
  turnSentence?: string;
}

export interface FeedbackPanelProps {
  corrections: Correction[];
  mode: FeedbackMode;
  onModeChange: (mode: FeedbackMode) => void;
  /** Id of the currently highlighted note. */
  selectedFlagId?: string | null;
  onFlagClick?: (correction: Correction) => void;
}

const MODES: Array<{ id: FeedbackMode; label: string }> = [
  { id: 'turn', label: 'After each turn' },
  { id: 'end', label: 'End only' },
];

const TYPE_STYLES: Record<CorrectionErrorType, string> = {
  tense: 'bg-[#EFF6FF] text-[#2563EB] border-[#BFDBFE]/80',
  agreement: 'bg-[#EFF6FF] text-[#2563EB] border-[#EFF6FF]/80',
  article: 'bg-slate-100 text-slate-600 border-slate-200',
  preposition: 'bg-slate-100 text-slate-600 border-slate-200',
  grammar: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]/80',
  structure: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]/80',
  clarity: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]/80',
};

function playSentenceAudio(text: string) {
  void geminiTtsPlayer.speak(text).catch(() => toast.error('Could not play audio'));
}

export default function FeedbackPanel({ corrections, mode, onModeChange, selectedFlagId, onFlagClick }: FeedbackPanelProps) {
  return (
    <div className="flex-1 min-h-0 flex flex-col">
      <div className="flex-none px-4 py-3 border-b border-[#E2E8F0] bg-slate-50/70">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-bold text-slate-900">Live Notes &amp; Corrections</span>
          <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#2563EB] border border-[#EFF6FF]/60 font-bold">
            {corrections.length} notes
          </span>
        </div>
        <div className="flex rounded-xl border border-slate-200 bg-white p-0.5 mt-2.5 shadow-xs" role="group" aria-label="Feedback mode">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onModeChange(m.id)}
              aria-pressed={mode === m.id}
              className={`flex-1 px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
                mode === m.id
                  ? 'bg-[#2563EB] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3">
        {mode === 'end' && (
          <p className="text-xs text-slate-500 italic px-1">Notes will appear in your end-of-call report - just talk naturally.</p>
        )}
        {mode === 'turn' && corrections.length === 0 && (
          <p className="text-xs text-slate-500 italic px-1">Sentence-level grammar corrections and suggestions will appear here after you finish speaking each turn.</p>
        )}
        {(mode === 'end' ? [] : corrections).map((c) => (
          <div
            key={c.flagId}
            onClick={() => onFlagClick?.(c)}
            className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer shadow-xs ${
              selectedFlagId === c.flagId
                ? 'border-2 border-[#2563EB] bg-[#EFF6FF]/30 ring-2 ring-[#2563EB]/15'
                : 'border-[#E2E8F0] bg-[#FFFFFF] hover:border-[#2563EB]/40'
            }`}
          >
            <div className="flex items-start justify-between gap-2 mb-2">
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border uppercase tracking-wider ${TYPE_STYLES[c.errorType] || 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                {c.errorType}
              </span>
              <div className="flex items-center gap-1.5">
                {c.turnLabel && <span className="text-[10px] font-medium text-slate-400">{c.turnLabel}</span>}
                <button
                  type="button"
                  title="Listen to corrected sentence"
                  onClick={(e) => {
                    e.stopPropagation();
                    playSentenceAudio(c.naturalAlternative || c.corrected);
                  }}
                  className="p-1 rounded-lg text-slate-400 hover:text-[#2563EB] hover:bg-[#EFF6FF] transition-colors"
                  aria-label="Listen to correction"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* 1. What you said */}
            <div className="text-xs text-slate-900 mt-1">
              <span className="font-bold text-red-600">What you said: </span>
              <span className="text-red-500 line-through">“{c.original}”</span>
            </div>

            {/* 2. Grammar mistake detected */}
            {c.mistake && (
              <div className="text-xs text-slate-600 mt-1">
                <span className="font-semibold text-[#1D4ED8]">Mistake: </span>
                {c.mistake}
              </div>
            )}

            {/* 3. Corrected sentence */}
            <div className="text-xs text-slate-900 mt-1.5">
              <span className="font-bold text-[#1D4ED8]">Correction: </span>
              <span className="font-medium text-slate-800">“{c.corrected}”</span>
            </div>

            {/* 4. Why it is better */}
            {c.explanation && (
              <p className="text-[11px] text-slate-600 mt-1.5 bg-slate-50 p-2 rounded-xl border border-slate-200/70 leading-relaxed">
                <span className="font-bold text-slate-700">Why: </span>
                {c.explanation}
              </p>
            )}

            {/* 5. More natural alternative */}
            {c.naturalAlternative && c.naturalAlternative !== c.corrected && (
              <div className="text-xs text-[#2563EB] mt-2 font-medium">
                <span className="font-bold">Natural alternative: </span>
                <span>“{c.naturalAlternative}”</span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

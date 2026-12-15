"use client";
/**
 * PronunciationPractice - lets users practice saying difficult words from
 * their actual transcript. Reference playback uses the one-shot Gemini TTS
 * player; the user's attempt is captured by a short-lived Gemini Live
 * listening session (inputTranscription) and scored locally against the
 * target with the phonetic matcher.
 *
 * Distinct controls:
 * - Listen / Hear Word: plays target pronunciation only, never triggers recording,
 *   never overwrites user's existing attempt.
 * - Record / Pronounce: opens a listen-only Gemini Live session; the attempt is
 *   finalized on turn completion (or the fail-safe timer) and scored.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLatest } from '@/lib/gemini-live/useLatest';
import { Mic, Speaker, Volume2, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { geminiTtsPlayer } from '@/lib/gemini-live/gemini-tts-player';
import { GeminiLiveVoiceEngine } from '@/lib/gemini-live/GeminiLiveVoiceEngine';
import { matchesPronunciation } from '@/lib/voice/pronunciation-matcher';
import { isUsableEnglishTranscript, sanitizeEnglishTranscript } from '@/lib/voice/transcript-validation';
import { ENGLISH_ONLY_INSTRUCTION } from '@/lib/english-only';
import { scorePronunciation, type PronunciationScore } from '@/features/workspace/VoicePractice/components/pronunciation';

interface PronunciationPracticeProps {
  words: string[];
}

interface AttemptRecord {
  spoken: string;
  score: PronunciationScore;
}

const LISTEN_INSTRUCTION =
  `You are a pronunciation drill listener. Transcribe exactly what the user says and stay silent - never speak or reply. ${ENGLISH_ONLY_INSTRUCTION}`;

/** Max capture window per attempt (mirrors the old recognizer's turn limit). */
const ATTEMPT_FAIL_SAFE_MS = 15_000;

export default function PronunciationPractice({ words }: PronunciationPracticeProps) {
  const [practicing, setPracticing] = useState<string | null>(null);
  const [hearing, setHearing] = useState<string | null>(null);
  const [attempts, setAttempts] = useState<Record<string, AttemptRecord>>({});

  const engineRef = useRef<GeminiLiveVoiceEngine | null>(null);
  const utteranceRef = useRef('');
  const practicingRef = useRef<string | null>(null);
  const failSafeRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);
  const finishRef = useLatest<() => void>(() => {});

  /**
   * Close the listening session and score the captured utterance against the
   * target word. Guarded so onTurnComplete/onError double-fires are no-ops.
   */
  const finishPractice = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engineRef.current = null;
    if (failSafeRef.current) {
      clearTimeout(failSafeRef.current);
      failSafeRef.current = null;
    }
    engine.stop();
    const word = practicingRef.current;
    practicingRef.current = null;
    const spoken = sanitizeEnglishTranscript(utteranceRef.current);
    utteranceRef.current = '';
    if (isMountedRef.current) setPracticing(null);
    if (!word) return;

    // Reject wrong-locale/non-Latin transcripts (kept transcript-validation guard).
    if (spoken && isUsableEnglishTranscript(spoken)) {
      const base = scorePronunciation(word, spoken);
      // Phonetic matcher tolerates en-IN accent variants the LCS scorer misses.
      const phonetic = matchesPronunciation(spoken, word);
      const score: PronunciationScore = { ...base, accuracy: Math.max(base.accuracy, phonetic.score) };
      setAttempts((prev) => ({ ...prev, [word]: { spoken, score } }));
    } else if (spoken) {
      const score = scorePronunciation(word, '');
      setAttempts((prev) => ({ ...prev, [word]: { spoken, score } }));
    }
    // Empty capture → no attempt row; the user can simply try again.
  }, []);

  // Bridge the latest finish handler into the ref the engine callbacks capture.
  useEffect(() => {
    finishRef.current = finishPractice;
  });

  const stopPractice = useCallback(() => {
    finishRef.current();
  }, []);

  const hearWord = useCallback((word: string) => {
    // Stop any active mic session so reference audio isn't captured as user speech
    finishRef.current();
    setHearing(word);
    geminiTtsPlayer
      .speak(word)
      .catch(() => {})
      .finally(() => {
        if (isMountedRef.current) setHearing(null);
      });
  }, []);

  const startPractice = useCallback((word: string) => {
    // Stop reference playback and any previous session before recording.
    geminiTtsPlayer.stop();
    setHearing(null);
    practicingRef.current = word;
    utteranceRef.current = '';
    setPracticing(word);

    const engine = new GeminiLiveVoiceEngine({
      taskType: 'HIGH_STABILITY',
      systemInstruction: LISTEN_INSTRUCTION,
      onTranscript: (t) => {
        if (t.sender !== 'user') return;
        const piece = sanitizeEnglishTranscript(t.text ?? '');
        if (!piece) return;
        const acc = utteranceRef.current;
        utteranceRef.current = !acc || acc.endsWith(' ') || piece.startsWith(' ') ? acc + piece : `${acc} ${piece}`;
      },
      onTurnComplete: () => finishRef.current(),
      onError: () => finishRef.current(),
      onLog: () => {},
    });
    engineRef.current = engine;

    // Fail-safe: never leave a session open if the model never completes.
    failSafeRef.current = setTimeout(() => finishRef.current(), ATTEMPT_FAIL_SAFE_MS);

    engine.start().catch(() => {
      finishRef.current();
    });
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      geminiTtsPlayer.stop();
      if (failSafeRef.current) clearTimeout(failSafeRef.current);
      if (engineRef.current) {
        engineRef.current.stop();
        engineRef.current = null;
      }
    };
  }, []);

  if (!words || words.length === 0) return null;

  return (
    <Card className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] shadow-xs p-5">
      <div className="flex items-center gap-2 mb-2">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
          <Speaker className="w-4 h-4" />
        </div>
        <h3 className="font-bold text-slate-900 text-sm">Pronunciation Practice</h3>
      </div>
      <p className="text-xs text-slate-500 mb-4">
        From your actual speech - hear the target pronunciation repeatedly, then practice saying each word aloud.
      </p>
      <div className="space-y-3">
        {words.map((w, i) => {
          const attempt = attempts[w];
          return (
            <div key={i} className="p-3.5 rounded-xl border border-[#E2E8F0] bg-slate-50/50 space-y-2.5 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-slate-900">{w}</span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="xs"
                    disabled={hearing === w}
                    onClick={() => hearWord(w)}
                    className="text-xs gap-1 text-slate-600 hover:text-[#2563EB] hover:bg-[#EFF6FF]"
                    title={hearing === w ? 'Playing…' : 'Hear target pronunciation'}
                  >
                    {hearing === w ? (
                      <Volume2 className="w-3.5 h-3.5 animate-pulse text-[#2563EB]" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5" />
                    )}
                    <span>Listen</span>
                  </Button>
                  <Button
                    variant={practicing === w ? 'danger' : 'outline'}
                    size="xs"
                    onClick={practicing === w ? stopPractice : () => startPractice(w)}
                    className={practicing === w ? 'bg-red-600 text-white' : 'border-slate-200 text-slate-700 hover:border-[#2563EB]/40'}
                    title={practicing === w ? 'Stop practicing' : 'Pronounce aloud'}
                  >
                    <Mic className={`w-3.5 h-3.5 mr-1 ${practicing === w ? 'animate-pulse' : ''}`} />
                    <span>{practicing === w ? 'Recording…' : attempt ? 'Try Again' : 'Pronounce'}</span>
                  </Button>
                </div>
              </div>

              {attempt && (
                <div className="pt-2 border-t border-[#E2E8F0] text-xs flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <p className="text-[11px] text-slate-500">
                      Heard: <span className="font-semibold text-slate-800">“{attempt.spoken}”</span>
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {attempt.score.accuracy >= 80 ? (
                        <span className="text-[#2563EB] font-semibold flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 inline stroke-[2.5]" /> Great pronunciation!
                        </span>
                      ) : (
                        <span className="text-[#2563EB] font-medium">
                          Listen again and focus on clear enunciation.
                        </span>
                      )}
                    </p>
                  </div>
                  <Badge color={attempt.score.accuracy >= 80 ? 'green' : attempt.score.accuracy >= 50 ? 'yellow' : 'gray'} size="xs">
                    {attempt.score.accuracy}% accuracy
                  </Badge>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

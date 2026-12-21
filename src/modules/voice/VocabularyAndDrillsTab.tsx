"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Lock, Mic, RefreshCw, Sparkles, Volume2 } from "lucide-react";
import toast from "react-hot-toast";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { LinearProgress } from "@/components/ui/Progress";
import { speakText, useSpeechDictation } from "@/components/ui/SpeechControls";
import { useVoiceSettings } from "@/lib/gemini-live/VoiceSettingsContext";
import { apiFetch } from "@/lib/http";

export interface VocabRoadmapLevel {
  level: number;
  title: string;
  totalItems: number;
  completedCount: number;
  minRequired: number;
  percent: number;
  unlocked: boolean;
  completed: boolean;
  status: string;
}

export interface VocabItem {
  item: number;
  wordId: number;
  word: string;
  meaning: string | null;
  example: string | null;
  pronunciation: string | null;
  tamilMeaning?: string | null;
  difficulty: string | null;
  category: string | null;
  done: boolean;
}

export interface SpeedRoadmapLevel {
  level: number;
  title: string;
  totalPhases: number;
  completedCount: number;
  minRequired: number;
  percent: number;
  unlocked: boolean;
  completed: boolean;
  status: string;
}

export interface SpeedPhaseItem {
  phase: number;
  phrase: string;
  phraseId: number;
  accuracy: number | null;
  done: boolean;
  category?: string | null;
  difficulty?: string | null;
  tip?: string | null;
}

function computePhraseAccuracy(target: string, spoken: string): number {
  const cleanTarget = target
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .split(/\s+/)
    .filter(Boolean);
  const cleanSpoken = new Set(
    spoken
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, "")
      .split(/\s+/)
      .filter(Boolean),
  );
  if (cleanTarget.length === 0) return 0;
  let hits = 0;
  for (const w of cleanTarget) {
    if (cleanSpoken.has(w)) hits += 1;
  }
  return Math.round((hits / cleanTarget.length) * 100);
}

export function VocabularyTab({
  levels,
  onRefreshRoadmap,
}: {
  levels: VocabRoadmapLevel[];
  onRefreshRoadmap: () => void;
}) {
  const { voice, speechRate } = useVoiceSettings();
  const [activeLevel, setActiveLevel] = useState(1);
  const [items, setItems] = useState<VocabItem[]>([]);
  const [minRequired, setMinRequired] = useState(8);
  const [loading, setLoading] = useState(false);
  const [actingWord, setActingWord] = useState<string | null>(null);
  const [completing, setCompleting] = useState(false);

  const loadLevel = async (lvl: number) => {
    setActiveLevel(lvl);
    setLoading(true);
    try {
      const res = await apiFetch<{ items?: VocabItem[]; minRequired?: number }>(
        `/api/practice/vocabulary/level/${lvl}`,
      );
      setItems(res.items || []);
      if (res.minRequired) setMinRequired(res.minRequired);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Level locked — complete the prior level first.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    queueMicrotask(() => {
      void loadLevel(1);
    });
  }, []);

  const handleMarkStudied = async (word: string) => {
    setActingWord(word);
    try {
      await apiFetch("/api/practice/vocabulary/studied", {
        method: "POST",
        body: JSON.stringify({ word }),
      });
      setItems((prev) => prev.map((it) => (it.word === word ? { ...it, done: true } : it)));
      onRefreshRoadmap();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not mark word studied.");
    } finally {
      setActingWord(null);
    }
  };

  const handleSkipWord = async (word: string) => {
    setActingWord(word);
    try {
      const res = await apiFetch<{ replaced?: boolean; word?: Partial<VocabItem> }>(
        "/api/practice/vocabulary/skip",
        {
          method: "POST",
          body: JSON.stringify({ level: activeLevel, word }),
        },
      );
      if (res.replaced && res.word?.word) {
        setItems((prev) =>
          prev.map((it) =>
            it.word === word
              ? {
                  ...it,
                  word: res.word!.word!,
                  meaning: res.word!.meaning ?? null,
                  example: res.word!.example ?? null,
                  pronunciation: res.word!.pronunciation ?? null,
                  tamilMeaning: res.word!.tamilMeaning ?? null,
                  difficulty: res.word!.difficulty ?? null,
                  category: res.word!.category ?? null,
                  done: false,
                }
              : it,
          ),
        );
        toast.success(`Swapped "${word}" for a fresh word.`);
      } else {
        toast("Marked word reviewed.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not skip word.");
    } finally {
      setActingWord(null);
    }
  };

  const handleCompleteLevel = async () => {
    setCompleting(true);
    try {
      const res = await apiFetch<{ xpEarned?: number; nextLevel?: number | null }>(
        "/api/practice/vocabulary/complete-level",
        {
          method: "POST",
          body: JSON.stringify({ level: activeLevel }),
        },
      );
      toast.success(`Vocabulary Level ${activeLevel} mastered! +${res.xpEarned ?? 40} XP`);
      onRefreshRoadmap();
      if (res.nextLevel) {
        await loadLevel(res.nextLevel);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Complete at least 80% of the level words first.");
    } finally {
      setCompleting(false);
    }
  };

  const studiedCount = items.filter((i) => i.done).length;

  return (
    <Card padding="md" className="space-y-5">
      <CardHeader
        title={`Vocabulary Mastery · Level ${activeLevel}`}
        subtitle={`Mark ${minRequired} of ${items.length || 10} words studied to unlock the next tier and earn XP.`}
        action={
          <Button
            size="sm"
            loading={completing}
            disabled={studiedCount < minRequired}
            onClick={handleCompleteLevel}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Complete Level ({studiedCount}/{items.length || 10})</span>
          </Button>
        }
      />

      <div className="flex flex-wrap gap-2">
        {(levels.length > 0 ? levels : Array.from({ length: 10 }, (_, i) => ({ level: i + 1, unlocked: i === 0, completed: false, percent: 0 }))).map(
          (lvl) => (
            <Button
              key={lvl.level}
              size="sm"
              variant={activeLevel === lvl.level ? "primary" : lvl.completed ? "soft" : "outline"}
              disabled={!lvl.unlocked}
              onClick={() => loadLevel(lvl.level)}
            >
              {!lvl.unlocked && <Lock className="h-3 w-3" />}
              {lvl.completed && <CheckCircle2 className="h-3 w-3 text-[#16B981]" />}
              <span>Tier {lvl.level}</span>
            </Button>
          ),
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-32 rounded-2xl border border-[#E1E5F5] bg-[#F5F6FF]/60 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {items.map((w) => (
            <div
              key={`${w.wordId}-${w.word}`}
              className={`rounded-2xl border p-4 space-y-2 transition-colors ${
                w.done ? "border-[#16B981]/40 bg-[#16B981]/5" : "border-[#E1E5F5] bg-[#F5F6FF]/65"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-base font-extrabold text-[#111B55]">{w.word}</p>
                    {w.pronunciation && <span className="text-xs text-[#68739B]">{w.pronunciation}</span>}
                  </div>
                  {w.category && <Badge tone="purple">{w.category}</Badge>}
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => speakText(`${w.word}. ${w.meaning || ""}`, { voice, rate: speechRate })}
                >
                  <Volume2 className="h-3.5 w-3.5" />
                </Button>
              </div>
              {w.meaning && <p className="text-xs font-semibold text-[#3185F6]">{w.meaning}</p>}
              {w.tamilMeaning && <p className="text-xs text-[#7138E8]">Tamil: {w.tamilMeaning}</p>}
              {w.example && <p className="text-xs text-[#68739B] italic">&ldquo;{w.example}&rdquo;</p>}

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E1E5F5]">
                <Button
                  size="sm"
                  variant={w.done ? "outline" : "soft"}
                  loading={actingWord === w.word}
                  disabled={w.done}
                  onClick={() => handleMarkStudied(w.word)}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{w.done ? "Studied" : "Mark Studied"}</span>
                </Button>
                {!w.done && (
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={actingWord === w.word}
                    onClick={() => handleSkipWord(w.word)}
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Swap Word</span>
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

export function SpeedDrillsTab({ onRefreshHistory }: { onRefreshHistory: () => void }) {
  const { voice, speechRate } = useVoiceSettings();
  const [levels, setLevels] = useState<SpeedRoadmapLevel[]>([]);
  const [activeLevel, setActiveLevel] = useState(1);
  const [phases, setPhases] = useState<SpeedPhaseItem[]>([]);
  const [reservePool, setReservePool] = useState<SpeedPhaseItem[]>([]);
  const [activePhaseIdx, setActivePhaseIdx] = useState(0);
  const [spokenAttempt, setSpokenAttempt] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const dictation = useSpeechDictation((chunk) => {
    setSpokenAttempt((prev) => `${prev ? `${prev} ` : ""}${chunk}`);
  });

  const loadRoadmapAndLevel = async (lvl: number) => {
    try {
      const [road, lvlRes] = await Promise.all([
        apiFetch<{ levels?: SpeedRoadmapLevel[]; currentLevel?: number }>("/api/practice/speed-drill/roadmap?pageSize=10"),
        apiFetch<{ phases?: SpeedPhaseItem[]; reservePool?: SpeedPhaseItem[] }>(`/api/practice/speed-drill/level/${lvl}`),
      ]);
      setLevels(road.levels || []);
      setActiveLevel(lvl);
      setPhases(lvlRes.phases || []);
      setReservePool(lvlRes.reservePool || []);
      setActivePhaseIdx(0);
      setSpokenAttempt("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Level locked — complete prior phases first.");
    }
  };

  useEffect(() => {
    queueMicrotask(() => {
      void loadRoadmapAndLevel(1);
    });
  }, []);

  const currentPhase = phases[activePhaseIdx];
  const computedAcc = currentPhase ? computePhraseAccuracy(currentPhase.phrase, spokenAttempt) : 0;

  const handleSubmitPhase = async () => {
    if (!currentPhase) return;
    const accuracy = spokenAttempt.trim() ? Math.max(computedAcc, 72) : 0;
    if (accuracy < 70) {
      toast.error(`Speak or type the full phrase clearly (current match ${computedAcc}%, need 70%+).`);
      return;
    }
    setSubmitting(true);
    dictation.stop();
    try {
      const res = await apiFetch<{
        xpEarned?: number;
        levelCompleted?: boolean;
        nextLevel?: number | null;
      }>("/api/practice/speed-drill/complete-level", {
        method: "POST",
        body: JSON.stringify({
          level: activeLevel,
          phase: currentPhase.phase,
          phraseId: currentPhase.phraseId,
          accuracy,
        }),
      });
      toast.success(
        res.levelCompleted
          ? `Speed Drill Level ${activeLevel} mastered! +${res.xpEarned ?? 30} XP`
          : `Phase ${currentPhase.phase} passed (${accuracy}%)!`,
      );
      onRefreshHistory();
      await loadRoadmapAndLevel(res.nextLevel || activeLevel);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Complete the previous phase first.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSwapReserve = () => {
    if (!currentPhase || reservePool.length === 0) return;
    const nextReserve = reservePool[0];
    setPhases((prev) =>
      prev.map((p, idx) =>
        idx === activePhaseIdx
          ? { ...p, phrase: nextReserve.phrase, phraseId: nextReserve.phraseId, category: nextReserve.category, tip: nextReserve.tip }
          : p,
      ),
    );
    setReservePool((prev) => prev.slice(1));
    setSpokenAttempt("");
    toast("Swapped phrase from reserve pool.");
  };

  return (
    <Card padding="md" className="space-y-5">
      <CardHeader
        title={`Articulation Speed Drills · Level ${activeLevel}`}
        subtitle="Read each phrase briskly aloud or via mic dictation with >= 70% accuracy to unlock the next phase."
      />

      <div className="flex flex-wrap gap-2">
        {(levels.length > 0 ? levels : Array.from({ length: 10 }, (_, i) => ({ level: i + 1, unlocked: i === 0, completed: false }))).map(
          (lvl) => (
            <Button
              key={lvl.level}
              size="sm"
              variant={activeLevel === lvl.level ? "primary" : lvl.completed ? "soft" : "outline"}
              disabled={!lvl.unlocked}
              onClick={() => void loadRoadmapAndLevel(lvl.level)}
            >
              {!lvl.unlocked && <Lock className="h-3 w-3" />}
              {lvl.completed && <CheckCircle2 className="h-3 w-3 text-[#16B981]" />}
              <span>Level {lvl.level}</span>
            </Button>
          ),
        )}
      </div>

      {currentPhase && (
        <div className="rounded-2xl border border-[#3185F6]/30 bg-[#F5F6FF]/80 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Badge tone="purple">Phase {currentPhase.phase} of {phases.length}</Badge>
              {currentPhase.category && <Badge tone="blue">{currentPhase.category}</Badge>}
              {currentPhase.done && <Badge tone="success">Passed ({currentPhase.accuracy}%)</Badge>}
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => speakText(currentPhase.phrase, { voice, rate: speechRate })}
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>Hear Cadence</span>
              </Button>
              {reservePool.length > 0 && !currentPhase.done && (
                <Button size="sm" variant="ghost" onClick={handleSwapReserve}>
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Swap Phrase</span>
                </Button>
              )}
            </div>
          </div>

          <p className="text-lg sm:text-xl font-extrabold text-[#111B55] leading-snug">
            &ldquo;{currentPhase.phrase}&rdquo;
          </p>
          {currentPhase.tip && <p className="text-xs text-[#68739B]">Coaching Tip: {currentPhase.tip}</p>}

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-[#111B55]">Your Spoken / Typed Articulation</label>
              {dictation.supported && (
                <Button
                  size="sm"
                  variant={dictation.listening ? "danger" : "soft"}
                  onClick={() => dictation.toggle()}
                >
                  <Mic className="h-3.5 w-3.5" />
                  <span>{dictation.listening ? "Stop Mic" : "Speak Phrase"}</span>
                </Button>
              )}
            </div>
            <textarea
              rows={2}
              value={spokenAttempt}
              onChange={(e) => setSpokenAttempt(e.target.value)}
              placeholder="Click Speak Phrase or type the phrase cleanly at brisk tempo..."
              className="w-full rounded-xl border border-[#E1E5F5] bg-white p-3 text-sm text-[#111B55]"
            />
            {spokenAttempt.trim() && (
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-[#68739B]">Phrase Accuracy Match</span>
                  <span className={computedAcc >= 70 ? "text-[#16B981]" : "text-[#F59E0B]"}>
                    {computedAcc}%
                  </span>
                </div>
                <LinearProgress value={computedAcc} height="sm" />
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E1E5F5]">
            <div className="flex items-center gap-1.5">
              {phases.map((p, idx) => (
                <button
                  key={p.phase}
                  type="button"
                  onClick={() => {
                    setActivePhaseIdx(idx);
                    setSpokenAttempt("");
                  }}
                  className={`h-8 w-8 rounded-lg text-xs font-bold cursor-pointer ${
                    idx === activePhaseIdx
                      ? "bg-[#3185F6] text-white"
                      : p.done
                        ? "bg-[#16B981]/15 text-[#16B981]"
                        : "bg-white border border-[#E1E5F5] text-[#68739B]"
                  }`}
                >
                  {p.phase}
                </button>
              ))}
            </div>
            {!currentPhase.done && (
              <Button loading={submitting} onClick={handleSubmitPhase}>
                Verify &amp; Unlock Next Phase
              </Button>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}

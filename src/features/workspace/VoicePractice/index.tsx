"use client";

import React, { useEffect, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Gauge,
  Mic,
  Play,
  Send,
  Sparkles,
  Volume2,
} from "lucide-react";
import toast from "react-hot-toast";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { Tabs } from "@/components/ui/Tabs";
import { StatisticCard } from "@/components/ui/StatisticCard";
import { GirlStudentIllustration } from "@/components/ui/GirlStudentIllustration";
import { apiFetch } from "@/lib/http";

interface SpeakingScenario {
  id: number;
  scenarioNo: number;
  title: string;
  category: string;
  difficulty: string;
  situation: string;
  objective: string;
  estimatedDuration: string;
}

interface VocabLevel {
  level: number;
  studiedCount: number;
  totalCount: number;
  unlocked: boolean;
  completed: boolean;
}

interface VocabWord {
  word: string;
  meaning: string;
  example: string;
  synonyms?: string;
}

interface DrillPhrase {
  id: number;
  title: string;
  phrase: string;
  category: string;
  tip?: string;
}

export function VoicePractice() {
  const [tab, setTab] = useState("live");

  // Live Sphere Conversation
  const [turns, setTurns] = useState<Array<{ role: "ai" | "user"; text: string }>>([]);
  const [replyInput, setReplyInput] = useState("");
  const [sending, setSending] = useState(false);

  // Speaking Scenarios
  const [scenarios, setScenarios] = useState<SpeakingScenario[]>([]);
  const [activeScenario, setActiveScenario] = useState<SpeakingScenario | null>(null);
  const [scenarioNotes, setScenarioNotes] = useState("");

  // Vocabulary & Speed Drills
  const [vocabLevels, setVocabLevels] = useState<VocabLevel[]>([]);
  const [vocabWords, setVocabWords] = useState<VocabWord[]>([]);
  const [activeVocabLevel, setActiveVocabLevel] = useState<number>(1);
  const [drills, setDrills] = useState<DrillPhrase[]>([]);
  const [history, setHistory] = useState<Array<{ id: number; title: string; mode: string; overallScore: number; wpm?: number }>>([]);

  useEffect(() => {
    Promise.all([
      apiFetch<{ opener: string }>("/api/live-speaking/opener").catch(() => ({ opener: "Hi! I'm Sphere, your speaking partner. Tell me about a recent project you enjoyed building." })),
      apiFetch<SpeakingScenario[]>("/api/content/speaking-scenarios").catch(() => []),
      apiFetch<{ levels?: VocabLevel[] }>("/api/practice/vocabulary/roadmap?pageSize=10").catch(() => ({ levels: [] })),
      apiFetch<{ words?: VocabWord[] }>("/api/practice/vocabulary/level/1").catch(() => ({ words: [] })),
      apiFetch<{ phrases?: DrillPhrase[] }>("/api/practice/speed-drill/level/1").catch(() => ({ phrases: [] })),
      apiFetch<{ sessions?: typeof history }>("/api/voice/history").catch(() => ({ sessions: [] })),
    ]).then(([op, sc, vRoad, vLvl, sdLvl, hist]) => {
      setTurns([{ role: "ai", text: op.opener }]);
      setScenarios(Array.isArray(sc) ? sc : []);
      setVocabLevels(vRoad.levels || []);
      setVocabWords(vLvl.words || []);
      setDrills(sdLvl.phrases || []);
      setHistory(hist.sessions || []);
    });
  }, []);

  const handleLiveSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyInput.trim()) return;
    const userText = replyInput.trim();
    const nextTurns = [...turns, { role: "user" as const, text: userText }];
    setTurns(nextTurns);
    setReplyInput("");
    setSending(true);
    try {
      const res = await apiFetch<{ reply: string }>("/api/live-speaking/reply", {
        method: "POST",
        body: JSON.stringify({ turns: nextTurns }),
      });
      setTurns((prev) => [...prev, { role: "ai", text: res.reply }]);
    } catch {
      toast.error("Could not get response from Sphere.");
    } finally {
      setSending(false);
    }
  };

  const handleCompleteLive = async () => {
    try {
      const res = await apiFetch<{ score?: number; overallScore?: number; xpEarned?: number }>(
        "/api/live-speaking/complete",
        {
          method: "POST",
          body: JSON.stringify({
            turns,
            durationSec: 120,
            transcript: turns.map((t) => `${t.role}: ${t.text}`).join("\n"),
          }),
        },
      );
      toast.success(`Live speaking session saved! Score ${res.overallScore ?? res.score ?? 78}% (+${res.xpEarned ?? 60} XP)`);
    } catch {
      toast.error("Could not save session.");
    }
  };

  const handleCompleteScenario = async () => {
    if (!activeScenario) return;
    try {
      await apiFetch("/api/speaking-mock/complete", {
        method: "POST",
        body: JSON.stringify({
          scenarioId: activeScenario.id,
          title: activeScenario.title,
          durationSec: 150,
          transcript: scenarioNotes || "Practiced scenario response with clear structure.",
        }),
      });
      toast.success("Speaking scenario logged & XP credited!");
      setActiveScenario(null);
      setScenarioNotes("");
    } catch {
      toast.error("Could not save speaking scenario.");
    }
  };

  const loadVocabLevel = async (lvl: number) => {
    setActiveVocabLevel(lvl);
    try {
      const res = await apiFetch<{ words?: VocabWord[] }>(`/api/practice/vocabulary/level/${lvl}`);
      setVocabWords(res.words || []);
    } catch {
      /* ignore */
    }
  };

  const handleCompleteVocab = async () => {
    try {
      await apiFetch("/api/practice/vocabulary/complete-level", {
        method: "POST",
        body: JSON.stringify({
          level: activeVocabLevel,
          words: vocabWords.map((w) => w.word),
        }),
      });
      toast.success(`Vocabulary Level ${activeVocabLevel} completed!`);
    } catch {
      toast.error("Could not complete vocabulary level.");
    }
  };

  return (
    <PageWrapper
      title="Voice & Communication Studio"
      subtitle="Build interview fluency with live Sphere conversation, speaking scenarios, vocabulary tiers, and speed drills."
      icon={<Mic className="h-5 w-5" />}
      actions={
        <Tabs
          tabs={[
            { id: "live", label: "Live Sphere" },
            { id: "scenarios", label: "Speaking Mock" },
            { id: "vocab", label: "Vocabulary" },
            { id: "drills", label: "Speed Drills" },
          ]}
          activeId={tab}
          onChange={setTab}
        />
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatisticCard label="Sessions Completed" value={history.length} subtext="Logged speaking drills" icon={<Volume2 className="h-5 w-5" />} tone="blue" />
        <StatisticCard label="Vocabulary Levels" value={vocabLevels.length || 10} subtext="Structured tiers" icon={<BookOpen className="h-5 w-5" />} tone="purple" />
        <StatisticCard label="Target Fluency Pace" value="125–145 WPM" subtext="Optimal clarity band" icon={<Gauge className="h-5 w-5" />} tone="success" />
      </div>

      {tab === "live" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-8 flex flex-col justify-between" padding="md">
            <div>
              <CardHeader
                title="Live Conversation with Sphere"
                subtitle="Respond naturally to practice pacing, phrasing, and follow-up clarity."
                icon={
                  <GirlStudentIllustration
                    variant="avatar"
                    alt="Sphere Voice Coach"
                    className="h-8 w-8 rounded-lg border border-[#E1E5F5]"
                  />
                }
                action={
                  <Button size="sm" variant="soft" onClick={handleCompleteLive}>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Finish &amp; Score</span>
                  </Button>
                }
              />

              <div className="space-y-3 max-h-[360px] overflow-y-auto rounded-2xl border border-[#E1E5F5] bg-[#F5F6FF]/65 p-4">
                {turns.map((t, idx) => (
                  <div key={idx} className={`flex ${t.role === "user" ? "justify-end" : "justify-start"}`}>
                    <div
                      className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                        t.role === "user"
                          ? "bg-brand-gradient text-white"
                          : "bg-white border border-[#E1E5F5] text-[#111B55]"
                      }`}
                    >
                      {t.text}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <form onSubmit={handleLiveSend} className="mt-4 flex items-center gap-2">
              <div className="flex-1">
                <Input
                  placeholder="Reply to Sphere in clear conversational English..."
                  value={replyInput}
                  onChange={(e) => setReplyInput(e.target.value)}
                />
              </div>
              <Button type="submit" loading={sending}>
                <Send className="h-4 w-4" />
                <span>Send</span>
              </Button>
            </form>
          </Card>

          <Card tint="lavender" className="lg:col-span-4 space-y-4" padding="md">
            <CardHeader title="Recent Voice History" />
            {history.length === 0 ? (
              <p className="text-xs text-[#68739B]">Complete a live session to see fluency metrics.</p>
            ) : (
              <div className="space-y-2.5">
                {history.slice(0, 5).map((h) => (
                  <div key={h.id} className="rounded-xl border border-[#E1E5F5] bg-white p-3 text-xs flex items-center justify-between">
                    <div className="min-w-0">
                      <p className="font-bold text-[#111B55] truncate">{h.title}</p>
                      <p className="text-[#68739B]">{h.wpm ? `${h.wpm} WPM` : h.mode}</p>
                    </div>
                    <Badge tone="success">{h.overallScore}%</Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === "scenarios" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {scenarios.slice(0, 9).map((sc) => (
            <Card key={sc.id} interactive className="flex flex-col justify-between" padding="md">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="blue">{sc.category}</Badge>
                  <Badge tone="purple">{sc.difficulty}</Badge>
                </div>
                <h3 className="text-base font-extrabold text-[#111B55]">{sc.title}</h3>
                <p className="text-xs text-[#68739B] line-clamp-3">{sc.situation}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-[#E1E5F5] flex items-center justify-between">
                <span className="text-xs text-[#68739B]">{sc.estimatedDuration}</span>
                <Button size="sm" variant="soft" onClick={() => setActiveScenario(sc)}>
                  <Play className="h-3.5 w-3.5" />
                  <span>Practice</span>
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {activeScenario && (
        <Card tint="blue" padding="md" className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-[#111B55]">Active Scenario: {activeScenario.title}</h3>
            <Button size="sm" variant="outline" onClick={() => setActiveScenario(null)}>Close</Button>
          </div>
          <p className="text-xs sm:text-sm text-[#68739B]">{activeScenario.objective}</p>
          <textarea
            rows={3}
            value={scenarioNotes}
            onChange={(e) => setScenarioNotes(e.target.value)}
            placeholder="Outline or practice your spoken response here..."
            className="w-full rounded-xl border border-[#E1E5F5] bg-white p-3 text-sm text-[#111B55]"
          />
          <Button size="sm" onClick={handleCompleteScenario}>Log Completed Practice</Button>
        </Card>
      )}

      {tab === "vocab" && (
        <Card padding="md" className="space-y-5">
          <CardHeader
            title={`Vocabulary Level ${activeVocabLevel}`}
            subtitle="Study workplace & technical terms, then mark the tier complete."
            action={
              <Button size="sm" onClick={handleCompleteVocab}>
                <Sparkles className="h-3.5 w-3.5" />
                <span>Mark Tier Studied</span>
              </Button>
            }
          />
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: Math.min(10, vocabLevels.length || 10) }, (_, i) => i + 1).map((lvl) => (
              <Button
                key={lvl}
                size="sm"
                variant={activeVocabLevel === lvl ? "primary" : "outline"}
                onClick={() => loadVocabLevel(lvl)}
              >
                Tier {lvl}
              </Button>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {vocabWords.slice(0, 10).map((w) => (
              <div key={w.word} className="rounded-2xl border border-[#E1E5F5] bg-[#F5F6FF]/65 p-4 space-y-1">
                <p className="text-base font-extrabold text-[#111B55]">{w.word}</p>
                <p className="text-xs font-medium text-[#3185F6]">{w.meaning}</p>
                <p className="text-xs text-[#68739B] italic">&ldquo;{w.example}&rdquo;</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {tab === "drills" && (
        <Card padding="md" className="space-y-4">
          <CardHeader title="Articulation & Clarity Speed Drills" subtitle="Read aloud briskly with crisp consonant articulation." />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {drills.slice(0, 8).map((d) => (
              <div key={d.id} className="rounded-2xl border border-[#E1E5F5] bg-[#F5F6FF]/60 p-4 space-y-2">
                <Badge tone="purple">{d.category}</Badge>
                <p className="text-sm font-extrabold text-[#111B55]">&ldquo;{d.phrase}&rdquo;</p>
                {d.tip && <p className="text-xs text-[#68739B]">{d.tip}</p>}
              </div>
            ))}
          </div>
        </Card>
      )}
    </PageWrapper>
  );
}

export default VoicePractice;

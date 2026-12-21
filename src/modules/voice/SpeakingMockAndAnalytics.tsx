"use client";

import React, { useEffect, useState } from "react";
import { BarChart3, CheckCircle2, Clock, Eye, Mic, Play, Search, Volume2 } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import toast from "react-hot-toast";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Dropdown } from "@/components/ui/Dropdown";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { LinearProgress } from "@/components/ui/Progress";
import { speakText, stopSpeaking, useSpeechDictation } from "@/components/ui/SpeechControls";
import { useVoiceSettings } from "@/lib/gemini-live/VoiceSettingsContext";
import { apiFetch } from "@/lib/http";

export interface SpeakingScenario {
  id: number;
  scenarioNo: number;
  title: string;
  category: string;
  difficulty: string;
  situation: string;
  objective: string;
  estimatedDuration: string;
}

export interface SpeakingAnalysisResult {
  overall: number;
  fluency: number;
  clarity: number;
  grammar: number;
  vocabulary: number;
  summary: string;
  strengths: string[];
  improvements: string[];
  grammarCorrections?: Array<{
    original: string;
    correctedSentence: string;
    explanation: string;
  }>;
  vocabularySuggestions?: Array<{
    basic: string;
    upgraded: string;
    example: string;
  }>;
}

export interface VoiceHistorySession {
  id: number;
  type: string;
  title: string;
  durationSeconds?: number;
  status: string;
  analysis?: Partial<SpeakingAnalysisResult> & { fluencyBreakdown?: { wpm?: number } };
  createdAt?: string;
}

export function SpeakingMockTab({
  scenarios,
  onCompleted,
}: {
  scenarios: SpeakingScenario[];
  onCompleted: () => void;
}) {
  const { voice, speechRate } = useVoiceSettings();
  const [category, setCategory] = useState("All");
  const [difficulty, setDifficulty] = useState("All");
  const [search, setSearch] = useState("");
  const [activeScenario, setActiveScenario] = useState<SpeakingScenario | null>(null);
  const [transcript, setTranscript] = useState("");
  const [elapsedSec, setElapsedSec] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<{ analysis: SpeakingAnalysisResult; xpEarned: number } | null>(null);

  const dictation = useSpeechDictation((chunk) => {
    setTranscript((prev) => `${prev ? `${prev} ` : ""}${chunk}`);
  });

  useEffect(() => {
    if (!activeScenario) return;
    const t = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [activeScenario]);

  const categories = Array.from(new Set(scenarios.map((s) => s.category).filter(Boolean)));
  const filtered = scenarios.filter((s) => {
    if (category !== "All" && s.category !== category) return false;
    if (difficulty !== "All" && s.difficulty !== difficulty) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        s.title.toLowerCase().includes(q) ||
        s.situation.toLowerCase().includes(q) ||
        s.objective.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleCompleteScenario = async () => {
    if (!activeScenario) return;
    if (!transcript.trim()) {
      toast.error("Please speak or type your response before submitting.");
      return;
    }
    setSubmitting(true);
    dictation.stop();
    stopSpeaking();
    try {
      const res = await apiFetch<{ analysis: SpeakingAnalysisResult; xpEarned: number }>("/api/speaking-mock/complete", {
        method: "POST",
        body: JSON.stringify({
          scenarioId: String(activeScenario.id),
          title: activeScenario.title,
          category: activeScenario.category,
          difficulty: activeScenario.difficulty,
          situation: activeScenario.situation,
          objective: activeScenario.objective,
          durationSeconds: Math.max(15, elapsedSec),
          transcript: transcript.trim(),
        }),
      });
      setAnalysisResult(res);
      setActiveScenario(null);
      setTranscript("");
      toast.success(`Speaking scenario evaluated! +${res.xpEarned ?? 40} XP`);
      onCompleted();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save speaking scenario.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {analysisResult && (
        <Card tint="blue" padding="md" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-7 w-7 text-[#16B981]" />
              <div>
                <h3 className="text-base font-extrabold text-[#111B55]">
                  Speaking Evaluation: {analysisResult.analysis.overall}%
                </h3>
                <p className="text-xs text-[#68739B]">{analysisResult.analysis.summary}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge tone="success">+{analysisResult.xpEarned} XP</Badge>
              <Button size="sm" variant="outline" onClick={() => setAnalysisResult(null)}>
                Close
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: "Fluency", val: analysisResult.analysis.fluency },
              { label: "Clarity", val: analysisResult.analysis.clarity },
              { label: "Grammar", val: analysisResult.analysis.grammar },
              { label: "Vocabulary", val: analysisResult.analysis.vocabulary },
            ].map((m) => (
              <div key={m.label} className="rounded-xl bg-white border border-[#E1E5F5] p-3 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold text-[#111B55]">
                  <span>{m.label}</span>
                  <span>{m.val}%</span>
                </div>
                <LinearProgress value={m.val} height="sm" />
              </div>
            ))}
          </div>

          {analysisResult.analysis.vocabularySuggestions && analysisResult.analysis.vocabularySuggestions.length > 0 && (
            <div className="rounded-xl bg-white border border-[#E1E5F5] p-3.5 space-y-1.5 text-xs">
              <p className="font-bold text-[#7138E8]">Vocabulary Upgrade Suggestions</p>
              {analysisResult.analysis.vocabularySuggestions.map((v, idx) => (
                <p key={idx} className="text-[#68739B]">
                  <span className="font-semibold text-[#111B55]">{v.basic}</span> →{" "}
                  <span className="font-bold text-[#3185F6]">{v.upgraded}</span>: &ldquo;{v.example}&rdquo;
                </p>
              ))}
            </div>
          )}
        </Card>
      )}

      {activeScenario && (
        <Card tint="lavender" padding="md" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Badge tone="blue">{activeScenario.category}</Badge>
                <Badge tone="purple">{activeScenario.difficulty}</Badge>
                <Badge tone="neutral">
                  <Clock className="h-3 w-3 mr-1 inline" />
                  {Math.floor(elapsedSec / 60)}:{String(elapsedSec % 60).padStart(2, "0")} / {activeScenario.estimatedDuration}
                </Badge>
              </div>
              <h3 className="text-lg font-extrabold text-[#111B55] mt-1">{activeScenario.title}</h3>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  speakText(`${activeScenario.situation}. Objective: ${activeScenario.objective}`, {
                    voice,
                    rate: speechRate,
                  })
                }
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>Read Prompt</span>
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  dictation.stop();
                  stopSpeaking();
                  setActiveScenario(null);
                }}
              >
                Close
              </Button>
            </div>
          </div>

          <div className="rounded-xl bg-white border border-[#E1E5F5] p-3.5 text-xs sm:text-sm space-y-1">
            <p className="font-semibold text-[#111B55]">{activeScenario.situation}</p>
            <p className="text-[#68739B]">
              <span className="font-bold text-[#7138E8]">Objective: </span>
              {activeScenario.objective}
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-[#111B55]">Your Spoken Transcript</label>
              {dictation.supported && (
                <Button
                  size="sm"
                  variant={dictation.listening ? "danger" : "soft"}
                  onClick={() => dictation.toggle()}
                >
                  <Mic className="h-3.5 w-3.5" />
                  <span>{dictation.listening ? "Stop Recording" : "Record with Mic"}</span>
                </Button>
              )}
            </div>
            <textarea
              rows={4}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder="Speak via microphone or draft your structured 2-3 minute scenario response..."
              className="w-full rounded-xl border border-[#E1E5F5] bg-white p-3 text-sm text-[#111B55]"
            />
            {dictation.interimText && (
              <p className="text-xs text-[#7138E8] italic">Listening: {dictation.interimText}</p>
            )}
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs text-[#68739B]">
              {transcript.trim().split(/\s+/).filter(Boolean).length} words captured
            </span>
            <Button loading={submitting} onClick={handleCompleteScenario}>
              Submit &amp; Evaluate Fluency
            </Button>
          </div>
        </Card>
      )}

      <Card padding="md" className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input
            label="Search Scenarios"
            placeholder="Standup, pitch, client..."
            icon={<Search className="h-4 w-4" />}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Dropdown
            label="Category"
            value={category}
            onChange={setCategory}
            options={[{ value: "All", label: "All Categories" }, ...categories.map((c) => ({ value: c, label: c }))]}
          />
          <Dropdown
            label="Difficulty"
            value={difficulty}
            onChange={setDifficulty}
            options={[
              { value: "All", label: "All Levels" },
              { value: "Beginner", label: "Beginner" },
              { value: "Intermediate", label: "Intermediate" },
              { value: "Advanced", label: "Advanced" },
              { value: "Medium", label: "Medium" },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-3.5 gap-y-4">
          {filtered.map((sc) => (
            <Card key={sc.id} interactive className="flex flex-col justify-between" padding="md">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="blue">{sc.category}</Badge>
                  <Badge tone="purple">{sc.difficulty}</Badge>
                </div>
                <h3 className="text-base font-extrabold text-[#111B55]">{sc.title}</h3>
                <p className="text-xs text-[#68739B] line-clamp-3">{sc.situation}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-[#E1E5F5] flex items-center justify-between">
                <span className="text-xs text-[#68739B]">{sc.estimatedDuration}</span>
                <Button
                  size="sm"
                  variant="soft"
                  onClick={() => {
                    setActiveScenario(sc);
                    setElapsedSec(0);
                    setTranscript("");
                  }}
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Practice</span>
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </Card>
    </div>
  );
}

export function VoiceAnalyticsTab({ history }: { history: VoiceHistorySession[] }) {
  const [selected, setSelected] = useState<VoiceHistorySession | null>(null);

  const chartData = history
    .slice(0, 8)
    .reverse()
    .map((h, idx) => ({
      name: `#${idx + 1}`,
      score: h.analysis?.overall ?? 76,
      fluency: h.analysis?.fluency ?? h.analysis?.overall ?? 76,
    }));

  return (
    <div className="space-y-5">
      <Card padding="md" className="space-y-4">
        <CardHeader
          title="Communication Fluency & Score Trajectory"
          subtitle="Tracks overall speaking quality and fluency across Live Sphere and Mock Scenarios."
          icon={<BarChart3 className="h-4 w-4 text-[#3185F6]" />}
        />
        {chartData.length === 0 ? (
          <p className="text-xs text-[#68739B] py-6 text-center">Complete at least one speaking session to view fluency analytics.</p>
        ) : (
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E1E5F5" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#68739B" }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "#68739B" }} />
                <Tooltip />
                <Bar dataKey="score" name="Overall %" fill="#3185F6" radius={[6, 6, 0, 0]} />
                <Bar dataKey="fluency" name="Fluency %" fill="#7138E8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      <Card padding="md" className="space-y-3">
        <CardHeader title="Voice Session Ledger" subtitle="Inspect detailed feedback from past speaking rounds." />
        {history.length === 0 ? (
          <p className="text-sm text-[#68739B] py-6 text-center">No completed voice sessions yet.</p>
        ) : (
          <div className="space-y-2.5">
            {history.map((h) => (
              <div
                key={h.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E1E5F5] bg-[#F5F6FF]/60 px-4 py-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-[#111B55]">{h.title}</p>
                    <Badge tone="blue">{h.type.replace(/_/g, " ")}</Badge>
                  </div>
                  <p className="text-xs text-[#68739B] mt-0.5">
                    {h.createdAt ? new Date(h.createdAt).toLocaleDateString() : "Recent"} · {h.durationSeconds ?? 90}s
                    {h.analysis?.fluencyBreakdown?.wpm ? ` · ${h.analysis.fluencyBreakdown.wpm} WPM` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone="success">{h.analysis?.overall ?? 76}%</Badge>
                  <Button size="sm" variant="soft" onClick={() => setSelected(h)}>
                    <Eye className="h-3.5 w-3.5" />
                    <span>Details</span>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.title || "Voice Session Report"}
        subtitle={selected?.createdAt ? new Date(selected.createdAt).toLocaleString() : ""}
      >
        {selected && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="rounded-xl bg-[#F5F6FF] p-3">
                <p className="text-[11px] font-bold text-[#68739B]">Overall</p>
                <p className="text-xl font-extrabold text-[#111B55]">{selected.analysis?.overall ?? 76}%</p>
              </div>
              <div className="rounded-xl bg-[#F5F6FF] p-3">
                <p className="text-[11px] font-bold text-[#68739B]">Fluency</p>
                <p className="text-xl font-extrabold text-[#3185F6]">{selected.analysis?.fluency ?? 78}%</p>
              </div>
              <div className="rounded-xl bg-[#F5F6FF] p-3">
                <p className="text-[11px] font-bold text-[#68739B]">Grammar</p>
                <p className="text-xl font-extrabold text-[#7138E8]">{selected.analysis?.grammar ?? 80}%</p>
              </div>
              <div className="rounded-xl bg-[#F5F6FF] p-3">
                <p className="text-[11px] font-bold text-[#68739B]">Vocabulary</p>
                <p className="text-xl font-extrabold text-[#16B981]">{selected.analysis?.vocabulary ?? 75}%</p>
              </div>
            </div>
            {selected.analysis?.summary && (
              <p className="text-xs sm:text-sm text-[#68739B] leading-relaxed">{selected.analysis.summary}</p>
            )}
            {selected.analysis?.strengths && selected.analysis.strengths.length > 0 && (
              <div className="rounded-xl bg-[#16B981]/5 border border-[#16B981]/25 p-3 text-xs space-y-1">
                <p className="font-bold text-[#16B981]">Strengths</p>
                {selected.analysis.strengths.map((s, i) => (
                  <p key={i}>• {s}</p>
                ))}
              </div>
            )}
            {selected.analysis?.improvements && selected.analysis.improvements.length > 0 && (
              <div className="rounded-xl bg-[#F59E0B]/5 border border-[#F59E0B]/25 p-3 text-xs space-y-1">
                <p className="font-bold text-[#F59E0B]">Next Steps</p>
                {selected.analysis.improvements.map((s, i) => (
                  <p key={i}>• {s}</p>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

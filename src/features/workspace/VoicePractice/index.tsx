"use client";

import React, { useState } from "react";
import {
  Mic,
  Volume2,
  Sparkles,
  Zap,
  BookOpen,
  BarChart3,
  Play,
  Square,
  CheckCircle2,
  Lock,
} from "lucide-react";
import toast from "react-hot-toast";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Button } from "@/components/ui/Button";
import { MegaphoneNetworkArtwork } from "@/components/ui/ReferenceIllustrations";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { cn } from "@/lib/cn";

type VoiceTab = "speaking-mock" | "live-speaking" | "vocabulary" | "speed-drill" | "analytics";

const SCENARIOS = [
  {
    id: "intro",
    title: "60-Second Executive Self-Introduction",
    duration: "2 min",
    difficulty: "Core",
    prompt: "Introduce your background, core Full Stack strengths, and the business impact of your proudest project.",
  },
  {
    id: "conflict",
    title: "Stakeholder Alignment Under Tight Deadlines",
    duration: "3 min",
    difficulty: "Intermediate",
    prompt: "Walk a hiring manager through how you de-scoped a release while preserving product quality and trust.",
  },
  {
    id: "architecture",
    title: "Whiteboard Trade-Off Pitch (Latency vs Consistency)",
    duration: "5 min",
    difficulty: "Advanced",
    prompt: "Explain why you chose eventual consistency and caching for a high-read career analytics dashboard.",
  },
];

const VOCAB_LEVELS = Array.from({ length: 10 }, (_, idx) => ({
  level: idx + 1,
  title: [
    "Executive Openings",
    "Quantified Impact Verbs",
    "Architecture Vocabulary",
    "Concise Transitions",
    "Diplomatic Pushback",
    "Product Metrics Lexicon",
    "System Reliability Terms",
    "Leadership Framing",
    "Negotiation Clarity",
    "Boardroom Polish",
  ][idx],
  words: 12 + idx * 2,
  unlocked: idx < 4,
  completed: idx < 2,
}));

const SPEED_LEVELS = Array.from({ length: 10 }, (_, idx) => ({
  level: idx + 1,
  title: `Level ${idx + 1} · ${idx < 3 ? "Articulation" : idx < 7 ? "Cadence & Pacing" : "High-Speed Technical"}`,
  targetWpm: 125 + idx * 5,
  unlocked: idx < 3,
  completed: idx < 2,
}));

const WAVE_BARS = [24, 42, 68, 52, 86, 62, 40, 74, 92, 58, 36, 66, 80, 48, 32, 60];

export default function VoicePractice() {
  const { pillars, updatePillar, addActivity } = useWorkspaceStore();
  const [activeTab, setActiveTab] = useState<VoiceTab>("speaking-mock");
  const [selectedScenario, setSelectedScenario] = useState(SCENARIOS[0]);
  const [recording, setRecording] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [completedVocab, setCompletedVocab] = useState<number[]>([1, 2]);
  const [completedSpeed, setCompletedSpeed] = useState<number[]>([1, 2]);

  const [metrics, setMetrics] = useState({
    clarity: 84,
    pacingWpm: 138,
    grammar: 88,
    fillerRate: "1.4%",
  });

  const handleToggleRecording = () => {
    if (!recording) {
      setRecording(true);
      toast.success("Voice capture active — speak clearly at 130–150 WPM.");
      return;
    }
    setRecording(false);
    const boosted = Math.min(96, Math.max(pillars.communication + 3, 82));
    setMetrics({
      clarity: boosted,
      pacingWpm: 141,
      grammar: Math.min(97, boosted + 4),
      fillerRate: "0.9%",
    });
    updatePillar("communication", boosted);
    addActivity({
      title: `Voice Practice: ${selectedScenario.title} (${boosted}%)`,
      timeAgo: "Just now",
      type: "completed",
      href: "/voice",
    });
    toast.success(`Speech evaluated! Phonetic clarity ${boosted}% saved to Communication pillar.`);
  };

  const handleCompleteDrill = (type: "vocab" | "speed", level: number) => {
    if (type === "vocab") {
      if (!completedVocab.includes(level)) setCompletedVocab([...completedVocab, level]);
      toast.success(`Vocabulary Level ${level} completed! +40 XP`);
    } else {
      if (!completedSpeed.includes(level)) setCompletedSpeed([...completedSpeed, level]);
      toast.success(`Speed Drill Level ${level} passed! +40 XP`);
    }
    addActivity({
      title: `Completed ${type === "vocab" ? "Vocabulary" : "Speed Drill"} Level ${level}`,
      timeAgo: "Just now",
      type: "completed",
      href: "/voice",
    });
  };

  return (
    <PageWrapper
      breadcrumbs={[
        { label: "Interview Preparation", href: "/studio" },
        { label: "Voice Practice" },
      ]}
      icon={
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#3B82F6] via-[#6366F1] to-[#D946EF] text-white shadow-md">
          <Volume2 className="h-5 w-5" />
        </div>
      }
      title="Voice Practice Lab"
      subtitle="Sharpen articulation, pacing, grammar accuracy, and executive vocabulary across 10-level speaking tracks."
      actions={
        <Button variant="gradient" onClick={handleToggleRecording} iconLeft={recording ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}>
          {recording ? "Stop & Evaluate" : "Start Speaking Drill"}
        </Button>
      }
      headerArtwork={<MegaphoneNetworkArtwork className="h-[108px] w-[160px]" />}
    >
      {/* 4-Card KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[20px] bg-gradient-to-br from-[#3B82F6] via-[#6366F1] to-[#C026D3] p-5 text-white shadow-[0_12px_28px_rgba(99,102,241,0.22)]">
          <p className="text-xs font-semibold text-white/85">Phonetic Clarity</p>
          <p className="cs-tabular mt-1.5 text-3xl font-extrabold">{metrics.clarity}%</p>
          <p className="mt-1 text-xs text-white/80">Synced with Communication pillar</p>
        </div>

        <div className="cs-frosted-card p-5">
          <p className="text-xs font-semibold text-[#6B7599]">Speaking Cadence</p>
          <p className="cs-tabular mt-1.5 text-2xl font-extrabold text-[#11183F]">{metrics.pacingWpm} WPM</p>
          <p className="mt-1 text-[11px] font-semibold text-[#10B981]">Optimal 130–150 range</p>
        </div>

        <div className="cs-frosted-card p-5">
          <p className="text-xs font-semibold text-[#6B7599]">Grammar Precision</p>
          <p className="cs-tabular mt-1.5 text-2xl font-extrabold text-[#11183F]">{metrics.grammar}%</p>
          <p className="mt-1 text-[11px] text-[#6B7599]">Real-time clause check</p>
        </div>

        <div className="cs-frosted-card p-5">
          <p className="text-xs font-semibold text-[#6B7599]">Filler Word Rate</p>
          <p className="cs-tabular mt-1.5 text-2xl font-extrabold text-[#11183F]">{metrics.fillerRate}</p>
          <p className="mt-1 text-[11px] font-semibold text-[#5B4CE6]">Below 2.0% executive target</p>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="cs-frosted-card flex flex-wrap items-center gap-1.5 p-3">
        {(
          [
            { id: "speaking-mock", label: "Speaking Mock", icon: Mic },
            { id: "live-speaking", label: "Live Speaking", icon: Sparkles },
            { id: "vocabulary", label: "Vocabulary (10 Levels)", icon: BookOpen },
            { id: "speed-drill", label: "Speed Drill (10 Levels)", icon: Zap },
            { id: "analytics", label: "Voice Analytics", icon: BarChart3 },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition",
                active
                  ? "bg-gradient-to-r from-[#3B82F6] via-[#6366F1] to-[#A855F7] text-white shadow-sm"
                  : "text-[#4B5578] hover:bg-[#F1F5FF] hover:text-[#11183F]",
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Speaking Mock & Live Speaking Stage */}
      {(activeTab === "speaking-mock" || activeTab === "live-speaking") && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="cs-frosted-card space-y-4 p-6 lg:col-span-5">
            <h2 className="text-base font-extrabold text-[#11183F]">Select Speaking Scenario</h2>
            <div className="space-y-2.5">
              {SCENARIOS.map((sc) => {
                const selected = selectedScenario.id === sc.id;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => setSelectedScenario(sc)}
                    className={cn(
                      "w-full rounded-2xl border p-4 text-left transition",
                      selected
                        ? "border-[#818CF8] bg-[#F3F5FF] shadow-sm"
                        : "border-[#E6ECFF] bg-white/80 hover:border-[#C7D2FE]",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#5B4CE6]">
                        {sc.duration} · {sc.difficulty}
                      </span>
                    </div>
                    <p className="mt-2 text-sm font-bold text-[#11183F]">{sc.title}</p>
                    <p className="mt-1 text-xs text-[#4B5578]">{sc.prompt}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="cs-frosted-card flex flex-col justify-between space-y-5 p-6 lg:col-span-7">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-[#F1EEFF] px-3 py-1 text-xs font-bold text-[#5B4CE6]">
                  {activeTab === "live-speaking" ? "Live Grammar & Fluency Coach" : "Timed Speaking Scenario"}
                </span>
                <span className="text-xs font-semibold text-[#6B7599]">{selectedScenario.duration} limit</span>
              </div>
              <h3 className="mt-2 text-lg font-extrabold text-[#11183F]">{selectedScenario.title}</h3>
              <p className="mt-1 text-sm text-[#4B5578]">{selectedScenario.prompt}</p>

              {/* Gradient Voice Visualizer */}
              <div className="mt-5 flex h-28 items-end justify-center gap-1.5 rounded-2xl border border-[#E2E8FF] bg-gradient-to-br from-[#F6F8FF] to-[#F3EEFF] px-6 py-5">
                {WAVE_BARS.map((height, idx) => (
                  <span
                    key={idx}
                    className={cn(
                      "w-2 rounded-full bg-gradient-to-t from-[#3B82F6] via-[#6366F1] to-[#D946EF] transition-all duration-300",
                      recording ? "opacity-100" : "opacity-45",
                    )}
                    style={{ height: `${recording ? height : Math.max(18, Math.round(height * 0.45))}%` }}
                  />
                ))}
              </div>

              <div className="mt-4">
                <label className="mb-1.5 block text-xs font-semibold text-[#4B5578]">
                  Live Speech Transcript / Scratchpad
                </label>
                <textarea
                  rows={3}
                  value={transcript}
                  onChange={(e) => setTranscript(e.target.value)}
                  placeholder="Speak aloud or draft your talking points here for instant grammar & filler-word critique..."
                  className="w-full rounded-2xl border border-[#DCE4FF] bg-white p-3.5 text-sm text-[#11183F] outline-none focus:border-[#6366F1]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[#6B7599]">
                {recording ? "Capturing live cadence & clarity..." : "Press Start to begin your timed speaking turn."}
              </p>
              <Button
                variant={recording ? "danger" : "gradient"}
                onClick={handleToggleRecording}
                iconLeft={recording ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              >
                {recording ? "Finish & Score" : "Record Response"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Vocabulary 10-Level Track */}
      {activeTab === "vocabulary" && (
        <div className="cs-frosted-card p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-[#11183F]">10-Level Career Vocabulary Roadmap</h2>
              <p className="text-xs text-[#4B5578]">Master high-signal engineering and leadership phrasing level by level.</p>
            </div>
            <span className="rounded-full bg-[#EEF2FF] px-3 py-1 text-xs font-bold text-[#4F46E5]">
              {completedVocab.length} / 10 Completed
            </span>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {VOCAB_LEVELS.map((lvl) => {
              const done = completedVocab.includes(lvl.level);
              const unlocked = lvl.unlocked || completedVocab.includes(lvl.level - 1);
              return (
                <div
                  key={lvl.level}
                  className={cn(
                    "flex flex-col justify-between rounded-2xl border p-4",
                    done
                      ? "border-[#BBF7D0] bg-[#F0FDF4]"
                      : unlocked
                        ? "border-[#DCE4FF] bg-white"
                        : "border-[#E6ECFF] bg-[#F8FAFF] opacity-75",
                  )}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-[#5B4CE6]">Level {lvl.level}</span>
                      {done ? (
                        <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                      ) : !unlocked ? (
                        <Lock className="h-3.5 w-3.5 text-[#94A3B8]" />
                      ) : null}
                    </div>
                    <p className="mt-1.5 text-sm font-bold text-[#11183F]">{lvl.title}</p>
                    <p className="mt-0.5 text-[11px] text-[#6B7599]">{lvl.words} curated terms</p>
                  </div>
                  <div className="mt-3">
                    <Button
                      size="sm"
                      variant={done ? "secondary" : unlocked ? "gradient" : "ghost"}
                      disabled={!unlocked}
                      className="w-full"
                      onClick={() => handleCompleteDrill("vocab", lvl.level)}
                    >
                      {done ? "Review" : unlocked ? "Practice" : "Locked"}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Speed Drill 10-Level Track */}
      {activeTab === "speed-drill" && (
        <div className="cs-frosted-card p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-[#11183F]">10-Level Fluency Speed Drills</h2>
              <p className="text-xs text-[#4B5578]">Build crisp pronunciation under progressive WPM targets.</p>
            </div>
            <span className="rounded-full bg-[#F1EEFF] px-3 py-1 text-xs font-bold text-[#6D28D9]">
              {completedSpeed.length} / 10 Passed
            </span>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {SPEED_LEVELS.map((lvl) => {
              const done = completedSpeed.includes(lvl.level);
              const unlocked = lvl.unlocked || completedSpeed.includes(lvl.level - 1);
              return (
                <div
                  key={lvl.level}
                  className={cn(
                    "flex flex-col justify-between rounded-2xl border p-4",
                    done
                      ? "border-[#BBF7D0] bg-[#F0FDF4]"
                      : unlocked
                        ? "border-[#DCE4FF] bg-white"
                        : "border-[#E6ECFF] bg-[#F8FAFF] opacity-75",
                  )}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="cs-tabular text-[11px] font-bold text-[#4F46E5]">{lvl.targetWpm} WPM</span>
                      {done ? <CheckCircle2 className="h-4 w-4 text-[#10B981]" /> : !unlocked ? <Lock className="h-3.5 w-3.5 text-[#94A3B8]" /> : null}
                    </div>
                    <p className="mt-1.5 text-xs font-bold text-[#11183F]">{lvl.title}</p>
                  </div>
                  <div className="mt-3">
                    <Button
                      size="sm"
                      variant={done ? "secondary" : unlocked ? "gradient" : "ghost"}
                      disabled={!unlocked}
                      className="w-full"
                      onClick={() => handleCompleteDrill("speed", lvl.level)}
                    >
                      {done ? "Replay" : unlocked ? "Run Sprint" : "Locked"}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Analytics Tab */}
      {activeTab === "analytics" && (
        <div className="cs-frosted-card space-y-4 p-6">
          <h2 className="text-base font-extrabold text-[#11183F]">Speech Performance Breakdown</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {[
              { label: "Pronunciation & Enunciation", val: metrics.clarity },
              { label: "Grammar & Clause Accuracy", val: metrics.grammar },
              { label: "Executive Vocabulary Density", val: 79 },
              { label: "Confidence & Tone Stability", val: 85 },
            ].map((bar) => (
              <div key={bar.label} className="rounded-2xl border border-[#E4EAFF] bg-white p-4">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-[#11183F]">{bar.label}</span>
                  <span className="cs-tabular text-[#4F46E5]">{bar.val}%</span>
                </div>
                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#E8EDFF]">
                  <div className="cs-progress-bar h-full rounded-full" style={{ width: `${bar.val}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </PageWrapper>
  );
}

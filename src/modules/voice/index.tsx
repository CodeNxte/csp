"use client";

import React, { useEffect, useState } from "react";
import { BookOpen, Gauge, Mic, Volume2 } from "lucide-react";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Tabs } from "@/components/ui/Tabs";
import { StatisticCard } from "@/components/ui/StatisticCard";
import { GradientBanner } from "@/components/ui/GradientBanner";
import { Badge } from "@/components/ui/Badge";
import { apiFetch } from "@/lib/http";
import { LiveSphereTab } from "@/modules/voice/LiveSphereTab";
import {
  SpeakingMockTab,
  VoiceAnalyticsTab,
  type SpeakingScenario,
  type VoiceHistorySession,
} from "@/modules/voice/SpeakingMockAndAnalytics";
import {
  SpeedDrillsTab,
  VocabularyTab,
  type VocabRoadmapLevel,
} from "@/modules/voice/VocabularyAndDrillsTab";

export function VoicePractice() {
  const [tab, setTab] = useState("live");
  const [opener, setOpener] = useState(
    "Hi! I'm Sphere, your speaking partner. Tell me about a recent project you enjoyed building.",
  );
  const [scenarios, setScenarios] = useState<SpeakingScenario[]>([]);
  const [vocabLevels, setVocabLevels] = useState<VocabRoadmapLevel[]>([]);
  const [history, setHistory] = useState<VoiceHistorySession[]>([]);

  const loadOverviewData = async () => {
    const [op, sc, vRoad, hist] = await Promise.all([
      apiFetch<{ opener?: string }>("/api/live-speaking/opener").catch(() => ({ opener })),
      apiFetch<SpeakingScenario[]>("/api/content/speaking-scenarios").catch(() => []),
      apiFetch<{ levels?: VocabRoadmapLevel[] }>("/api/practice/vocabulary/roadmap?pageSize=10").catch(() => ({ levels: [] })),
      apiFetch<{ sessions?: VoiceHistorySession[] }>("/api/voice/history").catch(() => ({ sessions: [] })),
    ]);
    if (op.opener) setOpener(op.opener);
    setScenarios(Array.isArray(sc) ? sc : []);
    setVocabLevels(vRoad.levels || []);
    setHistory(hist.sessions || []);
  };

  useEffect(() => {
    queueMicrotask(() => {
      void loadOverviewData();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const avgScore =
    history.length > 0
      ? Math.round(
          history.reduce((acc, h) => acc + (h.analysis?.overall ?? 75), 0) / history.length,
        )
      : 78;

  return (
    <PageWrapper
      title="Voice & Communication Studio"
      subtitle="Build interview fluency with live Sphere conversation, real-time grammar coaching, speaking scenarios, vocabulary tiers, and speed drills."
      icon={<Mic className="h-5 w-5" />}
      actions={
        <Tabs
          tabs={[
            { id: "live", label: "Live Sphere" },
            { id: "scenarios", label: "Speaking Mock" },
            { id: "vocab", label: "Vocabulary" },
            { id: "drills", label: "Speed Drills" },
            { id: "analytics", label: "Analytics & History" },
          ]}
          activeId={tab}
          onChange={setTab}
        />
      }
    >
      <GradientBanner
        imageSrc="/illustrations/interview-studio-banner.jpg"
        imageAlt="Voice Practice sound waves and microphone"
        eyebrow={<Badge tone="purple">Fluency &amp; Communication Lab</Badge>}
        title="Speak with clarity, confidence, and strong pacing"
        description="Converse live with Sphere, run timed speaking scenarios, unlock 10 vocabulary tiers, and sharpen grammar inside real-time drills."
        className="py-5 sm:py-6"
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-3.5 gap-y-4">
        <StatisticCard
          label="Sessions Completed"
          value={history.length}
          subtext="Logged speaking drills"
          icon={<Volume2 className="h-5 w-5" />}
          tone="blue"
        />
        <StatisticCard
          label="Vocabulary Tiers"
          value={`${vocabLevels.filter((v) => v.completed).length}/${vocabLevels.length || 10}`}
          subtext="Mastered fluency levels"
          icon={<BookOpen className="h-5 w-5" />}
          tone="purple"
        />
        <StatisticCard
          label="Average Voice Score"
          value={`${avgScore}%`}
          subtext="Target fluency 125–145 WPM"
          icon={<Gauge className="h-5 w-5" />}
          tone="success"
        />
      </div>

      {tab === "live" && (
        <LiveSphereTab initialOpener={opener} onCompleted={() => void loadOverviewData()} />
      )}

      {tab === "scenarios" && (
        <SpeakingMockTab scenarios={scenarios} onCompleted={() => void loadOverviewData()} />
      )}

      {tab === "vocab" && (
        <VocabularyTab levels={vocabLevels} onRefreshRoadmap={() => void loadOverviewData()} />
      )}

      {tab === "drills" && (
        <SpeedDrillsTab onRefreshHistory={() => void loadOverviewData()} />
      )}

      {tab === "analytics" && <VoiceAnalyticsTab history={history} />}
    </PageWrapper>
  );
}

export default VoicePractice;

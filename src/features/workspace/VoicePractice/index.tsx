"use client";
import { ArrowRight, Mic, PhoneCall, Sparkles } from 'lucide-react';
import { PageWrapper } from '@/components/layout/PageWrapper';
import { Button } from '@/components/ui/Button';
import VoiceTabs, { type VoiceTabId } from '@/features/workspace/VoicePractice/components/VoiceTabs';
import SpeakingMockSection from '@/features/workspace/VoicePractice/components/speaking/SpeakingMockSection';
import { VocabularySection } from '@/features/workspace/VoicePractice/Vocabulary';
import LiveSpeakingSection from '@/features/workspace/VoicePractice/components/live/LiveSpeakingSection';
import SpeedDrillRoadmapSection from '@/features/workspace/VoicePractice/SpeedDrillRoadmap';
import VoiceAnalyticsDashboard from '@/features/workspace/VoicePractice/components/analytics/VoiceAnalyticsDashboard';
import VoiceHistorySection from '@/features/workspace/VoicePractice/components/history/VoiceHistorySection';
import { useTabQuery } from '@/hooks/useTabQuery';

const TAB_LABELS: Record<VoiceTabId, string> = {
  analytics: "Analytics",
  mock: "Speaking Mock",
  live: "Live Speaking",
  speedDrill: "Speed Drill",
  vocabulary: "Vocabulary",
  history: "History",
};

export default function VoicePractice() {
  const [activeTab, setActiveTab] = useTabQuery<VoiceTabId>({
    defaultTab: "analytics",
    validTabs: ["analytics", "mock", "live", "speedDrill", "vocabulary", "history"] as const,
    aliasMap: {
      speeddrill: "speedDrill",
      "speed-drill": "speedDrill",
      vocab: "vocabulary",
      overview: "analytics",
    },
    storageKey: "careersphere.voice.tab",
  });

  return (
    <PageWrapper
      title={
        <span className="inline-flex items-center gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2563EB] via-[#6D28D9] to-[#C026D3] text-white shadow-md shadow-indigo-500/20">
            <Mic className="h-5 w-5" aria-hidden />
          </span>
          <span>Voice Practice Studio</span>
        </span>
      }
      subtitle="Sharpen speaking clarity, fluency, pacing speed, vocabulary mastery, and live AI dialogue."
      breadcrumbs={[
        { label: "Interview Preparation", href: "/studio" },
        { label: "Voice Practice", onClick: () => setActiveTab("analytics") },
        ...(activeTab !== "analytics" ? [{ label: TAB_LABELS[activeTab] }] : []),
      ]}
      backToOverview={
        activeTab !== "analytics"
          ? { label: "Back to Voice Analytics", onClick: () => setActiveTab("analytics") }
          : null
      }
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {activeTab !== "mock" && (
            <Button
              variant="secondary"
              size="sm"
              pill
              icon={Sparkles}
              onClick={() => setActiveTab("mock")}
            >
              Speaking Scenarios
            </Button>
          )}
          <Button
            variant="gradient"
            size="sm"
            pill
            icon={PhoneCall}
            onClick={() => setActiveTab("live")}
          >
            Start Live Speaking <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Button>
        </div>
      }
      tabs={<VoiceTabs activeTab={activeTab} onTabClick={setActiveTab} />}
    >
      <div className="flex-1 min-h-0 flex flex-col">
        {activeTab === 'analytics' && (
          <VoiceAnalyticsDashboard onNavigateTab={(tab) => setActiveTab(tab as VoiceTabId)} />
        )}

        {activeTab === 'mock' && <SpeakingMockSection />}

        {activeTab === 'live' && <LiveSpeakingSection />}

        {activeTab === 'speedDrill' && <SpeedDrillRoadmapSection />}

        {activeTab === 'vocabulary' && <VocabularySection />}

        {activeTab === 'history' && (
          <VoiceHistorySection onNavigateTab={(tab) => setActiveTab(tab as VoiceTabId)} />
        )}
      </div>
    </PageWrapper>
  );
}

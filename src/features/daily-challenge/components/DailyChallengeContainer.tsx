"use client";

import { BarChart3, CalendarCheck, CalendarDays } from "lucide-react";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Tabs } from "@/components/ui/Tabs";
import { UnifiedTodayChallenge } from "./UnifiedTodayChallenge";
import { AnalyticsView } from "./AnalyticsView";
import { useTabQuery } from "@/hooks/useTabQuery";

const TABS = [
  { id: "today", label: "Today's Challenge", icon: CalendarCheck },
  { id: "analytics", label: "Analytics Report", icon: BarChart3 },
] as const;

export function DailyChallengeContainer() {
  const [tab, setTab] = useTabQuery<(typeof TABS)[number]["id"]>({
    defaultTab: "today",
    validTabs: ["today", "analytics"] as const,
    aliasMap: {
      challenge: "today",
      daily: "today",
      report: "analytics",
    },
    storageKey: "careersphere.dailychallenge.tab",
  });

  return (
    <PageWrapper
      title={
        <span className="inline-flex items-center gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2563EB] via-[#6D28D9] to-[#C026D3] text-white shadow-md shadow-indigo-500/20">
            <CalendarDays className="h-5 w-5" aria-hidden />
          </span>
          <span>Daily Challenge</span>
        </span>
      }
      subtitle="Solve one focused challenge each day. Stages unlock sequentially across your 30-day readiness cycle."
      breadcrumbs={[
        { label: "AI Learning", href: "/mentor" },
        { label: "Daily Challenge" },
      ]}
      actions={
        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-indigo-50/90 px-4 py-1.5 text-xs font-bold text-[#4F46E5]">
          <CalendarDays className="h-3.5 w-3.5 text-[#2563EB]" />
          30-Day Arena
        </div>
      }
      tabs={
        <Tabs
          tabs={[...TABS]}
          active={tab}
          onChange={(id) => setTab(id as (typeof TABS)[number]["id"])}
          variant="segmented"
        />
      }
    >
      <div className="flex-1 min-h-0 flex flex-col space-y-6">
        {tab === "today" && <UnifiedTodayChallenge />}
        {tab === "analytics" && <AnalyticsView />}
      </div>
    </PageWrapper>
  );
}

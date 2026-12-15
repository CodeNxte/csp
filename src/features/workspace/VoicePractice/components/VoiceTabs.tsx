"use client";
import { BarChart3, Mic, PhoneCall, Zap, BookMarked, History } from 'lucide-react';
import { Tabs } from '@/components/ui/Tabs';
import type { TabItem } from '@/components/ui/Tabs';
import { cn } from '@/lib/cn';

const tabs: TabItem[] = [
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'mock', label: 'Speaking Mock', icon: Mic },
  { id: 'live', label: 'Live Speaking', icon: PhoneCall },
  { id: 'speedDrill', label: 'Speed Drill', icon: Zap },
  { id: 'vocabulary', label: 'Vocabulary', icon: BookMarked },
  { id: 'history', label: 'History', icon: History },
];

const MOBILE_PRIMARY_TABS: Array<{ id: VoiceTabId; label: string; icon: typeof Zap }> = [
  { id: 'speedDrill', label: 'Speed Drill', icon: Zap },
  { id: 'vocabulary', label: 'Vocabulary', icon: BookMarked },
  { id: 'live', label: 'Live Speaking', icon: PhoneCall },
];

export type VoiceTabId = 'analytics' | 'mock' | 'live' | 'speedDrill' | 'vocabulary' | 'history';

export interface VoiceTabsProps {
  activeTab: VoiceTabId;
  onTabClick: (id: VoiceTabId) => void;
}

export default function VoiceTabs({ activeTab, onTabClick }: VoiceTabsProps) {
  return (
    <div className="space-y-2.5">
      <Tabs
        tabs={tabs}
        active={activeTab}
        onChange={(id) => onTabClick(id as VoiceTabId)}
        variant="segmented"
      />

      {/* Mobile Focused Mode Switcher Bar: Speed Drill | Vocabulary | Live Speaking */}
      <div
        className="grid grid-cols-3 gap-1.5 rounded-full border border-indigo-100/80 bg-white/90 backdrop-blur-md p-1 shadow-[0_6px_20px_rgba(99,102,241,0.06)] sm:hidden"
        role="navigation"
        aria-label="Voice practice primary modes"
      >
        {MOBILE_PRIMARY_TABS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabClick(item.id)}
              className={cn(
                'flex items-center justify-center gap-1.5 rounded-full py-2 px-2 text-[11px] font-bold transition-all cursor-pointer truncate',
                active
                  ? 'bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white shadow-sm shadow-indigo-500/20'
                  : 'text-[#475569] hover:text-[#1E1B4B]',
              )}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

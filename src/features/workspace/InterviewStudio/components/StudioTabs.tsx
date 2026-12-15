"use client";
import { BarChart3, MessageSquare, Video, FileSearch, LayoutGrid } from 'lucide-react';
import { Tabs } from '@/components/ui/Tabs';
import type { TabItem } from '@/components/ui/Tabs';

export const tabs: TabItem[] = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'interview', label: 'Mock Interview', icon: Video },
  { id: 'resume', label: 'Resume Interview', icon: FileSearch },
  { id: 'questions', label: 'Question Bank', icon: MessageSquare },
  { id: 'reports', label: 'History', icon: BarChart3 },
];

export type StudioTabId = 'overview' | 'interview' | 'resume' | 'questions' | 'reports';

export interface StudioTabsProps {
  activeTab: StudioTabId;
  onTabClick: (id: StudioTabId) => void;
}

export default function StudioTabs({ activeTab, onTabClick }: StudioTabsProps) {
  return (
    <Tabs
      tabs={tabs}
      active={activeTab}
      onChange={(id) => onTabClick(id as StudioTabId)}
      variant="segmented"
    />
  );
}
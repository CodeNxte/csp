"use client";
import { BarChart3, Brain, BookOpen, History } from 'lucide-react';
import { Tabs } from '@/components/ui/Tabs';
import type { TabItem } from '@/components/ui/Tabs';

const topTabs: TabItem[] = [
  { id: 'analytics', label: 'All & Analytics', icon: BarChart3 },
  { id: 'practice', label: 'Topic Drills & Mocks', icon: Brain },
  { id: 'topics', label: 'Topic Library', icon: BookOpen },
  { id: 'history', label: 'Completed Reports', icon: History },
];

export type AptitudeView = 'analytics' | 'practice' | 'topics' | 'history';

export interface AptitudeTabsProps {
  view: AptitudeView;
  onTabClick: (id: AptitudeView) => void;
}

export default function AptitudeTabs({ view, onTabClick }: AptitudeTabsProps) {
  return (
    <Tabs
      tabs={topTabs}
      active={view}
      onChange={(id) => onTabClick(id as AptitudeView)}
      variant="segmented"
    />
  );
}

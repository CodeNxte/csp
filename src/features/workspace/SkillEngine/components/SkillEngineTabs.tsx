"use client";

import { BookOpen, BarChart3, Target, Compass, History } from 'lucide-react';
import { Tabs, type TabItem } from '@/components/ui/Tabs';

/** The Skill Engine sub-pages. */
export type SkillEngineSubpage = 'overview' | 'test' | 'gaps' | 'roadmap' | 'history';

export interface SkillEngineTabsProps {
  activeSubpage: SkillEngineSubpage;
  onTabClick: (id: SkillEngineSubpage) => void;
}

export default function SkillEngineTabs({ activeSubpage, onTabClick }: SkillEngineTabsProps) {
  // Ordered: Analytical Board | Skill Test Roadmap | Gap Analysis | Roadmap | Histories
  const subpages: TabItem[] = [
    { id: 'overview', label: 'Analytical Board', icon: BarChart3 },
    { id: 'test', label: 'Skill Test Roadmap', icon: BookOpen },
    { id: 'gaps', label: 'Gap Analysis', icon: Target },
    { id: 'roadmap', label: 'Roadmap', icon: Compass },
    { id: 'history', label: 'Histories', icon: History },
  ];

  return (
    <Tabs
      tabs={subpages}
      active={activeSubpage}
      variant="segmented"
      onChange={(id) => onTabClick(id as SkillEngineSubpage)}
    />
  );
}

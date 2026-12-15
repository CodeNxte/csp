"use client";
import SharedRoadmap from '@/components/learning/Roadmap';
import type { LevelStatus } from '@/components/learning/LevelCard';

export interface VocabularyRoadmapProps {
  roadmap?: VocabularyRoadmapPage | null;
  completedCount?: number;
  totalCount?: number;
  onOpen: (level: number) => void;
}

interface VocabularyRoadmapPage {
  totalLevels: number;
  total: number;
  completedLevels: number;
  currentLevel: number | null;
  page?: number;
  pageSize?: number;
  hasMore?: boolean;
  levels: Array<{ level: number; total: number; done: number; status: string; overallScore?: number | null }>;
}

export default function VocabularyRoadmap({ roadmap, completedCount, totalCount, onOpen }: VocabularyRoadmapProps) {
  const { levels = [], completedLevels = 0, totalLevels = 0 } = roadmap || {};

  const levelNodes = levels.map((l) => ({
    level: l.level,
    title: `Level ${l.level}`,
    status: l.status as LevelStatus,
    done: l.done,
    total: l.total,
    overallScore: l.overallScore,
  }));

  return (
    <SharedRoadmap
      title="Vocabulary Roadmap"
      subtitle="Master 10 levels of essential vocabulary - one level at a time."
      levels={levelNodes}
      completedCount={completedCount ?? completedLevels}
      totalCount={totalCount ?? totalLevels}
      onOpen={onOpen}
      emptyMessage="No vocabulary levels available yet"
      hint="Reach 80% completion in a level to unlock the next one. Completed levels stay open for review."
    />
  );
}
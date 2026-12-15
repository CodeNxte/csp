"use client";
import SharedRoadmap from '@/components/learning/Roadmap';
import type { LevelStatus } from '@/components/learning/LevelCard';
import { SPEED_DRILL_LEVELS } from '@/lib/speed-drill-constants';

export interface SpeedDrillRoadmapProps {
  roadmap?: {
    levels?: Array<{ level: number; total: number; done: number; status: string; overallScore?: number | null }>;
    completedLevels?: number;
    totalLevels?: number;
  } | null;
  completedCount?: number;
  totalCount?: number;
  onOpen: (level: number) => void;
}

export default function SpeedDrillRoadmap({ roadmap, completedCount, totalCount, onOpen }: SpeedDrillRoadmapProps) {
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
      title="Speed Drill"
      subtitle={`Master ${SPEED_DRILL_LEVELS} levels of pronunciation drills - speak clearly, speak confidently.`}
      levels={levelNodes}
      completedCount={completedCount ?? completedLevels}
      totalCount={totalCount ?? totalLevels}
      onOpen={onOpen}
      emptyMessage="No speed drill levels available yet"
      hint="Reach 80% completion in a level to unlock the next one. Completed levels stay open for review."
    />
  );
}

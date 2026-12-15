"use client";
/**
 * Shared Roadmap component - used by both Vocabulary (10 levels) and
 * Speed Drill (10 levels, 5 phrases each). Renders a sequential connected
 * roadmap of square level cards with overall progress header.
 */
import { Trophy, Flame } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/Progress';
import LevelCard, { type LevelStatus } from '@/components/learning/LevelCard';

export interface RoadmapProps {
  title: string;
  subtitle?: string;
  levels: Array<{ level: number; title: string; status: LevelStatus; done: number; total: number; overallScore?: number | null }>;
  completedCount: number;
  totalCount: number;
  onOpen: (level: number) => void;
  emptyMessage?: string;
  hint?: string;
}

export default function Roadmap({
  title, subtitle, levels, completedCount, totalCount, onOpen, emptyMessage, hint,
}: RoadmapProps) {
  const overall = totalCount ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header Overview Card */}
      <div className="rounded-3xl border border-slate-200/80 bg-gradient-to-br from-blue-50/50 via-[#FFFFFF] to-[#F3E8FF]/20 p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">{title}</p>
            <h2 className="mt-1.5 flex items-center gap-2.5 text-xl font-extrabold text-slate-900 tracking-tight">
              <Trophy className="h-5 w-5 text-[#2563EB]" /> {completedCount} of {totalCount} levels completed
            </h2>
            {subtitle && <p className="mt-1 text-xs text-slate-500 font-medium leading-relaxed">{subtitle}</p>}
            {hint && <p className="mt-0.5 text-xs text-slate-400 font-medium">{hint}</p>}
          </div>
          <div className="w-full max-w-xs space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5 text-slate-500"><Flame className="h-4 w-4 text-[#2563EB]" /> Roadmap progress</span>
              <span className="font-bold text-[#2563EB] font-mono tabular-nums">{overall}%</span>
            </div>
            <ProgressBar value={overall} />
          </div>
        </div>
      </div>

      {levels.length === 0 ? (
        <Card className="rounded-3xl border border-slate-200/80 bg-[#FFFFFF] p-10 text-center shadow-xs">
          <p className="text-sm font-bold text-slate-900">{emptyMessage || 'No levels available yet'}</p>
          <p className="mt-1 text-xs text-slate-500">Content is being published — check back soon.</p>
        </Card>
      ) : (
        <ol className="mt-4">
          {levels.map((l, i) => (
            <LevelCard
              key={l.level}
              level={l.level}
              title={l.title}
              status={l.status}
              done={l.done}
              total={l.total}
              overallScore={l.overallScore}
              onOpen={() => onOpen(l.level)}
              isLast={i === levels.length - 1}
            />
          ))}
        </ol>
      )}
    </div>
  );
}

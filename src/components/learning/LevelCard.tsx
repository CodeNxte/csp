"use client";
/**
 * Shared LevelCard component - used by both Vocabulary and Speed Drill roadmaps.
 * Renders a level card with level number, title, status, progress, score, and CTA.
 * Standardized to Editorial Luxury Standard (#2563EB, #FFFFFF, #2563EB, #F8FAFC).
 */
import { Check, Lock, ChevronRight, Trophy } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/Progress';
import { cn } from '@/lib/cn';

export type LevelStatus = 'completed' | 'current' | 'unlocked' | 'locked';

export interface LevelCardProps {
  level: number;
  title: string;
  status: LevelStatus;
  done: number;
  total: number;
  overallScore?: number | null;
  onOpen: () => void;
  isLast?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const STATUS_COPY: Record<LevelStatus, { cta: string | null; hint: string }> = {
  completed: { cta: 'Review', hint: 'Completed' },
  current: { cta: 'Continue Practice', hint: 'In Progress' },
  unlocked: { cta: 'Practice', hint: 'Available' },
  locked: { cta: null, hint: 'Locked' },
};

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'p-3 gap-2',
  md: 'p-5 gap-3.5',
  lg: 'p-6 gap-4',
};

export default function LevelCard({
  level,
  title,
  status,
  done,
  total,
  overallScore,
  onOpen,
  isLast = false,
  size = 'md',
}: LevelCardProps) {
  const copy = STATUS_COPY[status] || STATUS_COPY.locked;
  const openable = status !== 'locked';
  const pct = total ? Math.round((done / total) * 100) : 0;

  return (
    <li className={cn('relative flex gap-4 pb-2 last:pb-0', size === 'sm' ? 'pb-1' : '')}>
      <div className="flex flex-col items-center" aria-hidden>
        <span
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border font-bold text-sm transition-all shadow-xs',
            status === 'completed' && 'border-[#BFDBFE] bg-[#EFF6FF] text-[#2563EB]',
            status === 'current' && 'border-2 border-[#2563EB] bg-[#EFF6FF] text-[#2563EB] shadow-sm ring-2 ring-[#2563EB]/15',
            status === 'unlocked' && 'border-slate-200/90 bg-[#FFFFFF] text-slate-800 hover:border-[#2563EB]/40',
            status === 'locked' && 'border-slate-200 bg-slate-100/90 text-slate-400',
          )}
        >
          {status === 'completed' ? (
            <Check className="h-5 w-5 stroke-[2.5]" />
          ) : status === 'locked' ? (
            <Lock className="h-4 w-4" />
          ) : (
            <span>{level}</span>
          )}
        </span>
        {!isLast && (
          <span
            className={cn(
              'mt-1 w-0.5 flex-1 rounded-full',
              status === 'completed' ? 'bg-emerald-300' : 'bg-slate-200',
            )}
          />
        )}
      </div>

      <Card
        className={cn(
          'mb-4 flex-1 rounded-2xl border border-slate-200/80 bg-[#FFFFFF] shadow-xs transition-all duration-200',
          SIZE_CLASSES[size],
          status === 'current' && 'border-[#BFDBFE] ring-1 ring-[#2563EB]/15 shadow-sm',
          status === 'completed' && 'hover:border-slate-300',
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">{copy.hint}</p>
            <h3 className="text-base font-bold text-slate-900 mt-0.5">{title}</h3>
          </div>
          {openable ? (
            <Button
              size="sm"
              variant={status === 'completed' ? 'outline' : 'primary'}
              onClick={onOpen}
              className={status === 'current' ? 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white shadow-xs' : ''}
            >
              {copy.cta} <ChevronRight className="h-3.5 w-3.5 ml-1" />
            </Button>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-slate-100/80 px-3 py-1.5 text-xs font-semibold text-slate-500">
              <Lock className="h-3.5 w-3.5" /> Complete Level {level - 1} to unlock
            </span>
          )}
        </div>
        <div className="mt-3.5">
          <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{done}/{total} items</span>
            <span className="flex items-center gap-2">
              {overallScore != null && (
                <span className="inline-flex items-center gap-1 font-semibold text-[#2563EB]">
                  <Trophy className="h-3 w-3 text-[#2563EB]" /> Score: {overallScore}%
                </span>
              )}
              <span className="text-slate-600">
                {status === 'completed'
                  ? 'Complete'
                  : status === 'locked'
                  ? `Complete Level ${level - 1} to unlock`
                  : `${done}/${total} done`}
              </span>
            </span>
          </div>
          <ProgressBar value={pct} />
        </div>
      </Card>
    </li>
  );
}

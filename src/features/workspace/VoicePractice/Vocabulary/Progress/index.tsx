"use client";
import { CheckCircle2, Circle, Volume2 } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Button } from '@/components/ui/Button';
import type { PlanWord } from '../types';

interface ProgressWordProps {
  index: number;
  word: PlanWord;
  completed: boolean;
  current?: boolean;
  onListen?: (word: string) => void;
}

export function VocabularyWordProgress({ index, word, completed, current, onListen }: ProgressWordProps) {
  return (
    <div className={cn(
      'flex items-center gap-2 text-xs',
      completed ? 'text-[#2563EB] font-semibold' : current ? 'text-[#2563EB] font-bold' : 'text-slate-500',
    )}>
      {completed ? (
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 stroke-[2.5]" />
      ) : (
        <Circle className="h-3.5 w-3.5 shrink-0" />
      )}
      <span>
        Item {index + 1} of 10: {word.word}
      </span>
      {!completed && onListen && (
        <Button
          size="xs"
          variant="ghost"
          className="ml-auto text-slate-500 hover:text-[#2563EB]"
          onClick={() => onListen(word.word)}
        >
          <Volume2 className="h-3 w-3" />
        </Button>
      )}
    </div>
  );
}

export function VocabularySessionProgress({ done, total }: { done: number; total: number }) {
  const reducesMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  return (
    <div className="flex items-center gap-3">
      <div className="flex-1">
        <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
          {!reducesMotion && (
            <div
              className="h-full rounded-full bg-[#2563EB] transition-all duration-300 ease-out"
              style={{ width: `${total ? (done / total) * 100 : 0}%` }}
            />
          )}
        </div>
      </div>
      <span className="text-sm font-bold text-[#2563EB] whitespace-nowrap tabular-nums">
        {done}/{total} Completed
      </span>
    </div>
  );
}

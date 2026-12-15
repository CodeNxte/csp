"use client";
import { useMemo, useState } from 'react';
import { Search, Play, RotateCcw, CheckCircle2, Clock } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Dropdown } from '@/components/ui/Dropdown';
import { cn } from '@/lib/cn';
import { SPEAKING_CATEGORIES, SPEAKING_DIFFICULTIES } from '@/features/workspace/VoicePractice/components/speaking/speakingScenarios';
import type {
  SpeakingCategory,
  SpeakingDifficulty,
  SpeakingScenario,
} from '@/features/workspace/VoicePractice/components/speaking/speakingScenarios';

/** How many times a scenario has been completed. */
interface CompletionRecord {
  count?: number;
}

/** Why the user tapped a scenario card. */
export type ScenarioLaunchMode = 'start' | 'continue' | 'restart';

export interface ScenarioLibraryProps {
  scenarios: SpeakingScenario[];
  completedMap: Record<string, CompletionRecord>;
  draftMap: Record<string, unknown>;
  onSelect: (scenario: SpeakingScenario, mode: ScenarioLaunchMode) => void;
}

type FilterValue<T extends string> = T | 'All';

const difficultyColor = (d: SpeakingDifficulty): 'green' | 'yellow' | 'red' =>
  d === 'Easy' ? 'green' : d === 'Medium' ? 'yellow' : 'red';

export default function ScenarioLibrary({ scenarios, completedMap, draftMap, onSelect }: ScenarioLibraryProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<FilterValue<SpeakingCategory>>('All');
  const [difficulty, setDifficulty] = useState<FilterValue<SpeakingDifficulty>>('All');

  const filtered = useMemo(() => scenarios.filter((s: SpeakingScenario) => {
    if (category !== 'All' && s.category !== category) return false;
    if (difficulty !== 'All' && s.difficulty !== difficulty) return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      if (!`${s.title} ${s.situation} ${s.objective}`.toLowerCase().includes(q)) return false;
    }
    return true;
  }), [scenarios, category, difficulty, query]);

  return (
    <div className="space-y-5 fade-in">
      {/* Search & Filter Bar */}
      <div className="flex flex-col md:flex-row gap-3 rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-4 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-[#64748B]" aria-hidden />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search speaking scenarios…"
            aria-label="Search scenarios"
            className="w-full h-10 pl-10 pr-4 rounded-full border border-indigo-100 bg-white/90 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-indigo-500/20 transition-colors"
          />
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Dropdown
            value={category}
            onChange={(v) => setCategory(v as FilterValue<SpeakingCategory>)}
            ariaLabel="Filter by category"
            options={[
              { value: 'All', label: 'All Categories' },
              ...SPEAKING_CATEGORIES.map((c) => ({ value: c, label: c })),
            ]}
          />
          <Dropdown
            value={difficulty}
            onChange={(v) => setDifficulty(v as FilterValue<SpeakingDifficulty>)}
            ariaLabel="Filter by difficulty"
            options={[
              { value: 'All', label: 'All Levels' },
              ...SPEAKING_DIFFICULTIES.map((d) => ({ value: d, label: d })),
            ]}
          />
        </div>
      </div>

      {filtered.length === 0 && (
        <div className="rounded-2xl border border-indigo-100/70 bg-indigo-50/50 text-center py-12 px-6">
          <p className="text-sm font-bold text-[#0F172A]">No scenarios match your search filters</p>
          <p className="text-xs text-[#64748B] mt-1">Clear your search query or select a different category.</p>
        </div>
      )}

      {/* Scenarios Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((s: SpeakingScenario) => {
          const done = completedMap[s.id];
          const draft = draftMap[s.id];
          return (
            <div
              key={s.id}
              className="rounded-2xl border border-white/90 bg-white/90 backdrop-blur-md p-5 flex flex-col gap-3 shadow-[0_8px_30px_rgba(99,102,241,0.06)] hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(99,102,241,0.1)] transition-all"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-[#2563EB]">
                    <Clock className="w-4 h-4" aria-hidden />
                  </span>
                  <h3 className="font-bold text-[#0F172A] leading-snug text-sm">{s.title}</h3>
                </div>
                {done && <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" aria-label="Completed" />}
              </div>
              <div className="flex flex-wrap gap-1.5">
                <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-600">
                  {s.category}
                </span>
                <Badge color={difficultyColor(s.difficulty)} size="xs">{s.difficulty}</Badge>
                <span className="inline-flex items-center rounded-full bg-purple-100/75 px-2.5 py-0.5 text-[11px] font-semibold text-[#6D28D9]">
                  {s.estimatedDuration}
                </span>
                {(done?.count ?? 0) > 1 && (
                  <span className="inline-flex items-center rounded-full bg-emerald-100/80 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                    ×{done.count} done
                  </span>
                )}
              </div>
              <p className="text-xs text-[#475569] leading-relaxed line-clamp-2">{s.situation}</p>
              <div className="flex flex-wrap items-center gap-2 mt-auto pt-3 border-t border-indigo-100/70">
                {draft && !done ? (
                  <>
                    <Button
                      size="sm"
                      variant="gradient"
                      pill
                      className="flex-1"
                      onClick={() => onSelect(s, 'continue')}
                    >
                      <Play className="w-3.5 h-3.5 fill-current mr-1.5" /> Continue
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      pill
                      onClick={() => onSelect(s, 'restart')}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </Button>
                  </>
                ) : done ? (
                  <Button
                    size="sm"
                    variant="ai"
                    pill
                    className="w-full"
                    onClick={() => onSelect(s, 'restart')}
                  >
                    <RotateCcw className="w-3.5 h-3.5 mr-1.5" /> Practice Again
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="gradient"
                    pill
                    className="w-full"
                    onClick={() => onSelect(s, 'start')}
                  >
                    <Play className="w-3.5 h-3.5 fill-current mr-1.5" /> Start Speaking
                  </Button>
                )}
                {Boolean(draft) && (
                  <span className={cn('inline-flex items-center gap-1 text-[11px] text-[#4F46E5] font-semibold')}>
                    <Clock className="w-3 h-3" /> Unfinished draft
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

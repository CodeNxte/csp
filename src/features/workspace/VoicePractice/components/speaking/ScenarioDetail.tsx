"use client";
import { ArrowLeft, Play, RotateCcw, ListChecks, Target, MapPin } from 'lucide-react';
import { Card, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import type { SpeakingScenario, SpeakingDifficulty } from '@/features/workspace/VoicePractice/components/speaking/speakingScenarios';

export interface CompletionRecord {
  count?: number;
}

export interface ScenarioDetailProps {
  scenario: SpeakingScenario;
  completed?: CompletionRecord | null;
  draft?: unknown;
  onStart: () => void;
  onContinue: () => void;
  onRestart: () => void;
  onBack: () => void;
}

const difficultyColor = (d: SpeakingDifficulty): 'green' | 'yellow' | 'red' =>
  d === 'Easy' ? 'green' : d === 'Medium' ? 'yellow' : 'red';

export default function ScenarioDetail({ scenario, completed, draft, onStart, onContinue, onRestart, onBack }: ScenarioDetailProps) {
  return (
    <div className="space-y-5 fade-in max-w-4xl mx-auto">
      <Button
        variant="secondary"
        size="sm"
        pill
        icon={ArrowLeft}
        onClick={onBack}
      >
        All Scenarios
      </Button>

      <div className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
        <h2 className="text-2xl font-extrabold text-[#0F172A] tracking-tight">{scenario.title}</h2>
        <div className="flex flex-wrap gap-2 mt-3">
          <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-0.5 text-xs font-semibold text-indigo-600">
            {scenario.category}
          </span>
          <Badge color={difficultyColor(scenario.difficulty)}>{scenario.difficulty}</Badge>
          <span className="inline-flex items-center rounded-full bg-purple-100/75 px-3 py-0.5 text-xs font-semibold text-[#6D28D9]">
            {scenario.estimatedDuration}
          </span>
          {completed && (
            <span className="inline-flex items-center rounded-full bg-emerald-100/80 px-3 py-0.5 text-xs font-semibold text-emerald-700">
              Completed ✓{(completed.count ?? 0) > 1 ? ` ×${completed.count}` : ''}
            </span>
          )}
        </div>
      </div>

      <Card className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
        <CardContent className="p-6">
          <CardTitle className="text-sm font-bold text-[#0F172A] flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#2563EB]" /> Scenario Situation
          </CardTitle>
          <p className="text-sm text-[#475569] leading-relaxed mt-2">{scenario.situation}</p>
        </CardContent>
      </Card>

      <Card className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
        <CardContent className="p-6">
          <CardTitle className="text-sm font-bold text-[#0F172A] flex items-center gap-2">
            <Target className="w-4 h-4 text-[#6D28D9]" /> Your Core Objective
          </CardTitle>
          <p className="text-sm text-[#475569] leading-relaxed mt-2">{scenario.objective}</p>
          <p className="text-xs text-[#64748B] mt-2 font-medium italic">Primary Goal: {scenario.conversationGoal}</p>
        </CardContent>
      </Card>

      <Card className="rounded-[20px] border border-indigo-100/80 bg-gradient-to-br from-indigo-50/90 via-purple-50/75 to-white/95 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
        <CardContent className="p-6">
          <CardTitle className="text-sm font-bold text-[#0F172A] flex items-center gap-2">
            <ListChecks className="w-4 h-4 text-[#2563EB]" /> What You Should Talk About
          </CardTitle>
          <ul className="space-y-2 mt-3">
            {scenario.instructions.map((t: string, i: number) => (
              <li key={i} className="flex items-start gap-2.5 text-sm font-medium text-[#1E293B]">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-100 text-[11px] text-[#2563EB] font-bold shrink-0 mt-0.5">
                  {i + 1}
                </span>
                <span>{t}</span>
              </li>
            ))}
          </ul>
          <p className="text-xs text-[#475569] mt-4 leading-relaxed">
            Speak naturally for at least 2 minutes; Stop &amp; Submit unlocks at 02:00 (auto-submits at 05:00 max).
          </p>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-3 pt-1">
        {Boolean(draft) ? (
          <>
            <Button variant="gradient" size="lg" pill onClick={onContinue}>
              <Play className="w-4 h-4 mr-1.5 fill-current" /> Continue Unfinished Session
            </Button>
            <Button variant="secondary" size="lg" pill onClick={onRestart}>
              <RotateCcw className="w-4 h-4 mr-1.5" /> Start Again
            </Button>
          </>
        ) : (
          <Button variant="gradient" size="lg" pill onClick={onStart}>
            <Play className="w-4 h-4 mr-1.5 fill-current" /> {completed ? 'Practice Again' : 'Start Speaking Practice'}
          </Button>
        )}
      </div>
    </div>
  );
}

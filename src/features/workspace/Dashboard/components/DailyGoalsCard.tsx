"use client";
import { useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Circle, Trophy, Download, ArrowRight, Loader2, RefreshCw } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/Progress';
import { cn } from '@/lib/cn';
import { useRouter } from "next/navigation";
import userActivityService from '@/services/userActivity.service';

/** One checklist item for the day. */
interface DailyGoal {
  id: number;
  title: string;
  category: string;
  xp: number;
  completed: boolean;
}

const DEFAULT_GOALS: DailyGoal[] = [
  { id: 1, title: 'Complete 1 Voice Practice Drill', category: 'Speaking', xp: 50, completed: false },
  { id: 2, title: 'Optimize Resume for ATS Match', category: 'Resume', xp: 75, completed: false },
  { id: 3, title: 'Practice System Design Scenario', category: 'Interview', xp: 100, completed: false },
  { id: 4, title: 'Generate 1 LinkedIn Post in Content Studio', category: 'Branding', xp: 40, completed: false },
];

function getGoalPath(category: string): string {
  const mapping: Record<string, string> = {
    Speaking: '/voice',
    Resume: '/ats-check',
    Interview: '/studio',
    Branding: '/content',
  };
  return mapping[category] || '/daily-challenge';
}

export function DailyGoalsCard() {
  const router = useRouter();

  // Connect checklist status directly to authoritative backend completion records
  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ['daily-action-checklist'],
    queryFn: async () => {
      const res = await userActivityService.getChecklist();
      return (res.data?.data ?? res.data ?? res) as {
        goals: DailyGoal[];
        completedCount: number;
        totalCount: number;
        progressPct: number;
      };
    },
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  });

  // Merge server goals with defaults, preserving order and adding completion status from server.
  // (Plain computation - React Compiler memoizes this automatically.)
  const serverGoalsMap = new Map((data?.goals ?? []).map((g) => [g.id, g]));
  const goals = data?.goals?.length
    ? DEFAULT_GOALS.map((defaultGoal: DailyGoal) => {
      const serverGoal = serverGoalsMap.get(defaultGoal.id);
      return serverGoal ? { ...defaultGoal, ...serverGoal } : defaultGoal;
    })
    : DEFAULT_GOALS;

  const completedCount = goals.filter((g) => g.completed).length;
  const progressPct = goals.length > 0 ? Math.round((completedCount / goals.length) * 100) : 0;

  const handleExportReport = useCallback(() => {
    const file = new Blob([
      `CAREERSPHEREAI - CAREER READINESS REPORT\n` +
      `Date: ${new Date().toLocaleDateString()}\n\n` +
      `Daily Action Checklist Completed: ${completedCount}/${goals.length} (${progressPct}%)\n` +
      goals.map((g: DailyGoal) => `- [${g.completed ? 'X' : ' '}] ${g.title} (${g.category}) - ${g.xp} XP - ${g.completed ? 'Completed' : 'Pending'}`).join('\n')
    ], { type: 'text/plain' });
    const element = document.createElement('a');
    element.href = URL.createObjectURL(file);
    element.download = `CareerSphereAI_Report_${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  }, [completedCount, goals, progressPct]);

  return (
    <Card className="h-full flex flex-col justify-between p-4 sm:p-5" hover={false}>
      <CardHeader className="flex-none flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-indigo-100/70 p-0 mb-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-indigo-100 bg-indigo-50 text-[#6D28D9]">
            <Trophy className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <CardTitle className="text-sm font-extrabold text-[#0F172A] truncate">Daily Action Checklist</CardTitle>
            <p className="text-[11px] text-[#64748B] mt-0.5 truncate">1-click actions that raise your CareerScore™</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 self-end sm:self-auto shrink-0">
          <Button
            size="xs"
            variant="ghost"
            onClick={() => refetch()}
            disabled={isFetching}
            className="h-8 w-8 p-0"
            title="Refresh checklist status"
            aria-label="Refresh checklist"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", isFetching && "animate-spin")} />
          </Button>
          <Button
            size="xs"
            variant="secondary"
            onClick={handleExportReport}
            aria-label="Export Career Readiness Report"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" /> Export
          </Button>
        </div>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col pt-4 p-0">
        <div className="flex-none mb-3.5">
          <div className="flex justify-between text-xs font-semibold mb-1.5">
            <span className="text-[#64748B]">Daily Completion</span>
            <span className="text-[#2563EB] font-bold">
              {completedCount} of {goals.length} ({progressPct}%)
            </span>
          </div>
          <ProgressBar value={progressPct} color={progressPct === 100 ? "success" : "accent"} size="xs" />
        </div>

        {isLoading ? (
          <div className="py-8 flex flex-col items-center justify-center gap-2 text-xs text-[#64748B]">
            <Loader2 className="w-5 h-5 animate-spin text-[#2563EB]" />
            <span>Checking activity records…</span>
          </div>
        ) : isError ? (
          <div className="py-6 text-center text-xs text-[#64748B] space-y-2">
            <p>Could not load live checklist status.</p>
            <Button size="xs" variant="secondary" onClick={() => refetch()}>
              Retry
            </Button>
          </div>
        ) : (
          <div className="space-y-2" role="list" aria-label="Daily action checklist">
            {goals.map((goal: DailyGoal) => (
              <button
                key={goal.id}
                type="button"
                onClick={() => {
                  if (!goal.completed) router.push(getGoalPath(goal.category));
                }}
                disabled={goal.completed}
                role="listitem"
                aria-label={`${goal.completed ? 'Completed: ' : 'Start: '}${goal.title} (${goal.category}) - ${goal.xp} XP`}
                className={cn(
                  'group flex w-full items-center justify-between cursor-pointer rounded-xl border p-2.5 transition-all text-left',
                  goal.completed
                    ? 'border-emerald-200/80 bg-emerald-50/50 cursor-default'
                    : 'border-indigo-100/70 bg-indigo-50/35 hover:border-indigo-200 hover:bg-indigo-50/60'
                )}
              >
                <div className="flex items-center gap-3 min-w-0 pr-2">
                  {goal.completed ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A34A]" aria-hidden="true" />
                  ) : (
                    <Circle className="h-4 w-4 shrink-0 text-[#94A3B8] group-hover:text-[#2563EB] transition-colors" aria-hidden="true" />
                  )}
                  <div className="min-w-0">
                    <p className={cn('text-xs font-semibold break-words leading-tight', goal.completed ? 'line-through text-[#64748B]' : 'text-[#11183F]')}>
                      {goal.title}
                    </p>
                    <span className="text-[10px] font-medium text-[#64748B]">{goal.category}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge color={goal.completed ? "green" : "ai"} size="xs">
                    {goal.completed ? 'Done' : `+${goal.xp} XP`}
                  </Badge>
                  {!goal.completed && (
                    <ArrowRight className="w-3.5 h-3.5 text-[#94A3B8] group-hover:text-[#2563EB] transition-colors" />
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

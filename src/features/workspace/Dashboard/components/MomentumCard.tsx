"use client";
import { useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardTitle, CardContent } from '@/components/ui/Card';
import { Flame, Trophy } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/Progress';
import { useGamifyStore, startPolling } from '@/stores/gamify-store';
import userActivityService from '@/services/userActivity.service';
import type { UserActivityEntry } from '@/types';

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
// Pre-hydration fallback only. Authoritative level/ladder comes from the
// backend (GET /api/gamify → gamifyStore) using XP_LEVELS:
// Beginner 0 · Hustler 500 · CareerPro 2000 · Elite 5000.
const XP_PER_LEVEL_FALLBACK = 500;

export function MomentumCard() {
  const { xp, streak, level, nextLevel, levelProgress, refreshProgress } = useGamifyStore();
  const today = new Date().getDay(); // 0=Sun...6=Sat

  // Start real-time polling for XP/streak updates
  useEffect(() => {
    const unsubscribe = startPolling(15000); // Poll every 15 seconds
    refreshProgress();
    return unsubscribe;
  }, [refreshProgress]);

  const { data: activities = [], isError: activitiesError, refetch: refetchActivities } = useQuery<UserActivityEntry[]>({
    queryKey: ['user-activities-momentum', 50],
    queryFn: async () => {
      const res = await userActivityService.getActivities(50);
      const payload = (res.data?.data as UserActivityEntry[] | undefined) ?? res.data ?? res;
      return Array.isArray(payload) ? payload : Array.isArray(payload?.data) ? payload.data : [];
    },
    staleTime: 2 * 60 * 1000,
    retry: 1,
  });

  const activityData = useMemo(() => {
    if (activities.length === 0) return [0, 0, 0, 0, 0, 0, 0];
    const now = new Date();
    const monday = new Date(now);
    monday.setDate(now.getDate() - ((now.getDay() === 0 ? 7 : now.getDay()) - 1));
    monday.setHours(0, 0, 0, 0);
    const map = [0, 0, 0, 0, 0, 0, 0];
    activities.forEach((a) => {
      const d = new Date((a.created_at || a.timestamp) as string | number | Date);
      if (d >= monday) {
        const idx = (d.getDay() === 0 ? 7 : d.getDay()) - 1;
        map[idx] = 1;
      }
    });
    return map;
  }, [activities]);

  const rank = typeof level === 'string' && level ? level : 'Beginner';
  const hasServerProgress = levelProgress && typeof levelProgress.percent === 'number';
  const xpInLevel = hasServerProgress ? levelProgress.intoLevel : xp % XP_PER_LEVEL_FALLBACK;
  const xpLevelSize = hasServerProgress
    ? levelProgress.intoLevel + levelProgress.needed
    : XP_PER_LEVEL_FALLBACK;
  const xpProgress = hasServerProgress
    ? levelProgress.percent
    : Math.round((xpInLevel / XP_PER_LEVEL_FALLBACK) * 100);
  const xpToNext = hasServerProgress ? levelProgress.needed : XP_PER_LEVEL_FALLBACK - xpInLevel;
  const nextLabel = nextLevel?.level || 'Max level';

  return (
    <Card className="h-full flex flex-col justify-between p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2 pb-3.5 border-b border-indigo-100/70">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-amber-200/70 bg-amber-100/80 text-amber-600">
            <Flame className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <CardTitle className="text-sm font-extrabold text-[#0F172A] truncate">Weekly Momentum</CardTitle>
            <p className="text-[11px] text-[#64748B] truncate">Rank ladder &amp; 7-day cadence</p>
          </div>
        </div>
        <Badge color="warning" size="xs" className="shrink-0">
          {streak}d Streak
        </Badge>
      </div>

      <CardContent className="mt-4 flex-1 flex flex-col justify-between space-y-4 p-0">
        {/* XP Progress to Next Level */}
        <div className="rounded-xl border border-indigo-100/80 bg-gradient-to-br from-indigo-50/90 via-purple-50/75 to-white/90 p-3.5">
          <div className="flex items-center justify-between text-xs font-semibold mb-2">
            <span className="flex items-center gap-1.5 text-[#11183F]">
              <Trophy className="w-3.5 h-3.5 text-[#8B5CF6]" /> {rank} → {nextLabel}
            </span>
            <span className="text-[#6D28D9] font-bold">{xpInLevel}/{xpLevelSize} XP</span>
          </div>
          <ProgressBar value={xpProgress} color="ai" size="xs" />
          <p className="text-[11px] text-[#64748B] text-right mt-2 font-medium">
            {nextLevel ? `${xpToNext} XP to reach ${nextLabel}` : 'Max level reached'}
          </p>
        </div>

        {/* Weekly Activity Heatmap */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">This Week</p>
            <span className="text-[11px] font-bold text-[#6D28D9]">{xp} XP total</span>
          </div>
          {activitiesError ? (
            <div className="flex items-center justify-between gap-2 rounded-[12px] border border-[#E2E8F0] bg-[#FAFBFF] p-2.5" role="status">
              <p className="text-xs text-[#64748B]">Could not load activity records.</p>
              <button
                type="button"
                onClick={() => refetchActivities()}
                className="text-xs font-semibold text-[#2563EB] hover:underline"
              >
                Retry
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-7 gap-1.5">
              {weekdays.map((day, i) => {
                const isActive = activityData[i] === 1;
                const isToday = i === (today === 0 ? 6 : today - 1);
                return (
                  <div key={day} className="flex flex-col items-center gap-1">
                    <div
                      className={`w-full aspect-square rounded-[8px] border transition-all flex items-center justify-center ${
                        isToday
                          ? 'border-[#2563EB] bg-[#EFF6FF]'
                          : isActive
                          ? 'border-[#16A34A]/30 bg-[#16A34A]/10'
                          : 'border-[#E2E8F0] bg-[#FAFBFF]'
                        }`}
                    >
                      {isActive && <span className={`h-1.5 w-1.5 rounded-full ${isToday ? 'bg-[#2563EB]' : 'bg-[#16A34A]'}`} />}
                    </div>
                    <span className="text-[9px] text-[#64748B] font-semibold">{day[0]}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

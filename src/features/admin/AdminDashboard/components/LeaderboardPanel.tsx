"use client";
import { useState, useEffect } from 'react';
import { Trophy, Flame, BarChart3 } from 'lucide-react';
import { Card, CardContent, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { Tabs } from '@/components/ui/Tabs';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { GlobalLoader } from '@/components/shared/GlobalLoader';
import { DataState } from '@/components/shared/DataState';
import { EmptyState } from '@/components/ui/EmptyState';
import adminService from '@/services/admin.service';
import type { BadgeColor } from '@/components/ui/Badge';

/** The ranking dimensions a user can be sorted by. */
export type LeaderboardMetric = 'overall' | 'aptitude' | 'skill' | 'active';

/** One row of the admin leaderboard. */
export interface LeaderboardUser {
  id?: number | string;
  userId?: number | string | null;
  name?: string;
  targetRole?: string | null;
  streak?: number | null;
  overallScore?: number | null;
  aptitudeScore?: number | null;
  skillScore?: number | null;
  testsCompleted?: number | null;
  [key: string]: unknown;
}

export interface LeaderboardPanelProps {
  /** Opens the user detail drawer. */
  onSelectUser?: (userId: number | string) => void;
}

const METRICS: Record<LeaderboardMetric, { id: LeaderboardMetric; label: string; get: (u: LeaderboardUser) => number | null | undefined; color: BadgeColor }> = {
  overall: { id: 'overall', label: 'Overall', get: (u) => u.overallScore, color: 'green' },
  aptitude: { id: 'aptitude', label: 'Aptitude', get: (u) => u.aptitudeScore, color: 'accent' },
  skill: { id: 'skill', label: 'Skill', get: (u) => u.skillScore, color: 'purple' },
  active: { id: 'active', label: 'Most Active', get: (u) => u.testsCompleted, color: 'orange' },
};

export default function LeaderboardPanel({ onSelectUser }: LeaderboardPanelProps) {
  const [metric, setMetric] = useState<LeaderboardMetric>('overall');
  const [leaderboard, setLeaderboard] = useState<LeaderboardUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const fetchLeaderboard = async (): Promise<void> => {
    try {
      setLoading(true);
      setLoadError(false);
      const res = await adminService.getLeaderboard();
      const payload = (res?.data ?? res) as unknown;
      setLeaderboard(Array.isArray(payload) ? (payload as LeaderboardUser[]) : []);
    } catch (err) {
      console.error('Error fetching admin leaderboard:', err);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional fetch-on-mount
    fetchLeaderboard();
  }, []);

  const rows = [...leaderboard]
    .sort((a: LeaderboardUser, b: LeaderboardUser) => (METRICS[metric]?.get(b) || 0) - (METRICS[metric]?.get(a) || 0))
    .slice(0, 15);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Performance Leaderboard"
        subtitle="Internal administrative ranking based on real database performance"
      />

      <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-1 shadow-card">
        <Tabs
          tabs={Object.values(METRICS).map((m) => ({ id: m.id, label: m.label }))}
          active={metric}
          onChange={(id) => setMetric(id as LeaderboardMetric)}
          variant="underline"
        />
      </div>

      <Card>
        <CardTitle className="flex items-center gap-2"><Trophy className="w-5 h-5 text-warning" /> Top Rankings - {METRICS[metric].label}</CardTitle>
        <CardContent className="mt-3 space-y-2">
          {loading ? (
            <GlobalLoader variant="section" label="Loading rankings…" />
          ) : loadError ? (
            <DataState isError errorTitle="Could not load rankings" onRetry={fetchLeaderboard} />
          ) : rows.length === 0 ? (
            <EmptyState
              icon={BarChart3}
              title="No user rankings available yet"
              description="Rankings appear once users start taking tests and completing assessments."
            />
          ) : (
            rows.map((u: LeaderboardUser, i: number) => {
              const m = METRICS[metric];
              return (
                <button
                  key={u.userId || u.id}
                  onClick={() => {
                    const target = u.userId ?? u.id;
                    if (target != null) onSelectUser?.(target);
                  }}
                  className="w-full flex items-center gap-3 rounded-lg border border-[#E2E8F0] px-3 py-2.5 text-left transition-colors hover:border-[#2563EB]/40">
                  <span className={`h-7 w-7 grid place-items-center rounded-full text-xs font-bold ${
                    i === 0 ? 'bg-warning/20 text-warning' : i === 1 ? 'bg-black/10 text-slate-500' : i === 2 ? 'bg-streak/15 text-streak' : 'bg-slate-50/70 text-slate-500'}`}>
                    {i + 1}
                  </span>
                  <Avatar name={u.name} size="sm" />
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-semibold text-slate-900 truncate">{u.name}</span>
                    <span className="block text-[11px] text-slate-500">{u.targetRole}</span>
                  </span>
                  <span className="hidden sm:flex items-center gap-1.5 text-[11px] text-slate-500">
                    <Flame className="w-3.5 h-3.5 text-streak" /> {u.streak || 0}d
                  </span>
                  <Badge color={m.color} size="sm">{m.get(u)}</Badge>
                </button>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}

"use client";

import { useState, useEffect } from 'react';
import { Users, Zap, Gauge, UserCheck, ClipboardCheck, BarChart3, Sparkles, BookOpen } from 'lucide-react';
import { LazyRegistrationsChart, LazyAttemptsChart, LazyScoreDistributionChart, LazyContentDistributionChart } from './LazyCharts';
import { Card, CardContent, CardTitle } from '@/components/ui/Card';
import { StatCard } from '@/components/ui/StatCard';
import { Badge } from '@/components/ui/Badge';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { GlobalLoader } from '@/components/shared/GlobalLoader';
import { Dropdown } from '@/components/ui/Dropdown';
import { QuickNavStrip } from '@/components/ui/QuickNavStrip';
import adminService from '@/services/admin.service';
import { CHART_COLORS } from '@/lib/chart-palette';

const RANGE_SLICE: Record<string, number> = { today: 1, '7d': 7, '30d': 30, '90d': 30, custom: 30 };

const DATE_RANGES = [
  { id: 'today', label: 'Today' },
  { id: '7d', label: 'Last 7 days' },
  { id: '30d', label: 'Last 30 days' },
  { id: '90d', label: 'Last 3 months' },
];

/** KPI payload from GET /api/admin/dashboard. */
type DashboardKpis = {
  users?: { total: number; active: number; month: number; inactive: number; suspended: number; today: number; week: number };
  activity?: { activeToday: number; testsToday: number; aptitudeAttempts: number; resumeUpdates: number };
  performance?: { avgAptitude: number; avgSkill: number; topUsers: number; needsImprovement: number };
  content?: { vocabulary: number; aptitudeQuestions: number; skillQuestions: number; skills: number; topics: number; roles: number };
  series?: {
    signups?: { day: string; signups: number }[];
    attempts?: { day: string; aptitude: number; skill: number }[];
  };
  [key: string]: unknown;
};

/** User row from GET /api/admin/users (fields rendered on the dashboard). */
type DashboardUser = {
  id: number | string;
  name: string;
  email: string;
  targetRole: string;
  overallScore: number;
  [key: string]: unknown;
};

interface DashboardPanelProps {
  onNavigate?: (tab: string, userId?: number | string | null) => void;
  onSelectUser?: (userId: number | string) => void;
  selectedUserId?: number | string | null;
  onClearUser?: () => void;
}

export default function DashboardPanel({ onNavigate }: DashboardPanelProps) {
  const [range, setRange] = useState('30d');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [kpis, setKpis] = useState<DashboardKpis | null>(null);
  const [usersList, setUsersList] = useState<DashboardUser[]>([]);

  useEffect(() => {
    async function loadData() {
      try {
        const [dashRes, usersRes] = await Promise.all([
          adminService.getDashboardStats(),
          adminService.getUsers(),
        ]);
        setKpis((dashRes.data?.data || dashRes.data || dashRes) as DashboardKpis);
        const usersPayload = (usersRes.data?.data || usersRes.data || usersRes) as unknown;
        setUsersList(
          Array.isArray(usersPayload)
            ? (usersPayload as DashboardUser[])
            : usersPayload && typeof usersPayload === 'object' && Array.isArray((usersPayload as { users?: unknown }).users)
              ? ((usersPayload as { users: DashboardUser[] }).users)
              : [],
        );
      } catch (err) {
        console.error('Failed to load admin dashboard KPIs:', err);
        setLoadError(true);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const u = kpis?.users || { total: 0, active: 0, month: 0, inactive: 0, suspended: 0, today: 0, week: 0 };
  const a = kpis?.activity || { activeToday: 0, testsToday: 0, aptitudeAttempts: 0, resumeUpdates: 0 };
  const p = kpis?.performance || { avgAptitude: 0, avgSkill: 0, topUsers: 0, needsImprovement: 0 };
  const c = kpis?.content || { vocabulary: 0, aptitudeQuestions: 0, skillQuestions: 0, skills: 0, topics: 0, roles: 0 };

  const needImprovement = usersList.filter((x) => x.overallScore < 50).slice(0, 5);
  const topUsers = [...usersList].sort((x, y) => y.overallScore - x.overallScore).slice(0, 5);

  const signupSeries = Array.isArray(kpis?.series?.signups) ? kpis.series.signups : [];
  const attemptSeries = Array.isArray(kpis?.series?.attempts) ? kpis.series.attempts : [];
  const hasSignupData = signupSeries.some((d) => d.signups > 0);
  const hasAttemptData = attemptSeries.some((d) => d.aptitude > 0 || d.skill > 0);

  const scoreDistribution = [
    { range: '0–40', users: usersList.filter((x) => x.overallScore < 40).length },
    { range: '40–60', users: usersList.filter((x) => x.overallScore >= 40 && x.overallScore < 60).length },
    { range: '60–75', users: usersList.filter((x) => x.overallScore >= 60 && x.overallScore < 75).length },
    { range: '75–90', users: usersList.filter((x) => x.overallScore >= 75 && x.overallScore < 90).length },
    { range: '90–100', users: usersList.filter((x) => x.overallScore >= 90).length },
  ];

  const contentDistribution = [
    { label: 'Vocabulary', count: c.vocabulary },
    { label: 'Aptitude Qs', count: c.aptitudeQuestions },
    { label: 'Skill Qs', count: c.skillQuestions },
    { label: 'Topics', count: c.topics },
    { label: 'Skill Topics', count: c.skills },
    { label: 'Roles', count: c.roles },
  ];

  if (loading) {
    return (
      <div className="space-y-6">
        <SectionHeader
          title="Platform Dashboard"
          subtitle="Central control center - monitor multi-users, activity, performance and content"
          action={
            <Dropdown
              value={range}
              onChange={setRange}
              align="right"
              options={DATE_RANGES.map((r) => ({ value: r.id, label: r.label }))}
            />
          }
        />
        <GlobalLoader variant="section" label="Loading platform dashboard…" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="space-y-6">
        <SectionHeader title="Platform Dashboard" subtitle="Central control center - monitor multi-users, activity, performance and content" />
        <Card className="rounded-[20px] border border-[#E2E8F0] bg-[#FFFFFF] p-8 text-center shadow-card">
          <p className="text-sm font-bold text-[#11183F]">Could not load dashboard analytics</p>
          <p className="mt-1 text-xs text-[#64748B]">Check your connection and try again.</p>
          <button
            onClick={() => {
              setLoadError(false);
              setLoading(true);
              adminService.getDashboardStats()
                .then((r) => setKpis((r.data?.data || r.data || r) as DashboardKpis))
                .catch(() => setLoadError(true))
                .finally(() => setLoading(false));
              adminService.getUsers()
                .then((r) => {
                  const p = (r.data?.data || r.data || r) as unknown;
                  setUsersList(
                    Array.isArray(p)
                      ? (p as DashboardUser[])
                      : p && typeof p === 'object' && Array.isArray((p as { users?: unknown }).users)
                        ? ((p as { users: DashboardUser[] }).users)
                        : [],
                  );
                })
                .catch(() => {});
            }}
            className="mt-4 rounded-[10px] bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] shadow-xs cursor-pointer transition-colors"
          >
            Retry
          </button>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <QuickNavStrip
        ariaLabel="Admin quick shortcuts"
        items={[
          { id: 'adm-overview', label: 'Platform Analytics', icon: BarChart3, active: true },
          { id: 'adm-users', label: 'Users CRM', icon: Users, onClick: () => onNavigate?.('users') },
          { id: 'adm-ai', label: 'AI Prompt Control', icon: Sparkles, tone: 'lavender', onClick: () => onNavigate?.('prompts') },
          { id: 'adm-content', label: 'Question Bank', icon: BookOpen, onClick: () => onNavigate?.('skillTests') },
        ]}
      />
      <SectionHeader
        title="Platform Dashboard"
        subtitle="Central control center - monitor multi-users, activity, performance and content"
        action={
          <Dropdown
            value={range}
            onChange={setRange}
            align="right"
            options={DATE_RANGES.map((r) => ({ value: r.id, label: r.label }))}
          />
        }
      />

      {/* User KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Users" value={u.total} icon={Users} color="primary" className="cursor-pointer" hint="All registered accounts" />
        <StatCard label="Active Users" value={u.active} icon={UserCheck} color="success" className="cursor-pointer" hint="Active & verified accounts" />
        <StatCard label="New Users" value={u.month} icon={Users} color="primary" className="cursor-pointer" hint={`${u.today} today · ${u.week} this week`} />
        <StatCard label="Suspended" value={u.suspended} icon={Users} color="warning" className="cursor-pointer" hint={`${u.suspended} accounts suspended`} />
      </div>

      {/* Activity KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Active Today" value={a.activeToday} icon={Zap} color="success" className="cursor-pointer" />
        <StatCard label="Tests Attempted" value={a.testsToday} icon={ClipboardCheck} color="primary" className="cursor-pointer" />
        <StatCard label="Aptitude Attempts" value={a.aptitudeAttempts} icon={ClipboardCheck} color="primary" className="cursor-pointer" />
        <StatCard label="Resume Updates" value={a.resumeUpdates} icon={Zap} color="primary" className="cursor-pointer" />
      </div>

      {/* Performance KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Avg Aptitude" value={p.avgAptitude} unit="%" icon={Gauge} color="success" />
        <StatCard label="Avg Skill" value={p.avgSkill} unit="%" icon={Gauge} color="success" />
        <StatCard label="Top Performers" value={p.topUsers} icon={Gauge} color="primary" />
        <StatCard label="Need Improvement" value={p.needsImprovement} icon={Gauge} color="danger" className="cursor-pointer" hint="Overall score < 50" />
      </div>

      {/* Content KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
         {[
           { label: 'Vocabulary', value: c.vocabulary, tab: 'vocabulary' },
           { label: 'Aptitude Qs', value: c.aptitudeQuestions, tab: 'aptitude' },
           { label: 'Skill Qs', value: c.skillQuestions, tab: 'skillTests' },
           { label: 'Topics', value: c.topics, tab: 'topics' },
           { label: 'Skill Topics', value: c.skills, tab: 'skillTopics' },
           { label: 'Roles', value: c.roles, tab: 'roles' },
         ].map((item) => (
            <button
              key={item.label}
              onClick={() => onNavigate?.(item.tab)}
              className="rounded-[16px] border border-[#E2E8F0] bg-[#FFFFFF] p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C7D9FF] hover:shadow-card-hover shadow-card cursor-pointer"
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#64748B]">{item.label}</p>
              <p className="mt-1 text-2xl font-bold text-[#11183F]">{(item.value ?? 0).toLocaleString()}</p>
            </button>
          ))}
      </div>

      {/* Charts - real per-day series from the backend (last 30 days) */}
      <div className="grid lg:grid-cols-2 gap-4">
        <Card className="rounded-[16px] border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-card">
          <CardTitle className="text-base font-bold text-[#11183F] mb-3">Registrations — Last 30 Days</CardTitle>
          <CardContent className="h-64 min-h-[16rem] w-full min-w-0 p-0">
            {hasSignupData ? (
              <LazyRegistrationsChart data={signupSeries} range={range} RANGE_SLICE={RANGE_SLICE} />
            ) : (
              <p className="py-16 text-center text-sm text-[#94A3B8]">No registrations in the last 30 days.</p>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-[16px] border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-card">
          <CardTitle className="text-base font-bold text-[#11183F] mb-3">Test Attempts — Aptitude vs Skill</CardTitle>
          <CardContent className="h-64 min-h-[16rem] w-full min-w-0 p-0">
            {hasAttemptData ? (
              <LazyAttemptsChart data={attemptSeries} range={range} RANGE_SLICE={RANGE_SLICE} />
            ) : (
              <p className="py-16 text-center text-sm text-[#94A3B8]">No test attempts in the last 30 days.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card className="rounded-[16px] border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-card">
          <CardTitle className="text-base font-bold text-[#11183F] mb-3">Score Distribution</CardTitle>
          <CardContent className="h-64 min-h-[16rem] w-full min-w-0 p-0">
            <LazyScoreDistributionChart data={scoreDistribution} />
          </CardContent>
        </Card>

        <Card className="rounded-[16px] border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-card">
          <CardTitle className="text-base font-bold text-[#11183F] mb-3">Content Distribution</CardTitle>
          <CardContent className="h-64 min-h-[16rem] w-full min-w-0 flex items-center p-0">
            <div className="h-full min-w-0 flex-1">
              <LazyContentDistributionChart data={contentDistribution} />
            </div>
            <ul className="space-y-1.5 text-xs">
              {contentDistribution.map((d, i) => (
                <li key={d.label} className="flex items-center gap-2 text-[#64748B]">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} />
                  {d.label} — <span className="font-semibold text-[#11183F]">{(d.count ?? 0).toLocaleString()}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* Drill-down lists */}
      <div className="grid lg:grid-cols-2 gap-4">
        <Card className="rounded-[16px] border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-card">
          <div className="flex items-center justify-between mb-3 border-b border-[#E2E8F0] pb-3">
            <CardTitle className="text-base font-bold text-[#11183F]">Top Performing Users</CardTitle>
            <button onClick={() => onNavigate?.('leaderboard')} className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer">
              View Leaderboard →
            </button>
          </div>
          <div className="space-y-2 mt-3">
            {topUsers.map((x, i) => (
              <button
                key={x.id}
                onClick={() => onNavigate?.('users', x.id)}
                className="w-full flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#FAFBFF] px-3.5 py-2.5 text-left hover:border-[#C7D9FF] hover:bg-[#FFFFFF] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3">
                  <span className="h-6 w-6 grid place-items-center rounded-full bg-[#EEF4FF] border border-[#C7D9FF] text-[11px] font-bold text-[#2563EB]">
                    {i + 1}
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-[#11183F]">{x.name}</span>
                    <span className="block text-[11px] text-[#64748B]">{x.targetRole}</span>
                  </span>
                </span>
                <Badge color="green" size="sm">{x.overallScore}</Badge>
              </button>
            ))}
            {topUsers.length === 0 && <p className="py-6 text-center text-sm text-[#94A3B8]">No user scores yet.</p>}
          </div>
        </Card>

        <Card className="rounded-[16px] border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-card">
          <div className="flex items-center justify-between mb-3 border-b border-[#E2E8F0] pb-3">
            <CardTitle className="text-base font-bold text-[#11183F]">Users Needing Improvement</CardTitle>
            <button onClick={() => onNavigate?.('users')} className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer">
              Open Users CRM →
            </button>
          </div>
          <div className="space-y-2 mt-3">
            {needImprovement.map((x) => (
              <button
                key={x.id}
                onClick={() => onNavigate?.('users', x.id)}
                className="w-full flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#FAFBFF] px-3.5 py-2.5 text-left hover:border-[#C7D9FF] hover:bg-[#FFFFFF] transition-colors cursor-pointer"
              >
                <span>
                  <span className="block text-sm font-semibold text-[#11183F]">{x.name}</span>
                  <span className="block text-[11px] text-[#64748B]">{x.email}</span>
                </span>
                <Badge color="red" size="sm">{x.overallScore}</Badge>
              </button>
            ))}
            {needImprovement.length === 0 && <p className="py-6 text-center text-sm text-[#94A3B8]">No low performers in the current dataset.</p>}
          </div>
        </Card>
      </div>
    </div>
  );
}

"use client";
import { useCallback, useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { GlobalLoader } from '@/components/shared/GlobalLoader';
import { LineChart } from 'lucide-react';
import adminService from '@/services/admin.service';
import { apiErrorMessage } from '@/lib/http';

interface AnalyticsPayload {
  users?: { total: number; new30d: number; suspended: number; verified: number; byPlan: Record<string, number> };
  builders?: { resumes: number; publishedResumes: number };
  content?: Record<string, number>;
  aiUsage?: { resumeAnalyses: number; recordedGenerations: number; atsScoredResumes: number; note?: string };
  engagement?: { activities30d: number; assessmentsTotal: number; avgAssessmentScore: number; xpEvents: number; notifications: number };
  billing?: { activeSubscriptions: number; successfulPayments: number; grossVolumePaise: number };
  generatedAt?: string;
}

function Kpi({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{label}</p>
        <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>
        {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      </CardContent>
    </Card>
  );
}

function Row({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-2 last:border-0">
      <span className="text-sm text-slate-500">{label}</span>
      <span className="text-sm font-semibold text-slate-900">{value}</span>
    </div>
  );
}

const paise = (v: number) => `₹${(v / 100).toLocaleString('en-IN')}`;

/**
 * Application analytics (admin/super_admin).
 *
 * All figures are aggregated server-side from tables the application already
 * writes (see /api/admin/analytics). The AI block counts persisted AI-backed
 * records, not live token metering - the panel states that explicitly so the
 * numbers are not over-read.
 */
export default function AnalyticsPanel() {
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminService.getAnalytics();
      setData(res as AnalyticsPayload);
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to load analytics'));
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const run = async () => { await load(); };
    void run();
  }, [load]);

  if (loading && !data) {
    return (
      <Card><CardContent className="p-0"><GlobalLoader variant="section" label="Crunching platform analytics…" /></CardContent></Card>
    );
  }

  if (error && !data) {
    return (
      <Card><CardContent className="p-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between" role="alert">
          <p className="text-sm text-error">{error}</p>
          <button type="button" onClick={() => void load()} className="text-xs font-semibold text-[#2563EB] hover:underline">Retry</button>
        </div>
      </CardContent></Card>
    );
  }

  if (!data) return null;
  const c = data.content ?? {};

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Application Analytics"
        subtitle={data.generatedAt ? `Aggregated from live tables · generated ${new Date(data.generatedAt).toLocaleString()}` : 'Aggregated from live tables'}
        action={<button type="button" onClick={() => void load()} className="text-xs font-semibold text-[#2563EB] hover:underline">Refresh</button>}
      />

      {error && <p className="text-xs text-error" role="alert">{error} (showing last loaded data)</p>}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Kpi label="Users" value={data.users?.total ?? 0} hint={`+${data.users?.new30d ?? 0} in 30 days`} />
        <Kpi label="Verified" value={data.users?.verified ?? 0} hint={`${data.users?.suspended ?? 0} suspended`} />
        <Kpi label="Active subscriptions" value={data.billing?.activeSubscriptions ?? 0} hint={`${data.billing?.successfulPayments ?? 0} payments`} />
        <Kpi label="Gross volume" value={paise(data.billing?.grossVolumePaise ?? 0)} hint="Successful payments, paise→₹" />
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card>
          <CardContent className="p-0">
            <div className="border-b border-[#E2E8F0] px-4 py-3"><p className="text-sm font-semibold text-slate-900">Engagement (30d window where noted)</p></div>
            <Row label="Activities logged (30d)" value={data.engagement?.activities30d ?? 0} />
            <Row label="Assessment attempts (all time)" value={data.engagement?.assessmentsTotal ?? 0} />
            <Row label="Average assessment score" value={data.engagement?.avgAssessmentScore ?? 0} />
            <Row label="XP events (all time)" value={data.engagement?.xpEvents ?? 0} />
            <Row label="Notifications created" value={data.engagement?.notifications ?? 0} />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-0">
            <div className="border-b border-[#E2E8F0] px-4 py-3"><p className="text-sm font-semibold text-slate-900">Builders</p></div>
            <Row label="Resumes created" value={data.builders?.resumes ?? 0} />
            <Row label="Shared/published resumes" value={data.builders?.publishedResumes ?? 0} />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-0">
            <div className="border-b border-[#E2E8F0] px-4 py-3"><p className="text-sm font-semibold text-slate-900">Content volume</p></div>
            <Row label="Aptitude questions" value={c.aptitudeQuestions ?? 0} />
            <Row label="Skill questions" value={c.skillQuestions ?? 0} />
            <Row label="Interview questions" value={c.interviewQuestions ?? 0} />
            <Row label="Skill / role catalog entries" value={`${c.skillCatalog ?? 0} / ${c.roleCatalog ?? 0}`} />
            <Row label="Vocabulary words" value={c.vocabularyWords ?? 0} />
            <Row label="Achievements" value={c.achievements ?? 0} />
            <Row label="Daily challenges" value={c.dailyChallenges ?? 0} />
            <Row label="Roadmaps (AI-generated)" value={`${c.roadmaps ?? 0} (${c.aiRoadmaps ?? 0})`} />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-0">
            <div className="border-b border-[#E2E8F0] px-4 py-3 flex items-center gap-2">
              <p className="text-sm font-semibold text-slate-900">AI feature usage</p>
              <Badge color="purple" size="sm">persisted records</Badge>
            </div>
            <Row label="Resume skill analyses" value={data.aiUsage?.resumeAnalyses ?? 0} />
            <Row label="Recorded content generations" value={data.aiUsage?.recordedGenerations ?? 0} />
            <Row label="ATS-scored resumes" value={data.aiUsage?.atsScoredResumes ?? 0} />
            <p className="px-4 py-3 text-xs text-slate-500">{data.aiUsage?.note ?? 'Counts persisted AI-backed records, not live token metering.'}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="border-b border-[#E2E8F0] px-4 py-3"><p className="text-sm font-semibold text-slate-900">Users by plan</p></div>
          <div className="flex flex-wrap gap-2 p-4">
            {Object.entries(data.users?.byPlan ?? {}).map(([plan, count]) => (
              <Badge key={plan} color="accent" size="sm">{plan}: {count}</Badge>
            ))}
            {Object.keys(data.users?.byPlan ?? {}).length === 0 && <span className="text-sm text-slate-500">No users yet.</span>}
          </div>
        </CardContent>
      </Card>

      <p className="flex items-center gap-1.5 text-xs text-slate-500"><LineChart className="w-3.5 h-3.5" /> Figures refresh on demand; no personal data is exposed - counts only.</p>
    </div>
  );
}

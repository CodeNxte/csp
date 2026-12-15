"use client";
import { useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardTitle } from '@/components/ui/Card';
import { LazyAccuracyBarChart } from './LazyCharts';
import { Badge } from '@/components/ui/Badge';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { DIFFICULTIES } from '@/features/admin/AdminDashboard/components/crmData';
import { FilterSelect, SearchInput } from '@/features/admin/AdminDashboard/components/crmShared';
import adminService from '@/services/admin.service';

export default function QuestionAnalyticsPanel() {
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [diff, setDiff] = useState('');
  /** One analytics row as the admin service returns it. */
  type QuestionAnalyticsRow = {
    id: number | string;
    question: string;
    type: string;
    difficulty: string;
    topic: string;
    accuracy: number;
    correct: number;
    wrong: number;
    attempts: number;
  };

  const [analytics, setAnalytics] = useState<QuestionAnalyticsRow[]>([]);
  const [, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const data = await adminService.getQuestionAnalytics();
        setAnalytics((Array.isArray(data) ? data : []) as QuestionAnalyticsRow[]);
      } catch (err) {
        console.error('Failed to load question analytics:', err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filtered = useMemo(() => {
    let out = analytics.filter((q) => String(q.question).toLowerCase().includes(search.toLowerCase()));
    if (type) out = out.filter((q) => q.type === type);
    if (diff) out = out.filter((q) => q.difficulty === diff);
    return out;
  }, [analytics, search, type, diff]);

  /** A row field read as a number, for the generic sort key. */
  const num = (row: QuestionAnalyticsRow, key: string) => Number(row[key as keyof QuestionAnalyticsRow] ?? 0);

  const sorted = (key: string, dir = 'desc') =>
    [...filtered].sort((a, b) => (num(a, key) - num(b, key)) * (dir === 'asc' ? 1 : -1)).slice(0, 5);
  const hardest = sorted('accuracy', 'asc');
  const easiest = sorted('accuracy', 'desc');
  const mostAttempted = sorted('attempts');
  const poorPerforming = sorted('accuracy', 'asc').filter((q) => num(q, 'accuracy') < 50);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Question Analytics"
        subtitle="Which questions are too easy, too hard, or broken - and need improvement"
      />

      <div className="flex flex-wrap gap-2">
        <SearchInput value={search} onChange={setSearch} placeholder="Search questions…" />
        <FilterSelect label="Type" value={type} onChange={setType} options={['aptitude', 'skill']} />
        <FilterSelect label="Difficulty" value={diff} onChange={setDiff} options={DIFFICULTIES} />
      </div>

      <Card>
        <CardTitle>Accuracy by Question (filtered)</CardTitle>
        <CardContent className="h-72">
          <LazyAccuracyBarChart data={filtered} />
        </CardContent>
      </Card>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card>
          <CardTitle>Most Difficult Questions</CardTitle>
          <CardContent className="space-y-2">
            {hardest.map((q) => (
              <div key={q.id} className="rounded-lg border border-[#E2E8F0] p-2.5 text-sm">
                <p className="text-slate-900">{q.question}</p>
                <div className="mt-1.5 flex gap-2 flex-wrap">
                  <Badge color="red" size="sm">{q.accuracy}% accuracy</Badge>
                  <Badge color="gray" size="sm">{q.correct}✓ / {q.wrong}✗</Badge>
                  <Badge color="accent" size="sm">{q.topic}</Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardTitle>Easiest Questions</CardTitle>
          <CardContent className="space-y-2">
            {easiest.map((q) => (
              <div key={q.id} className="rounded-lg border border-[#E2E8F0] p-2.5 text-sm">
                <p className="text-slate-900">{q.question}</p>
                <div className="mt-1.5 flex gap-2 flex-wrap">
                  <Badge color="green" size="sm">{q.accuracy}% accuracy</Badge>
                  <Badge color="gray" size="sm">{q.attempts} attempts</Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card>
          <CardTitle>Most Attempted Questions</CardTitle>
          <CardContent className="space-y-2">
            {mostAttempted.map((q) => (
              <div key={q.id} className="flex items-center justify-between rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm">
                <span className="text-slate-900 truncate pr-3">{q.question}</span>
                <Badge color="accent" size="sm">{q.attempts}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardTitle>Poor-Performing Questions (&lt; 50% accuracy)</CardTitle>
          <CardContent className="space-y-2">
            {poorPerforming.map((q) => (
              <div key={q.id} className="flex items-center justify-between rounded-lg border border-danger/30 px-3 py-2 text-sm">
                <span className="text-slate-900 truncate pr-3">{q.question}</span>
                <Badge color="red" size="sm">{q.accuracy}%</Badge>
              </div>
            ))}
            {poorPerforming.length === 0 && <p className="py-4 text-sm text-slate-500">No poor-performing questions in the current filter. 🎉</p>}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}



"use client";
import { useEffect, useMemo, useState } from 'react';
import { Eye, ClipboardList } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { DIFFICULTIES, APT_TOPICS, SKILL_NAMES, type AdminPanelProps } from '@/features/admin/AdminDashboard/components/crmData';
import { Pagination, FilterSelect, SearchInput } from '@/features/admin/AdminDashboard/components/crmShared';
import adminService from '@/services/admin.service';

const PAGE_SIZE = 12;

/** One row of the global assessment attempts log (admin API). */
type AssessmentAttempt = {
  id: number | string;
  userId: number | string;
  userName: string;
  name: string;
  type: string;
  difficulty: string;
  topic: string;
  role: string;
  score: number;
  accuracy: number;
  correct: number;
  questions: number;
  wrong: number;
  timeTaken: number;
  status: string;
  date: string;
  [key: string]: unknown;
};

type AssessmentsPanelProps = AdminPanelProps;

export default function AssessmentsPanel({ onSelectUser }: AssessmentsPanelProps) {
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [diff, setDiff] = useState('');
  const [topic, setTopic] = useState('');
  const [score, setScore] = useState('');
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState<AssessmentAttempt | null>(null);
  const [attempts, setAttempts] = useState<AssessmentAttempt[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        // The API responds with an envelope { success, data: [...] }; the old
        // Array.isArray(data) check always failed, leaving the table empty.
        const body = (await adminService.getAssessments()) as unknown;
        const rows: AssessmentAttempt[] = Array.isArray(body)
          ? (body as AssessmentAttempt[])
          : body && typeof body === 'object' && Array.isArray((body as { data?: unknown }).data)
            ? ((body as { data: unknown[] }).data as AssessmentAttempt[])
            : [];
        setAttempts(rows);
      } catch (err) {
        console.error('Failed to load assessment attempts:', err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const topics = [...new Set([...APT_TOPICS, ...SKILL_NAMES])];

  const filtered = useMemo(() => {
    let out = attempts.filter((a) =>
      [a.userName, a.name, a.id].some((f) => String(f).toLowerCase().includes(search.toLowerCase()))
    );
    if (type) out = out.filter((a) => a.type === type);
    if (diff) out = out.filter((a) => a.difficulty === diff);
    if (topic) out = out.filter((a) => a.topic === topic);
    if (score === 'low') out = out.filter((a) => a.score < 50);
    if (score === 'mid') out = out.filter((a) => a.score >= 50 && a.score < 75);
    if (score === 'high') out = out.filter((a) => a.score >= 75);
    return out;
  }, [attempts, search, type, diff, topic, score]);

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const attemptColumns: DataTableColumn<AssessmentAttempt>[] = [
    { key: 'id', label: 'Attempt', render: (a) => <span className="font-mono text-xs text-slate-500">{a.id}</span> },
    { key: 'userName', label: 'User', render: (a) => <span className="font-medium text-slate-900">{a.userName}</span> },
    { key: 'name', label: 'Test', render: (a) => <span className="text-slate-900">{a.name}</span> },
    {
      key: 'type',
      label: 'Type',
      render: (a) => {
        const color = a.type === 'aptitude' ? 'accent' : a.type === 'vocabulary' ? 'green' : a.type === 'speed_drill' ? 'yellow' : 'purple';
        return <Badge color={color} size="sm">{a.type}</Badge>;
      },
    },
    { key: 'difficulty', label: 'Difficulty', render: (a) => <span className="text-slate-500">{a.difficulty}</span> },
    { key: 'score', label: 'Score', align: 'right', render: (a) => <Badge color={a.score >= 75 ? 'green' : a.score >= 50 ? 'accent' : 'red'} size="sm">{a.score}</Badge> },
    { key: 'accuracy', label: 'Accuracy', align: 'right', render: (a) => <span className="text-slate-500">{a.accuracy}%</span> },
    { key: 'correct', label: 'Qs', align: 'right', render: (a) => <span className="text-slate-500">{a.correct}/{a.questions}</span> },
    { key: 'timeTaken', label: 'Time', align: 'right', render: (a) => <span className="text-slate-500">{a.timeTaken}m</span> },
    { key: 'status', label: 'Status', render: (a) => <Badge color={a.status === 'completed' ? 'green' : 'yellow'} size="sm">{a.status}</Badge> },
    { key: 'date', label: 'Date', render: (a) => <span className="text-slate-500">{new Date(a.date).toLocaleDateString()}</span> },
    {
      key: 'actions',
      label: '',
      align: 'right',
      render: (a) => <Button variant="ghost" size="sm" title="View attempt" onClick={() => setDetail(a)}><Eye className="w-4 h-4 text-[#2563EB]" /></Button>,
    },
  ];

  const meta = detail?.meta as Record<string, unknown> | null | undefined;
  const questionsBreakdown = Array.isArray(meta?.breakdown)
    ? (meta?.breakdown as Array<{ question?: string; selectedOption?: string; correctAnswer?: string; isCorrect?: boolean; explanation?: string }>)
    : null;
  const wordsStudied = Array.isArray(meta?.words)
    ? (meta?.words as Array<{ word?: string; meaning?: string; example?: string }>)
    : null;
  const drillPhases = Array.isArray(meta?.phases)
    ? (meta?.phases as Array<{ phrase?: string; accuracy?: number; wpm?: number; errors?: number }>)
    : null;

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Assessment Monitoring"
        subtitle={loading ? 'Loading attempts…' : `${attempts.length} attempts · unified aptitude, vocabulary, speed drill & skill tests`}
      />

      <div className="flex flex-wrap gap-2">
        <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search user, test or attempt ID…" />
        <FilterSelect label="Type" value={type} onChange={(v) => { setType(v); setPage(1); }} options={['aptitude', 'skill', 'vocabulary', 'speed_drill']} />
        <FilterSelect label="Difficulty" value={diff} onChange={(v) => { setDiff(v); setPage(1); }} options={DIFFICULTIES} />
        <FilterSelect label="Topic" value={topic} onChange={(v) => { setTopic(v); setPage(1); }} options={topics} />
        <FilterSelect label="Score" value={score} onChange={(v) => { setScore(v); setPage(1); }} options={['low', 'mid', 'high']} />
      </div>

      <Card>
        <CardContent className="p-0">
          <DataTable
            columns={attemptColumns}
            rows={paged}
            loading={loading}
            minWidth="min-w-[900px]"
            empty={{ icon: ClipboardList, title: 'No attempts match the filters', description: 'Try clearing the search or filters to see more test attempts.' }}
            footer={<Pagination page={page} pageSize={PAGE_SIZE} total={filtered.length} onPage={setPage} />}
          />
        </CardContent>
      </Card>

      {/* Attempt detail */}
      <Modal open={!!detail} onClose={() => setDetail(null)} title={`Attempt #${detail?.id ?? ''}`} description={detail ? `${detail.userName} · ${detail.name}` : ''} size="lg">
        {detail && (
          <div className="space-y-4 text-sm max-h-[75vh] overflow-y-auto pr-1">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="bg-[#FFFFFF] border border-[#E2E8F0] p-2.5 rounded-lg text-center">
                <span className="text-xs text-slate-500 block">Score</span>
                <span className="text-lg font-bold text-[#2563EB]">{detail.score}/100</span>
              </div>
              <div className="bg-[#FFFFFF] border border-[#E2E8F0] p-2.5 rounded-lg text-center">
                <span className="text-xs text-slate-500 block">Accuracy</span>
                <span className="text-lg font-bold text-successHi">{detail.accuracy}%</span>
              </div>
              <div className="bg-[#FFFFFF] border border-[#E2E8F0] p-2.5 rounded-lg text-center">
                <span className="text-xs text-slate-500 block">Items / Qs</span>
                <span className="text-lg font-bold text-slate-900">{detail.correct} / {detail.questions}</span>
              </div>
              <div className="bg-[#FFFFFF] border border-[#E2E8F0] p-2.5 rounded-lg text-center">
                <span className="text-xs text-slate-500 block">Time Taken</span>
                <span className="text-lg font-bold text-slate-900">{detail.timeTaken}m</span>
              </div>
            </div>

            <div className="space-y-1.5 border border-[#E2E8F0] rounded-lg p-3 bg-slate-50/50 text-xs">
              {[['Test type', detail.type], ['Topic', detail.topic], ['Role', detail.role], ['Difficulty', detail.difficulty], ['Wrong answers', String(detail.wrong)], ['Status', detail.status], ['Date', new Date(detail.date).toLocaleString()]].map(([k, v]) => (
                <div key={k} className="flex justify-between border-b border-[#E2E8F0]/30 pb-1 last:border-0 last:pb-0">
                  <span className="text-slate-500">{k}</span><span className="text-slate-900 font-medium">{v}</span>
                </div>
              ))}
            </div>

            {/* Aptitude Question Breakdown */}
            {questionsBreakdown && questionsBreakdown.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">Question Breakdown ({questionsBreakdown.length})</h4>
                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {questionsBreakdown.map((q, idx) => (
                    <div key={idx} className={`p-2.5 rounded-lg border text-xs ${q.isCorrect ? 'bg-successHi/5 border-successHi/20' : 'bg-dangerHi/5 border-dangerHi/20'}`}>
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-medium text-slate-900">Q{idx + 1}: {q.question || 'Question'}</span>
                        <Badge color={q.isCorrect ? 'green' : 'red'} size="sm">{q.isCorrect ? 'Correct' : 'Incorrect'}</Badge>
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-x-4 text-[11px] text-slate-500">
                        <span>Selected: <strong className={q.isCorrect ? 'text-successHi' : 'text-dangerHi'}>{q.selectedOption || 'None'}</strong></span>
                        <span>Correct: <strong className="text-successHi">{q.correctAnswer}</strong></span>
                      </div>
                      {q.explanation && <p className="mt-1 text-[11px] text-slate-500 italic">Explanation: {q.explanation}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Vocabulary Words Studied */}
            {wordsStudied && wordsStudied.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">Words Studied ({wordsStudied.length})</h4>
                <div className="space-y-1.5 max-h-56 overflow-y-auto">
                  {wordsStudied.map((w, idx) => (
                    <div key={idx} className="p-2 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] text-xs">
                      <div className="flex justify-between items-baseline">
                        <strong className="text-[#2563EB]">{w.word}</strong>
                        <span className="text-[11px] text-slate-500">{w.meaning}</span>
                      </div>
                      {w.example && <p className="text-[11px] text-slate-500 italic mt-0.5">&ldquo;{w.example}&rdquo;</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Speed Drill Phases */}
            {drillPhases && drillPhases.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">Speed Drill Phases ({drillPhases.length})</h4>
                <div className="space-y-1.5 max-h-56 overflow-y-auto">
                  {drillPhases.map((p, idx) => (
                    <div key={idx} className="p-2 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] text-xs flex justify-between items-center">
                      <span className="text-slate-900 font-medium truncate max-w-[280px]">Phase {idx + 1}: {p.phrase}</span>
                      <div className="flex items-center gap-2">
                        <Badge color="accent" size="sm">{p.wpm || 0} WPM</Badge>
                        <Badge color={p.accuracy && p.accuracy >= 80 ? 'green' : 'yellow'} size="sm">{p.accuracy || 0}% Acc</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <Button size="sm" variant="subtle" className="mt-2 w-full" onClick={() => { setDetail(null); onSelectUser?.(detail.userId); }}>
              Open full candidate 360° profile →
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
}


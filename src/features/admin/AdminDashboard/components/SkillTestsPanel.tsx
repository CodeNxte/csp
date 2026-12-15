"use client";
import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, ChevronDown, ChevronRight, ClipboardList, AlertTriangle } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal, ConfirmDialog, FilterSelect, SearchInput, JsonImportExport } from '@/features/admin/AdminDashboard/components/crmShared';
import { GlobalLoader } from '@/components/shared/GlobalLoader';
import { Input } from '@/components/ui/Input';
import { useContent } from '@/hooks/useContent';
import { apiErrorMessage } from '@/lib/http';
import { SkillQuestionContentItem } from '@/types';

/**
 * Skill Tests (admin/content_admin) - the test half of the former combined
 * "Skill Test Management" panel. Questions are stored once in
 * `skill_questions` and reference a skill topic by `skillName`, so the
 * topic itself is never duplicated here. Topics are derived from
 * RoleCatalog skill arrays (normal/essential/advanced/recommended);
 * deleting a test removes every question of that topic; attempt history
 * stays intact.
 */

const DIFFICULTIES = ['Easy', 'Medium', 'Hard', 'Pro', 'Expert'];

const EMPTY_Q = { question: '', options: ['', '', '', ''], correctAnswer: '', difficulty: 'Easy', skillName: '', enabled: true };

type QuestionForm = typeof EMPTY_Q;

/** One canonical bank's monitoring row from /api/admin/content/bank-stats. */
interface BankStat {
  kind: 'skill' | 'aptitude';
  name: string;
  scope: string;
  capacity: number;
  targets: Record<string, number>;
  counts: Record<string, number>;
  validTotal: number;
  invalidCount: number;
  duplicateCount: number;
  deficitsTotal: number;
  remaining: number;
  status: 'complete' | 'needs-refill' | 'shortfall' | 'over-capacity';
  lastQuestionAt: string | null;
  lastAiAt: string | null;
}

const BANK_STATUS_UI: Record<BankStat['status'], { label: string; cls: string }> = {
  complete: { label: 'bank complete', cls: 'border-success/30 bg-success/10 text-success' },
  'needs-refill': { label: 'needs refill', cls: 'border-warning/40 bg-warning/10 text-warning' },
  shortfall: { label: 'refill shortfall', cls: 'border-danger/30 bg-danger/10 text-danger' },
  'over-capacity': { label: 'over capacity', cls: 'border-danger/30 bg-danger/10 text-danger' },
};

export default function SkillTestsPanel() {
  const {
    data: questions, loading: questionsLoading, error: questionsError, refresh: refreshQuestions,
    addItem: addQuestion, updateItem: updateQuestion, deleteItem: deleteQuestion,
  } = useContent<SkillQuestionContentItem>('skillQuestions');

  const [topicNames, setTopicNames] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [topicFilter, setTopicFilter] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [qForm, setQForm] = useState<QuestionForm | null>(null);
  const [qEditing, setQEditing] = useState<number | null>(null);
  const [confirm, setConfirm] = useState<{ type: 'question' | 'test'; id: number; topic?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [bankStats, setBankStats] = useState<BankStat[]>([]);

  useEffect(() => {
    let cancelled = false;
    // Capacity-aware monitoring only (counts, duplicates, refill status) -
    // never question content or answer keys.
    fetch('/api/admin/content/bank-stats')
      .then((res) => res.json())
      .then((body) => {
        const rows: BankStat[] = body?.data?.banks;
        if (!cancelled && Array.isArray(rows)) setBankStats(rows);
      })
      .catch(() => { /* stats are informational; the panel still works without them */ });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/data/skills')
      .then((res) => res.json())
      .then((tree) => {
        const names: string[] = [];
        for (const cat of Object.values(tree as Record<string, { topics?: Record<string, unknown> } | undefined>)) {
          if (cat?.topics) {
            for (const name of Object.keys(cat.topics)) names.push(name);
          }
        }
        if (!cancelled) setTopicNames(names.sort());
      })
      .catch(() => { if (!cancelled) setTopicNames([]); });
    return () => { cancelled = true; };
  }, []);

  const topicSet = useMemo(() => new Set(topicNames), [topicNames]);

  /** Bank monitoring stats keyed by the canonical (lowercase) bank name. */
  const statMap = useMemo(() => {
    const map = new Map<string, BankStat>();
    for (const s of bankStats) map.set(s.name.trim().toLowerCase(), s);
    return map;
  }, [bankStats]);

  /** Questions grouped by the topic name they reference (the test they belong to). */
  const groups = useMemo(() => {
    const map = new Map<string, SkillQuestionContentItem[]>();
    for (const q of questions) {
      const key = String(q.skillName || q.skillId || '').trim();
      if (!key) continue;
      const list = map.get(key);
      if (list) list.push(q);
      else map.set(key, [q]);
    }
    return map;
  }, [questions]);

  const filteredGroups = useMemo(() => {
    const query = search.trim().toLowerCase();
    const out: Array<{ topic: string; items: SkillQuestionContentItem[]; orphaned: boolean }> = [];
    for (const [topic, items] of groups) {
      if (topicFilter && topic !== topicFilter) continue;
      if (query && !topic.toLowerCase().includes(query) && !items.some((q) => q.question.toLowerCase().includes(query))) continue;
      out.push({ topic, items, orphaned: !topicSet.has(topic) });
    }
    return out.sort((a, b) => a.topic.localeCompare(b.topic));
  }, [groups, search, topicFilter, topicSet]);

  const totalQuestions = questions.length;

  const saveQuestion = async () => {
    if (!qForm) return;
    const question = qForm.question.trim();
    const options = qForm.options.map((o) => o.trim());
    const skillName = qForm.skillName.trim();
    if (!question) return toast.error('Question text is required');
    if (options.filter(Boolean).length < 2) return toast.error('At least two options are required');
    if (options.some((o) => !o)) return toast.error('All four options are required');
    if (!qForm.correctAnswer) return toast.error('Select the correct answer');
    if (!skillName) return toast.error('Choose the skill topic this test belongs to');
    if (busy) return;
    setBusy(true);
    try {
      const payload = {
        question,
        options,
        correctAnswer: qForm.correctAnswer,
        skillName,
        difficulty: qForm.difficulty,
        status: qForm.enabled ? 'active' : 'inactive',
      };
      if (qEditing) {
        await updateQuestion(qEditing, payload);
        toast.success('Question updated');
      } else {
        await addQuestion(payload);
        toast.success('Question added to the test');
      }
      setQForm(null);
      setQEditing(null);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not save question'));
    } finally {
      setBusy(false);
    }
  };

  const openAdd = (topic?: string) => {
    setQForm({ ...EMPTY_Q, skillName: topic || expanded || topicNames[0] || '' });
    setQEditing(null);
  };
  const openEdit = (q: SkillQuestionContentItem) => {
    setQForm({
      question: q.question || '',
      options: Array.isArray(q.options) && q.options.length ? [...q.options, '', '', ''].slice(0, 4) : ['', '', '', ''],
      correctAnswer: q.correctAnswer || '',
      difficulty: q.difficulty || 'Easy',
      skillName: String(q.skillName || q.skillId || ''),
      enabled: q.status !== 'inactive',
    });
    setQEditing(q.id);
  };

  const doConfirm = async () => {
    if (!confirm || busy) return;
    setBusy(true);
    try {
      if (confirm.type === 'question') {
        await deleteQuestion(confirm.id);
        toast.success('Question deleted');
      } else if (confirm.topic) {
        // A "test" is every question of one topic; delete them through the
        // same per-row endpoint so each delete is audited individually.
        const ids = (groups.get(confirm.topic) || []).map((q) => q.id);
        for (const id of ids) {
          await deleteQuestion(id);
        }
        toast.success(`Test deleted (${ids.length} question${ids.length === 1 ? '' : 's'})`);
        if (expanded === confirm.topic) setExpanded(null);
      }
      setConfirm(null);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Delete failed'));
    } finally {
      setBusy(false);
    }
  };

  const loading = questionsLoading;

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Skill Tests"
        subtitle={`${groups.size} tests · ${totalQuestions} questions - every question references a Skill Topic by name`}
        action={
          <div className="flex flex-wrap gap-2">
            <JsonImportExport collectionKey="skillQuestions" onImported={() => refreshQuestions()} sampleLabel="each record needs question + skillName + options[] + correctAnswer" />
            <Button size="sm" onClick={() => openAdd()} disabled={topicNames.length === 0}><Plus className="w-4 h-4" /> Add Question</Button>
          </div>
        }
      />

      {questionsError && (
        <div className="flex flex-col gap-2 rounded-xl border border-danger/30 bg-danger/5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between" role="alert">
          <p className="text-xs text-slate-500">{questionsError}</p>
          <button type="button" onClick={() => refreshQuestions()} className="text-xs font-semibold text-[#2563EB] hover:underline">Retry</button>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <SearchInput value={search} onChange={setSearch} placeholder="Search tests or questions…" />
        <FilterSelect label="Topic" value={topicFilter} onChange={setTopicFilter} options={topicNames} />
      </div>

      {loading && questions.length === 0 ? (
        <Card>
          <GlobalLoader variant="section" label="Loading skill tests…" />
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredGroups.map(({ topic, items, orphaned }) => {
            const stat = statMap.get(topic.toLowerCase());
            const statUI = stat ? BANK_STATUS_UI[stat.status] : null;
            return (
            <Card key={topic} padding={false}>
              <div className="flex items-center gap-3 px-5 py-4">
                <button
                  className="flex flex-1 items-center gap-3 text-left"
                  onClick={() => setExpanded(expanded === topic ? null : topic)}
                  aria-expanded={expanded === topic}
                >
                  {expanded === topic ? <ChevronDown className="w-4 h-4 text-slate-500" /> : <ChevronRight className="w-4 h-4 text-slate-500" />}
                  <span className="flex-1">
                    <span className="block text-sm font-semibold text-slate-900">{topic}</span>
                    <span className="block text-[11px] text-slate-500">
                      {items.length} question{items.length === 1 ? '' : 's'}
                      {orphaned ? ' · topic no longer exists in Skill Topics' : ''}
                    </span>
                  </span>
                </button>
                {stat && statUI && (
                  <span className="hidden md:flex items-center flex-wrap gap-1.5 text-[10px] font-medium">
                    <span className="inline-flex items-center gap-1 rounded-full border border-slate-200/70 bg-slate-50/50 px-2 py-0.5 text-slate-500" title="Bank capacity from the question-bank policy (200 general / 50 specialized tool)">
                      cap {stat.capacity}
                    </span>
                    <span
                      className="inline-flex items-center gap-1 rounded-full border border-slate-200/70 bg-slate-50/50 px-2 py-0.5 text-slate-500"
                      title={`Valid questions by difficulty: Easy ${stat.counts.Easy ?? 0} · Medium ${stat.counts.Medium ?? 0} · Hard ${stat.counts.Hard ?? 0} (targets E${stat.targets.Easy}/M${stat.targets.Medium}/H${stat.targets.Hard})`}
                    >
                      valid {stat.validTotal} · E{stat.counts.Easy ?? 0}/M{stat.counts.Medium ?? 0}/H{stat.counts.Hard ?? 0}
                    </span>
                    {stat.invalidCount > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-warning/40 bg-warning/10 px-2 py-0.5 text-warning" title="Quarantined (status=invalid) rows kept for audit">
                        invalid {stat.invalidCount}
                      </span>
                    )}
                    {stat.duplicateCount > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-warning/40 bg-warning/10 px-2 py-0.5 text-warning" title="Active duplicate text groups still present">
                        dup {stat.duplicateCount}
                      </span>
                    )}
                    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 ${statUI.cls}`} title={stat.lastAiAt ? `Last AI-generated question: ${new Date(stat.lastAiAt).toLocaleString()}` : 'No AI generation recorded yet'}>
                      {statUI.label}
                    </span>
                  </span>
                )}
                {orphaned && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-danger/30 bg-danger/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-danger" title="This test references a topic that is not in the skill catalog">
                    <AlertTriangle className="h-3 w-3" /> orphaned
                  </span>
                )}
                <Badge color="accent" size="sm">{items.length} questions</Badge>
                <Button variant="ghost" size="sm" title="Add question to this test" onClick={() => openAdd(topic)}><Plus className="w-4 h-4 text-[#2563EB]" /></Button>
                <Button variant="ghost" size="sm" title="Delete this test" onClick={() => setConfirm({ type: 'test', id: 0, topic })}><Trash2 className="w-4 h-4 text-error" /></Button>
              </div>

              {expanded === topic && (
                <div className="space-y-2 border-t border-[#E2E8F0] px-5 py-4">
                  {items.map((q) => (
                    <div key={q.id} className="flex items-center gap-2 rounded-lg border border-[#E2E8F0] px-3 py-2">
                      <span className="flex-1 text-sm text-slate-900">{q.question}</span>
                      <Badge color="gray" size="sm">{q.difficulty || 'Medium'}</Badge>
                      <Badge color={q.status === 'inactive' ? 'gray' : 'green'} size="sm">{q.status === 'inactive' ? 'disabled' : 'enabled'}</Badge>
                      <Button variant="ghost" size="sm" title="Edit question" onClick={() => openEdit(q)}><Pencil className="w-4 h-4 text-warning" /></Button>
                      <Button variant="ghost" size="sm" title="Delete question" onClick={() => setConfirm({ type: 'question', id: q.id })}><Trash2 className="w-4 h-4 text-error" /></Button>
                    </div>
                  ))}
                  {items.length === 0 && <p className="py-3 text-sm text-slate-500">No questions in this test yet.</p>}
                  {stat && stat.status !== 'complete' && stat.deficitsTotal > 0 && stat.remaining > 0 && (
                    <p className="pt-1 text-[11px] text-slate-500">
                      Bank target shortfall: {stat.deficitsTotal} more question{stat.deficitsTotal === 1 ? '' : 's'} needed to reach the configured difficulty targets (capacity {stat.capacity}).
                    </p>
                  )}
                  {stat && stat.status === 'over-capacity' && (
                    <p className="pt-1 text-[11px] text-danger">
                      This bank holds {stat.validTotal} valid question{stat.validTotal === 1 ? '' : 's'} - above the {stat.capacity}-question capacity. It predates the capacity policy; no new questions will be generated for it.
                    </p>
                  )}
                  {stat && stat.status === 'shortfall' && (
                    <p className="pt-1 text-[11px] text-warning">
                      Still missing {stat.deficitsTotal} question{stat.deficitsTotal === 1 ? '' : 's'} against targets but the capacity is already full - the shortfall is reported, never fabricated.
                    </p>
                  )}
                </div>
              )}
            </Card>
            );
          })}

          {filteredGroups.length === 0 && (
            <EmptyState
              icon={ClipboardList}
              title={search || topicFilter ? 'No tests match the filters' : 'No skill tests yet'}
              description={
                search || topicFilter
                  ? 'Try a different search term or clear the topic filter.'
                  : topicNames.length === 0
                    ? 'Create a Skill Topic first - every test references one topic.'
                    : 'Add a question to build the first test.'
              }
            />
          )}
        </div>
      )}

      <Modal
        open={!!qForm}
        onClose={() => { setQForm(null); setQEditing(null); }}
        title={qEditing ? 'Edit skill test question' : 'Add skill test question'}
        description="Stored in the skill question bank and served to the skill test runner by topic."
        size="lg"
        footer={<div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => { setQForm(null); setQEditing(null); }} disabled={busy}>Cancel</Button><Button size="sm" onClick={saveQuestion} disabled={busy} isLoading={busy}>Save</Button></div>}
      >
        {qForm && (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-900">Skill topic <span className="text-[#2563EB]">*</span></label>
              <select
                value={qForm.skillName}
                onChange={(e) => setQForm({ ...qForm, skillName: e.target.value })}
                className="w-full rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
              >
                <option value="">Select a topic…</option>
                {topicNames.map((t) => <option key={t} value={t}>{t}</option>)}
                {qForm.skillName && !topicSet.has(qForm.skillName) && <option value={qForm.skillName}>{qForm.skillName} (missing topic)</option>}
              </select>
              <p className="text-xs text-slate-500">The topic is referenced by name, so tests never duplicate topic data.</p>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-900">Question <span className="text-[#2563EB]">*</span></label>
              <textarea
                value={qForm.question}
                onChange={(e) => setQForm({ ...qForm, question: e.target.value })}
                rows={3}
                className="w-full rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
              />
            </div>

            <div className="space-y-1.5">
              <p className="text-sm font-medium text-slate-900">Options <span className="text-[#2563EB]">*</span></p>
              {qForm.options.map((o, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="correctSkillTest"
                    aria-label={`Mark option ${i + 1} as correct`}
                    checked={qForm.correctAnswer === o && !!o}
                    onChange={() => setQForm({ ...qForm, correctAnswer: qForm.options[i] })}
                  />
                  <Input
                    value={o}
                    placeholder={`Option ${i + 1}`}
                    onChange={(e) => {
                      const options = [...qForm.options];
                      options[i] = e.target.value;
                      setQForm({ ...qForm, options, correctAnswer: qForm.correctAnswer === o ? e.target.value : qForm.correctAnswer });
                    }}
                  />
                </div>
              ))}
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-slate-900">Difficulty</label>
                <select
                  value={qForm.difficulty}
                  onChange={(e) => setQForm({ ...qForm, difficulty: e.target.value })}
                  className="w-full rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                >
                  {DIFFICULTIES.map((d) => <option key={d}>{d}</option>)}
                </select>
              </div>
              <label className="flex items-end gap-2 pb-1 text-sm text-slate-900">
                <input type="checkbox" checked={qForm.enabled} onChange={(e) => setQForm({ ...qForm, enabled: e.target.checked })} />
                Enabled in tests
              </label>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={doConfirm}
        title={confirm?.type === 'test' ? 'Delete this test?' : 'Delete question?'}
        message={confirm?.type === 'test'
          ? `Every question of "${confirm.topic}" is removed. Attempt history is preserved.`
          : 'The question will be removed from this test bank.'}
      />
    </div>
  );
}

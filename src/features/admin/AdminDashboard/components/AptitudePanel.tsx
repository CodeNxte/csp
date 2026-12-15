"use client";
import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, Brain, Sparkles } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { Modal, ConfirmDialog, Pagination, FilterSelect, SearchInput, JsonImportExport } from '@/features/admin/AdminDashboard/components/crmShared';
import { CreativityAIModal } from '@/features/admin/AdminDashboard/components/CreativityAIModal';
import { GlobalLoader } from '@/components/shared/GlobalLoader';
import { Input } from '@/components/ui/Input';
import { useContent } from '@/hooks/useContent';
import { apiErrorMessage } from '@/lib/http';
import type { AptitudeContentItem } from '@/types';

const PAGE_SIZE = 10;
const DIFFICULTIES = ['Easy', 'Medium', 'Hard', 'Pro', 'Expert'];
const APT_TOPICS = ['Percentages', 'Time & Work', 'Logical Reasoning', 'Number Series', 'Probability', 'Data Interpretation', 'Arrays', 'Strings', 'Recursion', 'OOP Concepts'];
const CATEGORIES = ['Quantitative', 'Logical', 'Verbal'];

type AptitudeForm = {
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  topic: string;
  subtopic: string;
  difficulty: string;
  category: string;
  status: string;
};

const EMPTY: AptitudeForm = { question: '', options: ['', '', '', ''], correctAnswer: '', explanation: '', topic: APT_TOPICS[0], subtopic: '', difficulty: 'Easy', category: 'Quantitative', status: 'active' };

export default function AptitudePanel() {
  const { data: items, loading, error, refresh, addItem, updateItem, deleteItem } = useContent<AptitudeContentItem>('aptitude');
  const [search, setSearch] = useState('');
  const [topic, setTopic] = useState('');
  const [diff, setDiff] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<number | 'new' | null>(null);
  const [form, setForm] = useState<AptitudeForm>(EMPTY);
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [showAiModal, setShowAiModal] = useState(false);

  const filtered = useMemo(() => {
    let out = items.filter((q) => q.question.toLowerCase().includes(search.toLowerCase()));
    if (topic) out = out.filter((q) => q.topic === topic);
    if (diff) out = out.filter((q) => q.difficulty === diff);
    return out;
  }, [items, search, topic, diff]);
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const save = async () => {
    if (!form.question.trim()) return toast.error('Question text is required');
    if (form.options.some((o) => !o.trim())) return toast.error('All four options are required');
    if (!form.correctAnswer) return toast.error('Select the correct answer');
    if (busy || editing === null) return;
    setBusy(true);
    try {
      if (editing === 'new') {
        await addItem(form);
        toast.success('Question added');
      } else {
        await updateItem(editing, form);
        toast.success('Question updated');
      }
      setEditing(null);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not save question'));
    } finally {
      setBusy(false);
    }
  };

  const doDelete = async () => {
    if (busy || confirmId === null) return;
    setBusy(true);
    try {
      await deleteItem(confirmId);
      toast.success('Question deleted');
      setConfirmId(null);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Delete failed'));
    } finally {
      setBusy(false);
    }
  };

  const aColumns: DataTableColumn<AptitudeContentItem>[] = [
    { key: 'question', label: 'Question', render: (q) => <span className="block max-w-[280px] truncate text-slate-900">{q.question}</span> },
    {
      key: 'topic',
      label: 'Topic & Sub-topic',
      render: (q) => (
        <div>
          <span className="text-slate-900 font-medium">{q.topic || 'General'}</span>
          {Boolean(q.subtopic) && <span className="block text-[11px] text-slate-500">{String(q.subtopic)}</span>}
        </div>
      ),
    },
    { key: 'category', label: 'Category', render: (q) => <Badge color="accent" size="sm">{q.category || 'Quantitative'}</Badge> },
    { key: 'difficulty', label: 'Difficulty', render: (q) => <span className="text-slate-500">{q.difficulty || 'Easy'}</span> },
    { key: 'correctAnswer', label: 'Answer', render: (q) => <span className="text-success">{q.correctAnswer || '-'}</span> },
    { key: 'status', label: 'Status', render: (q) => <Badge color={q.status === 'active' ? 'green' : 'gray'} dot size="sm">{q.status || 'active'}</Badge> },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (q) => (
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="sm" title="Edit" onClick={() => {
            setForm({
              question: q.question,
              options: Array.isArray(q.options) ? [...q.options] : ['', '', '', ''],
              correctAnswer: q.correctAnswer || '',
              explanation: q.explanation || '',
              topic: q.topic || APT_TOPICS[0],
              subtopic: typeof q.subtopic === 'string' ? q.subtopic : '',
              difficulty: q.difficulty || 'Easy',
              category: q.category || 'Quantitative',
              status: q.status || 'active',
            });
            setEditing(q.id);
          }}><Pencil className="w-4 h-4 text-warning" /></Button>
          <Button variant="ghost" size="sm" title="Delete" onClick={() => setConfirmId(q.id)}><Trash2 className="w-4 h-4 text-error" /></Button>
        </div>
      ),
    },
  ];

  const selectCls = 'w-full rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20';
  return (
    <div className="space-y-6">
      <SectionHeader
        title="Aptitude Management"
        subtitle={`${items.length} MCQs · powers aptitude practice & tests`}
        action={
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowAiModal(true)}
              className="border-primary/40 text-primary hover:bg-primary/10"
            >
              <Sparkles className="w-4 h-4 mr-1 text-primary" /> Creativity AI
            </Button>
            <JsonImportExport collectionKey="aptitude" onImported={() => refresh()} sampleLabel="each record needs question, options[], correctAnswer" />
            <Button size="sm" onClick={() => { setForm(EMPTY); setEditing('new'); }}><Plus className="w-4 h-4" /> Add Question</Button>
          </div>
        }
      />

      <div className="flex flex-wrap gap-2">
        <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search questions…" />
        <FilterSelect label="Topic" value={topic} onChange={(v) => { setTopic(v); setPage(1); }} options={APT_TOPICS} />
        <FilterSelect label="Difficulty" value={diff} onChange={(v) => { setDiff(v); setPage(1); }} options={DIFFICULTIES} />
      </div>

      <Card>
        <CardContent className="p-0">
          {loading && items.length === 0 ? (
            <GlobalLoader variant="section" label="Loading questions…" />
          ) : (
          <>
          {error && (
            <div className="flex flex-col gap-2 border-b border-[#E2E8F0] px-5 py-3 sm:flex-row sm:items-center sm:justify-between" role="alert">
              <p className="text-xs text-slate-500">{error}</p>
              <button type="button" onClick={() => refresh()} className="text-xs font-semibold text-[#2563EB] hover:underline">
                Retry
              </button>
            </div>
          )}
          <DataTable
            columns={aColumns}
            rows={paged}
            minWidth="min-w-[860px]"
            empty={{ icon: Brain, title: 'No questions match the filters', description: 'Try clearing the search, topic or difficulty filters to see more questions.' }}
            footer={<Pagination page={page} pageSize={PAGE_SIZE} total={filtered.length} onPage={setPage} />}
          />
          </>
          )}
        </CardContent>
      </Card>

      {/* Add/Edit question modal */}
      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add aptitude question' : 'Edit aptitude question'} size="lg"
        footer={<div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => setEditing(null)} disabled={busy}>Cancel</Button><Button size="sm" onClick={save} disabled={busy} isLoading={busy}>Save</Button></div>}>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-900">Question <span className="text-[#2563EB]">*</span></label>
            <textarea value={form.question} onChange={(e) => setForm({ ...form, question: e.target.value })} rows={3}
              className={selectCls} />
          </div>
          {form.options.map((o, i) => (
            <div key={i} className="flex items-center gap-2">
              <input type="radio" name="correct" checked={form.correctAnswer === o && !!o} onChange={() => setForm({ ...form, correctAnswer: form.options[i] })} />
              <Input value={o} placeholder={`Option ${i + 1}`} onChange={(e) => {
                const options = [...form.options];
                options[i] = e.target.value;
                setForm({ ...form, options, correctAnswer: form.correctAnswer === o ? e.target.value : form.correctAnswer });
              }} />
            </div>
          ))}
          <p className="text-[11px] text-slate-500">Select the radio next to the correct option.</p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-900">Topic</label>
              <select value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} className={selectCls}>
                {APT_TOPICS.map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-900">Sub-topic</label>
              <Input placeholder="e.g. Trains" value={form.subtopic} onChange={(e) => setForm({ ...form, subtopic: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-900">Difficulty</label>
              <select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })} className={selectCls}>
                {DIFFICULTIES.map((d) => <option key={d}>{d}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-900">Category</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={selectCls}>
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-900">Explanation</label>
            <textarea value={form.explanation} onChange={(e) => setForm({ ...form, explanation: e.target.value })} rows={2} className={selectCls} />
          </div>
        </div>
      </Modal>

      <ConfirmDialog open={confirmId !== null} onClose={() => setConfirmId(null)} onConfirm={doDelete} title="Delete question?" message="The question will be removed from all future tests. Past attempt records are preserved." />

      <CreativityAIModal
        open={showAiModal}
        onClose={() => setShowAiModal(false)}
        contentType="aptitude"
        defaultTopic={topic || 'Percentages'}
        title="Generate Aptitude Questions with Creativity AI"
        onCommitted={() => refresh()}
      />
    </div>
  );
}



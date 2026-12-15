"use client";
import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, ListTree, Eye } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { Modal, ConfirmDialog, Pagination, FilterSelect, SearchInput, JsonImportExport } from '@/features/admin/AdminDashboard/components/crmShared';
import { GlobalLoader } from '@/components/shared/GlobalLoader';
import { Input } from '@/components/ui/Input';
import { useContent } from '@/hooks/useContent';
import { apiErrorMessage } from '@/lib/http';
import type { ChallengeContentItem } from '@/types';

/* Daily Challenge content is now fetched from backend API */
const CHALLENGE_CATEGORIES = ['Technical', 'Aptitude', 'Communication', 'Interview'];

const PAGE_SIZE = 8;
// Form fields map 1:1 to the backend DailyChallenge record (question is
// stored as the challenge title; per-question options are not part of the
// program-day model, so the form no longer pretends to save them).
const EMPTY = { question: '', difficulty: 'Medium', category: 'Technical', status: 'active', explanation: '', xpReward: 50 };

export default function ChallengesPanel() {
  const { data: items, loading, error, refresh, addItem, updateItem, deleteItem } = useContent<ChallengeContentItem>('challenges');
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<number | 'new' | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const [viewing, setViewing] = useState<ChallengeContentItem | null>(null);
  const [busy, setBusy] = useState(false);

  const filtered = useMemo(() => {
    let out = items.filter((q) => (q.title || q.question || '').toLowerCase().includes(search.toLowerCase()));
    if (cat) out = out.filter((q) => (q.type || q.category) === cat);
    return out;
  }, [items, search, cat]);
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openAdd = () => { setForm(EMPTY); setEditing('new'); };
  const openEdit = (item: ChallengeContentItem) => {
    // Normalize backend field names to the form model.
    setForm({
      question: item.title || item.question || '',
      difficulty: item.difficulty || 'Medium',
      category: item.type || item.category || 'Technical',
      status: item.status || 'active',
      explanation: item.description || item.explanation || '',
      xpReward: item.xpReward ?? 50,
    });
    setEditing(item.id);
  };

  const save = async () => {
    if (!form.question.trim()) return toast.error('Challenge title is required');
    if (busy || editing === null) return;
    setBusy(true);
    try {
      const payload = {
        title: form.question.trim(),
        description: form.explanation || form.question.trim(),
        type: form.category,
        difficulty: form.difficulty,
        status: form.status,
        xpReward: Number(form.xpReward) || 50,
      };
      if (editing === 'new') {
        await addItem(payload);
        toast.success('Challenge day added');
      } else {
        await updateItem(editing, payload);
        toast.success('Challenge day updated');
      }
      setEditing(null);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not save challenge'));
    } finally {
      setBusy(false);
    }
  };

  const doDelete = async () => {
    if (busy || confirmId === null) return;
    setBusy(true);
    try {
      await deleteItem(confirmId);
      toast.success('Challenge day deleted');
      setConfirmId(null);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Delete failed'));
    } finally {
      setBusy(false);
    }
  };

  const challengeColumns: DataTableColumn<ChallengeContentItem>[] = [
    { key: 'question', label: 'Question', render: (q) => <p className="text-slate-900 max-w-[340px] truncate">{q.title || q.question}</p> },
    { key: 'category', label: 'Category', render: (q) => <Badge color={(q.type || q.category) === 'Technical' ? 'blue' : (q.type || q.category) === 'Aptitude' ? 'purple' : 'accent'}>{q.type || q.category || 'Technical'}</Badge> },
    { key: 'difficulty', label: 'Difficulty', render: (q) => <span className="text-slate-500">{q.difficulty || 'Medium'}</span> },
    { key: 'status', label: 'Status', render: (q) => <Badge color={q.status === 'active' ? 'green' : 'gray'}>{q.status || 'active'}</Badge> },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (q) => (
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="sm" title="View" onClick={() => setViewing(q)}><Eye className="w-4 h-4" /></Button>
          <Button variant="ghost" size="sm" title="Edit" onClick={() => openEdit(q)}><Pencil className="w-4 h-4" /></Button>
          <Button variant="ghost" size="sm" title="Delete" onClick={() => setConfirmId(q.id)}><Trash2 className="w-4 h-4 text-error" /></Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Daily Challenge"
        subtitle="Manage the questions users see in the Daily Challenge module."
        action={
          <div className="flex gap-2">
            <JsonImportExport collectionKey="challenges" onImported={() => { refresh(); setPage(1); }} sampleLabel="each record needs question, options (array or pipe-separated), correct index" />
            <Button gradient onClick={openAdd}><Plus className="w-4 h-4" /> Add Question</Button>
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-2 py-1">
        <SearchInput value={search} onChange={setSearch} placeholder="Search questions…" />
        <FilterSelect label="Category" value={cat} onChange={setCat} options={CHALLENGE_CATEGORIES} />
      </div>

      <Card>
        <CardContent className="p-0">
          {loading && items.length === 0 ? (
            <GlobalLoader variant="section" label="Loading challenge program…" />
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
            columns={challengeColumns}
            rows={paged}
            minWidth="min-w-[760px]"
            empty={{ icon: ListTree, title: 'No challenge days', description: 'Try clearing the search or category filter, or add a new challenge day.' }}
            footer={<Pagination page={page} pageSize={PAGE_SIZE} total={filtered.length} onPage={setPage} />}
          />
          </>
          )}
        </CardContent>
      </Card>
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add challenge day' : 'Edit challenge day'}
        description="Challenge days rotate automatically; set a clear title, type and XP reward." size="lg"
        footer={<div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => setEditing(null)} disabled={busy}>Cancel</Button><Button size="sm" onClick={save} disabled={busy} isLoading={busy}>Save</Button></div>}>
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2"><Input label="Title" required value={form.question} onChange={(e) => setForm({ ...form, question: e.target.value })} /></div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-900">Difficulty</label>
            <select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20">
              {['Easy', 'Medium', 'Hard'].map((d) => <option key={d}>{d}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-900">Category</label>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20">
              {CHALLENGE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <Input label="XP reward" type="number" value={form.xpReward} onChange={(e) => setForm({ ...form, xpReward: Number(e.target.value) })} />
          <div className="sm:col-span-2"><Input label="Explanation" value={form.explanation} onChange={(e) => setForm({ ...form, explanation: e.target.value })} /></div>
        </div>
      </Modal>

      <Modal open={!!viewing} onClose={() => setViewing(null)} title={viewing?.title || viewing?.question} description={viewing ? `${viewing.type || viewing.category} · ${viewing.difficulty}` : ''}>
        {viewing && (
          <div className="space-y-2 text-sm">
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-[#E2E8F0] px-3 py-2"><p className="text-[10px] uppercase text-slate-500">Day</p><p className="font-semibold text-slate-900">{viewing.day ?? '-'}</p></div>
              <div className="rounded-lg border border-[#E2E8F0] px-3 py-2"><p className="text-[10px] uppercase text-slate-500">XP reward</p><p className="font-semibold text-slate-900">{viewing.xpReward ?? 50}</p></div>
              <div className="rounded-lg border border-[#E2E8F0] px-3 py-2"><p className="text-[10px] uppercase text-slate-500">Status</p><p className="font-semibold text-slate-900">{viewing.status}</p></div>
              <div className="rounded-lg border border-[#E2E8F0] px-3 py-2"><p className="text-[10px] uppercase text-slate-500">Date pin</p><p className="font-semibold text-slate-900">{viewing.date || 'rotating'}</p></div>
            </div>
            <p className="text-xs text-slate-500 italic">{viewing.description || viewing.explanation}</p>
            {viewing.instructions && <p className="text-xs text-slate-900">{viewing.instructions}</p>}
          </div>
        )}
      </Modal>

      <ConfirmDialog open={confirmId !== null} onClose={() => setConfirmId(null)} onConfirm={doDelete} title="Delete challenge day?" message="This program day will be removed from rotation." />
    </div>
  );
}
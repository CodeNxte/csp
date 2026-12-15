"use client";
import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, Eye, BookOpen, Sparkles } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { Modal, ConfirmDialog, JsonImportExport } from '@/features/admin/AdminDashboard/components/crmShared';
import { Pagination, FilterSelect, SearchInput } from '@/features/admin/AdminDashboard/components/crmShared';
import { CreativityAIModal } from '@/features/admin/AdminDashboard/components/CreativityAIModal';
import { GlobalLoader } from '@/components/shared/GlobalLoader';
import { Input } from '@/components/ui/Input';
import { useContent } from '@/hooks/useContent';
import { apiErrorMessage } from '@/lib/http';
import type { VocabularyContentItem } from '@/types';

const PAGE_SIZE = 20;
const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];

type VocabularyForm = {
  word: string;
  meaning: string;
  pronunciation: string;
  example: string;
  synonyms: string;
  antonyms: string;
  difficulty: string;
  category: string;
  status: string;
};

const EMPTY: VocabularyForm = {
  word: '',
  meaning: '',
  pronunciation: '',
  example: '',
  synonyms: '',
  antonyms: '',
  difficulty: 'Easy',
  category: 'General',
  status: 'active',
};

export default function VocabularyPanel() {
  const { data: items, loading, error, refresh, addItem, updateItem, deleteItem } = useContent<VocabularyContentItem>('vocabulary');
  const [search, setSearch] = useState('');
  const [diff, setDiff] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<number | 'new' | null>(null);
  const [form, setForm] = useState<VocabularyForm>(EMPTY);
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const [viewing, setViewing] = useState<VocabularyContentItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [showAiModal, setShowAiModal] = useState(false);

  const filtered = useMemo(() => {
    let out = items.filter((v) =>
      [v.word, v.meaning, v.category || ''].some((f) => f.toLowerCase().includes(search.toLowerCase()))
    );
    if (diff) out = out.filter((v) => v.difficulty === diff);
    return out;
  }, [items, search, diff]);
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openAdd = () => { setForm(EMPTY); setEditing('new'); };
  const openEdit = (item: VocabularyContentItem) => {
    setForm({
      word: item.word || '',
      meaning: item.meaning || '',
      pronunciation: item.pronunciation || '',
      example: item.example || '',
      synonyms: item.synonyms || '',
      antonyms: item.antonyms || '',
      difficulty: item.difficulty || 'Easy',
      category: item.category || 'General',
      status: item.status || 'active',
    });
    setEditing(item.id);
  };
  const save = async () => {
    if (!form.word.trim() || !form.meaning.trim()) return toast.error('Word and meaning are required');
    if (busy || editing === null) return;
    setBusy(true);
    try {
      if (editing === 'new') {
        if (items.some((v) => v.word.toLowerCase() === form.word.trim().toLowerCase())) {
          toast.error('Duplicate word detected');
          return;
        }
        await addItem({ ...form, word: form.word.trim() });
        toast.success('Vocabulary added');
      } else {
        await updateItem(editing, form);
        toast.success('Vocabulary updated');
      }
      setEditing(null);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not save word'));
    } finally {
      setBusy(false);
    }
  };

  const doDelete = async () => {
    if (busy || confirmId === null) return;
    setBusy(true);
    try {
      await deleteItem(confirmId);
      toast.success('Vocabulary deleted');
      setConfirmId(null);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Delete failed'));
    } finally {
      setBusy(false);
    }
  };

  const vColumns: DataTableColumn<VocabularyContentItem>[] = [
    { key: 'word', label: 'Word', render: (v) => <span className="font-semibold text-slate-900">{v.word}</span> },
    { key: 'meaning', label: 'Meaning', render: (v) => <span className="text-slate-500">{v.meaning}</span> },
    { key: 'category', label: 'Category', render: (v) => <Badge color="accent" size="sm">{v.category || 'General'}</Badge> },
    { key: 'difficulty', label: 'Difficulty', render: (v) => <span className="text-slate-500">{v.difficulty || 'Easy'}</span> },
    { key: 'status', label: 'Status', render: (v) => <Badge color={v.status === 'active' ? 'green' : 'gray'} dot size="sm">{v.status || 'active'}</Badge> },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (v) => (
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="sm" title="View" onClick={() => setViewing(v)}><Eye className="w-4 h-4 text-[#2563EB]" /></Button>
          <Button variant="ghost" size="sm" title="Edit" onClick={() => openEdit(v)}><Pencil className="w-4 h-4 text-warning" /></Button>
          <Button variant="ghost" size="sm" title="Delete" onClick={() => setConfirmId(v.id)}><Trash2 className="w-4 h-4 text-error" /></Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Vocabulary Management"
        subtitle={`${items.length} words · powers the WordLab vocabulary practice`}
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
            <JsonImportExport collectionKey="vocabulary" onImported={() => refresh()} sampleLabel="each record needs at least word + meaning fields" />
            <Button size="sm" onClick={openAdd}><Plus className="w-4 h-4" /> Add Word</Button>
          </div>
        }
      />

      <div className="flex flex-wrap gap-2">
        <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search words, meanings…" />
        <FilterSelect label="Difficulty" value={diff} onChange={(v) => { setDiff(v); setPage(1); }} options={DIFFICULTIES} />
      </div>

      <Card>
        <CardContent className="p-0">
          {loading && items.length === 0 ? (
            <GlobalLoader variant="section" label="Loading vocabulary…" />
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
            columns={vColumns}
            rows={paged}
            minWidth="min-w-[820px]"
            empty={{ icon: BookOpen, title: 'No vocabulary matches the filters', description: 'Try clearing the search or difficulty filter to see more words.' }}
            footer={<Pagination page={page} pageSize={PAGE_SIZE} total={filtered.length} onPage={setPage} />}
          />
          </>
          )}
        </CardContent>
      </Card>

      {/* Add/Edit modal */}
      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add vocabulary' : 'Edit vocabulary'} size="lg"
        footer={<div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => setEditing(null)} disabled={busy}>Cancel</Button><Button size="sm" onClick={save} disabled={busy} isLoading={busy}>Save</Button></div>}>
        <div className="grid sm:grid-cols-2 gap-3">
          <Input label="Word" required value={form.word} onChange={(e) => setForm({ ...form, word: e.target.value })} />
          <Input label="Pronunciation" value={form.pronunciation} onChange={(e) => setForm({ ...form, pronunciation: e.target.value })} />
          <Input label="Meaning" required value={form.meaning} onChange={(e) => setForm({ ...form, meaning: e.target.value })} />
          <Input label="Example sentence" value={form.example} onChange={(e) => setForm({ ...form, example: e.target.value })} />
          <Input label="Synonyms (comma separated)" value={form.synonyms} onChange={(e) => setForm({ ...form, synonyms: e.target.value })} />
          <Input label="Antonyms (comma separated)" value={form.antonyms} onChange={(e) => setForm({ ...form, antonyms: e.target.value })} />
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-900">Difficulty</label>
            <select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20">
              {DIFFICULTIES.map((d) => <option key={d}>{d}</option>)}
            </select>
          </div>
          <Input label="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
        </div>
      </Modal>

      {/* View modal */}
      <Modal open={!!viewing} onClose={() => setViewing(null)} title={viewing?.word} description={viewing ? `${viewing.category} · ${viewing.difficulty}` : ''}>
        {viewing && (
          <div className="space-y-3 text-sm">
            <p className="text-slate-500 italic">{viewing.pronunciation}</p>
            <p className="text-slate-900">{viewing.meaning}</p>
            <p className="text-slate-500">“{viewing.example}”</p>
            <div className="flex gap-2 flex-wrap">
              <Badge color="green" size="sm">+ {viewing.synonyms}</Badge>
              <Badge color="red" size="sm">− {viewing.antonyms}</Badge>
              <Badge color="gray" size="sm">{viewing.status}</Badge>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog open={confirmId !== null} onClose={() => setConfirmId(null)} onConfirm={doDelete} title="Delete word?" message="The word will be removed from all practice sets." />

      <CreativityAIModal
        open={showAiModal}
        onClose={() => setShowAiModal(false)}
        contentType="vocabulary"
        title="Generate Vocabulary with Creativity AI"
        onCommitted={() => refresh()}
      />
    </div>
  );
}


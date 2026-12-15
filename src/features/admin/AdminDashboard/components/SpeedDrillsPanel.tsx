"use client";
import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, Eye, Zap, Sparkles } from 'lucide-react';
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
import type { SpeedDrillContentItem } from '@/types';

const PAGE_SIZE = 10;
const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];
const CATEGORIES = ['Pronunciation', 'Business', 'Interviews', 'General'];

type SpeedDrillForm = {
  phrase: string;
  title: string;
  category: string;
  difficulty: string;
  focusSounds: string;
  tip: string;
  timeLimitSec: number;
  sortOrder: number;
  status: string;
};

const EMPTY: SpeedDrillForm = {
  phrase: '',
  title: '',
  category: 'General',
  difficulty: 'Medium',
  focusSounds: '',
  tip: '',
  timeLimitSec: 30,
  sortOrder: 0,
  status: 'active',
};

export default function SpeedDrillsPanel() {
  const { data: items, loading, error, refresh, addItem, updateItem, deleteItem } = useContent<SpeedDrillContentItem>('speedDrills');
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState('');
  const [diff, setDiff] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<number | 'new' | null>(null);
  const [form, setForm] = useState<SpeedDrillForm>(EMPTY);
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const [viewing, setViewing] = useState<SpeedDrillContentItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [showAiModal, setShowAiModal] = useState(false);

  const filtered = useMemo(() => {
    let out = items.filter((d) =>
      [(d.phrase || ''), (d.title || ''), (d.category || '')].some((f) =>
        String(f).toLowerCase().includes(search.toLowerCase()),
      ),
    );
    if (cat) out = out.filter((d) => d.category === cat);
    if (diff) out = out.filter((d) => d.difficulty === diff);
    return out;
  }, [items, search, cat, diff]);
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openAdd = () => { setForm(EMPTY); setEditing('new'); };
  const openEdit = (item: SpeedDrillContentItem) => {
    setForm({
      phrase: item.phrase || '',
      title: item.title || '',
      category: item.category || 'General',
      difficulty: item.difficulty || 'Medium',
      focusSounds: Array.isArray(item.focusSounds) ? item.focusSounds.join(', ') : (typeof item.focusSounds === 'string' ? item.focusSounds : ''),
      tip: item.tip || '',
      timeLimitSec: item.timeLimitSec ?? 30,
      sortOrder: item.sortOrder ?? 0,
      status: item.status || 'active',
    });
    setEditing(item.id);
  };

  const save = async () => {
    if (!form.phrase.trim()) return toast.error('Drill phrase is required');
    if (busy || editing === null) return;
    setBusy(true);
    try {
      const payload = {
        phrase: form.phrase.trim(),
        title: form.title.trim() || undefined,
        category: form.category,
        difficulty: form.difficulty,
        focusSounds: form.focusSounds.split(',').map((s) => s.trim()).filter(Boolean),
        tip: form.tip.trim() || undefined,
        timeLimitSec: Number(form.timeLimitSec) || 30,
        sortOrder: Number(form.sortOrder) || 0,
        status: form.status,
      };
      if (editing === 'new') {
        await addItem(payload);
        toast.success('Speed drill added');
      } else {
        await updateItem(editing, payload);
        toast.success('Speed drill updated');
      }
      setEditing(null);
      refresh();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not save drill'));
    } finally {
      setBusy(false);
    }
  };

  const doDelete = async () => {
    if (busy || confirmId === null) return;
    setBusy(true);
    try {
      await deleteItem(confirmId);
      toast.success('Speed drill deleted');
      setConfirmId(null);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Delete failed'));
    } finally {
      setBusy(false);
    }
  };
  const dColumns: DataTableColumn<SpeedDrillContentItem>[] = [
    { key: 'phrase', label: 'Phrase', render: (d) => <span className="block max-w-[320px] truncate text-slate-900" title={d.phrase}>{d.phrase}</span> },
    { key: 'category', label: 'Category', render: (d) => <Badge color="accent" size="sm">{d.category || 'General'}</Badge> },
    { key: 'difficulty', label: 'Difficulty', render: (d) => <span className="text-slate-500">{d.difficulty || 'Medium'}</span> },
    { key: 'timeLimitSec', label: 'Timer', render: (d) => <span className="text-slate-500">{d.timeLimitSec ?? 30}s</span> },
    { key: 'status', label: 'Status', render: (d) => <Badge color={d.status === 'active' ? 'green' : 'gray'} dot size="sm">{d.status || 'active'}</Badge> },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (d) => (
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="sm" title="View" onClick={() => setViewing(d)}><Eye className="w-4 h-4 text-[#2563EB]" /></Button>
          <Button variant="ghost" size="sm" title="Edit" onClick={() => openEdit(d)}><Pencil className="w-4 h-4 text-warning" /></Button>
          <Button variant="ghost" size="sm" title="Delete" onClick={() => setConfirmId(d.id)}><Trash2 className="w-4 h-4 text-error" /></Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Speed Drills"
        subtitle={`${items.length} phrases · powers the Voice → Speed Drill tab`}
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
            <JsonImportExport collectionKey="speedDrills" onImported={() => refresh()} sampleLabel="each record needs at least a phrase field" />
            <Button size="sm" onClick={openAdd}><Plus className="w-4 h-4" /> Add Drill</Button>
          </div>
        }
      />

      <Card>
        <CardContent className="pt-5">
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search phrases…" />
            <FilterSelect value={cat} onChange={(v) => { setCat(v); setPage(1); }} options={['', ...CATEGORIES]} label="Category" />
            <FilterSelect value={diff} onChange={(v) => { setDiff(v); setPage(1); }} options={['', ...DIFFICULTIES]} label="Difficulty" />
          </div>

          {loading ? <GlobalLoader variant="section" label="Loading speed drills…" /> : error ? (
            <div className="flex items-center gap-2">
              <p className="text-xs text-slate-500">{error}</p>
              <button type="button" onClick={() => refresh()} className="text-xs font-semibold text-[#2563EB] hover:underline">
                Retry
              </button>
            </div>
          ) : (
            <DataTable
              columns={dColumns}
              rows={paged}
              minWidth="min-w-[820px]"
              empty={{ icon: Zap, title: 'No drills match the filters', description: 'Try clearing the search or filters, or add the first drill phrase.' }}
              footer={<Pagination page={page} pageSize={PAGE_SIZE} total={filtered.length} onPage={setPage} />}
            />
          )}
        </CardContent>
      </Card>
      {/* __MODALS__ */}
      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add speed drill' : 'Edit speed drill'} size="lg"
        footer={<div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => setEditing(null)} disabled={busy}>Cancel</Button><Button size="sm" onClick={save} disabled={busy} isLoading={busy}>Save</Button></div>}>
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2">
            <Input label="Phrase" required value={form.phrase} onChange={(e) => setForm({ ...form, phrase: e.target.value })} placeholder="The phrase learners will repeat aloud…" />
          </div>
          <Input label="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Short display name (optional)" />
          <Input label="Focus sounds (comma separated)" value={form.focusSounds} onChange={(e) => setForm({ ...form, focusSounds: e.target.value })} placeholder="th, str" />
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-900">Category</label>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20">
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-900">Difficulty</label>
            <select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20">
              {DIFFICULTIES.map((d) => <option key={d}>{d}</option>)}
            </select>
          </div>
          <Input label="Coach tip" value={form.tip} onChange={(e) => setForm({ ...form, tip: e.target.value })} placeholder="How to say it well (optional)" />
          <Input label="Time limit (sec)" type="number" value={form.timeLimitSec} onChange={(e) => setForm({ ...form, timeLimitSec: Number(e.target.value) })} />
          <Input label="Sort order" type="number" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })} />
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-900">Status</label>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20">
              {['active', 'inactive'].map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
        </div>
      </Modal>

      <Modal open={!!viewing} onClose={() => setViewing(null)} title={viewing?.title || 'Speed drill'} description={viewing ? `${viewing.category} · ${viewing.difficulty}` : ''}>
        {viewing && (
          <div className="space-y-3 text-sm">
            <p className="text-lg font-semibold text-slate-900">&ldquo;{viewing.phrase}&rdquo;</p>
            {viewing.tip && <p className="text-slate-500 italic">{viewing.tip}</p>}
            <div className="flex gap-2 flex-wrap">
              {Array.isArray(viewing.focusSounds) && viewing.focusSounds.map((s) => (
                <Badge key={String(s)} color="accent" size="sm">{String(s)}</Badge>
              ))}
              <Badge color="gray" size="sm">{viewing.timeLimitSec ?? 30}s limit</Badge>
              <Badge color="gray" size="sm">{viewing.status}</Badge>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog open={confirmId !== null} onClose={() => setConfirmId(null)} onConfirm={doDelete} title="Delete drill?" message="The phrase will be removed from the Speed Drill rotation." />

      <CreativityAIModal
        open={showAiModal}
        onClose={() => setShowAiModal(false)}
        contentType="speed_drills"
        title="Generate Speed Drills with Creativity AI"
        onCommitted={() => refresh()}
      />
    </div>
  );
}

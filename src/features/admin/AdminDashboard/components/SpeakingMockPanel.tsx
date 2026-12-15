"use client";
import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, Eye, MessagesSquare, Sparkles } from 'lucide-react';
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
import type { SpeakingScenarioContentItem } from '@/types';

const PAGE_SIZE = 10;
const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];
const CATEGORIES = [
  'Daily Communication',
  'Workplace',
  'Job & Career',
  'Customer Communication',
  'Social Situations',
  'Professional Situations',
  'General',
];

type SpeakingMockForm = {
  scenarioNo: string;
  title: string;
  category: string;
  difficulty: string;
  situation: string;
  objective: string;
  instructions: string;
  conversationGoal: string;
  timeLimit: number;
  sortOrder: number;
  status: string;
};

const EMPTY: SpeakingMockForm = {
  scenarioNo: '',
  title: '',
  category: 'Daily Communication',
  difficulty: 'Easy',
  situation: '',
  objective: '',
  instructions: '',
  conversationGoal: '',
  timeLimit: 300,
  sortOrder: 0,
  status: 'active',
};

export default function SpeakingMockPanel() {
  const { data: items, loading, error, refresh, addItem, updateItem, deleteItem } = useContent<SpeakingScenarioContentItem>('speakingScenarios');
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState('');
  const [diff, setDiff] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<number | 'new' | null>(null);
  const [form, setForm] = useState<SpeakingMockForm>(EMPTY);
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const [viewing, setViewing] = useState<SpeakingScenarioContentItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [showAiModal, setShowAiModal] = useState(false);

  const filtered = useMemo(() => {
    let out = items.filter((s) =>
      [(s.title || ''), (s.situation || ''), (s.category || '')].some((f) =>
        String(f).toLowerCase().includes(search.toLowerCase()),
      ),
    );
    if (cat) out = out.filter((s) => s.category === cat);
    if (diff) out = out.filter((s) => s.difficulty === diff);
    return out;
  }, [items, search, cat, diff]);
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openAdd = () => { setForm(EMPTY); setEditing('new'); };
  const openEdit = (item: SpeakingScenarioContentItem) => {
    setForm({
      scenarioNo: item.scenarioNo || '',
      title: item.title || '',
      category: item.category || 'General',
      difficulty: item.difficulty || 'Medium',
      situation: item.situation || '',
      objective: item.objective || '',
      instructions: Array.isArray(item.instructions) ? item.instructions.join('\n') : '',
      conversationGoal: item.conversationGoal || '',
      timeLimit: item.timeLimit ?? 300,
      sortOrder: item.sortOrder ?? 0,
      status: item.status || 'active',
    });
    setEditing(item.id);
  };

  const save = async () => {
    if (!form.title.trim()) return toast.error('Scenario title is required');
    if (!form.situation.trim()) return toast.error('Situation is required');
    if (busy || editing === null) return;
    setBusy(true);
    try {
      const payload = {
        scenarioNo: form.scenarioNo.trim() || undefined,
        title: form.title.trim(),
        category: form.category,
        difficulty: form.difficulty,
        situation: form.situation.trim(),
        objective: form.objective.trim() || undefined,
        instructions: form.instructions.split('\n').map((s) => s.trim()).filter(Boolean),
        conversationGoal: form.conversationGoal.trim() || undefined,
        timeLimit: Number(form.timeLimit) || 300,
        sortOrder: Number(form.sortOrder) || 0,
        status: form.status,
      };
      if (editing === 'new') {
        await addItem(payload);
        toast.success('Speaking scenario added');
      } else {
        await updateItem(editing, payload);
        toast.success('Speaking scenario updated');
      }
      setEditing(null);
      refresh();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not save scenario'));
    } finally {
      setBusy(false);
    }
  };

  const doDelete = async () => {
    if (busy || confirmId === null) return;
    setBusy(true);
    try {
      await deleteItem(confirmId);
      toast.success('Speaking scenario deleted');
      setConfirmId(null);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Delete failed'));
    } finally {
      setBusy(false);
    }
  };

  const sColumns: DataTableColumn<SpeakingScenarioContentItem>[] = [
    { key: 'title', label: 'Scenario', render: (s) => <span className="block max-w-[300px] truncate text-slate-900" title={s.title}>{s.title}</span> },
    { key: 'category', label: 'Category', render: (s) => <Badge color="accent" size="sm">{s.category || 'General'}</Badge> },
    { key: 'difficulty', label: 'Difficulty', render: (s) => <span className="text-slate-500">{s.difficulty || 'Medium'}</span> },
    { key: 'timeLimit', label: 'Timer', render: (s) => <span className="text-slate-500">{s.timeLimit ?? 300}s</span> },
    { key: 'status', label: 'Status', render: (s) => <Badge color={s.status === 'active' ? 'green' : 'gray'} dot size="sm">{s.status || 'active'}</Badge> },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (s) => (
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="sm" title="View" onClick={() => setViewing(s)}><Eye className="w-4 h-4 text-[#2563EB]" /></Button>
          <Button variant="ghost" size="sm" title="Edit" onClick={() => openEdit(s)}><Pencil className="w-4 h-4 text-warning" /></Button>
          <Button variant="ghost" size="sm" title="Delete" onClick={() => setConfirmId(s.id)}><Trash2 className="w-4 h-4 text-error" /></Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Speaking Mock"
        subtitle={`${items.length} scenarios · powers the Voice → Speaking Mock tab`}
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
            <JsonImportExport collectionKey="speakingScenarios" onImported={() => refresh()} sampleLabel="each record needs at least a title and a situation" />
            <Button size="sm" onClick={openAdd}><Plus className="w-4 h-4" /> Add Scenario</Button>
          </div>
        }
      />

      <Card>
        <CardContent className="pt-5">
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search scenarios…" />
            <FilterSelect value={cat} onChange={(v) => { setCat(v); setPage(1); }} options={['', ...CATEGORIES]} label="Category" />
            <FilterSelect value={diff} onChange={(v) => { setDiff(v); setPage(1); }} options={['', ...DIFFICULTIES]} label="Difficulty" />
          </div>

          {loading ? <GlobalLoader variant="section" label="Loading speaking scenarios…" /> : error ? (
            <div className="flex items-center gap-2">
              <p className="text-xs text-slate-500">{error}</p>
              <button type="button" onClick={() => refresh()} className="text-xs font-semibold text-[#2563EB] hover:underline">
                Retry
              </button>
            </div>
          ) : (
            <DataTable
              columns={sColumns}
              rows={paged}
              minWidth="min-w-[820px]"
              empty={{ icon: MessagesSquare, title: 'No scenarios match the filters', description: 'Try clearing the search or filters, or add the first speaking scenario.' }}
              footer={<Pagination page={page} pageSize={PAGE_SIZE} total={filtered.length} onPage={setPage} />}
            />
          )}
        </CardContent>
      </Card>

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add speaking scenario' : 'Edit speaking scenario'} size="lg"
        footer={<div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => setEditing(null)} disabled={busy}>Cancel</Button><Button size="sm" onClick={save} disabled={busy} isLoading={busy}>Save</Button></div>}>
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2">
            <Input label="Title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="What the learner will practice…" />
          </div>
          <div className="sm:col-span-2">
            <Input label="Situation" required value={form.situation} onChange={(e) => setForm({ ...form, situation: e.target.value })} placeholder="The scene the speaker is placed in…" />
          </div>
          <div className="sm:col-span-2">
            <Input label="Objective" value={form.objective} onChange={(e) => setForm({ ...form, objective: e.target.value })} placeholder="What a good answer achieves (optional)" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-slate-900">Talking points (one per line)</label>
            <textarea
              value={form.instructions}
              onChange={(e) => setForm({ ...form, instructions: e.target.value })}
              rows={5}
              placeholder={'Your name and role\nWhat you will be working on\nA question for your colleague'}
              className="mt-1.5 w-full rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 resize-y"
            />
          </div>
          <Input label="Conversation goal" value={form.conversationGoal} onChange={(e) => setForm({ ...form, conversationGoal: e.target.value })} placeholder="How the exchange should end (optional)" />
          <Input label="Scenario ID (optional)" value={form.scenarioNo} onChange={(e) => setForm({ ...form, scenarioNo: e.target.value })} placeholder="speaking-031 · auto-generated when blank" />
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
          <Input label="Time limit (sec)" type="number" value={form.timeLimit} onChange={(e) => setForm({ ...form, timeLimit: Number(e.target.value) })} />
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

      <Modal open={!!viewing} onClose={() => setViewing(null)} title={viewing?.title || 'Speaking scenario'} description={viewing ? `${viewing.category} · ${viewing.difficulty}` : ''}>
        {viewing && (
          <div className="space-y-3 text-sm">
            <p className="text-sm text-slate-500 leading-relaxed">{viewing.situation}</p>
            {viewing.objective && <p className="text-sm text-slate-900"><span className="font-semibold">Objective:</span> {viewing.objective}</p>}
            {viewing.conversationGoal && <p className="text-slate-500 italic">Goal: {viewing.conversationGoal}</p>}
            {Array.isArray(viewing.instructions) && viewing.instructions.length > 0 && (
              <ol className="space-y-1.5">
                {viewing.instructions.map((t, i) => (
                  <li key={i} className="flex items-start gap-2 text-slate-900">
                    <span className="text-[#2563EB] font-bold shrink-0">{i + 1}.</span> {t}
                  </li>
                ))}
              </ol>
            )}
            <div className="flex gap-2 flex-wrap">
              <Badge color="gray" size="sm">{viewing.timeLimit ?? 300}s limit</Badge>
              <Badge color="gray" size="sm">{viewing.estimatedDuration || '-'}</Badge>
              <Badge color="gray" size="sm">{viewing.status}</Badge>
              {viewing.scenarioNo && <Badge color="accent" size="sm">{viewing.scenarioNo}</Badge>}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog open={confirmId !== null} onClose={() => setConfirmId(null)} onConfirm={doDelete} title="Delete scenario?" message="The scenario will be removed from the Speaking Mock library." />

      <CreativityAIModal
        open={showAiModal}
        onClose={() => setShowAiModal(false)}
        contentType="speaking_scenarios"
        title="Generate Speaking Scenarios with Creativity AI"
        onCommitted={() => refresh()}
      />
    </div>
  );
}




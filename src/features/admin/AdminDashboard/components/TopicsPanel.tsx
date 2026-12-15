"use client";
import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, Power, Tag } from 'lucide-react';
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
import type { TopicContentItem } from '@/types';

const PAGE_SIZE = 10;
const MODULES = ['Aptitude', 'Skill Test'];

type TopicForm = {
  name: string;
  module: string;
  subtopics: string;
  status: string;
};

const EMPTY: TopicForm = { name: '', module: 'Aptitude', subtopics: '', status: 'active' };

export default function TopicsPanel() {
  const { data: items, loading, error, refresh, addItem, updateItem, deleteItem } = useContent<TopicContentItem>('topics');
  const [search, setSearch] = useState('');
  const [module, setModule] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<number | 'new' | null>(null);
  const [form, setForm] = useState<TopicForm>(EMPTY);
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const filtered = useMemo(() => {
    let out = items.filter((t) => t.name.toLowerCase().includes(search.toLowerCase()));
    if (module) out = out.filter((t) => t.module === module);
    return out;
  }, [items, search, module]);
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const save = async () => {
    if (!form.name.trim()) return toast.error('Topic name is required');
    if (items.some((t) => t.name.toLowerCase() === form.name.trim().toLowerCase() && t.id !== editing)) return toast.error('Duplicate topic name');
    if (busy || editing === null) return;
    setBusy(true);
    try {
      const parsedSubtopics = form.subtopics
        ? form.subtopics.split(/[,;]/).map((s) => s.trim()).filter(Boolean)
        : [];
      if (editing === 'new') {
        await addItem({ ...form, name: form.name.trim(), subtopics: parsedSubtopics });
        toast.success('Topic created');
      } else {
        await updateItem(editing, { ...form, subtopics: parsedSubtopics });
        toast.success('Topic updated');
      }
      setEditing(null);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not save topic'));
    } finally {
      setBusy(false);
    }
  };

  const toggleStatus = async (t: TopicContentItem) => {
    try {
      await updateItem(t.id, { status: t.status === 'active' ? 'inactive' : 'active' });
      toast.success(t.status === 'active' ? 'Topic deactivated' : 'Topic activated');
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not update topic'));
    }
  };

  const doDelete = async () => {
    if (busy || confirmId === null) return;
    setBusy(true);
    try {
      await deleteItem(confirmId);
      toast.success('Topic deleted');
      setConfirmId(null);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Delete failed'));
    } finally {
      setBusy(false);
    }
  };
  const tColumns: DataTableColumn<TopicContentItem>[] = [
    { key: 'name', label: 'Topic', render: (t) => <span className="font-semibold text-slate-900">{t.name}</span> },
    { key: 'module', label: 'Module', render: (t) => <Badge color={t.module === 'Aptitude' ? 'accent' : 'purple'} size="sm">{t.module || 'Aptitude'}</Badge> },
    {
      key: 'subtopics',
      label: 'Sub-topics',
      render: (t) => {
        const list = Array.isArray(t.subtopics) ? t.subtopics : [];
        if (list.length === 0) return <span className="text-xs text-slate-500 italic">None</span>;
        return (
          <div className="flex flex-wrap gap-1 max-w-[260px]">
            {list.slice(0, 3).map((s, idx) => (
              <span key={idx} className="bg-slate-50/70 border border-[#E2E8F0] px-1.5 py-0.5 rounded text-[11px] text-slate-500 truncate max-w-[120px]">
                {s}
              </span>
            ))}
            {list.length > 3 && (
              <span className="text-[11px] text-slate-500 self-center">+{list.length - 3}</span>
            )}
          </div>
        );
      },
    },
    { key: 'questionCount', label: 'Questions', render: (t) => <span className="text-slate-500">{String(t.questionCount ?? 0)}</span> },
    { key: 'status', label: 'Status', render: (t) => <Badge color={t.status === 'active' ? 'green' : 'gray'} dot size="sm">{t.status || 'active'}</Badge> },
    { key: 'createdAt', label: 'Created', render: (t) => <span className="text-slate-500">{t.createdAt ? new Date(String(t.createdAt)).toLocaleDateString() : '-'}</span> },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (t) => (
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="sm" title={t.status === 'active' ? 'Deactivate' : 'Activate'}
            onClick={() => toggleStatus(t)}>
            <Power className={`w-4 h-4 ${t.status === 'active' ? 'text-warning' : 'text-success'}`} />
          </Button>
          <Button variant="ghost" size="sm" title="Edit" onClick={() => {
            const subs = Array.isArray(t.subtopics) ? t.subtopics.join(', ') : '';
            setForm({ name: t.name, module: t.module || 'Aptitude', subtopics: subs, status: t.status || 'active' });
            setEditing(t.id);
          }}><Pencil className="w-4 h-4 text-warning" /></Button>
          <Button variant="ghost" size="sm" title="Delete" onClick={() => setConfirmId(t.id)}><Trash2 className="w-4 h-4 text-error" /></Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Topic Management"
        subtitle={`${items.length} database-driven topics & sub-topics · powers test generation & practice`}
        action={
          <div className="flex gap-2">
            <JsonImportExport collectionKey="aptitudeTopics" onImported={() => refresh()} sampleLabel="category + topic + level + subtopics[]" />
            <Button size="sm" onClick={() => { setForm(EMPTY); setEditing('new'); }}><Plus className="w-4 h-4" /> Add Topic</Button>
          </div>
        }
      />

      <div className="flex flex-wrap gap-2">
        <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search topics…" />
        <FilterSelect label="Module" value={module} onChange={(v) => { setModule(v); setPage(1); }} options={MODULES} />
      </div>

      <Card>
        <CardContent className="p-0">
          {loading && items.length === 0 ? (
            <GlobalLoader variant="section" label="Loading topics…" />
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
            columns={tColumns}
            rows={paged}
            loading={loading}
            minWidth="min-w-[800px]"
            empty={{ icon: Tag, title: 'No topics match the filters', description: 'Try clearing the search or module filter, or create a new topic.' }}
            footer={<Pagination page={page} pageSize={PAGE_SIZE} total={filtered.length} onPage={setPage} />}
          />
          </>
          )}
        </CardContent>
      </Card>

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'Create topic & subtopics' : 'Edit topic & subtopics'}
        footer={<div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => setEditing(null)} disabled={busy}>Cancel</Button><Button size="sm" onClick={save} disabled={busy} isLoading={busy}>Save</Button></div>}>
        <div className="space-y-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <Input label="Topic name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-900">Module</label>
              <select value={form.module} onChange={(e) => setForm({ ...form, module: e.target.value })}
                className="w-full rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20">
                {MODULES.map((m) => <option key={m}>{m}</option>)}
              </select>
            </div>
          </div>
          <Input
            label="Sub-topics (comma-separated)"
            placeholder="e.g. Percentage Change, Fraction to Percentage, Price-Consumption"
            value={form.subtopics}
            onChange={(e) => setForm({ ...form, subtopics: e.target.value })}
          />
          <p className="text-[11px] text-slate-500">Sub-topics will be available during individual topic selection and practice filtering.</p>
        </div>
      </Modal>

      <ConfirmDialog open={confirmId !== null} onClose={() => setConfirmId(null)} onConfirm={doDelete} title="Delete topic?" message="Topics linked to questions will have those questions orphaned - prefer deactivating instead." />
    </div>
  );
}



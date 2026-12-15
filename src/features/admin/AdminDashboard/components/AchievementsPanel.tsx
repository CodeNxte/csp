"use client";
import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, Award, Eye, RefreshCw, FileText, Target, TrendingUp, Mic, Brain, Users, Zap, Star } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

const BADGE_ICON_MAP: Record<string, LucideIcon> = { FileText, Target, TrendingUp, Mic, Brain, Users, Zap, Star };
const renderBadgeIcon = (name?: string, cls = 'w-4 h-4') => { const I = name ? BADGE_ICON_MAP[name] : undefined; return I ? <I className={cls} /> : <span className="text-xs text-slate-500">{name}</span>; };
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { Modal, ConfirmDialog, Pagination, FilterSelect, SearchInput, JsonImportExport } from '@/features/admin/AdminDashboard/components/crmShared';
import { Input } from '@/components/ui/Input';
import { useContent } from '@/hooks/useContent';
import { apiErrorMessage } from '@/lib/http';

const PAGE_SIZE = 8;
const BADGE_ICON_NAMES = ['FileText', 'Target', 'TrendingUp', 'Mic', 'Brain', 'Users', 'Zap', 'Star'];

type BadgeRecord = {
  id: number;
  name: string;
  icon?: string;
  desc?: string;
  points?: number;
  status?: string;
  [key: string]: unknown;
};

type BadgeForm = {
  name: string;
  icon: string;
  desc: string;
  points: number;
  status: string;
  [key: string]: unknown;
};

const EMPTY: BadgeForm = { name: '', icon: 'Star', desc: '', points: 50, status: 'active' };
export default function AchievementsPanel() {
  const { data: itemsRaw, addItem, updateItem, deleteItem } = useContent('achievements');
  const items = itemsRaw as BadgeRecord[];
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<string | number | null>(null);
  const [form, setForm] = useState<BadgeForm>(EMPTY);
  const [, force] = useState(0);
  const rerender = () => force((n) => n + 1);
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const [viewing, setViewing] = useState<BadgeRecord | null>(null);

  const filtered = useMemo(() => {
    let out = items.filter((b) => [b.name, b.desc ?? ''].some((f) => f.toLowerCase().includes(search.toLowerCase())));
    if (status) out = out.filter((b) => b.status === status);
    return out;
  }, [items, search, status]);
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openAdd = () => { setForm(EMPTY); setEditing('new'); };
  const openEdit = (item: BadgeRecord) => { setForm({ ...EMPTY, ...item }); setEditing(item.id); };

  const save = async () => {
    if (!form.name.trim()) return toast.error('Badge name is required');
    try {
      if (editing === 'new') {
        await addItem({ ...form });
        toast.success('Badge created');
      } else if (typeof editing === 'number') {
        await updateItem(editing, { ...form });
        toast.success('Badge updated');
      }
      setEditing(null);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not save badge'));
    }
  };

  const toggleStatus = async (id: number) => {
    const item = items.find((b) => b.id === id);
    if (!item) return;
    try {
      await updateItem(id, { ...item, status: item.status === 'active' ? 'inactive' : 'active' });
      toast.success('Badge status toggled');
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not update badge'));
    }
  };

  const badgeColumns: DataTableColumn<BadgeRecord>[] = [
    {
      key: 'name',
      label: 'Badge',
      render: (b) => (
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-xp/10 flex items-center justify-center text-[#2563EB] shrink-0">{renderBadgeIcon(b.icon, 'w-4 h-4')}</div>
          <p className="text-sm font-semibold text-slate-900">{b.name}</p>
        </div>
      ),
    },
    { key: 'desc', label: 'Description', render: (b) => <span className="text-slate-500 max-w-[320px] line-clamp-1">{b.desc}</span> },
    { key: 'points', label: 'Points', render: (b) => <Badge color="xp" size="sm">{b.points} pts</Badge> },
    { key: 'status', label: 'Status', render: (b) => <Badge color={b.status === 'active' ? 'green' : 'gray'}>{b.status}</Badge> },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (b) => (
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="sm" title="View" onClick={() => setViewing(b)}><Eye className="w-4 h-4" /></Button>
          <Button variant="ghost" size="sm" title="Edit" onClick={() => openEdit(b)}><Pencil className="w-4 h-4" /></Button>
          <Button variant="ghost" size="sm" title="Toggle status" onClick={() => toggleStatus(b.id)}><RefreshCw className="w-4 h-4 text-warning" /></Button>
          <Button variant="ghost" size="sm" title="Delete" onClick={() => setConfirmId(b.id)}><Trash2 className="w-4 h-4 text-error" /></Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Achievements & Badges"
        subtitle="Manage the badges users can earn across the platform. Inactive badges are hidden."
        action={
          <div className="flex gap-2">
            <JsonImportExport collectionKey="achievements" onImported={rerender} sampleLabel="each record needs name + desc + points + status" />
            <Button gradient onClick={openAdd}><Plus className="w-4 h-4" /> Add Badge</Button>
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-2 py-1">
        <SearchInput value={search} onChange={setSearch} placeholder="Search badges…" />
        <FilterSelect label="Status" value={status} onChange={setStatus} options={['active', 'inactive']} />
      </div>

      <Card>
        <CardContent className="p-0">
          <DataTable
            columns={badgeColumns}
            rows={paged}
            minWidth="min-w-[720px]"
            empty={{ icon: Award, title: 'No badges found', description: 'Try clearing the search or status filter, or add a new badge.' }}
            footer={<Pagination page={page} pageSize={PAGE_SIZE} total={filtered.length} onPage={setPage} />}
          />
        </CardContent>
      </Card>
<Modal open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add badge' : 'Edit badge'} size="lg"
        footer={<div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => setEditing(null)}>Cancel</Button><Button size="sm" onClick={save}>Save</Button></div>}>
        <div className="grid sm:grid-cols-2 gap-3">
          <Input label="Badge name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-900">Icon</label>
            <select value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })}
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20">
              {BADGE_ICON_NAMES.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              Preview: {renderBadgeIcon(form.icon, 'w-4 h-4')}
            </div>
          </div>
          <div className="sm:col-span-2"><Input label="Description / trigger condition" value={form.desc} onChange={(e) => setForm({ ...form, desc: e.target.value })} /></div>
          <Input label="Points awarded" type="number" value={form.points} onChange={(e) => setForm({ ...form, points: Number(e.target.value) })} />
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-900">Status</label>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20">
              {['active', 'inactive'].map((d) => <option key={d}>{d}</option>)}
            </select>
          </div>
        </div>
      </Modal>

      <Modal open={!!viewing} onClose={() => setViewing(null)} title={viewing?.name} description={viewing ? `${viewing.points} pts · ${viewing.status}` : ''}>
        {viewing && <p className="text-sm text-slate-500">{viewing.desc}</p>}
      </Modal>

      <ConfirmDialog open={confirmId !== null} onClose={() => setConfirmId(null)} onConfirm={() => {
        if (confirmId === null) return;
        deleteItem(confirmId)
          .then(() => toast.success('Badge deleted'))
          .catch((err: unknown) => toast.error(apiErrorMessage(err, 'Could not delete badge')));
      }} title="Delete badge?" message="Users who already earned this badge will keep it; it will no longer be awarded." />
    </div>
  );
}

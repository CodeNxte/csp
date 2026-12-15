"use client";
import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, BellRing } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { Modal, ConfirmDialog, SearchInput } from '@/features/admin/AdminDashboard/components/crmShared';
import { GlobalLoader } from '@/components/shared/GlobalLoader';
import { Input } from '@/components/ui/Input';
import adminService from '@/services/admin.service';
import { apiErrorMessage } from '@/lib/http';

interface NotificationTemplateRow {
  id: number;
  key: string;
  name: string;
  type: string;
  title: string;
  message: string;
  description: string | null;
  status: string;
  updatedAt?: string;
}

const NOTIFICATION_TYPES = ['system', 'ai', 'info', 'success', 'warning', 'challenge', 'achievement', 'roadmap'];
const EMPTY = { key: '', name: '', type: 'system', title: '', message: '', description: '', status: 'active' };

/**
 * Notification template management (admin/super_admin).
 *
 * Reusable in-app notification copy stored in `notification_templates`. The
 * Broadcast panel can send one of these to all users or a single user; the
 * key/name/type/message you save here is exactly what the send operation uses.
 */
export default function NotificationTemplatesPanel() {
  const [rows, setRows] = useState<NotificationTemplateRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<number | 'new' | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminService.getNotificationTemplates();
      setRows(Array.isArray(data) ? (data as unknown as NotificationTemplateRow[]) : []);
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to load notification templates'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const run = async () => { await load(); };
    void run();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => `${r.key} ${r.name} ${r.title}`.toLowerCase().includes(q));
  }, [rows, search]);

  const openAdd = () => { setForm(EMPTY); setEditing('new'); };
  const openEdit = (row: NotificationTemplateRow) => {
    setForm({
      key: row.key, name: row.name, type: row.type || 'system',
      title: row.title, message: row.message,
      description: row.description || '', status: row.status || 'active',
    });
    setEditing(row.id);
  };

  const save = async () => {
    if (!form.key.trim() || !form.name.trim() || !form.title.trim() || !form.message.trim()) {
      return toast.error('Key, name, title and message are required');
    }
    if (busy || editing === null) return;
    setBusy(true);
    try {
      const payload = {
        name: form.name.trim(), type: form.type, title: form.title.trim(),
        message: form.message, description: form.description.trim() || undefined, status: form.status,
      };
      if (editing === 'new') {
        await adminService.createNotificationTemplate({ ...payload, key: form.key.trim() });
        toast.success('Notification template created');
      } else {
        await adminService.updateNotificationTemplate(editing, payload);
        toast.success('Notification template updated');
      }
      setEditing(null);
      await load();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not save template'));
    } finally {
      setBusy(false);
    }
  };

  const doDelete = async () => {
    if (busy || confirmId === null) return;
    setBusy(true);
    try {
      await adminService.deleteNotificationTemplate(confirmId);
      toast.success('Notification template deleted');
      setConfirmId(null);
      await load();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Delete failed'));
    } finally {
      setBusy(false);
    }
  };

  const columns: DataTableColumn<NotificationTemplateRow>[] = [
    { key: 'key', label: 'Key', render: (r) => <code className="text-xs font-semibold text-[#2563EB]">{r.key}</code> },
    { key: 'name', label: 'Name', render: (r) => <span className="font-semibold text-slate-900">{r.name}</span> },
    { key: 'type', label: 'Type', render: (r) => <Badge color="purple" size="sm">{r.type}</Badge> },
    { key: 'title', label: 'Title', render: (r) => <span className="text-slate-500">{r.title}</span> },
    {
      key: 'status', label: 'Status',
      render: (r) => <Badge color={r.status === 'active' ? 'green' : 'gray'} dot size="sm">{r.status || 'active'}</Badge>,
    },
    {
      key: 'actions', label: 'Actions', align: 'right',
      render: (r) => (
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="sm" title="Edit" onClick={() => openEdit(r)}><Pencil className="w-4 h-4 text-warning" /></Button>
          <Button variant="ghost" size="sm" title="Delete" onClick={() => setConfirmId(r.id)}><Trash2 className="w-4 h-4 text-error" /></Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Notification Templates"
        subtitle={`${rows.length} templates · reusable in-app notification copy`}
        action={<Button size="sm" onClick={openAdd}><Plus className="w-4 h-4" /> New Template</Button>}
      />

      <SearchInput value={search} onChange={setSearch} placeholder="Search key, name, title…" />

      <Card>
        <CardContent className="p-0">
          {loading && rows.length === 0 ? (
            <GlobalLoader variant="section" label="Loading notification templates…" />
          ) : (
            <>
              {error && (
                <div className="flex flex-col gap-2 border-b border-[#E2E8F0] px-5 py-3 sm:flex-row sm:items-center sm:justify-between" role="alert">
                  <p className="text-xs text-slate-500">{error}</p>
                  <button type="button" onClick={() => void load()} className="text-xs font-semibold text-[#2563EB] hover:underline">Retry</button>
                </div>
              )}
              <DataTable
                columns={columns}
                rows={filtered}
                minWidth="min-w-[720px]"
                empty={{ icon: BellRing, title: 'No notification templates yet', description: 'Create one to reuse standard announcement or achievement copy.' }}
              />
            </>
          )}
        </CardContent>
      </Card>

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'New notification template' : 'Edit notification template'} size="lg"
        footer={<div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => setEditing(null)} disabled={busy}>Cancel</Button><Button size="sm" onClick={save} disabled={busy} isLoading={busy}>Save</Button></div>}>
        <div className="space-y-3">
          <Input label="Key (identifier)" required value={form.key} onChange={(e) => setForm({ ...form, key: e.target.value })} disabled={editing !== 'new'} />
          <Input label="Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Input label="Title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-900">Type</label>
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20">
              {NOTIFICATION_TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-900">Message</label>
            <textarea value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} rows={3}
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20" />
          </div>
          <Input label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-900">Status</label>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20">
              <option value="active">active</option>
              <option value="inactive">inactive</option>
            </select>
          </div>
        </div>
      </Modal>

      <ConfirmDialog open={confirmId !== null} onClose={() => setConfirmId(null)} onConfirm={doDelete} title="Delete notification template?" message="The template will be removed. Previously sent notifications are unaffected." />
    </div>
  );
}

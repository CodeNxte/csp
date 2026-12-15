"use client";
import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, Mail } from 'lucide-react';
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

interface EmailTemplateRow {
  id: number;
  key: string;
  name: string;
  subject: string;
  bodyHtml: string;
  bodyText: string;
  description: string | null;
  variables: string[];
  status: string;
  updatedAt?: string;
}

const EMPTY = { key: '', name: '', subject: '', bodyHtml: '', bodyText: '', description: '', variables: '', status: 'active' };

/**
 * Email template management (admin/super_admin).
 *
 * Templates are stored in `email_templates` and shown here for reference,
 * versioning, and availability control. Sending stays gated behind the
 * server-side `isFullAdmin` routes; this panel performs real CRUD against them.
 */
export default function EmailTemplatesPanel() {
  const [rows, setRows] = useState<EmailTemplateRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [editing, setEditing] = useState<number | 'new' | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number | boolean> = {};
      if (status) params.status = status;
      const data = await adminService.getEmailTemplates(params);
      setRows(Array.isArray(data) ? (data as unknown as EmailTemplateRow[]) : []);
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to load email templates'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    const run = async () => { await load(); };
    void run();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => `${r.key} ${r.name} ${r.subject}`.toLowerCase().includes(q));
  }, [rows, search]);

  const openAdd = () => { setForm(EMPTY); setEditing('new'); };
  const openEdit = (row: EmailTemplateRow) => {
    setForm({
      key: row.key, name: row.name, subject: row.subject,
      bodyHtml: row.bodyHtml, bodyText: row.bodyText,
      description: row.description || '', variables: (row.variables || []).join(', '),
      status: row.status || 'active',
    });
    setEditing(row.id);
  };

  const save = async () => {
    if (!form.key.trim() || !form.name.trim() || !form.subject.trim() || !form.bodyHtml.trim()) {
      return toast.error('Key, name, subject and HTML body are required');
    }
    if (busy || editing === null) return;
    setBusy(true);
    try {
      const payload = {
        name: form.name.trim(), subject: form.subject.trim(),
        bodyHtml: form.bodyHtml, bodyText: form.bodyText,
        description: form.description.trim() || undefined,
        variables: form.variables.split(',').map((v) => v.trim()).filter(Boolean),
        status: form.status,
      };
      if (editing === 'new') {
        await adminService.createEmailTemplate({ ...payload, key: form.key.trim() });
        toast.success('Email template created');
      } else {
        await adminService.updateEmailTemplate(editing, payload);
        toast.success('Email template updated');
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
      await adminService.deleteEmailTemplate(confirmId);
      toast.success('Email template deleted');
      setConfirmId(null);
      await load();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Delete failed'));
    } finally {
      setBusy(false);
    }
  };

  const columns: DataTableColumn<EmailTemplateRow>[] = [
    { key: 'key', label: 'Key', render: (r) => <code className="text-xs font-semibold text-[#2563EB]">{r.key}</code> },
    { key: 'name', label: 'Name', render: (r) => <span className="font-semibold text-slate-900">{r.name}</span> },
    { key: 'subject', label: 'Subject', render: (r) => <span className="text-slate-500">{r.subject}</span> },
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
        title="Email Templates"
        subtitle={`${rows.length} templates · stored in email_templates, audited on every change`}
        action={<Button size="sm" onClick={openAdd}><Plus className="w-4 h-4" /> New Template</Button>}
      />

      <div className="flex flex-wrap gap-2">
        <SearchInput value={search} onChange={setSearch} placeholder="Search key, name, subject…" />
        <div className="flex items-center gap-1.5">
          {['', 'active', 'inactive'].map((s) => (
            <button key={s || 'all'} type="button" onClick={() => setStatus(s)}
              className={status === s ? 'px-3 py-1 rounded-full border border-[#2563EB] bg-[#EFF6FF] text-[#2563EB] text-[#2563EB] text-xs font-medium' : 'px-3 py-1 rounded-full border border-[#E2E8F0] text-slate-500 hover:text-slate-900 text-xs font-medium'}>
              {s || 'All'}
            </button>
          ))}
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading && rows.length === 0 ? (
            <GlobalLoader variant="section" label="Loading email templates…" />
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
                empty={{ icon: Mail, title: 'No email templates yet', description: 'Create a template, or import the seeded OTP and password-reset templates.' }}
              />
            </>
          )}
        </CardContent>
      </Card>

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'New email template' : 'Edit email template'} size="lg"
        footer={<div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => setEditing(null)} disabled={busy}>Cancel</Button><Button size="sm" onClick={save} disabled={busy} isLoading={busy}>Save</Button></div>}>
        <div className="space-y-3">
          <Input label="Key (identifier)" required value={form.key} onChange={(e) => setForm({ ...form, key: e.target.value })} disabled={editing !== 'new'} />
          <Input label="Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Input label="Subject" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-900">HTML body</label>
            <textarea value={form.bodyHtml} onChange={(e) => setForm({ ...form, bodyHtml: e.target.value })} rows={5}
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20" />
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-900">Plain-text body</label>
            <textarea value={form.bodyText} onChange={(e) => setForm({ ...form, bodyText: e.target.value })} rows={3}
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20" />
          </div>
          <Input label="Variables (comma separated)" value={form.variables} onChange={(e) => setForm({ ...form, variables: e.target.value })} />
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

      <ConfirmDialog open={confirmId !== null} onClose={() => setConfirmId(null)} onConfirm={doDelete} title="Delete email template?" message="The template will be removed. Sends already recorded in the delivery log are unaffected." />
    </div>
  );
}

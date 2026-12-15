"use client";
import { useState, useEffect, useCallback, useMemo } from 'react';
import toast from 'react-hot-toast';
import { Ban, Plus, Pencil, Trash2, Calendar, Check } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { Modal, ConfirmDialog, SearchInput, Pagination } from '@/features/admin/AdminDashboard/components/crmShared';
import type { AdminPanelProps } from '@/features/admin/AdminDashboard/components/crmData';
import { GlobalLoader } from '@/components/shared/GlobalLoader';
import adminService from '@/services/admin.service';
import { apiErrorMessage } from '@/lib/http';

interface BannedUserRow {
  id: number;
  email: string;
  reason: string;
  adminNotes: string | null;
  bannedBy: number | null;
  bannedAt: string;
  unbannedAt: string | null;
  unbannedBy: number | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

const FORM_EMPTY = { email: '', reason: '', adminNotes: '' };

const PAGE_SIZE = 20;

export default function BannedUsersPanel(_props: AdminPanelProps) {
  const [rows, setRows] = useState<BannedUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<'active' | 'inactive' | 'all'>('active');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [editing, setEditing] = useState<number | 'new' | null>(null);
  const [form, setForm] = useState(FORM_EMPTY);
  const [confirmId, setConfirmId] = useState<{ id: number; action: 'unban' | 'delete' } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number | boolean> = { page, pageSize: PAGE_SIZE };
      if (search.trim()) params.search = search.trim();
      if (activeFilter !== 'all') params.active = activeFilter === 'active';

      const data = (await adminService.getBannedUsers(params)) as unknown as {
        data?: BannedUserRow[];
        pagination?: { total?: number; active?: number };
      };
      const rows = data?.data ?? [];
      setRows(rows);
      setTotal(data?.pagination?.total ?? rows.length);
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to load banned users'));
      setRows([]);
      toast.error('Failed to load banned users');
    } finally {
      setLoading(false);
    }
  }, [page, search, activeFilter]);

  useEffect(() => {
    const run = async () => { await load(); };
    void run();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => `${r.email} ${r.reason} ${r.adminNotes ?? ''}`.toLowerCase().includes(q));
  }, [rows, search]);

  const openAdd = () => { setForm(FORM_EMPTY); setEditing('new'); };
  const openEdit = (row: BannedUserRow) => {
    setForm({ email: row.email, reason: row.reason, adminNotes: row.adminNotes || '' });
    setEditing(row.id);
  };

  const save = async () => {
    if (!form.email.trim() || !form.reason.trim()) {
      return toast.error('Email and ban reason are required');
    }
    if (busy || editing === null) return;
    setBusy(true);
    try {
      const payload = {
        email: form.email.trim().toLowerCase(),
        reason: form.reason.trim(),
        adminNotes: form.adminNotes.trim() || undefined,
      };
      if (editing === 'new') {
        await adminService.createBan(payload);
        toast.success('Email banned');
      } else {
        await adminService.updateBan(editing, payload);
        toast.success('Ban updated');
      }
      setEditing(null);
      await load();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Save failed'));
    } finally {
      setBusy(false);
    }
  };

  const doUnban = async () => {
    if (busy || !confirmId) return;
    setBusy(true);
    try {
      await adminService.unbanUser(confirmId.id);
      toast.success('User unbanned');
      setConfirmId(null);
      await load();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Unban failed'));
    } finally {
      setBusy(false);
    }
  };

  const doDelete = async () => {
    if (busy || !confirmId) return;
    setBusy(true);
    try {
      await adminService.deleteBan(confirmId.id);
      toast.success('Ban record deleted');
      setConfirmId(null);
      await load();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Delete failed'));
    } finally {
      setBusy(false);
    }
  };

  const columns: DataTableColumn<BannedUserRow>[] = [
    { key: 'email', label: 'Email', render: (r) => <span className="font-medium text-slate-900">{r.email}</span> },
    { key: 'reason', label: 'Reason', render: (r) => <span className="text-slate-900">{r.reason}</span> },
    {
      key: 'isActive', label: 'Status',
      render: (r) => <Badge color={r.isActive ? 'red' : 'green'} dot size="sm">{r.isActive ? 'Active' : 'Inactive'}</Badge>,
    },
    {
      key: 'bannedAt', label: 'Banned',
      render: (r) => (
        <div className="flex items-center gap-1 text-xs text-slate-500">
          <Calendar className="w-3 h-3" />
          <span>{new Date(r.bannedAt).toLocaleDateString()} {new Date(r.bannedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
        </div>
      ),
    },
    {
      key: 'actions', label: 'Actions', align: 'right',
      render: (r) => (
        <div className="flex items-center justify-end gap-1">
          {r.isActive ? (
            <Button variant="ghost" size="sm" title="Unban" onClick={() => setConfirmId({ id: r.id, action: 'unban' })}>
              <Ban className="w-4 h-4 text-success" />
            </Button>
          ) : (
            <Button variant="ghost" size="sm" title="Re-activate ban" onClick={() => {
              setForm({ email: r.email, reason: r.reason, adminNotes: r.adminNotes || '' });
              setEditing(r.id);
            }}>
              <Check className="w-4 h-4 text-[#2563EB]" />
            </Button>
          )}
          <Button variant="ghost" size="sm" title="Edit" onClick={() => openEdit(r)}>
            <Pencil className="w-4 h-4 text-warning" />
          </Button>
          <Button variant="ghost" size="sm" title="Delete" onClick={() => setConfirmId({ id: r.id, action: 'delete' })}>
            <Trash2 className="w-4 h-4 text-error" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Banned Users"
        subtitle={`${total} ban records · ${rows.filter(r => r.isActive).length} active`}
        action={<Button size="sm" onClick={openAdd}><Plus className="w-4 h-4" /> Add Ban</Button>}
      />

      <div className="flex flex-wrap gap-2">
        <SearchInput value={search} onChange={setSearch} placeholder="Search by email or reason…" />
        <div className="flex items-center gap-1.5">
          {['active', 'inactive', 'all'].map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => { setActiveFilter(f as typeof activeFilter); setPage(1); }}
              className={`px-3 py-1 rounded-full border text-xs font-medium transition-colors ${
                activeFilter === f
                  ? 'border-[#2563EB] bg-[#EFF6FF] text-[#2563EB] text-[#2563EB]'
                  : 'border-[#E2E8F0] text-slate-500 hover:text-slate-900 hover:bg-slate-50/80'
              }`}
            >
              {f === 'active' ? 'Active Bans' : f === 'inactive' ? 'Unbanned' : 'All'}
            </button>
          ))}
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading && rows.length === 0 ? (
            <GlobalLoader variant="section" label="Loading banned users…" />
          ) : (
            <>
              {error && (
                <div className="flex items-center justify-between gap-3 border-b border-[#E2E8F0] px-5 py-3 sm:flex-row" role="alert">
                  <p className="text-xs text-slate-500">{error}</p>
                  <button onClick={() => void load()} className="text-xs font-semibold text-[#2563EB] hover:underline">Retry</button>
                </div>
              )}
              <DataTable
                columns={columns}
                rows={filtered}
                rowKey="id"
                minWidth="min-w-[780px]"
                loading={loading}
                empty={{ icon: Ban, title: 'No banned users', description: 'Ban an email address to prevent registration and access.' }}
              />
              <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPage={setPage} />
            </>
          )}
        </CardContent>
      </Card>

      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'Add Banned User' : 'Edit Ban'}
        size="md"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setEditing(null)} disabled={busy}>Cancel</Button>
            <Button size="sm" onClick={save} disabled={busy} isLoading={busy}>
              {editing === 'new' ? 'Ban Email' : 'Save Changes'}
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          <Input
            label="Email Address"
            placeholder="user@example.com"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            disabled={editing !== 'new'}
            required
          />
          <Input
            label="Ban Reason"
            placeholder="Why is this email banned?"
            value={form.reason}
            onChange={(e) => setForm({ ...form, reason: e.target.value })}
            required
          />
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-900">Administrative Notes (private)</label>
            <textarea
              value={form.adminNotes}
              onChange={(e) => setForm({ ...form, adminNotes: e.target.value })}
              rows={3}
              placeholder="Internal notes visible only to admins…"
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
            />
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmId !== null}
        onClose={() => setConfirmId(null)}
        onConfirm={confirmId && confirmId.action === "delete" ? doDelete : doUnban}
        title={confirmId && confirmId.action === "delete" ? "Delete ban record?" : "Unban user?"}
        message={
          confirmId && confirmId.action === "delete"
            ? "This permanently deletes the ban record. The email will be un-banned."
            : "This will allow the email to register and access the application again. Previous ban history is preserved."
        }
        confirmLabel={confirmId && confirmId.action === "delete" ? "Delete" : "Unban"}
      />
    </div>
  );
}

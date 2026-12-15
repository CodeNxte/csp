"use client";
import { useState, useEffect, useCallback, useMemo } from 'react';
import toast from 'react-hot-toast';
import { Eye, Ban, Trash2, Users } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge, type BadgeColor } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { ROLE_NAMES, type AdminPanelProps } from '@/features/admin/AdminDashboard/components/crmData';
import { Pagination, ConfirmDialog, FilterSelect, SearchInput } from '@/features/admin/AdminDashboard/components/crmShared';
import UserDetailPanel from '@/features/admin/AdminDashboard/components/UserDetailPanel';
import adminService from '@/services/admin.service';

const PAGE_SIZE = 10;
const statusColor: Record<string, BadgeColor> = { active: 'green', inactive: 'yellow', suspended: 'red' };

type AdminUser = {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  status: string;
  targetRole?: string;
  overallScore: number;
  lastActiveAt: string;
  dailyStreak?: number;
  xp?: number;
  profileCompletion?: number;
  skills?: Array<{ id: number; name: string; level?: string | null }>;
  [key: string]: unknown;
};

export default function UsersPanel({ selectedUserId, onSelectUser, onClearUser }: AdminPanelProps) {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [role, setRole] = useState('');
  const [perf, setPerf] = useState('');
  const [page, setPage] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);
  const [confirmId, setConfirmId] = useState<number | null>(null);

  // Loads the user list for the current filters. Extracted so the effect and the
  // Retry button share one implementation; every setState below runs inside an
  // async callback, never synchronously in the effect body
  // (react-hooks/set-state-in-effect).
  const loadUsers = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError(false);
      const res = await adminService.getUsers({
        page,
        pageSize: PAGE_SIZE,
        search: search.trim() || undefined,
        status: status || undefined,
      });
      const body = (res as { data?: unknown }).data as unknown;
      let rows: AdminUser[] = [];
      if (Array.isArray(body)) {
        rows = body;
      } else if (body && typeof body === 'object') {
        const wrapped = body as { users?: AdminUser[]; pagination?: { total?: number } };
        if (Array.isArray(wrapped.users)) rows = wrapped.users;
      }
      setUsers(rows);
      setTotalUsers(rows.length);
    } catch (err) {
      console.error('Failed to load users for CRM:', err);
      setLoadError(true);
      toast.error('Failed to load user accounts');
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  // Re-request when the filters change.
  useEffect(() => {
    (async () => loadUsers())();
  }, [loadUsers]);

  // Retry is a user action, so calling the loader from an event handler is fine.
  const retryFetch = useCallback(() => {
    void loadUsers();
  }, [loadUsers]);

  const filtered = useMemo(() => {
    let out = users.filter((u) =>
      [u.name, u.email, u.phone || ''].some((f) => f.toLowerCase().includes(search.toLowerCase()))
    );
    if (status) out = out.filter((u) => u.status === status);
    if (role) out = out.filter((u) => u.targetRole === role);
    if (perf === 'low') out = out.filter((u) => u.overallScore < 50);
    if (perf === 'mid') out = out.filter((u) => u.overallScore >= 50 && u.overallScore < 75);
    if (perf === 'high') out = out.filter((u) => u.overallScore >= 75);
    return out;
  }, [users, search, status, role, perf]);

  const paged = filtered;

  const setStatusOf = async (id: number | string, nextStatus: string) => {
    try {
      const isSuspended = nextStatus === 'suspended';
      await adminService.updateUser(id, { suspended: isSuspended });
      setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, status: nextStatus } : u)));
      toast.success(isSuspended ? 'User suspended' : 'User activated');
    } catch {
      toast.error('Failed to update user status');
    }
  };

  const removeUser = async (id: number | null) => {
    if (id === null) return;
    try {
      await adminService.deleteUser(id);
      setUsers((prev) => prev.filter((u) => u.id !== id));
      toast.success('User deleted');
    } catch {
      toast.error('Failed to delete user');
    } finally {
      setConfirmId(null);
    }
  };

  if (selectedUserId) {
    return <UserDetailPanel userId={selectedUserId} onBack={onClearUser} />;
  }

  const columns: DataTableColumn<AdminUser>[] = [
    {
      key: 'name',
      label: 'User',
      render: (u) => (
        <div className="flex items-center gap-3">
          <Avatar name={u.name} size="sm" />
          <div>
            <p className="text-sm text-slate-900 font-semibold">{u.name}</p>
            <p className="text-[11px] text-slate-500">{u.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (u) => <Badge color={statusColor[u.status]} dot>{u.status}</Badge>,
    },
    {
      key: 'dailyStreak',
      label: 'Daily Streak',
      render: (u) => <span className="text-sm text-slate-900">{u.dailyStreak || 0} days</span>,
    },
    {
      key: 'xp',
      label: 'XP Score',
      render: (u) => <span className="text-sm text-slate-900">{u.xp || 0}</span>,
    },
    {
      key: 'profileCompletion',
      label: 'Profile Completion',
      render: (u) => {
        const pct = u.profileCompletion || 0;
        const color = pct >= 100 ? 'green' : pct >= 60 ? 'accent' : 'yellow';
        return <Badge color={color} size="sm">{pct}%</Badge>;
      },
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (u) => (
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="sm" title="View profile" onClick={() => onSelectUser?.(u.id)}><Eye className="w-4 h-4 text-[#2563EB]" /></Button>
          <Button variant="ghost" size="sm" title={u.status === 'suspended' ? 'Activate' : 'Suspend'} onClick={() => setStatusOf(u.id, u.status === 'suspended' ? 'active' : 'suspended')}>
            <Ban className={`w-4 h-4 ${u.status === 'suspended' ? 'text-success' : 'text-warning'}`} />
          </Button>
          <Button variant="ghost" size="sm" title="Delete" onClick={() => setConfirmId(u.id)}><Trash2 className="w-4 h-4 text-error" /></Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <SectionHeader
        title="User CRM"
        subtitle={`${totalUsers} registered users · monitor, filter and manage every account`}
      />

      <div className="flex flex-wrap gap-2">
        <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search name, email, phone…" />
        <FilterSelect label="Status" value={status} onChange={(v) => { setStatus(v); setPage(1); }} options={['active', 'inactive', 'suspended']} />
        <FilterSelect label="Role" value={role} onChange={(v) => { setRole(v); setPage(1); }} options={ROLE_NAMES} />
        <FilterSelect label="Performance" value={perf} onChange={(v) => { setPerf(v); setPage(1); }} options={['low', 'mid', 'high']} />
      </div>

      <Card>
        <CardContent className="p-0">
          {loadError && users.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-4 py-12 text-center" role="alert">
              <p className="text-sm font-semibold text-slate-900">Could not load user accounts</p>
              <p className="text-xs text-slate-500">Check your connection and try again.</p>
              <button
                type="button"
                onClick={retryFetch}
                className="mt-1 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white transition hover:bg-accent/90"
              >
                Retry
              </button>
            </div>
          ) : (
          <DataTable
            columns={columns}
            rows={paged}
            loading={loading}
            minWidth="min-w-[520px]"
            empty={{
              icon: Users,
              title: 'No users match the current filters',
              description: 'Try adjusting the status, role, or performance filters, or clear the search.',
            }}
            footer={<Pagination page={page} pageSize={PAGE_SIZE} total={filtered.length} onPage={setPage} />}
          />
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={confirmId !== null}
        onClose={() => setConfirmId(null)}
        onConfirm={() => removeUser(confirmId)}
        title="Delete user?"
        message="This permanently removes the user and all associated data. This action cannot be undone."
      />
    </div>
  );
}

"use client";
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { Pagination, SearchInput } from '@/features/admin/AdminDashboard/components/crmShared';
import { GlobalLoader } from '@/components/shared/GlobalLoader';
import { Inbox } from 'lucide-react';
import adminService from '@/services/admin.service';
import { apiErrorMessage } from '@/lib/http';

interface DeliveryRow {
  id: number;
  userId: number | null;
  userName: string | null;
  toEmail: string;
  templateKey: string;
  subject: string;
  provider: string;
  status: string;
  error: string | null;
  attempts: number;
  sentAt: string | null;
  createdAt: string;
}

const PAGE_SIZE = 15;
const STATUSES = ['', 'attempted', 'sent', 'failed'];

/**
 * Email delivery log (admin/super_admin, read-only).
 *
 * Every outbound email attempt lands in `email_deliveries`; this panel is the
 * search/filter surface over it. There are no write operations here - delivery
 * records are produced by the mailer, not edited by hand.
 */
export default function EmailDeliveriesPanel() {
  const [rows, setRows] = useState<DeliveryRow[]>([]);
  const [summary, setSummary] = useState<Record<string, number>>({});
  const [pagination, setPagination] = useState({ page: 1, pageSize: PAGE_SIZE, total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const [template, setTemplate] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number | boolean> = { page, pageSize: PAGE_SIZE };
      if (status) params.status = status;
      if (template.trim()) params.template = template.trim();
      if (q.trim()) params.q = q.trim();
      const data = (await adminService.getEmailDeliveries(params)) as {
        rows?: DeliveryRow[]; pagination?: { page: number; pageSize: number; total: number; pages: number };
        summary?: Record<string, number>;
      };
      setRows(data?.rows ?? []);
      if (data?.pagination) setPagination(data.pagination);
      if (data?.summary) setSummary(data.summary);
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to load delivery log'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [page, status, template, q]);

  useEffect(() => {
    const run = async () => { await load(); };
    void run();
  }, [load]);

  const statusBadge = useCallback((s: string) => {
    const color = s === 'sent' ? 'green' : s === 'failed' ? 'red' : 'yellow';
    return <Badge color={color} dot size="sm">{s}</Badge>;
  }, []);

  const columns: DataTableColumn<DeliveryRow>[] = useMemo(() => [
    { key: 'to', label: 'Recipient', render: (r) => (
      <div className="min-w-0">
        <p className="text-sm text-slate-900 truncate">{r.toEmail}</p>
        {r.userName && <p className="text-xs text-slate-500 truncate">{r.userName}</p>}
      </div>
    ) },
    { key: 'template', label: 'Template', render: (r) => <code className="text-xs text-[#2563EB]">{r.templateKey}</code> },
    { key: 'subject', label: 'Subject', render: (r) => <span className="text-slate-500">{r.subject}</span> },
    { key: 'status', label: 'Status', render: (r) => statusBadge(r.status) },
    { key: 'attempts', label: 'Attempts', render: (r) => <span className="text-slate-500">{r.attempts}</span> },
    {
      key: 'when', label: 'When',
      render: (r) => <span className="text-slate-500 text-xs">{r.sentAt ? new Date(r.sentAt).toLocaleString() : new Date(r.createdAt).toLocaleString()}</span>,
    },
    {
      key: 'error', label: 'Error',
      render: (r) => (r.error ? <span className="text-xs text-error line-clamp-2">{r.error}</span> : <span className="text-slate-500">-</span>),
    },
  ], [statusBadge]);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Email Delivery Log"
        subtitle="Every outbound email attempt, recorded by the mailer. Read-only - records are produced by delivery, not edited by hand."
      />

      <div className="flex flex-wrap gap-2">
        <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search recipient…" />
        <div className="flex items-center gap-1.5">
          {STATUSES.map((s) => (
            <button key={s || 'all'} type="button" onClick={() => { setStatus(s); setPage(1); }}
              className={status === s ? 'px-3 py-1 rounded-full border border-[#2563EB] bg-[#EFF6FF] text-[#2563EB] text-[#2563EB] text-xs font-medium' : 'px-3 py-1 rounded-full border border-[#E2E8F0] text-slate-500 hover:text-slate-900 text-xs font-medium'}>
              {s || 'All'}
            </button>
          ))}
        </div>
        <input value={template} onChange={(e) => { setTemplate(e.target.value); setPage(1); }}
          placeholder="Filter by template key…" aria-label="Filter by template key"
          className="px-3 py-1.5 rounded-full border border-[#E2E8F0] bg-[#FFFFFF] text-xs text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 w-48" />
      </div>

      <div className="flex flex-wrap gap-3 text-xs text-slate-500">
        <span>Total shown: {pagination.total}</span>
        {Object.entries(summary).map(([k, v]) => <Badge key={k} color="gray" size="sm">{k}: {v}</Badge>)}
      </div>

      <Card>
        <CardContent className="p-0">
          {loading && rows.length === 0 ? (
            <GlobalLoader variant="section" label="Loading delivery log…" />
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
                rows={rows}
                minWidth="min-w-[900px]"
                empty={{ icon: Inbox, title: 'No deliveries match the filters', description: 'Delivery records appear here as transactional and automated emails are sent.' }}
                footer={<Pagination page={page} pageSize={PAGE_SIZE} total={pagination.total} onPage={setPage} />}
              />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

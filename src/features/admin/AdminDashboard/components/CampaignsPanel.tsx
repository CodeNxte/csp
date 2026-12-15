"use client";
import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Send, Plus, Pencil, Trash2, Eye, XCircle, FlaskConical, Users } from 'lucide-react';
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

type RecipientType = 'all' | 'role' | 'status' | 'plan' | 'individual';
type ScheduleType = 'once' | 'daily' | 'weekly';
type CampaignStatus = 'draft' | 'scheduled' | 'running' | 'completed' | 'cancelled' | 'failed';

interface CampaignRow {
  id: string;
  name: string;
  description: string;
  templateKey: string;
  variables: Record<string, string>;
  recipientType: RecipientType;
  recipientFilters: {
    roles?: string[];
    statuses?: string[];
    planIds?: string[];
    targetRoles?: string[];
    userIds?: number[];
  };
  scheduleType: ScheduleType;
  scheduleConfig: { runAt?: string; timeOfDay?: string; daysOfWeek?: number[] };
  status: CampaignStatus;
  maxRetries: number;
  batchSize: number;
  nextRunAt: string | null;
  lastRunAt: string | null;
  runCount: number;
  totalSent: number;
  totalFailed: number;
  createdAt: string;
}

interface TemplateRow {
  id: number;
  key: string;
  name: string;
  subject: string;
  variables: string[];
  status: string;
}

interface FormState {
  name: string;
  description: string;
  templateKey: string;
  variablesText: string;
  recipientType: RecipientType;
  roles: string;
  statuses: string[];
  planIds: string;
  userIds: string;
  scheduleType: ScheduleType;
  runAt: string;
  timeOfDay: string;
  daysOfWeek: number[];
  batchSize: string;
  maxRetries: string;
}

const RECIPIENT_TYPES: { value: RecipientType; label: string }[] = [
  { value: 'all', label: 'All eligible users (verified, not suspended)' },
  { value: 'role', label: 'Filter by role' },
  { value: 'status', label: 'Filter by account status' },
  { value: 'plan', label: 'Filter by plan' },
  { value: 'individual', label: 'Hand-picked users' },
];

const SCHEDULE_TYPES: { value: ScheduleType; label: string }[] = [
  { value: 'once', label: 'Send once at a set time' },
  { value: 'daily', label: 'Every day at a set time' },
  { value: 'weekly', label: 'Every week on chosen days' },
];

const WEEKDAYS: { value: number; label: string }[] = [
  { value: 0, label: 'Sun' },
  { value: 1, label: 'Mon' },
  { value: 2, label: 'Tue' },
  { value: 3, label: 'Wed' },
  { value: 4, label: 'Thu' },
  { value: 5, label: 'Fri' },
  { value: 6, label: 'Sat' },
];

const ACCOUNT_STATUSES: { value: string; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'verified', label: 'Verified' },
  { value: 'unverified', label: 'Unverified' },
  { value: 'suspended', label: 'Suspended' },
];

const STATUS_COLOR: Record<CampaignStatus, 'gray' | 'blue' | 'yellow' | 'green' | 'red'> = {
  draft: 'gray',
  scheduled: 'blue',
  running: 'yellow',
  completed: 'green',
  cancelled: 'gray',
  failed: 'red',
};

const EMPTY_FORM: FormState = {
  name: '',
  description: '',
  templateKey: '',
  variablesText: '',
  recipientType: 'all',
  roles: '',
  statuses: [],
  planIds: '',
  userIds: '',
  scheduleType: 'once',
  runAt: '',
  timeOfDay: '09:00',
  daysOfWeek: [1],
  batchSize: '50',
  maxRetries: '3',
};

/** Parse `key=value` lines, mirroring the server-side variable-name rule. */
function parseVariables(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of text.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    if (/^[A-Za-z][A-Za-z0-9_]*$/.test(key)) out[key] = value;
  }
  return out;
}

function variablesToText(variables: Record<string, string>): string {
  return Object.entries(variables)
    .map(([key, value]) => `${key}=${value}`)
    .join('\n');
}

function splitList(text: string): string[] {
  return text.split(',').map((part) => part.trim()).filter(Boolean);
}

function splitIds(text: string): number[] {
  return splitList(text).map(Number).filter((n) => Number.isInteger(n) && n > 0);
}

function formatWhen(value: string | null): string {
  if (!value) return '-';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '-';
  return parsed.toLocaleString();
}

function formFromCampaign(row: CampaignRow): FormState {
  return {
    name: row.name,
    description: row.description || '',
    templateKey: row.templateKey,
    variablesText: variablesToText(row.variables || {}),
    recipientType: row.recipientType,
    roles: (row.recipientFilters?.roles ?? []).join(', '),
    statuses: [...(row.recipientFilters?.statuses ?? [])],
    planIds: (row.recipientFilters?.planIds ?? []).join(', '),
    userIds: (row.recipientFilters?.userIds ?? []).join(', '),
    scheduleType: row.scheduleType,
    runAt: row.scheduleConfig?.runAt ? row.scheduleConfig.runAt.slice(0, 16) : '',
    timeOfDay: row.scheduleConfig?.timeOfDay || '09:00',
    daysOfWeek: [...(row.scheduleConfig?.daysOfWeek ?? [1])],
    batchSize: String(row.batchSize || 50),
    maxRetries: String(row.maxRetries ?? 3),
  };
}

/**
 * Email campaign management (admin/super_admin).
 *
 * Campaigns reuse the existing `email_templates` rows and the existing mailer,
 * so a campaign is a definition in `app_configs` plus real rows in the delivery
 * log. Because the project has no scheduler, a campaign is sent from here
 * (immediately, dry-run, or as a single proof copy) and the stored schedule is
 * the contract an external cron is expected to drain.
 */
export default function CampaignsPanel() {
  const [rows, setRows] = useState<CampaignRow[]>([]);
  const [templates, setTemplates] = useState<TemplateRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [editing, setEditing] = useState<number | 'new' | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [busy, setBusy] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ subject: string; html: string; text: string; recipientCount: number } | null>(null);
  const [previewBusy, setPreviewBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [campaigns, tpls] = await Promise.all([
        adminService.getCampaigns(),
        adminService.getEmailTemplates({}),
      ]);
      setRows(Array.isArray(campaigns) ? (campaigns as unknown as CampaignRow[]) : []);
      setTemplates(Array.isArray(tpls) ? (tpls as unknown as TemplateRow[]) : []);
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to load campaigns'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const run = async () => { await load(); };
    void run();
  }, [load]);

  const activeTemplates = useMemo(
    () => templates.filter((t) => t.status === 'active'),
    [templates],
  );

  const subjectFor = useCallback(
    (templateKey: string) => templates.find((t) => t.key === templateKey)?.subject ?? templateKey,
    [templates],
  );

  const variablesFor = useCallback(
    (templateKey: string) => templates.find((t) => t.key === templateKey)?.variables ?? [],
    [templates],
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (statusFilter && row.status !== statusFilter) return false;
      if (!query) return true;
      return `${row.name} ${row.templateKey}`.toLowerCase().includes(query);
    });
  }, [rows, search, statusFilter]);

  const openAdd = () => {
    setForm({
      ...EMPTY_FORM,
      templateKey: activeTemplates[0]?.key ?? '',
    });
    setEditing('new');
  };

  const openEdit = (row: CampaignRow) => {
    setForm(formFromCampaign(row));
    setEditing(row as unknown as number);
  };

  const save = async () => {
    if (busy || editing === null) return;
    if (!form.name.trim()) return toast.error('Campaign name is required');
    if (!form.templateKey) return toast.error('Select an email template');
    if (form.scheduleType === 'once' && !form.runAt) return toast.error('Pick a run time for a one-time campaign');
    if (form.scheduleType === 'weekly' && form.daysOfWeek.length === 0) return toast.error('Select at least one weekday');
    if (form.recipientType === 'individual' && splitIds(form.userIds).length === 0) {
      return toast.error('Enter at least one user id');
    }
    if (!/^\d{1,2}:\d{2}$/.test(form.timeOfDay)) return toast.error('Time of day must use HH:MM');

    const scheduleConfig: Record<string, unknown> = {};
    if (form.scheduleType === 'once') {
      scheduleConfig.runAt = new Date(form.runAt).toISOString();
    } else {
      scheduleConfig.timeOfDay = form.timeOfDay;
      if (form.scheduleType === 'weekly') scheduleConfig.daysOfWeek = form.daysOfWeek;
    }

    const recipientFilters: Record<string, unknown> = {};
    if (form.roles.trim()) recipientFilters.roles = splitList(form.roles);
    if (form.statuses.length) recipientFilters.statuses = form.statuses;
    if (form.planIds.trim()) recipientFilters.planIds = splitList(form.planIds);
    if (form.recipientType === 'individual') recipientFilters.userIds = splitIds(form.userIds);

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      templateKey: form.templateKey,
      variables: parseVariables(form.variablesText),
      recipientType: form.recipientType,
      recipientFilters,
      scheduleType: form.scheduleType,
      scheduleConfig,
      batchSize: Number(form.batchSize) || 50,
      maxRetries: Number(form.maxRetries) || 0,
    };

    setBusy(true);
    try {
      if (editing === 'new') {
        await adminService.createCampaign(payload);
        toast.success('Campaign created');
      } else {
        const id = (editing as unknown as { id: string }).id;
        await adminService.updateCampaign(id, payload);
        toast.success('Campaign updated');
      }
      setEditing(null);
      await load();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not save campaign'));
    } finally {
      setBusy(false);
    }
  };

  const runExecution = async (
    id: string,
    label: string,
    options: { dryRun?: boolean; testEmail?: string },
  ) => {
    if (busy) return;
    setBusy(true);
    try {
      const result = (await adminService.executeCampaign(id, options)) as {
        sent?: number;
        failed?: number;
        total?: number;
        errors?: string[];
      };
      const errors = result.errors ?? [];
      if (errors.length && !result.sent) {
        toast.error(errors[0] || `${label} failed`);
      } else if (options.dryRun) {
        toast.success(`Dry run: ${result.total ?? 0} recipients would receive this campaign`);
      } else {
        const parts = [`${label}: ${result.sent ?? 0} sent`];
        if (result.failed) parts.push(`${result.failed} failed`);
        toast.success(parts.join(', '));
      }
      await load();
    } catch (err) {
      toast.error(apiErrorMessage(err, `${label} failed`));
    } finally {
      setBusy(false);
    }
  };

  const confirmSend = (row: CampaignRow) => {
    const target = row.recipientType === 'individual' ? 'the selected users' : 'every matching user';
    if (typeof window !== 'undefined' && !window.confirm(`Send "${row.name}" now to ${target}? This cannot be undone.`)) return;
    void runExecution(row.id, 'Campaign sent', {});
  };

  const sendProof = (row: CampaignRow) => {
    const email = typeof window === 'undefined' ? '' : window.prompt('Send a single proof copy to this address:');
    if (!email) return;
    void runExecution(row.id, 'Proof copy sent', { testEmail: email.trim() });
  };

  const openPreview = async (id: string) => {
    setPreviewId(id);
    setPreview(null);
    setPreviewBusy(true);
    try {
      const result = (await adminService.previewCampaign(id)) as {
        subject: string;
        html: string;
        text: string;
        recipientCount: number;
      };
      setPreview(result);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Preview failed'));
      setPreviewId(null);
    } finally {
      setPreviewBusy(false);
    }
  };

  const cancel = async (row: CampaignRow) => {
    if (busy) return;
    setBusy(true);
    try {
      await adminService.cancelCampaign(row.id);
      toast.success('Campaign cancelled');
      await load();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not cancel campaign'));
    } finally {
      setBusy(false);
    }
  };

  const doDelete = async () => {
    if (busy || confirmId === null) return;
    setBusy(true);
    try {
      await adminService.deleteCampaign(confirmId);
      toast.success('Campaign deleted');
      setConfirmId(null);
      await load();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Delete failed'));
    } finally {
      setBusy(false);
    }
  };

  const columns: DataTableColumn<CampaignRow>[] = [
    {
      key: 'name',
      label: 'Campaign',
      render: (row) => (
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900 truncate">{row.name}</p>
          <p className="text-xs text-slate-500 truncate">{row.description || 'No description'}</p>
        </div>
      ),
    },
    {
      key: 'subject',
      label: 'Subject',
      render: (row) => <span className="text-slate-500 text-sm">{subjectFor(row.templateKey)}</span>,
    },
    {
      key: 'template',
      label: 'Template',
      render: (row) => <code className="text-xs text-[#2563EB]">{row.templateKey}</code>,
    },
    {
      key: 'recipients',
      label: 'Recipients',
      render: (row) => (
        <span className="text-sm text-slate-500">
          {RECIPIENT_TYPES.find((t) => t.value === row.recipientType)?.label ?? row.recipientType}
        </span>
      ),
    },
    {
      key: 'schedule',
      label: 'Scheduled',
      render: (row) => (
        <div className="min-w-0">
          <p className="text-xs text-slate-900">
            {SCHEDULE_TYPES.find((t) => t.value === row.scheduleType)?.label ?? row.scheduleType}
          </p>
          <p className="text-xs text-slate-500">{formatWhen(row.nextRunAt)}</p>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => (
        <Badge color={STATUS_COLOR[row.status]} dot size="sm">{row.status}</Badge>
      ),
    },
    {
      key: 'results',
      label: 'Delivered',
      render: (row) => (
        <div className="text-xs text-slate-500">
          <span className="text-success">{row.totalSent} sent</span>
          {row.totalFailed > 0 && <span className="text-error"> · {row.totalFailed} failed</span>}
          <span className="block">{row.runCount} run{row.runCount === 1 ? '' : 's'}</span>
        </div>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="sm" title="Preview rendered email" onClick={() => void openPreview(row.id)}>
            <Eye className="w-4 h-4 text-[#2563EB]" />
          </Button>
          <Button variant="ghost" size="sm" title="Dry run (counts recipients only)" onClick={() => void runExecution(row.id, 'Dry run', { dryRun: true })}>
            <FlaskConical className="w-4 h-4 text-info" />
          </Button>
          <Button variant="ghost" size="sm" title="Send one proof copy" onClick={() => sendProof(row)}>
            <Users className="w-4 h-4 text-warning" />
          </Button>
          <Button variant="ghost" size="sm" title="Send now" onClick={() => confirmSend(row)} disabled={row.status === 'running'}>
            <Send className="w-4 h-4 text-success" />
          </Button>
          {(row.status === 'scheduled' || row.status === 'draft') && (
            <Button variant="ghost" size="sm" title="Cancel campaign" onClick={() => void cancel(row)}>
              <XCircle className="w-4 h-4 text-error" />
            </Button>
          )}
          <Button variant="ghost" size="sm" title="Edit" onClick={() => openEdit(row)}>
            <Pencil className="w-4 h-4 text-warning" />
          </Button>
          <Button variant="ghost" size="sm" title="Delete" onClick={() => setConfirmId(row.id)}>
            <Trash2 className="w-4 h-4 text-error" />
          </Button>
        </div>
      ),
    },
  ];

  const toggleDay = (day: number) => {
    setForm((prev) => ({
      ...prev,
      daysOfWeek: prev.daysOfWeek.includes(day)
        ? prev.daysOfWeek.filter((d) => d !== day)
        : [...prev.daysOfWeek, day].sort((a, b) => a - b),
    }));
  };

  const toggleStatus = (value: string) => {
    setForm((prev) => ({
      ...prev,
      statuses: prev.statuses.includes(value)
        ? prev.statuses.filter((s) => s !== value)
        : [...prev.statuses, value],
    }));
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Email Campaigns"
        subtitle="Announcement emails built from the existing email templates. Every send is recorded in the delivery log."
        action={<Button size="sm" onClick={openAdd}><Plus className="w-4 h-4" /> New Campaign</Button>}
      />

      <div className="flex flex-wrap gap-2">
        <SearchInput value={search} onChange={setSearch} placeholder="Search campaign, template…" />
        <div className="flex items-center gap-1.5">
          {['', 'draft', 'scheduled', 'completed', 'failed', 'cancelled'].map((s) => (
            <button key={s || 'all'} type="button" onClick={() => setStatusFilter(s)}
              className={statusFilter === s ? 'px-3 py-1 rounded-full border border-[#2563EB] bg-[#EFF6FF] text-[#2563EB] text-[#2563EB] text-xs font-medium' : 'px-3 py-1 rounded-full border border-[#E2E8F0] text-slate-500 hover:text-slate-900 text-xs font-medium'}>
              {s || 'All'}
            </button>
          ))}
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading && rows.length === 0 ? (
            <GlobalLoader variant="section" label="Loading campaigns…" />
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
                minWidth="min-w-[1100px]"
                empty={{ icon: Send, title: 'No campaigns yet', description: 'Create a campaign to send an announcement email from an existing template.' }}
              />
            </>
          )}
        </CardContent>
      </Card>

      {/* Create / edit */}
      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'New email campaign' : 'Edit email campaign'}
        size="lg"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setEditing(null)} disabled={busy}>Cancel</Button>
            <Button size="sm" onClick={save} disabled={busy} isLoading={busy}>Save</Button>
          </div>
        }
      >
        <div className="space-y-4">
          <Input label="Campaign name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Diwali re-engagement" />
          <Input label="Description (optional)" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-900">Email template</label>
            <select value={form.templateKey} onChange={(e) => setForm({ ...form, templateKey: e.target.value })}
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20">
              <option value="">Select a template…</option>
              {activeTemplates.map((t) => <option key={t.key} value={t.key}>{t.name} ({t.key})</option>)}
            </select>
            {form.templateKey && (
              <div className="flex flex-wrap gap-1 pt-1">
                <span className="text-xs text-slate-500">Variables:</span>
                {variablesFor(form.templateKey).length === 0 ? (
                  <span className="text-xs text-slate-500">none</span>
                ) : (
                  variablesFor(form.templateKey).map((v) => <code key={v} className="text-xs text-[#2563EB]">{`{{${v}}}`}</code>)
                )}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-900">Variable values</label>
            <textarea value={form.variablesText} onChange={(e) => setForm({ ...form, variablesText: e.target.value })} rows={3}
              placeholder={'name=Hello\ncompany=CareerSphereAI'}
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20" />
            <p className="text-xs text-slate-500">One per line as name=value. Only variables the template declares are accepted.</p>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-900">Recipients</label>
              <select value={form.recipientType} onChange={(e) => setForm({ ...form, recipientType: e.target.value as RecipientType })}
                className="w-full rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20">
                {RECIPIENT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-900">Schedule</label>
              <select value={form.scheduleType} onChange={(e) => setForm({ ...form, scheduleType: e.target.value as ScheduleType })}
                className="w-full rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20">
                {SCHEDULE_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
          </div>

          {form.recipientType === 'role' && (
            <Input label="Roles (comma separated)" value={form.roles} onChange={(e) => setForm({ ...form, roles: e.target.value })} placeholder="user, content_admin" />
          )}
          {form.recipientType === 'status' && (
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-900">Account status</label>
              <div className="flex flex-wrap gap-2">
                {ACCOUNT_STATUSES.map((s) => (
                  <button key={s.value} type="button" onClick={() => toggleStatus(s.value)}
                    className={form.statuses.includes(s.value) ? 'px-3 py-1 rounded-full border border-[#2563EB] bg-[#EFF6FF] text-[#2563EB] text-[#2563EB] text-xs font-medium' : 'px-3 py-1 rounded-full border border-[#E2E8F0] text-slate-500 hover:text-slate-900 text-xs font-medium'}>
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          )}
          {form.recipientType === 'plan' && (
            <Input label="Plan ids (comma separated)" value={form.planIds} onChange={(e) => setForm({ ...form, planIds: e.target.value })} placeholder="free, pro" />
          )}
          {form.recipientType === 'individual' && (
            <Input label="User ids (comma separated)" value={form.userIds} onChange={(e) => setForm({ ...form, userIds: e.target.value })} placeholder="2, 19, 84" />
          )}

          {form.scheduleType === 'once' && (
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-900">Run at</label>
              <input type="datetime-local" value={form.runAt} onChange={(e) => setForm({ ...form, runAt: e.target.value })}
                className="w-full rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20" />
              <p className="text-xs text-slate-500">Times are interpreted in UTC. An external scheduler must trigger the send.</p>
            </div>
          )}

          {form.scheduleType !== 'once' && (
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-900">Time of day (UTC)</label>
              <input type="time" value={form.timeOfDay} onChange={(e) => setForm({ ...form, timeOfDay: e.target.value })}
                className="w-full rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20" />
            </div>
          )}

          {form.scheduleType === 'weekly' && (
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-900">Days of the week</label>
              <div className="flex flex-wrap gap-2">
                {WEEKDAYS.map((d) => (
                  <button key={d.value} type="button" onClick={() => toggleDay(d.value)}
                    className={form.daysOfWeek.includes(d.value) ? 'px-3 py-1 rounded-full border border-[#2563EB] bg-[#EFF6FF] text-[#2563EB] text-[#2563EB] text-xs font-medium' : 'px-3 py-1 rounded-full border border-[#E2E8F0] text-slate-500 hover:text-slate-900 text-xs font-medium'}>
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-3">
            <Input label="Batch size (1-200)" value={form.batchSize} onChange={(e) => setForm({ ...form, batchSize: e.target.value })} />
            <Input label="Retries per recipient (0-5)" value={form.maxRetries} onChange={(e) => setForm({ ...form, maxRetries: e.target.value })} />
          </div>

          <div className="flex items-start gap-2 rounded-lg border border-[#E2E8F0] bg-slate-50/70 px-3 py-2 text-xs text-slate-500">
            <Send className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            The subject and body always come from the selected template, so admin text cannot become an email header.
          </div>
        </div>
      </Modal>

      {/* Preview */}
      <Modal
        open={previewId !== null}
        onClose={() => { setPreviewId(null); setPreview(null); }}
        title="Campaign preview"
        size="lg"
      >
        {previewBusy || !preview ? (
          <GlobalLoader variant="section" label="Rendering preview…" />
        ) : (
          <div className="space-y-3">
            <div>
              <p className="text-xs text-slate-500">Subject</p>
              <p className="text-sm font-semibold text-slate-900">{preview.subject || '(template subject)'}</p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs text-slate-500">
              <Badge color="gray" size="sm">{preview.recipientCount} recipients</Badge>
              {preview.text ? <Badge color="gray" size="sm">plain text included</Badge> : <Badge color="gray" size="sm">html only</Badge>}
            </div>
            <div className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] p-3">
              <iframe
                title="Email preview"
                sandbox=""
                srcDoc={preview.html}
                className="w-full h-64 bg-white rounded border-0"
              />
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={confirmId !== null}
        onClose={() => setConfirmId(null)}
        onConfirm={doDelete}
        title="Delete campaign?"
        message="The campaign definition is removed. Sends already recorded in the delivery log are unaffected."
      />
    </div>
  );
}
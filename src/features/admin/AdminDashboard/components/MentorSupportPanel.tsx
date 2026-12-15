"use client";
import { useCallback, useEffect, useMemo, useState } from 'react';import { ArrowLeft, MessageSquare, User, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/cn';

const STATUS_COLORS: Record<string, string> = {
  open: 'bg-blue/10 text-blue border-blue/20',
  needs_review: 'bg-yellow/10 text-yellow border-yellow/20',
  assigned: 'bg-purple/10 text-purple border-purple/20',
  in_progress: 'bg-indigo/10 text-indigo border-indigo/20',
  waiting_for_user: 'bg-orange/10 text-orange border-orange/20',
  resolved: 'bg-success/10 text-success border-success/20',
  closed: 'bg-muted/50 text-slate-500 border-muted/20',
};

const CATEGORY_LABELS: Record<string, string> = {
  technical: 'Technical Issue',
  career_guidance: 'Career Guidance',
  application_issue: 'Application Issue',
  unresolved_ai: 'Unresolved AI Question',
  human_assistance: 'Human Assistance',
  other: 'Other',
};

const PRIORITY_LABELS: Record<string, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  critical: 'Critical',
};

interface EscalationRow {
  id: number;
  userId: number;
  userName: string;
  userEmail: string;
  userUsername: string;
  conversationId: string | null;
  status: string;
  category: string;
  priority: string;
  assignedTo: number | null;
  assignedAdminName: string | null;
  assignedAdminEmail: string | null;
  reason: string;
  summary: string | null;
  internalNotes: string | null;
  resolution: string | null;
  resolvedAt: string | null;
  read: boolean;
  emailSent: boolean;
  createdAt: string;
  updatedAt: string;
}

interface TranscriptMessage {
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

const STATUS_OPTIONS = [
  { value: 'open', label: 'Open' },
  { value: 'needs_review', label: 'Needs Review' },
  { value: 'assigned', label: 'Assigned' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'waiting_for_user', label: 'Waiting for User' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
];

const CATEGORY_OPTIONS = [
  { value: 'technical', label: 'Technical Issue' },
  { value: 'career_guidance', label: 'Career Guidance' },
  { value: 'application_issue', label: 'Application Issue' },
  { value: 'unresolved_ai', label: 'Unresolved AI Question' },
  { value: 'human_assistance', label: 'Human Assistance' },
  { value: 'other', label: 'Other' },
];

const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
];

export default function MentorSupportPanel() {
  const [escalations, setEscalations] = useState<EscalationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [selected, setSelected] = useState<EscalationRow | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [transcript, setTranscript] = useState<TranscriptMessage[]>([]);
  const [saving, setSaving] = useState(false);

  const loadEscalations = useCallback(async (): Promise<EscalationRow[]> => {
    const url = new URL('/api/admin/mentor/escalations', window.location.origin);
    url.searchParams.set('search', search);
    url.searchParams.set('page', '1');
    url.searchParams.set('pageSize', '100');
    if (statusFilter !== 'all') url.searchParams.set('status', statusFilter);
    if (categoryFilter !== 'all') url.searchParams.set('category', categoryFilter);
    if (priorityFilter !== 'all') url.searchParams.set('priority', priorityFilter);

    const res = await fetch(url.toString(), {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) throw new Error('Failed to load escalations');
    const data = await res.json();
    const rows = (data as { data: Record<string, unknown>[] }).data.map((r) => ({
      id: r.id,
      userId: r.userId,
      userName: r.userName,
      userEmail: r.userEmail,
      userUsername: r.userUsername,
      conversationId: r.conversationId,
      status: r.status,
      category: r.category,
      priority: r.priority,
      assignedTo: r.assignedTo,
      assignedAdminName: r.assignedAdminName,
      assignedAdminEmail: r.assignedAdminEmail,
      reason: r.reason,
      summary: r.summary,
      internalNotes: r.internalNotes,
      resolution: r.resolution,
      resolvedAt: r.resolvedAt,
      read: r.read,
      emailSent: r.emailSent,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    }));
    return rows as EscalationRow[];
  }, [search, statusFilter, categoryFilter, priorityFilter]);

  const fetchEscalations = useCallback(async () => {
    try {
      setEscalations(await loadEscalations());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load escalations');
    }
  }, [loadEscalations]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const rows = await loadEscalations();
        if (!cancelled) setEscalations(rows);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Failed to load escalations');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [loadEscalations]);

  const filtered = useMemo(() => {
    return escalations.filter((e) => {
      const matchesSearch = search === '' ||
        e.userName.toLowerCase().includes(search.toLowerCase()) ||
        e.userEmail.toLowerCase().includes(search.toLowerCase()) ||
        e.reason.toLowerCase().includes(search.toLowerCase()) ||
        (e.summary || '').toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === 'all' || e.status === statusFilter;
      const matchesCategory = categoryFilter === 'all' || e.category === categoryFilter;
      const matchesPriority = priorityFilter === 'all' || e.priority === priorityFilter;
      return matchesSearch && matchesStatus && matchesCategory && matchesPriority;
    });
  }, [escalations, search, statusFilter, categoryFilter, priorityFilter]);

  const unreadCount = escalations.filter((e) => !e.read).length;

  const openDetail = (row: EscalationRow) => {
    setSelected(row);
    setTranscript([]);
    setDetailLoading(true);
    fetch(`/api/admin/mentor/escalations/${row.id}`)
      .then((res) => res.json())
      .then((data: Record<string, unknown>) => {
        setTranscript(((data as { data: { transcript: Record<string, unknown>[] } }).data?.transcript || []).map((m: Record<string, unknown>) => ({
          role: m.role === 'assistant' ? 'assistant' : 'user',
          content: String(m.content ?? ''),
          createdAt: String(m.createdAt ?? ''),
        })));
        setDetailLoading(false);
      })
      .catch(() => setDetailLoading(false));
  };

  const closeDetail = () => {
    setSelected(null);
    setTranscript([]);
  };

  const updateEscalation = async (updates: Partial<EscalationRow>) => {
    if (!selected) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/mentor/escalations/${selected.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      if (!res.ok) throw new Error('Update failed');
      const data = await res.json();
      fetchEscalations();
      if (data.data?.escalation) {
        setSelected((prev) => prev ? { ...prev, ...data.data.escalation } : prev);
      }
    } catch {
      // Silent failure
    } finally {
      setSaving(false);
    }
  };

  const markRead = async () => {
    if (!selected) return;
    try {
      await fetch(`/api/admin/mentor/escalations/${selected.id}/read`, { method: 'POST' });
      setSelected((prev) => prev ? { ...prev, read: true } : prev);
      fetchEscalations();
    } catch {
      // ignore
    }
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Sphere Mentor Support</h2>
          <p className="text-xs text-slate-500">Manage unresolved user requests and AI escalations.</p>
        </div>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <Badge color="danger" className="px-2 py-1 text-[10px]">
              {unreadCount} unread
            </Badge>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 mb-3 border-b border-[#E2E8F0] pb-3">
        <Input
          placeholder="Search user, email, reason…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-64 text-xs"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-48 text-xs bg-bgSurface border border-[#E2E8F0] rounded-lg px-2.5 py-1.5 text-slate-900 focus:outline-none focus:border-[#2563EB]"
        >
          <option value="all">All Status</option>
          {STATUS_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="w-48 text-xs bg-bgSurface border border-[#E2E8F0] rounded-lg px-2.5 py-1.5 text-slate-900 focus:outline-none focus:border-[#2563EB]"
        >
          <option value="all">All Categories</option>
          {CATEGORY_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="w-40 text-xs bg-bgSurface border border-[#E2E8F0] rounded-lg px-2.5 py-1.5 text-slate-900 focus:outline-none focus:border-[#2563EB]"
        >
          <option value="all">All Priorities</option>
          {PRIORITY_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>

      {!selected ? (
        <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
          <div className="overflow-y-auto min-h-0">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[10px] uppercase font-semibold text-slate-500">
                  <th className="text-left pb-2 pr-4">User</th>
                  <th className="text-left pb-2 pr-4">Summary</th>
                  <th className="text-left pb-2 pr-4">Category</th>
                  <th className="text-left pb-2 pr-4">Priority</th>
                  <th className="text-left pb-2 pr-4">Status</th>
                  <th className="text-left pb-2">Created</th>
                </tr>
              </thead>
              <tbody className="text-[11px] divide-y divide-border/50">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-8 text-slate-500">
                      No escalations found.
                    </td>
                  </tr>
                ) : (
                  filtered.map((row) => (
                    <tr
                      key={row.id}
                      onClick={() => openDetail(row)}
                      className={cn(
                        'cursor-pointer hover:bg-slate-50/80 transition-colors',
                        !row.read ? 'bg-blue/5' : '',
                      )}
                    >
                      <td className="pb-3 pr-4">
                        <div className="flex items-center gap-2">
                          <User className="w-3 h-3 text-slate-500" aria-hidden />
                          <div>
                            <div className="font-medium text-slate-900">{row.userName}</div>
                            <div className="text-[10px] text-slate-500">{row.userEmail}</div>
                          </div>
                        </div>
                      </td>
                      <td className="pb-3 pr-4 text-slate-900 max-w-[200px] truncate" title={row.summary || row.reason}>
                        {row.summary || row.reason}
                      </td>
                      <td className="pb-3 pr-4">
                        <span className="text-slate-500">{CATEGORY_LABELS[row.category] || row.category}</span>
                      </td>
                      <td className="pb-3 pr-4">
                        <Badge color={row.priority === 'critical' ? 'danger' : row.priority === 'high' ? 'warning' : 'gray'}
                          className="text-[10px] px-2 py-0.5">
                          {PRIORITY_LABELS[row.priority]}
                        </Badge>
                      </td>
                      <td className="pb-3 pr-4">
                        <Badge color="gray"
                          className={cn('text-[10px] px-2 py-0.5 border', STATUS_COLORS[row.status])}>
                          {row.status.replace(/_/g, ' ')}
                        </Badge>
                      </td>
                      <td className="pb-3 pr-4 text-slate-500">
                        {new Date(row.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {error && (
            <div className="p-3 rounded-lg border border-danger/20 bg-danger/5 text-[11px] text-danger">
              {error}
            </div>
          )}
        </div>
      ) : (
        <div className="flex h-full flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <Button variant="outline" size="sm" onClick={closeDetail} className="text-xs gap-1">
              <ArrowLeft className="w-3 h-3" /> Back to list
            </Button>
            <div className="text-xs text-slate-500">
              Conversation #{selected.id} · {selected.userName}
            </div>
          </div>

          <div className="flex-1 min-h-0 flex flex-col gap-4">
            <div className="flex-1 min-h-0 border border-[#E2E8F0] rounded-lg bg-[#FFFFFF] overflow-hidden flex flex-col">
              <div className="px-4 py-2 border-b border-[#E2E8F0] bg-slate-50/60 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-[#2563EB]" aria-hidden />
                  <h3 className="text-sm font-semibold text-slate-900">Conversation Transcript</h3>
                </div>
                <span className="text-[10px] text-slate-500">{transcript.length} messages</span>
              </div>
              <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
                {detailLoading ? (
                  <div className="flex h-full items-center justify-center">
                    <Loader2 className="h-5 w-5 animate-spin" />
                  </div>
                ) : transcript.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-slate-500 text-sm">
                    No transcript available.
                  </div>
                ) : (
                  transcript.map((m, i) => (
                    <div key={i} className={cn('flex items-start gap-3', m.role === 'user' ? 'flex-row-reverse' : '')}>
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                        m.role === 'assistant' ? 'bg-[#EFF6FF] text-[#2563EB] text-[#2563EB]' : 'bg-muted/50 text-slate-500'
                      }`} aria-hidden>
                        {m.role === 'assistant' ? 'S' : 'U'}
                      </div>
                      <div className={`max-w-[80%] rounded-lg px-4 py-2.5 ${
                        m.role === 'user' ? 'bg-accent text-[#FFFFFF] rounded-tr-sm' : 'bg-muted/50 border border-[#E2E8F0] rounded-tl-sm'
                      }`}>
                        <p className="text-[10px] font-semibold {m.role === 'assistant' ? 'text-[#2563EB]' : 'text-slate-500'} uppercase tracking-wider mb-1">
                          {m.role === 'assistant' ? 'Sphere' : selected.userName}
                        </p>
                        <p className="text-sm text-slate-900 leading-relaxed whitespace-pre-line">{m.content}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="w-full lg:w-[380px] flex-shrink-0 border-t lg:border-t-0 lg:border-l border-[#E2E8F0] bg-slate-50/60 p-4 overflow-y-auto">
              <div className="space-y-4">
                <div>
                  <h3 className="text-xs font-semibold text-slate-900 mb-2">Details</h3>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">User:</span>
                      <span className="text-slate-900">{selected.userName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Email:</span>
                      <span className="text-slate-900">{selected.userEmail}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Category:</span>
                      <span className="text-slate-900">{CATEGORY_LABELS[selected.category]}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Priority:</span>
                      <Badge color={selected.priority === 'critical' ? 'danger' : 'gray'}
                        className="text-[10px]">{PRIORITY_LABELS[selected.priority]}</Badge>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Status:</span>
                      <Badge color="gray" className={cn('text-[10px]', STATUS_COLORS[selected.status])}>
                        {selected.status.replace(/_/g, ' ')}
                      </Badge>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Assigned to:</span>
                      <span className="text-slate-900">{selected.assignedAdminName || 'Unassigned'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Read:</span>
                      <span className={cn('text-[10px]', selected.read ? 'text-success' : 'text-slate-500')}>
                        {selected.read ? 'Yes' : 'No'}
                      </span>
                    </div>
                  </div>
                </div>

                <hr className="border-[#E2E8F0] my-3" />

                <div>
                  <h3 className="text-xs font-semibold text-slate-900 mb-2">Update Status</h3>
                  <select
                    value={selected.status}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateEscalation({ status: val as string });
                    }}
                    className="w-full text-xs bg-bgSurface border border-[#E2E8F0] rounded-lg px-2.5 py-1.5 text-slate-900 focus:outline-none focus:border-[#2563EB]"
                  >
                    {STATUS_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-slate-900 mb-2">Assign To</h3>
                  <Input
                    placeholder="Admin user ID"
                    value=""
                    onChange={(e) => {
                      const id = parseInt(e.target.value, 10);
                      if (!isNaN(id)) updateEscalation({ assignedTo: id });
                    }}
                    className="w-full text-xs"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">
                    Currently assigned to: {selected.assignedAdminName || 'Unassigned'}
                  </p>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-slate-900 mb-2">Internal Notes (private)</h3>
                  <textarea
                    value={selected.internalNotes || ''}
                    onChange={(e) => updateEscalation({ internalNotes: e.target.value })}
                    className="w-full min-h-[80px] text-xs p-2 rounded border border-[#E2E8F0] bg-[#FFFFFF] text-slate-900"
                    rows={3}
                  />
                  <p className="text-[10px] text-slate-500 mt-1">Notes are never visible to the user.</p>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-slate-900 mb-2">Resolution</h3>
                  <textarea
                    value={selected.resolution || ''}
                    onChange={(e) => updateEscalation({ resolution: e.target.value })}
                    className="w-full min-h-[80px] text-xs p-2 rounded border border-[#E2E8F0] bg-[#FFFFFF] text-slate-900"
                    rows={3}
                  />
                  <p className="text-[10px] text-slate-500 mt-1">
                    When saved, the user is notified and status becomes &quot;Resolved&quot;.
                  </p>
                </div>

                {!selected.read && (
                  <Button variant="outline" size="sm" onClick={markRead} className="w-full text-[11px] text-slate-500 hover:text-slate-900">
                    Mark as Read
                  </Button>
                )}

                {saving && (
                  <div className="flex items-center gap-2 text-[10px] text-slate-500">
                    <Loader2 className="h-3 w-3 animate-spin" /> Saving…
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

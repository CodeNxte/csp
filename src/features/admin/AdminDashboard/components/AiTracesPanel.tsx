"use client";
import { useState, useEffect, useCallback } from 'react';
import {
  AudioWaveform, RefreshCw, ChevronLeft, ChevronRight, ShieldAlert,
  CheckCircle2, XCircle, Undo2, Clock, Cpu, Activity, Server,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Dropdown } from '@/components/ui/Dropdown';
import { adminService } from '@/services/admin.service';
import { timeAgo } from '@/lib/formatDate';

/**
 * AiTracesPanel — admin monitoring of AI/voice request traces.
 *
 * Overview cards + filterable, server-paginated request table + a detail
 * view with the full event timeline (original primary failure retained even
 * when a fallback recovered). All filtering/pagination is server-side.
 */

interface TraceEvent {
  at: string;
  event: string;
  provider?: string | null;
  status?: string | null;
  errorCode?: string | null;
  message?: string | null;
  durationMs?: number | null;
}

interface AiTrace {
  id: number;
  requestId: string;
  userId: number | null;
  sessionId: string | null;
  feature: string;
  operation: string;
  providerPrimary: string | null;
  providerSelected: string | null;
  fallbackProvider: string | null;
  fallbackTriggered: boolean;
  fallbackReason: string | null;
  errorCode: string | null;
  errorMessage: string | null;
  retryCount: number;
  durationMs: number | null;
  finalStatus: string;
  events: TraceEvent[];
  createdAt: string;
}

interface ListResponse {
  traces?: AiTrace[];
  total?: number;
}

interface SummaryResponse {
  total?: number;
  succeeded?: number;
  failed?: number;
  fallbacks?: number;
  primaryFailures?: number;
  avgDurationMs?: number | null;
  last24h?: number;
  activeVoiceSessions?: number | null;
  engine?: string | null;
}

const FEATURES = ['LIVE_COMMUNICATION', 'INTERVIEW', 'VOCABULARY', 'TTS', 'ASR', 'AI'];
const STATUSES = ['SUCCESS', 'FAILED', 'FALLBACK', 'RECOVERED', 'TIMEOUT', 'CANCELLED'];
const OPERATIONS = ['ASR', 'TTS', 'AI_RESPONSE', 'EVALUATION', 'SESSION'];

function statusBadgeColor(status: string): 'green' | 'red' | 'yellow' | 'blue' | 'purple' {
  switch (status) {
    case 'SUCCESS': return 'green';
    case 'FAILED': case 'TIMEOUT': return 'red';
    case 'RECOVERED': return 'yellow';
    case 'FALLBACK': return 'purple';
    default: return 'blue';
  }
}

export default function AiTracesPanel() {
  const [traces, setTraces] = useState<AiTrace[]>([]);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState<SummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [detail, setDetail] = useState<AiTrace | null>(null);
  const limit = 25;

  // Filters
  const [requestId, setRequestId] = useState('');
  const [userId, setUserId] = useState('');
  const [feature, setFeature] = useState('');
  const [operation, setOperation] = useState('');
  const [status, setStatus] = useState('');
  const [provider, setProvider] = useState('');
  const [fallback, setFallback] = useState('');
  const [errorType, setErrorType] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const buildParams = useCallback(
    (mode: 'list' | 'summary', pageOverride = page) => {
      const params: Record<string, string | number> = { mode, limit };
      if (mode === 'list') params.offset = pageOverride * limit;
      if (requestId.trim()) params.requestId = requestId.trim();
      if (userId.trim()) params.userId = Number(userId.trim()) || 0;
      if (feature) params.feature = feature;
      if (operation) params.operation = operation;
      if (status) params.status = status;
      if (provider.trim()) params.provider = provider.trim();
      if (fallback) params.fallback = fallback;
      if (errorType.trim()) params.errorType = errorType.trim();
      if (from) params.from = from;
      if (to) params.to = to;
      return params;
    },
    [page, requestId, userId, feature, operation, status, provider, fallback, errorType, from, to],
  );

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [listRes, summaryRes] = await Promise.all([
        adminService.getAiTraces(buildParams('list')),
        adminService.getAiTraces(buildParams('summary')),
      ]);
      const listData = (listRes?.data ?? {}) as ListResponse;
      setTraces(listData.traces || []);
      setTotal(listData.total || 0);
      setSummary((summaryRes?.data ?? {}) as SummaryResponse);
    } catch {
      setTraces([]);
      setSummary(null);
    } finally {
      setLoading(false);
    }
  }, [buildParams]);

  useEffect(() => {
    const load = async () => {
      await fetchAll();
    };
    void load();
  }, [fetchAll]);

  const openDetail = (trace: AiTrace) => {
    // The list view omits the events timeline; fetch the single trace with
    // its events via the summary endpoint filtered by requestId.
    setDetail({ ...trace, events: trace.events ?? [] });
    void (async () => {
      try {
        const res = await adminService.getAiTraces({ mode: 'list', limit: 1, requestId: trace.requestId });
        const found = ((res?.data ?? {}) as ListResponse).traces?.[0];
        if (found && found.requestId === trace.requestId) setDetail(found);
      } catch { /* keep list-level detail */ }
    })();
  };

  const pages = Math.ceil(total / limit);
  const resetFilters = () => {
    setRequestId(''); setUserId(''); setFeature(''); setOperation('');
    setStatus(''); setProvider(''); setFallback(''); setErrorType('');
    setFrom(''); setTo(''); setPage(0);
  };

  return (
    <div className="space-y-4">
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <AudioWaveform className="w-5 h-5 text-[#2563EB]" />
          <h2 className="text-xl font-bold text-slate-900">AI Request Traces</h2>
          <span className="text-sm text-slate-500">({total} matching)</span>
        </div>
        <Button variant="ghost" size="sm" onClick={fetchAll} aria-label="Refresh traces">
          <RefreshCw className="w-4 h-4 text-slate-500 hover:text-slate-900" />
        </Button>
      </div>

      {/* ── Overview cards ─────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Total AI Requests', value: summary?.total ?? 0, icon: Activity, color: 'text-slate-900' },
          { label: 'Successful', value: summary?.succeeded ?? 0, icon: CheckCircle2, color: 'text-[#2563EB]' },
          { label: 'Failed / Timeout', value: summary?.failed ?? 0, icon: XCircle, color: 'text-red-600' },
          { label: 'Fallback Used', value: summary?.fallbacks ?? 0, icon: Undo2, color: 'text-[#8B5CF6]' },
          { label: 'Avg Duration', value: summary?.avgDurationMs != null ? `${(summary.avgDurationMs / 1000).toFixed(1)}s` : '—', icon: Clock, color: 'text-slate-900' },
          { label: 'Active Voice Sessions', value: summary?.activeVoiceSessions ?? '—', icon: Server, color: 'text-[#2563EB]' },
        ].map((card) => (
          <Card key={card.label} className="p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <card.icon className="w-3.5 h-3.5" />
              {card.label}
            </div>
            <p className={`mt-1 text-2xl font-bold ${card.color}`}>{card.value}</p>
          </Card>
        ))}
      </div>

      {(summary?.last24h ?? 0) > 0 || summary?.engine ? (
        <p className="text-xs text-slate-500">
          {summary?.last24h ?? 0} traced requests in the last 24h
          {summary?.engine ? ` · voice engine: ${summary.engine}` : ''}
        </p>
      ) : null}

      {/* ── Filters ────────────────────────────────────────────────────── */}
      <Card className="p-3.5">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          <input
            value={requestId}
            onChange={(e) => { setRequestId(e.target.value); setPage(0); }}
            placeholder="Request ID"
            className="px-3 py-1.5 text-sm border border-[#E2E8F0] rounded-xl bg-[#FFFFFF] text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
          />
          <input
            value={userId}
            onChange={(e) => { setUserId(e.target.value.replace(/\D/g, '')); setPage(0); }}
            placeholder="User ID"
            inputMode="numeric"
            className="px-3 py-1.5 text-sm border border-[#E2E8F0] rounded-xl bg-[#FFFFFF] text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
          />
          <Dropdown
            value={feature}
            onChange={(v) => { setFeature(v); setPage(0); }}
            ariaLabel="Filter by feature"
            options={[{ value: '', label: 'All Features' }, ...FEATURES.map((f) => ({ value: f, label: f }))]}
          />
          <Dropdown
            value={operation}
            onChange={(v) => { setOperation(v); setPage(0); }}
            ariaLabel="Filter by operation"
            options={[{ value: '', label: 'All Operations' }, ...OPERATIONS.map((o) => ({ value: o, label: o }))]}
          />
          <Dropdown
            value={status}
            onChange={(v) => { setStatus(v); setPage(0); }}
            ariaLabel="Filter by status"
            options={[{ value: '', label: 'All Statuses' }, ...STATUSES.map((s) => ({ value: s, label: s }))]}
          />
          <input
            value={provider}
            onChange={(e) => { setProvider(e.target.value); setPage(0); }}
            placeholder="Provider contains…"
            className="h-10 px-3 text-sm border border-[#E2E8F0] rounded-[10px] bg-[#FFFFFF] text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
          />
          <input
            value={errorType}
            onChange={(e) => { setErrorType(e.target.value); setPage(0); }}
            placeholder="Error code contains…"
            className="h-10 px-3 text-sm border border-[#E2E8F0] rounded-[10px] bg-[#FFFFFF] text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
          />
          <Dropdown
            value={fallback}
            onChange={(v) => { setFallback(v); setPage(0); }}
            ariaLabel="Filter by fallback"
            options={[
              { value: '', label: 'Fallback: Any' },
              { value: 'true', label: 'Fallback triggered' },
              { value: 'false', label: 'No fallback' },
            ]}
          />
          <input
            type="date"
            value={from}
            onChange={(e) => { setFrom(e.target.value); setPage(0); }}
            className="px-3 py-1.5 text-sm border border-[#E2E8F0] rounded-xl bg-[#FFFFFF] text-slate-900"
          />
          <input
            type="date"
            value={to}
            onChange={(e) => { setTo(e.target.value); setPage(0); }}
            className="px-3 py-1.5 text-sm border border-[#E2E8F0] rounded-xl bg-[#FFFFFF] text-slate-900"
          />
        </div>
        <div className="mt-2.5">
          <Button variant="ghost" size="sm" onClick={resetFilters}>Clear filters</Button>
        </div>
      </Card>

      {/* ── Detail view (event timeline) ───────────────────────────────── */}
      {detail ? (
        <Card className="p-4 border-[#2563EB]/30">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 flex-wrap">
              <Button variant="ghost" size="sm" onClick={() => setDetail(null)}>
                <ChevronLeft className="w-4 h-4" /> Back
              </Button>
              <code className="text-xs bg-slate-100 px-2 py-0.5 rounded font-mono font-semibold">{detail.requestId}</code>
              <Badge color={statusBadgeColor(detail.finalStatus)}>{detail.finalStatus}</Badge>
              {detail.fallbackTriggered && <Badge color="purple">Fallback</Badge>}
            </div>
            <span className="text-xs text-slate-500">{new Date(detail.createdAt).toLocaleString()}</span>
          </div>

          <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
            <div><span className="text-slate-500 block text-[11px] uppercase font-semibold">User</span>{detail.userId ?? '—'}</div>
            <div><span className="text-slate-500 block text-[11px] uppercase font-semibold">Session</span>{detail.sessionId ?? '—'}</div>
            <div><span className="text-slate-500 block text-[11px] uppercase font-semibold">Feature / Operation</span>{detail.feature} · {detail.operation}</div>
            <div><span className="text-slate-500 block text-[11px] uppercase font-semibold">Duration</span>{detail.durationMs != null ? `${detail.durationMs} ms` : '—'}</div>
            <div><span className="text-slate-500 block text-[11px] uppercase font-semibold">Primary Engine</span>{detail.providerPrimary ?? '—'}</div>
            <div><span className="text-slate-500 block text-[11px] uppercase font-semibold">Selected Provider</span>{detail.providerSelected ?? '—'}</div>
            <div><span className="text-slate-500 block text-[11px] uppercase font-semibold">Fallback Engine</span>{detail.fallbackProvider ?? '—'}</div>
            <div><span className="text-slate-500 block text-[11px] uppercase font-semibold">Retries</span>{detail.retryCount}</div>
          </div>

          {(detail.errorCode || detail.errorMessage) && (
            <div className="mt-3 rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-sm">
              <span className="flex items-center gap-1.5 font-semibold text-red-700"><ShieldAlert className="w-3.5 h-3.5" /> Original failure</span>
              <p className="text-red-700 mt-0.5">
                {detail.errorCode ? <code className="font-mono text-xs">{detail.errorCode}</code> : null}
                {detail.errorMessage ? ` — ${detail.errorMessage}` : ''}
              </p>
            </div>
          )}

          {detail.fallbackTriggered && detail.fallbackReason && (
            <div className="mt-2 rounded-xl bg-[#F3E8FF] border border-[#E2E8F0] px-3 py-2 text-sm">
              <span className="flex items-center gap-1.5 font-semibold text-[#5B21B6]"><Undo2 className="w-3.5 h-3.5" /> Fallback reason</span>
              <p className="text-[#5B21B6] mt-0.5">{detail.fallbackReason}</p>
            </div>
          )}

          <div className="mt-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-2">Event timeline</p>
            <ol className="space-y-1.5 max-h-80 overflow-y-auto">
              {(detail.events || []).map((ev, i) => (
                <li key={`${ev.at}-${i}`} className="flex items-start gap-2.5 text-sm border-l-2 border-slate-200 pl-3 py-0.5">
                  <Cpu className="w-3.5 h-3.5 mt-0.5 text-slate-400 shrink-0" />
                  <div className="min-w-0">
                    <span className="font-mono text-xs font-semibold text-slate-900">{ev.event}</span>
                    {ev.provider ? <span className="text-slate-500 text-xs"> · {ev.provider}</span> : null}
                    {ev.errorCode ? <span className="text-red-600 text-xs"> · {ev.errorCode}</span> : null}
                    {ev.message ? <p className="text-xs text-slate-600 truncate">{ev.message}</p> : null}
                    <span className="text-[10px] text-slate-400">{ev.at}{ev.durationMs != null ? ` · ${ev.durationMs}ms` : ''}</span>
                  </div>
                </li>
              ))}
              {(detail.events || []).length === 0 && (
                <li className="text-sm text-slate-500">No event timeline recorded (list summary loaded; full events unavailable).</li>
              )}
            </ol>
          </div>
        </Card>
      ) : null}

      {/* ── Request table ──────────────────────────────────────────────── */}
      {loading ? (
        <div className="text-center py-12 text-slate-500">Loading AI request traces…</div>
      ) : traces.length === 0 ? (
        <Card className="text-center py-12">
          <AudioWaveform className="w-12 h-12 text-slate-500/40 mx-auto mb-3" />
          <p className="text-slate-900 font-medium">No AI request traces match the filters.</p>
          <p className="text-sm text-slate-500 mt-1">Traces appear as live calls, interviews and AI requests run.</p>
        </Card>
      ) : (
        <Card padding={false} className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wide text-slate-500 border-b border-slate-100">
                <th className="px-3 py-2.5 font-semibold">Request ID</th>
                <th className="px-3 py-2.5 font-semibold">User</th>
                <th className="px-3 py-2.5 font-semibold">Feature</th>
                <th className="px-3 py-2.5 font-semibold">Operation</th>
                <th className="px-3 py-2.5 font-semibold">Provider</th>
                <th className="px-3 py-2.5 font-semibold">Status</th>
                <th className="px-3 py-2.5 font-semibold">Duration</th>
                <th className="px-3 py-2.5 font-semibold">When</th>
              </tr>
            </thead>
            <tbody>
              {traces.map((t) => (
                <tr
                  key={t.id}
                  onClick={() => openDetail(t)}
                  className="border-b border-slate-50 hover:bg-slate-50/60 cursor-pointer"
                >
                  <td className="px-3 py-2 font-mono text-xs text-slate-700 max-w-[220px] truncate">{t.requestId}</td>
                  <td className="px-3 py-2 text-slate-700">{t.userId ?? '—'}</td>
                  <td className="px-3 py-2 text-slate-700">{t.feature}</td>
                  <td className="px-3 py-2 text-slate-600">{t.operation}</td>
                  <td className="px-3 py-2 text-slate-600 max-w-[160px] truncate">
                    {t.providerSelected ?? t.providerPrimary ?? '—'}
                    {t.fallbackTriggered ? <span className="ml-1 text-[#8B5CF6]" title={t.fallbackReason ?? ''}>⇄</span> : null}
                  </td>
                  <td className="px-3 py-2"><Badge color={statusBadgeColor(t.finalStatus)}>{t.finalStatus}</Badge></td>
                  <td className="px-3 py-2 text-slate-600">{t.durationMs != null ? `${t.durationMs} ms` : '—'}</td>
                  <td className="px-3 py-2 text-slate-500 whitespace-nowrap">{timeAgo(t.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {/* ── Pagination ─────────────────────────────────────────────────── */}
      {pages > 1 && (
        <div className="flex items-center justify-between">
          <span className="text-sm text-slate-500">Page {page + 1} of {pages}</span>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))}>
              <ChevronLeft className="w-3.5 h-3.5" /> Prev
            </Button>
            <Button variant="outline" size="sm" disabled={page >= pages - 1} onClick={() => setPage((p) => p + 1)}>
              Next <ChevronRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

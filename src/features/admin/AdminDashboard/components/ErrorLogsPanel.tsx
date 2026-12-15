"use client";
import { useState, useEffect, useCallback } from 'react';
import { AlertTriangle, Trash2, RefreshCw, Clock, User, Route } from 'lucide-react';
import api from '@/services/api';
import { timeAgo } from '@/lib/formatDate';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

/** One persisted server error. */
export interface ErrorLogEntry {
  id: number | string;
  error: string;
  category: string;
  /** e.g. "P2002"; absent for unclassified errors. */
  errorCode?: string | null;
  timestamp: string | number | Date;
  userId?: number | string | null;
  method?: string | null;
  route?: string | null;
}

/** Shape returned by /api/admin/error-logs. */
interface ErrorLogsResponse {
  logs?: ErrorLogEntry[];
  total?: number;
}

export default function ErrorLogsPanel() {
  const [logs, setLogs] = useState<ErrorLogEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(0);
  const limit = 25;

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params: { limit: number; offset: number; category?: string } = { limit, offset: page * limit };
      if (category) params.category = category;
      const res = await api.get('/api/admin/error-logs', { params });
      const data = (res.data?.data || res.data || {}) as ErrorLogsResponse;
      setLogs(data.logs || []);
      setTotal(data.total || 0);
    } catch {
      setLogs([]);
    } finally {
      setLoading(false);
    }
  }, [page, category]);

  useEffect(() => {
    const loadLogs = async () => {
      await fetchLogs();
    };
    loadLogs();
  }, [page, category, fetchLogs]);

  const clearLogs = async () => {
    if (!confirm('Clear all error logs?')) return;
    try {
      await api.delete('/api/admin/error-logs');
      setLogs([]);
      setTotal(0);
    } catch { /* ignore */ }
  };

  const categories = ['general', 'server_error', 'PrismaClientKnownRequestError', 'admin', 'auth'];
  const pages = Math.ceil(total / limit);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-danger" />
          <h2 className="text-xl font-bold text-slate-900">Error Logs</h2>
          <span className="text-sm text-slate-500">({total} total)</span>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={category}
            onChange={(e) => { setCategory(e.target.value); setPage(0); }}
            className="px-3 py-1.5 text-sm border border-[#E2E8F0] rounded-xl bg-[#FFFFFF] text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
          >
            <option value="">All Categories</option>
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <Button variant="ghost" size="sm" onClick={fetchLogs} aria-label="Refresh logs">
            <RefreshCw className="w-4 h-4 text-slate-500 hover:text-slate-900" />
          </Button>
          <Button variant="ghost" size="sm" onClick={clearLogs} aria-label="Clear logs">
            <Trash2 className="w-4 h-4 text-danger hover:text-danger" />
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-500">Loading error logs…</div>
      ) : logs.length === 0 ? (
        <Card className="text-center py-12">
          <AlertTriangle className="w-12 h-12 text-slate-500/40 mx-auto mb-3" />
          <p className="text-slate-900 font-medium">No error logs recorded yet.</p>
          <p className="text-sm text-slate-500 mt-1">Errors will appear here automatically.</p>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {logs.map((log) => (
            <Card key={log.id} padding={false} className="p-3.5 hover:border-[#2563EB]/40">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    {log.errorCode && (
                      <code className="text-xs bg-danger/10 text-danger px-2 py-0.5 rounded font-mono">
                        {log.errorCode}
                      </code>
                    )}
                    <Badge color={log.category === 'admin' ? 'blue' : log.category === 'auth' ? 'yellow' : 'red'}>
                      {log.category}
                    </Badge>
                    <span className="text-xs text-slate-500 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {timeAgo(log.timestamp)}
                    </span>
                  </div>
                  <p className="text-sm text-slate-900 mt-1.5 break-words font-mono text-[13px]">{log.error}</p>
                  <div className="flex items-center gap-3 mt-1.5 text-xs text-slate-500">
                    {log.userId && (
                      <span className="flex items-center gap-1">
                        <User className="w-3 h-3" />
                        {String(log.userId).slice(0, 8)}…
                      </span>
                    )}
                    <span className="flex items-center gap-1">
                      <Route className="w-3 h-3" />
                      {log.method} {log.route}
                    </span>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {pages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-4">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage(p => Math.max(0, p - 1))}
            disabled={page === 0}
          >
            Previous
          </Button>
          <span className="text-sm text-slate-500">Page {page + 1} of {pages}</span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage(p => Math.min(pages - 1, p + 1))}
            disabled={page >= pages - 1}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}

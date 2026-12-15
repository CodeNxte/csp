"use client";
import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Search, ScrollText } from 'lucide-react';
import adminService from '@/services/admin.service';
import type { BadgeColor } from '@/components/ui/Badge';

/** One recorded admin action. */
export interface AuditEntry {
  id: number | string;
  action: string;
  admin?: string | null;
  target?: string | null;
  time: string | number | Date;
  severity?: 'info' | 'warning' | 'danger' | string;
}

const severityBadge: Record<string, BadgeColor> = {
  info: 'blue', warning: 'yellow', danger: 'red',
};

export default function AuditPanel() {
  const [search, setSearch] = useState('');
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const data = await adminService.getAudit();
        setEntries(Array.isArray(data) ? (data as unknown as AuditEntry[]) : []);
      } catch (err) {
        console.error('Failed to load audit log:', err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filtered = entries.filter((a: AuditEntry) =>
    [a.admin, a.action, a.target].some((f: unknown) =>
      String(f ?? '').toLowerCase().includes(search.toLowerCase()),
    )
  );

  return (
    <div className="space-y-6">
      <SectionHeader title="Audit Log" subtitle="Every admin action, tracked and timestamped." />

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
        <input
          type="text" placeholder="Search actions, admins, targets…" value={search} onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-[#FFFFFF] border border-[#E2E8F0] rounded-lg pl-10 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
        />
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="divide-y divide-border/50">
            {filtered.map((entry: AuditEntry) => (
              <div key={entry.id} className="flex items-start gap-3 p-4 hover:bg-slate-50/70 transition-colors">
                <div className="w-8 h-8 rounded-lg bg-slate-50/70 border border-slate-200/60 flex items-center justify-center shrink-0">
                  <ScrollText className="w-4 h-4 text-slate-500" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-slate-900 font-medium">{entry.action}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {entry.admin ?? 'unknown'} · <span className="font-mono">{entry.target ?? '-'}</span> ·{' '}
                    {new Date(entry.time).toLocaleString()}
                  </p>
                </div>
                <Badge color={severityBadge[entry.severity ?? ''] ?? 'gray'} size="xs">
                  {entry.severity ?? 'info'}
                </Badge>
              </div>
            ))}
            {filtered.length === 0 && (
              <div className="py-10 text-center text-sm text-slate-500">
                {loading ? 'Loading audit log…' : 'No audit entries found.'}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

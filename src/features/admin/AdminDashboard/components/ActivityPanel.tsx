"use client";
import { useEffect, useMemo, useState } from 'react';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { DataTable } from '@/components/ui/DataTable';
import { Pagination, FilterSelect, SearchInput } from '@/features/admin/AdminDashboard/components/crmShared';
import { Activity } from 'lucide-react';
import adminService from '@/services/admin.service';
import type { AdminActivityRow } from '@/types';
import type { DataTableColumn } from '@/components/ui/DataTable';
import type { BadgeColor } from '@/components/ui/Badge';
import type { AdminPanelProps } from '@/features/admin/AdminDashboard/components/crmData';

const PAGE_SIZE = 15;
const TYPE_LABEL: Record<string, [BadgeColor, string]> = {
  login: ['blue', 'Login'], logout: ['gray', 'Logout'],
  aptitude_test: ['accent', 'Aptitude Test'], skill_test: ['purple', 'Skill Test'],
  vocab_practice: ['green', 'Vocabulary'], resume_update: ['orange', 'Resume'],
  topic_completion: ['pink', 'Topic Complete'], profile_update: ['gray', 'Profile'],
};
const MODULES = ['Auth', 'Aptitude', 'Skill Engine', 'Voice / WordLab', 'Resume Builder', 'Profile'];

export default function ActivityPanel({ onSelectUser }: AdminPanelProps) {
  const [search, setSearch] = useState('');
  const [module, setModule] = useState('');
  const [page, setPage] = useState(1);
  const [activities, setActivities] = useState<AdminActivityRow[]>([]);
  const [, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const data = await adminService.getActivity();
        setActivities(Array.isArray(data) ? (data as AdminActivityRow[]) : []);
      } catch (err) {
        console.error('Failed to load platform activity:', err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filtered = useMemo(() => {
    let out = activities.filter((a) =>
      [a.userName, a.detail].some((f) => String(f).toLowerCase().includes(search.toLowerCase()))
    );
    if (module) out = out.filter((a) => a.module === module);
    return out;
  }, [activities, search, module]);

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const activityColumns: DataTableColumn<AdminActivityRow>[] = [
    { key: 'at', label: 'Date & Time', render: (a) => <span className="text-slate-500 whitespace-nowrap">{a.at ? new Date(a.at).toLocaleString() : '-'}</span> },
    { key: 'userName', label: 'User', render: (a) => <span className="font-medium text-slate-900">{a.userName}</span> },
    {
      key: 'activity',
      label: 'Activity',
      render: (a) => {
        const [color, label] = TYPE_LABEL[a.type] || ['gray', a.type];
        return (
          <span className="flex items-center gap-2">
            <Badge color={color} size="sm">{label}</Badge>
            <span className="text-slate-900">{a.detail}</span>
          </span>
        );
      },
    },
    { key: 'module', label: 'Module', render: (a) => <span className="text-slate-500">{a.module}</span> },
    { key: 'score', label: 'Score', render: (a) => <span className="font-semibold text-slate-900">{a.score ?? '-'}</span> },
    { key: 'duration', label: 'Duration', render: (a) => <span className="text-slate-500">{a.duration ?? '-'}</span> },
    { key: 'status', label: 'Status', render: (a) => <Badge color={a.status === 'success' ? 'green' : 'yellow'} size="sm">{a.status}</Badge> },
  ];

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Platform Activity"
        subtitle="Live feed of everything happening across the platform - what did each user do today?"
      />

      <div className="flex flex-wrap gap-2">
        <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search user or activity…" />
        <FilterSelect label="Module" value={module} onChange={(v) => { setModule(v); setPage(1); }} options={MODULES} />
      </div>

      <Card>
        <CardContent className="p-0">
          <DataTable
            columns={activityColumns}
            rows={paged}
            rowKey="id"
            minWidth="min-w-[820px]"
            onRowClick={(a) => {
              if (a.userId !== undefined && a.userId !== null) onSelectUser?.(a.userId);
            }}
            empty={{ icon: Activity, title: 'No activity matches the filters', description: 'Try clearing the search or module filter to see more activity.' }}
            footer={<Pagination page={page} pageSize={PAGE_SIZE} total={filtered.length} onPage={setPage} />}
          />
        </CardContent>
      </Card>
      <p className="text-xs text-slate-500">Tip: click any row to open that user&apos;s full CRM profile.</p>
    </div>
  );
}

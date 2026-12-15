"use client";
import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import dynamic from 'next/dynamic';
import { Card, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { GlobalLoader } from '@/components/shared/GlobalLoader';
import { timeAgo, formatDate } from '@/lib/formatDate';
import { ChevronRight, Clock, FileText, Brain, Briefcase, Mic, Flame } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import userActivityService from '@/services/userActivity.service';

const LazyActivityHistoryModal = dynamic(
  () => import('./ActivityHistoryModal').then((m) => m.ActivityHistoryModal),
  { ssr: false },
);

export interface ActivityFeedProps {
  /** Defaults to a full page navigation. */
  onNavigate?: (path: string) => void;
}

/** One recorded career action. */
interface UserActivity {
  id?: number | string;
  type?: string;
  detail?: string;
  created_at?: string | number | Date;
  timestamp?: string | number | Date;
}

function normalizeActivities(payload: unknown): UserActivity[] {
  let list: UserActivity[] = [];
  if (Array.isArray(payload)) {
    list = payload as UserActivity[];
  } else if (payload && typeof payload === 'object') {
    const rec = payload as Record<string, unknown>;
    for (const key of ['activities', 'data', 'items']) {
      if (Array.isArray(rec[key])) {
        list = rec[key] as UserActivity[];
        break;
      }
    }
  }

  // Deduplicate and filter out invalid items
  const seen = new Set<string>();
  const valid = list.filter((act) => {
    if (!act) return false;
    const idKey = act.id ? String(act.id) : `${act.type}-${act.detail}-${act.created_at || act.timestamp}`;
    if (seen.has(idKey)) return false;
    seen.add(idKey);
    return true;
  });

  // Ensure sorted by timestamp descending
  return valid.sort((a, b) => {
    const timeA = new Date(a.created_at || a.timestamp || 0).getTime();
    const timeB = new Date(b.created_at || b.timestamp || 0).getTime();
    return timeB - timeA;
  });
}

const getIconForType = (type?: string): LucideIcon => {
  if (type?.includes('resume') || type?.includes('ats')) return FileText;
  if (type?.includes('skill')) return Brain;
  if (type?.includes('voice') || type?.includes('speech')) return Mic;
  if (type?.includes('aptitude')) return Briefcase;
  return Flame;
};

export function ActivityFeed({ onNavigate: _onNavigate }: ActivityFeedProps) {
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  // Fetch exactly the 3 most recent activities for the dashboard view
  const {
    data: recentActivities = [],
    isLoading: loadingRecent,
    isError: isRecentError,
    refetch: refetchRecent,
  } = useQuery({
    queryKey: ['user-activities', 3],
    queryFn: async (): Promise<UserActivity[]> => {
      const res = await userActivityService.getActivities(3);
      const payload = (res.data?.data ?? res.data ?? res) as unknown;
      return normalizeActivities(payload).slice(0, 3);
    },
    staleTime: 60 * 1000,
    retry: 1,
  });

  // Fetch full activity history only when the dialog is open
  const {
    data: fullHistory = [],
    isLoading: loadingHistory,
    isError: isHistoryError,
    refetch: refetchHistory,
  } = useQuery({
    queryKey: ['user-activities', 100],
    queryFn: async (): Promise<UserActivity[]> => {
      const res = await userActivityService.getActivities(100);
      const payload = (res.data?.data ?? res.data ?? res) as unknown;
      return normalizeActivities(payload);
    },
    enabled: isHistoryOpen,
    staleTime: 60 * 1000,
    retry: 1,
  });

  // Close modal on Escape key and lock body scroll
  useEffect(() => {
    if (!isHistoryOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsHistoryOpen(false);
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [isHistoryOpen]);

  return (
    <>
      <Card className="p-4 sm:p-5 h-full flex flex-col justify-between">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-[#EEF2FF]">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[#C7D9FF] bg-[#EFF6FF] text-[#2563EB]">
              <Clock className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <CardTitle className="text-sm font-extrabold text-[#11183F] truncate">Recent Activity</CardTitle>
              <p className="text-[11px] text-[#64748B] mt-0.5 truncate">Latest 3 career actions &amp; assessments</p>
            </div>
          </div>
          <Button
            variant="tertiary"
            size="sm"
            onClick={() => setIsHistoryOpen(true)}
            aria-label="View all activity history"
            className="text-xs font-semibold text-[#2563EB] self-end sm:self-auto shrink-0"
          >
            View all <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>

        <CardContent className="mt-4 space-y-2 p-0 flex-1">
          {loadingRecent ? (
            <div className="py-8">
              <GlobalLoader variant="section" label="Loading recent activity…" />
            </div>
          ) : isRecentError && recentActivities.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-8 text-center" role="status">
              <p className="text-xs text-[#64748B]">Could not load activity records.</p>
              <Button variant="secondary" size="xs" onClick={() => refetchRecent()}>
                Retry
              </Button>
            </div>
          ) : recentActivities.length === 0 ? (
            <EmptyState
              icon={Flame}
              title="No activity recorded yet"
              description="Start a test or analyze a resume - your latest career actions will show up here."
              className="py-8"
            />
          ) : (
            recentActivities.map((activity) => {
              const Icon = getIconForType(activity.type);
              const activityDate = activity.created_at || activity.timestamp || new Date();
              return (
                <div
                  key={activity.id ?? `${activity.type}-${activity.created_at}`}
                  className="flex items-center gap-3.5 rounded-[12px] border border-[#E2E8F0] bg-[#FAFBFF] p-3 hover:border-[#C7D9FF] transition-colors"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[#C7D9FF] bg-[#EFF6FF] text-[#2563EB]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#11183F] capitalize truncate">
                      {activity.type?.replace(/_/g, ' ') || 'Activity'}
                    </p>
                    <p className="text-[11px] text-[#64748B] truncate">{activity.detail || 'Completed action'}</p>
                  </div>
                  <span className="shrink-0 text-[10px] font-medium text-[#64748B]">
                    {timeAgo(new Date(activityDate))}
                  </span>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>

      {isHistoryOpen && (
        <LazyActivityHistoryModal
          isOpen={isHistoryOpen}
          onClose={() => setIsHistoryOpen(false)}
          loadingHistory={loadingHistory}
          isHistoryError={isHistoryError}
          refetchHistory={refetchHistory}
          fullHistory={fullHistory}
          getIconForType={getIconForType}
          timeAgo={timeAgo}
          formatDate={formatDate}
        />
      )}
    </>
  );
}

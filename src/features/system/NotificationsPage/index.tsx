"use client";

import { useEffect, useState } from 'react';
import { PageWrapper } from '@/components/layout/PageWrapper';
import { useUIStore } from '@/stores/ui-store';
import {
  NotificationItem,
  type NotificationType,
  getNotificationCategory,
} from '@/features/system/NotificationsPage/components/NotificationItem';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Tabs } from '@/components/ui/Tabs';
import { EmptyState } from '@/components/ui/EmptyState';
import { GlobalLoader } from '@/components/shared/GlobalLoader';
import { DataState } from '@/components/shared/DataState';
import {
  Bell,
  Search,
  CheckCheck,
  Trash2,
  Sparkles,
  Gift,
  Trophy,
  BookOpen,
  Zap,
  Radio,
} from 'lucide-react';
import toast from 'react-hot-toast';
import notificationService from '@/services/notification.service';
import { useTabQuery } from '@/hooks/useTabQuery';

const FILTERS = [
  { id: 'all', label: 'All', icon: Bell },
  { id: 'unread', label: 'Unread', icon: Bell },
  { id: 'welcome', label: 'Welcome', icon: Sparkles },
  { id: 'referral', label: 'Referral', icon: Gift },
  { id: 'aptitude', label: 'Aptitude', icon: Trophy },
  { id: 'vocabulary', label: 'Vocabulary', icon: BookOpen },
  { id: 'speed_drill', label: 'Speed Drill', icon: Zap },
  { id: 'system', label: 'System', icon: Radio },
];

/** One list row, shaped for `NotificationItem`. */
interface PageNotification {
  id: number;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  time: string;
}

export default function NotificationsPage() {
  const { markRead } = useUIStore();
  const [filter, setFilter] = useTabQuery<string>({
    defaultTab: "all",
    validTabs: ['all', 'unread', 'welcome', 'referral', 'aptitude', 'vocabulary', 'speed_drill', 'system'] as const,
    aliasMap: {
      speeddrill: "speed_drill",
      "speed-drill": "speed_drill",
    },
    storageKey: "careersphere.notifications.tab",
  });
  const [search, setSearch] = useState('');
  const [notifications, setNotifications] = useState<PageNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setLoadError(false);
        const data = await notificationService.getAll();
        if (cancelled) return;
        setNotifications(
          (Array.isArray(data) ? data : []).map((n) => ({
            id: n.id,
            type: n.type as NotificationType,
            title: n.title,
            message: n.message,
            read: n.read,
            time: n.createdAt,
          }))
        );
      } catch (err) {
        console.error('Failed to load notifications:', err);
        if (!cancelled) setLoadError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [retryKey]);

  const filtered = notifications.filter((n) => {
    const meta = getNotificationCategory(n.type, n.title);
    const categoryKey = meta.category.toLowerCase().replace(/\s+/g, '_');
    const matchFilter =
      filter === 'all'
        ? true
        : filter === 'unread'
        ? !n.read
        : categoryKey === filter || (filter === 'system' && meta.category.includes('System'));
    const matchSearch =
      search.trim() === ''
        ? true
        : n.title.toLowerCase().includes(search.toLowerCase()) ||
          n.message.toLowerCase().includes(search.toLowerCase());
    return matchFilter && matchSearch;
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllRead = async () => {
    const previous = notifications;
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      await notificationService.markAllRead();
      toast.success('All notifications marked as read');
    } catch (err) {
      console.error('Failed to mark all read:', err);
      setNotifications(previous);
      toast.error('Could not update notifications. Please retry.');
    }
  };

  const clearAll = async () => {
    const previous = notifications;
    setNotifications([]);
    try {
      await notificationService.clearAll();
      toast.success('All notifications cleared');
    } catch (err) {
      console.error('Failed to clear notifications:', err);
      setNotifications(previous);
      toast.error('Could not clear notifications. Please retry.');
    }
  };

  const handleMarkRead = async (id: number) => {
    const previous = notifications;
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    markRead(id);
    try {
      await notificationService.markRead(id);
    } catch (err) {
      console.error('Failed to mark notification read:', err);
      setNotifications(previous);
    }
  };

  return (
    <PageWrapper
      title={
        <span className="inline-flex items-center gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2563EB] via-[#6D28D9] to-[#C026D3] text-white shadow-md shadow-indigo-500/20">
            <Bell className="h-5 w-5" aria-hidden />
          </span>
          <span>Notification Center</span>
        </span>
      }
      subtitle="Track milestones, practice alerts, referral rewards, and personalized career nudges."
      breadcrumbs={[{ label: "Notifications" }]}
      actions={
        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-indigo-50/90 px-4 py-1.5 text-xs font-bold text-[#4F46E5]">
          <Bell className="h-3.5 w-3.5 text-[#2563EB]" />
          <span>{unreadCount} Unread Alert{unreadCount === 1 ? '' : 's'}</span>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Search & Actions Bar */}
        <Card className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-4 sm:p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full lg:max-w-xl">
              <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]" />
              <input
                type="text"
                placeholder="Search alerts, milestones, and updates…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-10 rounded-full border border-indigo-100 bg-white/90 pl-10 pr-4 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                pill
                icon={CheckCheck}
                onClick={markAllRead}
                disabled={unreadCount === 0}
              >
                Mark All Read
              </Button>
              <button
                type="button"
                onClick={clearAll}
                disabled={notifications.length === 0}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-rose-100/85 text-rose-700 border border-rose-200 hover:bg-rose-200/80 text-xs font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" /> Clear All
              </button>
            </div>
          </div>
        </Card>

        {/* Category Tabs */}
        <Tabs
          tabs={FILTERS.map((f) => {
            const count =
              f.id === 'all'
                ? notifications.length
                : f.id === 'unread'
                ? notifications.filter((n) => !n.read).length
                : notifications.filter((n) => {
                    const meta = getNotificationCategory(n.type, n.title);
                    const key = meta.category.toLowerCase().replace(/\s+/g, '_');
                    return key === f.id || (f.id === 'system' && meta.category.includes('System'));
                  }).length;
            return {
              ...f,
              badge: count > 0 ? count : undefined,
            };
          })}
          active={filter}
          onChange={setFilter}
          variant="segmented"
        />

        {/* Content list */}
        {loading ? (
          <Card className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-0 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
            <GlobalLoader variant="section" label="Loading notification feed…" />
          </Card>
        ) : loadError && notifications.length === 0 ? (
          <Card className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-0 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
            <DataState
              isError
              errorTitle="Could not load notifications"
              onRetry={() => setRetryKey((k) => k + 1)}
            >
              {() => null}
            </DataState>
          </Card>
        ) : filtered.length > 0 ? (
          <div className="space-y-3">
            {filtered.map((notif) => (
              <NotificationItem
                key={notif.id}
                notification={notif}
                onClick={() => handleMarkRead(notif.id)}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-[20px] border border-indigo-100/70 bg-indigo-50/50 backdrop-blur-md p-8 sm:p-12 text-center">
            <EmptyState
              icon={Bell}
              title="No alerts in this category"
              description={search ? `No results found matching "${search}"` : "You're completely up to date!"}
            />
          </div>
        )}
      </div>
    </PageWrapper>
  );
}

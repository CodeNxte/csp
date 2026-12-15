"use client";

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, UserPlus, Flag, ClipboardCheck, ShieldAlert, CheckCheck, Trash2, ChevronRight, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import { timeAgo } from '@/lib/formatDate';
import toast from 'react-hot-toast';
import adminService from '@/services/admin.service';
import notificationService from '@/services/notification.service';
import type { AdminNotificationItem } from '@/types';

/** Which icon/colour each notification type renders with. */
type NotificationType = AdminNotificationItem['type'];

const typeIcon: Record<NotificationType, LucideIcon> = {
  user: UserPlus,
  flag: Flag,
  assessment: ClipboardCheck,
  system: ShieldAlert,
};

const typeColor: Record<NotificationType, string> = {
  user: 'text-[#2563EB] bg-[#EFF6FF] border-emerald-100',
  flag: 'text-red-600 bg-red-50 border-red-100',
  assessment: 'text-[#2563EB] bg-[#EFF6FF] border-blue-100',
  system: 'text-[#2563EB] bg-[#EFF6FF] border-amber-100',
};

export default function AdminNotifications() {
  const [notifications, setNotifications] = useState<AdminNotificationItem[]>([]);
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  // Lazy-load live activity from the backend on first open (keeps topbar render light).
  useEffect(() => {
    if (open && !loaded) {
      (async () => {
        try {
          const activities = await adminService.getActivity();
          // Map the platform activity feed into admin notification items
          const items: AdminNotificationItem[] = (Array.isArray(activities) ? activities : [])
            .slice(0, 20)
            .map((a) => {
              const row = a as { id: number; type: string; userName?: string; module?: string; detail?: string; at?: string; createdAt?: string };
              return {
                id: row.id,
                type:
                  row.type === 'login' || row.type === 'profile_update' ? 'user'
                  : row.type === 'resume_update' ? 'flag'
                  : row.type === 'aptitude_test' || row.type === 'skill_test' ? 'assessment'
                  : 'system',
                title: row.userName ?? '',
                message: `${row.module || 'System'} · ${row.detail || row.type}`,
                time: row.at || row.createdAt || '',
                read: false,
              };
            });
          setNotifications(items);
        } catch (err) {
          console.error('Failed to load admin notifications:', err);
        } finally {
          setLoaded(true);
        }
      })();
    }
  }, [open, loaded]);

  const persist = {
    markRead: (id: number) => { void notificationService.markRead(id).catch(() => {}); },
    markAllRead: () => { void notificationService.markAllRead().catch(() => {}); },
    clearAll: () => { void notificationService.clearAll().catch(() => {}); },
  };

  // Close dropdown on outside click.
  useEffect(() => {
    if (!open) return;
    const onClick = (e: globalThis.MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [open]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markRead = (id: number) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    persist.markRead(id);
  };

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    persist.markAllRead();
    toast.success('All notifications marked as read');
  };

  const clearAll = () => {
    setNotifications([]);
    persist.clearAll();
    toast.success('All notifications cleared');
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="relative p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
        aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
      >
        <Bell className="w-[18px] h-[18px]" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#2563EB] text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="absolute right-0 top-full mt-2 z-50 w-[360px] max-w-[calc(100vw-2rem)] rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50/60">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Bell className="w-4 h-4 text-[#2563EB]" /> Notifications
                {unreadCount > 0 && (
                  <span className="inline-flex items-center justify-center rounded-full bg-[#EFF6FF] border border-[#EFF6FF]/80 text-[#2563EB] text-[10px] font-bold px-2 py-0.5 min-w-[18px]">
                    {unreadCount}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1">
                <button onClick={markAllRead} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer" title="Mark all read" aria-label="Mark all read">
                  <CheckCheck className="w-4 h-4" />
                </button>
                <button onClick={clearAll} className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer" title="Clear all" aria-label="Clear all">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* List */}
            <div className="max-h-[360px] overflow-y-auto no-scrollbar divide-y divide-slate-100">
              {notifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center px-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#EFF6FF] border border-blue-100 text-[#2563EB] flex items-center justify-center mb-3">
                    <Bell className="w-6 h-6 opacity-60" />
                  </div>
                  <p className="text-sm font-bold text-slate-900">All caught up</p>
                  <p className="text-xs text-slate-500 mt-0.5">No administrative notifications right now.</p>
                </div>
              ) : (
                notifications.map((n) => {
                  const Icon = typeIcon[n.type] || Bell;
                  return (
                    <button
                      key={n.id}
                      onClick={() => markRead(n.id)}
                      className={cn(
                        'w-full text-left flex items-start gap-3 px-4 py-3 transition-colors hover:bg-slate-50/80 cursor-pointer',
                        !n.read && 'bg-[#EFF6FF]/20'
                      )}
                    >
                      <div className={cn('w-8 h-8 shrink-0 rounded-xl border flex items-center justify-center shadow-2xs', typeColor[n.type])}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className={cn('text-xs truncate', n.read ? 'text-slate-700 font-medium' : 'text-slate-900 font-bold')}>{n.title}</p>
                          {!n.read && <span className="w-1.5 h-1.5 shrink-0 rounded-full bg-[#2563EB]" />}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{n.message}</p>
                        <p className="text-[10px] text-slate-400 font-medium mt-1">{timeAgo(n.time)}</p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Footer */}
            {notifications.length > 0 && (
              <button
                onClick={() => { setOpen(false); window.dispatchEvent(new CustomEvent('admin-open-activity')); }}
                className="w-full flex items-center justify-center gap-1 py-2.5 text-xs font-semibold text-[#2563EB] hover:bg-[#EFF6FF]/50 transition-colors border-t border-slate-100 cursor-pointer"
              >
                View all in Activity <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

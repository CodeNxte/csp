"use client";
import { useEffect, type ReactNode } from 'react';
import { Clock, RefreshCw, X, Flame } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { GlobalLoader } from '@/components/shared/GlobalLoader';
import { EmptyState } from '@/components/ui/EmptyState';
import { cn } from '@/lib/cn';
import type { LucideIcon } from 'lucide-react';

export interface ModalActivityItem {
  id?: number | string;
  type?: string;
  detail?: string;
  created_at?: string | number | Date;
  timestamp?: string | number | Date;
}

interface ActivityHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  loadingHistory: boolean;
  isHistoryError: boolean;
  refetchHistory: () => void;
  fullHistory: ModalActivityItem[];
  getIconForType: (type?: string) => LucideIcon;
  timeAgo: (date: Date) => string;
  formatDate: (date: Date) => string;
}

export function ActivityHistoryModal({
  isOpen,
  onClose,
  loadingHistory,
  isHistoryError,
  refetchHistory,
  fullHistory,
  getIconForType,
  timeAgo,
  formatDate,
}: ActivityHistoryModalProps): ReactNode {
  useEffect(() => {
    if (!isOpen) return;
    const viewport = document.getElementById('workspace-viewport') || document.querySelector('main');
    if (viewport) {
      const prevOverflow = viewport.style.overflow;
      viewport.style.overflow = 'hidden';
      return () => {
        viewport.style.overflow = prevOverflow;
      };
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed top-[var(--navbar-height,64px)] left-0 lg:left-[var(--sidebar-width,220px)] right-0 bottom-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-indigo-950/35 backdrop-blur-sm animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="activity-history-dialog-title"
      onClick={onClose}
    >
      <div
        className="bg-white/95 backdrop-blur-md border border-white/90 rounded-[20px] shadow-[0_24px_60px_rgba(30,27,75,0.18)] w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-indigo-100/70 bg-gradient-to-r from-indigo-50/70 via-purple-50/40 to-white/90">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] to-[#6366F1] text-white shadow-sm">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <h3 id="activity-history-dialog-title" className="text-base font-bold text-[#1E1B4B]">
                Activity History Ledger
              </h3>
              <p className="text-xs text-[#64748B]">Complete verified timeline of career actions</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="xs"
              pill
              onClick={refetchHistory}
              disabled={loadingHistory}
              aria-label="Refresh activity history"
              className="p-2 h-8 w-8"
            >
              <RefreshCw className={cn('h-3.5 w-3.5', loadingHistory && 'animate-spin')} />
            </Button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-1.5 text-[#64748B] hover:text-[#1E1B4B] hover:bg-indigo-50 transition-colors"
              aria-label="Close activity history dialog"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Modal Content / Scrollable List */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 divide-y divide-indigo-100/60 space-y-1">
          {loadingHistory ? (
            <div className="py-12">
              <GlobalLoader variant="section" label="Loading full activity history…" />
            </div>
          ) : isHistoryError ? (
            <div className="flex flex-col items-center gap-3 py-12 text-center">
              <p className="text-xs text-[#64748B]">Failed to load complete activity history.</p>
              <Button variant="secondary" size="sm" pill onClick={refetchHistory}>
                Try Again
              </Button>
            </div>
          ) : fullHistory.length === 0 ? (
            <EmptyState
              icon={Flame}
              title="No activities recorded"
              description="Complete practice sessions, resume analyses, or aptitude tests to record your career actions."
              className="py-12"
            />
          ) : (
            fullHistory.map((act) => {
              const Icon = getIconForType(act.type);
              const rawDate = act.created_at || act.timestamp || new Date();
              const actDate = rawDate instanceof Date ? rawDate : new Date(rawDate);
              return (
                <div
                  key={act.id ?? `${act.type}-${act.created_at}`}
                  className="flex items-start gap-3.5 py-3 first:pt-0 last:pb-0 hover:bg-indigo-50/40 px-2.5 rounded-2xl transition-colors"
                >
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-indigo-100 bg-indigo-50 text-[#4F46E5]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-[#1E1B4B] capitalize truncate">
                        {act.type ? String(act.type).replace(/_/g, ' ') : 'Activity'}
                      </p>
                      <span className="text-[10px] font-medium text-[#64748B] whitespace-nowrap">
                        {timeAgo(actDate)}
                      </span>
                    </div>
                    <p className="text-xs text-[#475569] mt-0.5">{act.detail ? String(act.detail) : 'Action completed'}</p>
                    <p className="text-[10px] text-[#94A3B8] mt-1 font-mono">
                      {formatDate(actDate)}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-indigo-100/70 bg-indigo-50/30 flex items-center justify-between text-xs text-[#64748B]">
          <span>Showing {fullHistory.length} recorded action{fullHistory.length === 1 ? '' : 's'}</span>
          <Button variant="secondary" size="sm" pill onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}

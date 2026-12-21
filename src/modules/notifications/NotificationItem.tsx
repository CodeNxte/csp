"use client";

import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/formatDate';
import {
  Bell,
  Sparkles,
  Gift,
  Trophy,
  BookOpen,
  Zap,
  Radio,
  CheckCircle2,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type NotificationType =
  | 'welcome'
  | 'referral'
  | 'aptitude'
  | 'vocabulary'
  | 'speed_drill'
  | 'system'
  | 'broadcast'
  | 'achievement'
  | 'success'
  | 'ai'
  | string;

export interface AppNotification {
  id?: number | string;
  type?: NotificationType;
  title: string;
  message: string;
  /** Unread items get the accent dot and border. */
  read?: boolean;
  /** Anything date-like; passed to formatDate. */
  time: string | number | Date;
}

export interface NotificationItemProps {
  notification: AppNotification;
  onClick?: () => void;
}

export interface CategorizedMeta {
  category: string;
  icon: LucideIcon;
  iconClass: string;
  bgClass: string;
  badgeClass: string;
}

export function getNotificationCategory(type?: string, title?: string): CategorizedMeta {
  const t = (type || '').toLowerCase();
  const titleLow = (title || '').toLowerCase();

  if (titleLow.includes('welcome') || t === 'welcome') {
    return {
      category: 'Welcome',
      icon: Sparkles,
      iconClass: 'text-[#2563EB]',
      bgClass: 'bg-[#EFF6FF] border border-blue-100',
      badgeClass: 'bg-[#EFF6FF] text-[#2563EB] border border-[#EFF6FF]/80',
    };
  }
  if (titleLow.includes('referral') || titleLow.includes('bonus') || t === 'referral') {
    return {
      category: 'Referral',
      icon: Gift,
      iconClass: 'text-[#2563EB]',
      bgClass: 'bg-[#F3E8FF] border border-[#F3E8FF]',
      badgeClass: 'bg-[#F3E8FF] text-[#2563EB] border border-[#E2E8F0]/80',
    };
  }
  if (titleLow.includes('aptitude') || t === 'aptitude') {
    return {
      category: 'Aptitude',
      icon: Trophy,
      iconClass: 'text-[#2563EB]',
      bgClass: 'bg-[#EFF6FF] border border-blue-100',
      badgeClass: 'bg-[#EFF6FF] text-[#2563EB] border border-[#EFF6FF]/80',
    };
  }
  if (titleLow.includes('vocabulary') || t === 'vocabulary') {
    return {
      category: 'Vocabulary',
      icon: BookOpen,
      iconClass: 'text-[#2563EB]',
      bgClass: 'bg-[#EFF6FF] border border-emerald-100',
      badgeClass: 'bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]/80',
    };
  }
  if (titleLow.includes('speed drill') || t === 'speed_drill') {
    return {
      category: 'Speed Drill',
      icon: Zap,
      iconClass: 'text-[#2563EB]',
      bgClass: 'bg-[#EFF6FF] border border-amber-100',
      badgeClass: 'bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]/80',
    };
  }
  if (titleLow.includes('broadcast') || t === 'broadcast' || t === 'system') {
    return {
      category: 'System Broadcast',
      icon: Radio,
      iconClass: 'text-[#2563EB]',
      bgClass: 'bg-[#EFF6FF] border border-blue-100',
      badgeClass: 'bg-[#EFF6FF] text-[#2563EB] border border-[#EFF6FF]/80',
    };
  }
  if (t === 'success') {
    return {
      category: 'Reward',
      icon: CheckCircle2,
      iconClass: 'text-[#2563EB]',
      bgClass: 'bg-[#EFF6FF] border border-emerald-100',
      badgeClass: 'bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]/80',
    };
  }
  return {
    category: 'Notification',
    icon: Bell,
    iconClass: 'text-slate-600',
    bgClass: 'bg-slate-100 border border-slate-200',
    badgeClass: 'bg-slate-100 text-slate-700 border border-[#E2E8F0]',
  };
}

export function NotificationItem({ notification, onClick }: NotificationItemProps) {
  const notif = notification;
  const meta = getNotificationCategory(notif.type, notif.title);
  const Icon = meta.icon;

  return (
    <Card
      className={cn(
        'cursor-pointer transition-all duration-200 rounded-2xl p-4 sm:p-5 border backdrop-blur-md shadow-[0_6px_24px_rgba(99,102,241,0.06)] hover:-translate-y-0.5',
        !notif.read
          ? 'border-indigo-200/90 border-l-4 border-l-[#2563EB] bg-gradient-to-r from-indigo-50/85 via-white/95 to-white/95'
          : 'border-white/90 bg-white/85 opacity-95 hover:opacity-100 hover:border-indigo-200'
      )}
      onClick={onClick}
    >
      <div className="flex items-start gap-3.5">
        <div
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
            meta.bgClass,
            meta.iconClass
          )}
        >
          <Icon className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className={cn('text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full', meta.badgeClass)}>
                {meta.category}
              </span>
              <p className={cn('text-sm', !notif.read ? 'font-bold text-[#0F172A]' : 'font-semibold text-[#1E293B]')}>
                {notif.title}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#64748B] font-medium tabular-nums">{formatDate(notif.time)}</span>
              {!notif.read && (
                <span className="inline-block w-2 h-2 rounded-full bg-[#2563EB]" title="Unread" />
              )}
            </div>
          </div>
          <p className="text-xs sm:text-sm text-[#475569] leading-relaxed mt-0.5">{notif.message}</p>
        </div>
      </div>
    </Card>
  );
}

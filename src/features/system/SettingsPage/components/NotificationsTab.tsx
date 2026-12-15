"use client";

import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Bell, Award, Target, Flame, CheckSquare, MessageSquare,
  Clock, ShieldAlert, CreditCard, Sparkles, Save, Check,
} from 'lucide-react';
import { Card, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/cn';

interface NotificationSetting {
  id: string;
  label: string;
  desc: string;
  defaultState: boolean;
  icon: React.ComponentType<{ className?: string }>;
}

const CAREER_SETTINGS: NotificationSetting[] = [
  {
    id: 'weekly_digest',
    label: 'Weekly Career Digest',
    desc: 'Comprehensive summary of tests completed, readiness score changes, and top strengths.',
    defaultState: true,
    icon: Award,
  },
  {
    id: 'roadmap_updates',
    label: 'Curriculum & Roadmap Unlocks',
    desc: 'Instant alert when new curriculum topics, projects, or next test stages unlock.',
    defaultState: true,
    icon: Target,
  },
  {
    id: 'streak_alerts',
    label: 'Streak Protection Alert',
    desc: 'Notification when your daily learning streak is at risk of expiring before midnight.',
    defaultState: true,
    icon: Flame,
  },
];

const ASSESSMENT_SETTINGS: NotificationSetting[] = [
  {
    id: 'skill_test_results',
    label: 'Skill Test Scoring Ready',
    desc: 'Immediate notification when automated skill assessment and benchmark scoring completes.',
    defaultState: true,
    icon: CheckSquare,
  },
  {
    id: 'interview_feedback',
    label: 'AI Interview Evaluation Report',
    desc: 'Detailed scorecard and improvement tips ready after completing a mock interview.',
    defaultState: true,
    icon: MessageSquare,
  },
  {
    id: 'practice_reminders',
    label: 'Daily Practice Reminders',
    desc: 'A gentle morning nudge to complete a 5-minute skill drill and keep momentum.',
    defaultState: false,
    icon: Clock,
  },
];

const SECURITY_SETTINGS: NotificationSetting[] = [
  {
    id: 'security_alerts',
    label: 'Security & Login Alerts',
    desc: 'Immediate email when a new device signs in or when your password is changed.',
    defaultState: true,
    icon: ShieldAlert,
  },
  {
    id: 'billing_notices',
    label: 'Subscription & Invoices',
    desc: 'Payment receipts, renewal confirmations, and usage quota warnings.',
    defaultState: true,
    icon: CreditCard,
  },
  {
    id: 'product_updates',
    label: 'New AI Features & Updates',
    desc: 'Occasional announcements of major new tools, questions, and learning tracks.',
    defaultState: true,
    icon: Sparkles,
  },
];

function LuxuryToggle({
  checked,
  onChange,
  ariaLabel,
}: {
  checked: boolean;
  onChange: (val: boolean) => void;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-all duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-indigo-500/35 focus:ring-offset-2',
        checked ? 'bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7]' : 'bg-indigo-100'
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out',
          checked ? 'translate-x-5' : 'translate-x-0'
        )}
      />
    </button>
  );
}

export function NotificationsTab() {
  // Initialize state with defaults
  const [preferences, setPreferences] = useState<Record<string, boolean>>(() => {
    const all = [...CAREER_SETTINGS, ...ASSESSMENT_SETTINGS, ...SECURITY_SETTINGS];
    const map: Record<string, boolean> = {};
    for (const s of all) {
      map[s.id] = s.defaultState;
    }
    return map;
  });

  const [saving, setSaving] = useState(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
  }, []);

  const toggle = (id: string, val: boolean) => {
    setPreferences((prev) => ({ ...prev, [id]: val }));
  };

  const handleSave = () => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    setSaving(true);
    saveTimerRef.current = setTimeout(() => {
      saveTimerRef.current = null;
      setSaving(false);
      toast.success('Notification preferences updated successfully!');
    }, 600);
  };

  const handleUnsubscribeMarketing = () => {
    setPreferences((prev) => ({
      ...prev,
      weekly_digest: false,
      practice_reminders: false,
      product_updates: false,
    }));
    toast('Unsubscribed from optional marketing and digest emails', { icon: '🔕' });
  };

  const renderSection = (
    title: string,
    subtitle: string,
    badgeText: string,
    badgeColor: "accent" | "green" | "yellow" | "red" | "blue" | "gray",
    items: NotificationSetting[]
  ) => (
    <Card className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
      <div className="flex items-center justify-between pb-4 border-b border-indigo-100/70">
        <div>
          <CardTitle className="text-base font-extrabold text-[#0F172A]">{title}</CardTitle>
          <p className="text-xs text-[#475569]">{subtitle}</p>
        </div>
        <Badge color={badgeColor} size="xs">{badgeText}</Badge>
      </div>

      <div className="mt-4 divide-y divide-indigo-100/60">
        {items.map((item) => {
          const Icon = item.icon;
          const isChecked = Boolean(preferences[item.id]);
          return (
            <div
              key={item.id}
              className="flex items-start sm:items-center justify-between gap-4 py-3.5 hover:bg-indigo-50/35 rounded-2xl px-2.5 transition-colors"
            >
              <div className="flex items-start gap-3 min-w-0">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-[#2563EB] mt-0.5 sm:mt-0">
                  <Icon className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-bold text-[#0F172A]">{item.label}</p>
                  <p className="text-xs text-[#475569] leading-relaxed">{item.desc}</p>
                </div>
              </div>
              <div className="shrink-0 pt-1 sm:pt-0">
                <LuxuryToggle
                  checked={isChecked}
                  onChange={(val) => toggle(item.id, val)}
                  ariaLabel={`Toggle ${item.label}`}
                />
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );

  return (
    <div className="space-y-5">
      {/* Overview Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-[20px] border border-indigo-100/80 bg-gradient-to-br from-indigo-50/90 via-purple-50/75 to-white/95 p-5 shadow-xs">
        <div className="flex items-start gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] to-[#6D28D9] text-white shadow-sm">
            <Bell className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-sm font-extrabold text-[#0F172A]">Email &amp; Notification Channels</h3>
            <p className="text-xs text-[#475569] mt-0.5">
              Customize how and when you receive career milestones, assessment scores, and security alerts.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="gradient"
            size="sm"
            pill
            onClick={handleSave}
            isLoading={saving}
            icon={Save}
          >
            Save Preferences
          </Button>
        </div>
      </div>

      {/* Career Milestones */}
      {renderSection(
        'Career Progress & Milestone Digest',
        'Summaries of weekly activity, achievements, and roadmap progression',
        'Career Hub',
        'blue',
        CAREER_SETTINGS
      )}

      {/* Assessment & Skill Alerts */}
      {renderSection(
        'Skill Assessment & Interview Alerts',
        'Real-time notifications for automated tests and AI interview results',
        'Evaluation',
        'green',
        ASSESSMENT_SETTINGS
      )}

      {/* Security & System Notifications */}
      {renderSection(
        'Security, Invoices & Platform Updates',
        'Critical account notices, receipts, and important platform announcements',
        'Essential',
        'gray',
        SECURITY_SETTINGS
      )}

      {/* Bottom Actions */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
        <Button
          variant="secondary"
          size="sm"
          pill
          onClick={handleUnsubscribeMarketing}
        >
          Unsubscribe from Non-Essential Digests
        </Button>
        <div className="flex items-center gap-2 text-xs text-[#64748B]">
          <Check className="h-3.5 w-3.5 text-[#2563EB]" />
          <span>Security alerts stay active to protect your account.</span>
        </div>
      </div>
    </div>
  );
}

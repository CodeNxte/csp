"use client";

import { useState } from 'react';
import { useQueryParams } from '@/hooks/useQueryParams';
import { User, Shield, Bell, Lock, CreditCard, Settings2, AudioLines } from 'lucide-react';
import { PageWrapper } from '@/components/layout/PageWrapper';
import { ProfileTab } from '@/features/system/SettingsPage/components/ProfileTab';
import { AccountTab } from '@/features/system/SettingsPage/components/AccountTab';
import { NotificationsTab } from '@/features/system/SettingsPage/components/NotificationsTab';
import { BillingTab } from '@/features/system/SettingsPage/components/BillingTab';
import { PrivacyTab } from '@/features/system/SettingsPage/components/PrivacyTab';
import { VoiceTab } from '@/features/system/SettingsPage/components/VoiceTab';
import { cn } from '@/lib/cn';

const SETTINGS_TABS = [
  { id: 'profile', label: 'Profile', desc: 'Personal details, target role & existing skills', icon: User },
  { id: 'voice', label: 'AI Voice Settings', desc: "Pick Sphere's voice (8 official voices)", icon: AudioLines },
  { id: 'account', label: 'Account & Security', desc: 'Credentials, password & authentication', icon: Shield },
  { id: 'notifications', label: 'Notifications', desc: 'Email alerts & digest preferences', icon: Bell },
  { id: 'billing', label: 'Billing & Plan', desc: 'Subscription, usage meters & invoices', icon: CreditCard },
  { id: 'privacy', label: 'Privacy & Data', desc: 'Data export & privacy controls', icon: Lock },
];

const TAB_IDS = new Set(SETTINGS_TABS.map((t) => t.id));

export default function SettingsPage() {
  const [searchParams, setSearchParams] = useQueryParams();
  const paramTab = searchParams.get('tab');
  const [localTab, setLocalTab] = useState<string | null>(null);
  const activeTab = (paramTab && TAB_IDS.has(paramTab) ? paramTab : localTab) || 'profile';
  const active = SETTINGS_TABS.find((t) => t.id === activeTab) ?? SETTINGS_TABS[0];

  const changeTab = (id: string) => {
    setLocalTab(id);
    setSearchParams(id === 'profile' ? {} : { tab: id }, { replace: true });
  };

  return (
    <PageWrapper
      title={
        <span className="inline-flex items-center gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2563EB] via-[#6D28D9] to-[#C026D3] text-white shadow-md shadow-indigo-500/20">
            <Settings2 className="h-5 w-5" aria-hidden />
          </span>
          <span>Settings &amp; Workspace Hub</span>
        </span>
      }
      subtitle="Manage your profile, career goals, AI voice, notifications, subscription, and security."
      breadcrumbs={[
        { label: "Settings", onClick: () => changeTab("profile") },
        ...(activeTab !== "profile" ? [{ label: active.label }] : []),
      ]}
      actions={
        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-indigo-50/90 px-4 py-1.5 text-xs font-bold text-[#4F46E5]">
          <Settings2 className="h-3.5 w-3.5 text-[#2563EB]" />
          <span>{active.label}</span>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Horizontal Frosted Pill Tab Bar */}
        <div className="rounded-full border border-indigo-100/80 bg-white/85 backdrop-blur-md p-1.5 shadow-[0_6px_24px_rgba(99,102,241,0.06)] overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1 min-w-max">
            {SETTINGS_TABS.map((t) => {
              const Icon = t.icon;
              const isActive = t.id === activeTab;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => changeTab(t.id)}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer",
                    isActive
                      ? "bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white shadow-md shadow-indigo-500/20"
                      : "text-[#475569] hover:text-[#0F172A] hover:bg-indigo-50/70"
                  )}
                >
                  <Icon className={cn("h-4 w-4 shrink-0", isActive ? "text-white" : "text-[#2563EB]")} />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Frosted Settings Container */}
        <div className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-6 sm:p-8 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-indigo-100/70 pb-5">
            <div className="flex items-center gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white shadow-sm">
                {(() => {
                  const Icon = active.icon;
                  return <Icon className="h-5 w-5" />;
                })()}
              </span>
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-[#0F172A]">{active.label}</h2>
                <p className="text-xs sm:text-sm text-[#475569]">{active.desc}</p>
              </div>
            </div>
          </div>

          <div>
            {activeTab === 'profile' && <ProfileTab />}
            {activeTab === 'voice' && <VoiceTab />}
            {activeTab === 'account' && <AccountTab />}
            {activeTab === 'notifications' && <NotificationsTab />}
            {activeTab === 'billing' && <BillingTab />}
            {activeTab === 'privacy' && <PrivacyTab />}
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}

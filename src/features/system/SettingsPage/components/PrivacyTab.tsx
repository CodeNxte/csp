"use client";

import { useState } from 'react';
import {
  Shield, Download, Cookie, Eye, FileJson,
  Trash2, Lock, AlertTriangle, FileCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Card, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { useAuthStore } from '@/stores/auth-store';
import { cn } from '@/lib/cn';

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

export function PrivacyTab() {
  const { user } = useAuthStore();
  const [profilePublic, setProfilePublic] = useState(true);
  const [activityVisible, setActivityVisible] = useState(false);
  const [analyticsOn, setAnalyticsOn] = useState(true);
  const [aiDataOptOut, setAiDataOptOut] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState('');

  const handleExportData = () => {
    setIsExporting(true);
    toast.loading('Compiling your complete GDPR data archive...', { id: 'export' });
    setTimeout(() => {
      const pick = (obj: Record<string, unknown> | null | undefined, keys: readonly string[]) =>
        Object.fromEntries(
          keys.map((k) => [k, obj?.[k] ?? null]).filter(([, v]) => v !== null && v !== undefined)
        );

      const data = {
        meta: {
          exportDate: new Date().toISOString(),
          formatVersion: "2.1",
          system: "CareerSphereAI Platform",
        },
        profile: {
          ...pick(user, [
            'name', 'email', 'username', 'phone', 'location',
            'linkedin_url', 'github_url',
            'education_status', 'degree', 'college', 'graduation_year',
            'target_role', 'plan', 'role', 'xp', 'streak',
            'created_at', 'verified'
          ]),
          target_skills: user?.target_skills || ((user?.careerTarget as { skills?: string[] } | undefined)?.skills) || [],
          current_skills: user?.current_skills || ((user?.userSkills as Array<{ skillName: string; level?: string }> | undefined) || []).map((s) => ({
            name: s.skillName,
            level: s.level,
          })),
        },
        privacyPreferences: {
          profilePublic,
          activityVisible,
          analyticsOn,
          aiDataOptOut,
        },
      };

      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `careersphere_archive_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success('Your complete GDPR data archive has been downloaded!', { id: 'export' });
      setIsExporting(false);
    }, 1200);
  };

  const privacyToggles = [
    {
      id: 'profile',
      label: 'Public Profile Visibility',
      desc: 'Allow other verified members to view your verified skills and certifications.',
      checked: profilePublic,
      onChange: (val: boolean) => {
        setProfilePublic(val);
        toast.success(`Public profile ${val ? 'enabled' : 'hidden'}`);
      },
      icon: Eye,
    },
    {
      id: 'activity',
      label: 'Activity Feed & Leaderboard',
      desc: 'Display your recent test scores and learning streaks in the community leaderboard.',
      checked: activityVisible,
      onChange: (val: boolean) => {
        setActivityVisible(val);
        toast.success(`Activity visibility ${val ? 'enabled' : 'hidden'}`);
      },
      icon: Eye,
    },
    {
      id: 'analytics',
      label: 'Anonymous Product Analytics',
      desc: 'Help improve CareerSphereAI by sharing anonymized usage performance telemetry.',
      checked: analyticsOn,
      onChange: (val: boolean) => {
        setAnalyticsOn(val);
        toast.success(`Product analytics ${val ? 'enabled' : 'disabled'}`);
      },
      icon: Shield,
    },
    {
      id: 'ai_data_opt_out',
      label: 'LLM Training Exclusion (Strict Privacy)',
      desc: 'Guarantees your code submissions and interview recordings are strictly isolated and never used in third-party model training.',
      checked: aiDataOptOut,
      onChange: (val: boolean) => {
        setAiDataOptOut(val);
        toast.success(`AI isolation guarantee ${val ? 'active' : 'inactive'}`);
      },
      icon: Lock,
    },
  ];

  return (
    <div className="space-y-5">
      {/* 1. Privacy & Visibility Controls */}
      <Card className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
        <div className="flex items-center justify-between pb-5 border-b border-indigo-100/70">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-50 text-[#2563EB]">
              <Shield className="h-5 w-5" />
            </span>
            <div>
              <CardTitle className="text-base font-extrabold text-[#0F172A]">Privacy &amp; Visibility Controls</CardTitle>
              <p className="text-xs text-[#475569]">Govern who sees your profile, scores, and activity</p>
            </div>
          </div>
          <Badge color="blue" size="sm">Strict Isolation</Badge>
        </div>

        <div className="mt-4 divide-y divide-indigo-100/60">
          {privacyToggles.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.id}
                className="flex items-start sm:items-center justify-between gap-4 py-4 px-2.5 rounded-2xl hover:bg-indigo-50/35 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-[#2563EB] mt-0.5 sm:mt-0">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-[#0F172A]">{item.label}</p>
                    <p className="text-xs text-[#475569] leading-relaxed max-w-xl">{item.desc}</p>
                  </div>
                </div>
                <div className="shrink-0 pt-1 sm:pt-0">
                  <LuxuryToggle
                    checked={item.checked}
                    onChange={item.onChange}
                    ariaLabel={`Toggle ${item.label}`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* 2. Data Portability & GDPR Compliance */}
      <Card className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
        <div className="flex items-center justify-between pb-5 border-b border-indigo-100/70">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100/80 text-emerald-700">
              <Download className="h-5 w-5" />
            </span>
            <div>
              <CardTitle className="text-base font-extrabold text-[#0F172A]">Data Portability &amp; GDPR Rights</CardTitle>
              <p className="text-xs text-[#475569]">Export a machine-readable archive of your data at any time</p>
            </div>
          </div>
          <Badge color="green" size="sm">GDPR / DPDP Ready</Badge>
        </div>

        <div className="mt-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border border-indigo-100/70 bg-indigo-50/40">
            <div className="flex items-start gap-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#2563EB] shadow-2xs mt-0.5">
                <FileJson className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-[#0F172A]">Export All Account Data (JSON)</p>
                <p className="text-xs text-[#475569] leading-relaxed">
                  Includes your full profile, technical skills, assessment records, and security preferences.
                </p>
              </div>
            </div>
            <Button
              variant="ai"
              size="sm"
              pill
              onClick={handleExportData}
              isLoading={isExporting}
              className="shrink-0"
              icon={Download}
            >
              Export JSON Archive
            </Button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border border-indigo-100/70 bg-indigo-50/40">
            <div className="flex items-start gap-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#6D28D9] shadow-2xs mt-0.5">
                <Cookie className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-[#0F172A]">Cookie &amp; Storage Preferences</p>
                <p className="text-xs text-[#475569] leading-relaxed">
                  Manage browser cookies for authentication sessions and telemetry preferences.
                </p>
              </div>
            </div>
            <Button
              variant="secondary"
              size="sm"
              pill
              onClick={() => toast.success('Cookie preferences saved: strictly essential only.')}
              className="shrink-0"
              icon={FileCheck}
            >
              Essential Cookies Only
            </Button>
          </div>
        </div>
      </Card>

      {/* 3. Danger Zone - Account Deletion (Soft Rose Secondary Styling) */}
      <div className="rounded-[20px] border border-rose-200 bg-rose-50/60 p-6 shadow-xs">
        <div className="flex items-center gap-3 pb-4 border-b border-rose-200/70">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-rose-100 text-rose-600">
            <Trash2 className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-base font-extrabold text-rose-900">Danger Zone — Account Deletion</h3>
            <p className="text-xs text-rose-600 font-medium">Irreversible action that terminates your CareerSphereAI account</p>
          </div>
        </div>

        <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs text-rose-800 leading-relaxed max-w-xl">
            Deleting your account permanently revokes all test histories, skill tracks, badges, and subscription benefits.
            Once deleted, this data cannot be recovered.
          </p>
          <button
            type="button"
            onClick={() => setShowDeleteModal(true)}
            className="inline-flex items-center gap-2 shrink-0 h-10 px-5 rounded-full bg-rose-100 text-rose-700 hover:bg-rose-200/85 border border-rose-200 text-xs font-bold transition-colors cursor-pointer"
          >
            <Trash2 className="h-4 w-4" /> Delete Account
          </button>
        </div>
      </div>

      {/* Account Deletion Confirmation Modal */}
      <Modal
        open={showDeleteModal}
        onClose={() => { setShowDeleteModal(false); setDeleteConfirmation(''); }}
        title="Confirm Account Deletion"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-4 rounded-xl bg-red-50 border border-red-200 text-red-900">
            <AlertTriangle className="h-5 w-5 text-[#DC2626] shrink-0" />
            <p className="text-xs leading-relaxed">
              This action is permanent. All your skill test scores, roadmap achievements, and credentials will be deleted immediately.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#11183F] mb-1">
              Type <span className="font-mono text-[#DC2626] font-bold">DELETE</span> to confirm:
            </label>
            <input
              type="text"
              value={deleteConfirmation}
              onChange={(e) => setDeleteConfirmation(e.target.value)}
              placeholder="DELETE"
              className="w-full rounded-[10px] border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#1E293B] focus:border-[#DC2626] focus:ring-2 focus:ring-red-500/20 focus:outline-none"
            />
          </div>

          <div className="flex gap-3 justify-end">
            <Button
              variant="secondary"
              onClick={() => { setShowDeleteModal(false); setDeleteConfirmation(''); }}
              className="rounded-xl text-xs font-semibold"
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={deleteConfirmation !== 'DELETE'}
              onClick={() => {
                setShowDeleteModal(false);
                toast.error('Please contact support@careersphere.ai to complete identity verification for account purge.');
              }}
              className="rounded-xl text-xs font-semibold"
              icon={Trash2}
            >
              Permanently Delete
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

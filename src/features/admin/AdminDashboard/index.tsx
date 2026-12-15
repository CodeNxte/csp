"use client";
import { useState, type ComponentType } from 'react';
import { useQueryParams } from '@/hooks/useQueryParams';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '@/lib/cn';
import { useAuthStore } from '@/stores/auth-store';
import dynamic from 'next/dynamic';
import { GlobalLoader } from '@/components/shared/GlobalLoader';
import AdminSidebar from '@/features/admin/AdminDashboard/components/AdminSidebar';
import AdminTopbar from '@/features/admin/AdminDashboard/components/AdminTopbar';

const panelLoader = () => <GlobalLoader variant="section" label="Loading panel…" />;

const DashboardPanel = dynamic(() => import('@/features/admin/AdminDashboard/components/DashboardPanel'), {
  loading: panelLoader,
  ssr: false,
});
const UsersPanel = dynamic(() => import('@/features/admin/AdminDashboard/components/UsersPanel'), {
  loading: panelLoader,
  ssr: false,
});
const BannedUsersPanel = dynamic(() => import('@/features/admin/AdminDashboard/components/BannedUsersPanel'), {
  loading: panelLoader,
  ssr: false,
});
const AssessmentsPanel = dynamic(() => import('@/features/admin/AdminDashboard/components/AssessmentsPanel'), {
  loading: panelLoader,
  ssr: false,
});
const ActivityPanel = dynamic(() => import('@/features/admin/AdminDashboard/components/ActivityPanel'), {
  loading: panelLoader,
  ssr: false,
});
const QuestionAnalyticsPanel = dynamic(() => import('@/features/admin/AdminDashboard/components/QuestionAnalyticsPanel'), {
  loading: panelLoader,
  ssr: false,
});
const LeaderboardPanel = dynamic(() => import('@/features/admin/AdminDashboard/components/LeaderboardPanel'), {
  loading: panelLoader,
  ssr: false,
});
const ReferralsPanel = dynamic(() => import('@/features/admin/AdminDashboard/components/ReferralsPanel'), {
  loading: panelLoader,
  ssr: false,
});
const AnalyticsPanel = dynamic(() => import('@/features/admin/AdminDashboard/components/AnalyticsPanel'), {
  loading: panelLoader,
  ssr: false,
});
const VocabularyPanel = dynamic(() => import('@/features/admin/AdminDashboard/components/VocabularyPanel'), {
  loading: panelLoader,
  ssr: false,
});
const AptitudePanel = dynamic(() => import('@/features/admin/AdminDashboard/components/AptitudePanel'), {
  loading: panelLoader,
  ssr: false,
});
const SkillTestsPanel = dynamic(() => import('@/features/admin/AdminDashboard/components/SkillTestsPanel'), {
  loading: panelLoader,
  ssr: false,
});
const QuestionGenCenterPanel = dynamic(() => import('@/features/admin/AdminDashboard/components/QuestionGenCenterPanel'), {
  loading: panelLoader,
  ssr: false,
});
const TopicsPanel = dynamic(() => import('@/features/admin/AdminDashboard/components/TopicsPanel'), {
  loading: panelLoader,
  ssr: false,
});
const RolesPanel = dynamic(() => import('@/features/admin/AdminDashboard/components/RolesPanel'), {
  loading: panelLoader,
  ssr: false,
});
const ChallengesPanel = dynamic(() => import('@/features/admin/AdminDashboard/components/ChallengesPanel'), {
  loading: panelLoader,
  ssr: false,
});
const InterviewPanel = dynamic(() => import('@/features/admin/AdminDashboard/components/InterviewPanel'), {
  loading: panelLoader,
  ssr: false,
});
const SpeedDrillsPanel = dynamic(() => import('@/features/admin/AdminDashboard/components/SpeedDrillsPanel'), {
  loading: panelLoader,
  ssr: false,
});
const SpeakingMockPanel = dynamic(() => import('@/features/admin/AdminDashboard/components/SpeakingMockPanel'), {
  loading: panelLoader,
  ssr: false,
});
const AchievementsPanel = dynamic(() => import('@/features/admin/AdminDashboard/components/AchievementsPanel'), {
  loading: panelLoader,
  ssr: false,
});
const ResumeTemplateDesignerPanel = dynamic(() => import('@/features/admin/AdminDashboard/components/ResumeTemplateDesignerPanel'), {
  loading: panelLoader,
  ssr: false,
});
const AIPromptsPanel = dynamic(() => import('@/features/admin/AdminDashboard/components/AIPromptsPanel'), {
  loading: panelLoader,
  ssr: false,
});
const BroadcastPanel = dynamic(() => import('@/features/admin/AdminDashboard/components/BroadcastPanel'), {
  loading: panelLoader,
  ssr: false,
});
const EmailTemplatesPanel = dynamic(() => import('@/features/admin/AdminDashboard/components/EmailTemplatesPanel'), {
  loading: panelLoader,
  ssr: false,
});
const NotificationTemplatesPanel = dynamic(() => import('@/features/admin/AdminDashboard/components/NotificationTemplatesPanel'), {
  loading: panelLoader,
  ssr: false,
});
const EmailDeliveriesPanel = dynamic(() => import('@/features/admin/AdminDashboard/components/EmailDeliveriesPanel'), {
  loading: panelLoader,
  ssr: false,
});
const CampaignsPanel = dynamic(() => import('@/features/admin/AdminDashboard/components/CampaignsPanel'), {
  loading: panelLoader,
  ssr: false,
});
const AuditPanel = dynamic(() => import('@/features/admin/AdminDashboard/components/AuditPanel'), {
  loading: panelLoader,
  ssr: false,
});
const SettingsPanel = dynamic(() => import('@/features/admin/AdminDashboard/components/SettingsPanel'), {
  loading: panelLoader,
  ssr: false,
});
const ErrorLogsPanel = dynamic(() => import('@/features/admin/AdminDashboard/components/ErrorLogsPanel'), {
  loading: panelLoader,
  ssr: false,
});
const AiTracesPanel = dynamic(() => import('@/features/admin/AdminDashboard/components/AiTracesPanel'), {
  loading: panelLoader,
  ssr: false,
});
const MentorSupportPanel = dynamic(() => import('@/features/admin/AdminDashboard/components/MentorSupportPanel'), {
  loading: panelLoader,
  ssr: false,
});
import { ADMIN_TABS, tabsForRole } from '@/features/admin/AdminDashboard/components/adminData';
import type { AdminPanelProps } from '@/features/admin/AdminDashboard/components/crmData';

/**
 * Panels all accept the same optional drill-down props, so a single
 * `ComponentType<AdminPanelProps>` entry type is both accurate and the reason
 * the union does not need narrowing at the call site.
 */
const PANELS: Record<string, ComponentType<AdminPanelProps>> = {
  dashboard:        DashboardPanel,
  users:            UsersPanel,
  bannedUsers:      BannedUsersPanel,
  assessments:      AssessmentsPanel,
  activity:         ActivityPanel,
  questionAnalytics: QuestionAnalyticsPanel,
  leaderboard:      LeaderboardPanel,
  referrals:        ReferralsPanel,
  analytics:        AnalyticsPanel,
  vocabulary:       VocabularyPanel,
  aptitude:         AptitudePanel,
  skillTests:       SkillTestsPanel,
  questionGen:      QuestionGenCenterPanel,
  topics:           TopicsPanel,
  roles:            RolesPanel,
  challenges:       ChallengesPanel,
  interview:        InterviewPanel,
  speedDrills:      SpeedDrillsPanel,
  speakingMock:     SpeakingMockPanel,
  achievements:     AchievementsPanel,
  resumeTemplates:  ResumeTemplateDesignerPanel,
  prompts:          AIPromptsPanel,
  broadcast:        BroadcastPanel,
  emailTemplates:   EmailTemplatesPanel,
  notificationTemplates: NotificationTemplatesPanel,
  emailDeliveries:  EmailDeliveriesPanel,
  campaigns:        CampaignsPanel,
  audit:            AuditPanel,
  'error-logs':     ErrorLogsPanel,
  'ai-traces':      AiTracesPanel,
  settings:         SettingsPanel,
  mentorSupport:    MentorSupportPanel,
};

export default function AdminDashboard() {
  const [params, setParams] = useQueryParams();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<number | string | null>(null);
  const role = useAuthStore((s) => s.user?.role);

  // Least-privilege navigation: tabs whose backing APIs are full-admin-only
  // are not offered to content_admin. The server-side guards on each route
  // remain the real enforcement.
  const allowedTabs = tabsForRole(role);

  const rawTab = params.get('tab');
  // Narrow the `?tab=` query value to a tab this role may actually open,
  // defaulting to the overview. A full-admin tab requested by a content_admin
  // falls back rather than rendering a 403 panel.
  const isKnown = ADMIN_TABS.some((t) => t.id === rawTab);
  const isAllowed = allowedTabs.some((t) => t.id === rawTab);
  const activeTab: string = isKnown && isAllowed ? (rawTab as string) : 'dashboard';
  const ActivePanel = PANELS[activeTab];

  const onSelectTab = (id: string) => { setSelectedUserId(null); setParams({ tab: id }, { replace: true }); };

  /* Drill-down navigation: dashboard KPIs → filtered panels → individual users */
  const handleNavigate = (tab: string, userId: number | string | null = null) => {
    setSelectedUserId(userId);
    setParams({ tab }, { replace: false });
  };

  return (
    <div className="relative h-dvh max-h-dvh w-full bg-[#F5F7FF] overflow-hidden flex">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 bg-[url('/image.png')] bg-cover bg-center bg-no-repeat"
      />
      <div aria-hidden className="pointer-events-none fixed inset-0 z-0 bg-[#F5F7FF]/20" />
      <AdminSidebar
        activeTab={activeTab}
        onSelectTab={onSelectTab}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        tabs={allowedTabs}
      />

      <div className="relative z-10 flex-1 flex flex-col h-dvh max-h-dvh overflow-hidden transition-all duration-300" style={{ marginLeft: undefined }}>
        <div className={cn(
          'transition-all duration-300 shrink-0',
          sidebarCollapsed ? 'lg:ml-[72px]' : 'lg:ml-[252px]'
        )}>
          <AdminTopbar activeTab={activeTab} onOpenMobile={() => setMobileOpen(true)} />
        </div>
        <main
          className={cn(
            'flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 transition-all duration-300 overscroll-contain',
            sidebarCollapsed ? 'lg:ml-[72px]' : 'lg:ml-[252px]'
          )}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab + (selectedUserId ? `-${selectedUserId}` : '')}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className="max-w-[1400px] mx-auto"
            >
              {ActivePanel ? (
                <ActivePanel
                  /* CRM drill-down props (ignored by panels that don't use them) */
                  onNavigate={handleNavigate}
                  onSelectUser={(uid) => handleNavigate('users', uid)}
                  selectedUserId={selectedUserId}
                  onClearUser={() => setSelectedUserId(null)}
                />
              ) : null}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}

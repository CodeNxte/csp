"use client";
import {
  LayoutDashboard, Sparkles, ScrollText, Settings,
  UserCog, ClipboardCheck, Activity, BookA, HelpCircle,
  ListTree, BriefcaseBusiness, BarChart3, Trophy, Zap,
  CalendarDays, Mic, Award, AlertTriangle, MessagesSquare,
  Mail, BellRing, Inbox, Megaphone, FileUser, LineChart, Send,
  ClipboardList, MessageSquare, Ban, Cpu, Gift, AudioWaveform,
  type LucideIcon,
} from "lucide-react";

export type AdminGroup = "CRM" | "Content" | "Operations";

export interface AdminTab {
  id: string;
  label: string;
  icon: LucideIcon;
  group: AdminGroup;
  /** Count/status pill shown in the sidebar; omitted when absent. */
  badge?: string | number;
  /**
   * Minimum role for this tab. Omitted = every admin role (including
   * `content_admin`). `"full"` = admin/super_admin only.
   * This mirrors the server-side guard of the backing API route; the server
   * check is authoritative, this only avoids rendering panels that would 403.
   */
  minRole?: "full";
}

/* Admin navigation tabs - grouped for the sidebar. */
export const ADMIN_TABS: AdminTab[] = [
  // CRM / Monitoring
  { id: "dashboard",          label: "Dashboard",          icon: LayoutDashboard,    group: "CRM", minRole: "full" },
  { id: "users",              label: "Users",              icon: UserCog,            group: "CRM", minRole: "full" },
  { id: "bannedUsers",        label: "Banned Users",       icon: Ban,                group: "CRM", minRole: "full" },
  { id: "assessments",        label: "Assessments",        icon: ClipboardCheck,     group: "CRM", minRole: "full" },
  { id: "activity",           label: "Activity",           icon: Activity,           group: "CRM", minRole: "full" },
  { id: "questionAnalytics",  label: "Question Analytics", icon: BarChart3,          group: "CRM", minRole: "full" },
  { id: "leaderboard",        label: "Leaderboard",        icon: Trophy,             group: "CRM", minRole: "full" },
  { id: "referrals",          label: "Referrals",          icon: Gift,               group: "CRM", minRole: "full" },
  { id: "analytics",          label: "Analytics",          icon: LineChart,          group: "CRM", minRole: "full" },

  // Content
  { id: "vocabulary",         label: "Vocabulary",         icon: BookA,              group: "Content" },
  { id: "aptitude",           label: "Aptitude MCQ",       icon: HelpCircle,         group: "Content" },
  { id: "skillTests",         label: "Skill Tests",        icon: ClipboardList,      group: "Content" },
  { id: "questionGen",        label: "Question Gen Center", icon: Cpu,               group: "Content", minRole: "full" },
  { id: "topics",             label: "Aptitude Topics",    icon: ListTree,           group: "Content" },
  { id: "roles",              label: "Roles (Skills)",     icon: BriefcaseBusiness,  group: "Content" },
  { id: "challenges",         label: "Daily Challenge",    icon: CalendarDays,       group: "Content" },
  { id: "interview",          label: "Interview Studio",   icon: Mic,                group: "Content" },
  { id: "speedDrills",        label: "Speed Drills",       icon: Zap,                group: "Content" },
  { id: "speakingMock",       label: "Speaking Mock",      icon: MessagesSquare,     group: "Content" },
  { id: "achievements",       label: "Achievements",       icon: Award,              group: "Content" },
  { id: "resumeTemplates",    label: "Resume Templates",   icon: FileUser,           group: "Content", minRole: "full" },

  // Operations
  { id: "prompts",            label: "AI Prompts",         icon: Sparkles,           group: "Operations" },
  { id: "broadcast",          label: "Broadcast",          icon: Megaphone,          group: "Operations", minRole: "full" },
  { id: "emailTemplates",     label: "Email Templates",    icon: Mail,               group: "Operations", minRole: "full" },
  { id: "notificationTemplates", label: "Notifications",   icon: BellRing,           group: "Operations", minRole: "full" },
  { id: "emailDeliveries",    label: "Delivery Log",       icon: Inbox,              group: "Operations", minRole: "full" },
  { id: "campaigns",          label: "Email Campaigns",    icon: Send,               group: "Operations", minRole: "full" },
  { id: "audit",              label: "Audit Log",          icon: ScrollText,         group: "Operations", minRole: "full" },
  { id: "error-logs",         label: "Error Logs",         icon: AlertTriangle,      group: "Operations", minRole: "full" },
  { id: "ai-traces",          label: "AI Request Traces",  icon: AudioWaveform,      group: "Operations", minRole: "full" },
  { id: "settings",           label: "Settings",           icon: Settings,           group: "Operations", minRole: "full" },
  { id: "mentorSupport",      label: "Sphere Mentor Support", icon: MessageSquare,   group: "Operations", minRole: "full" },
];

/**
 * Tabs a given role may see. Mirrors the server-side guards: tabs whose
 * backing routes are `isFullAdmin` are hidden from `content_admin`. The
 * server remains authoritative - this only prevents rendering 403 panels.
 */
export function tabsForRole(role?: string | null): AdminTab[] {
  const isFull = role === "admin" || role === "super_admin";
  return ADMIN_TABS.filter((t) => !t.minRole || isFull);
}

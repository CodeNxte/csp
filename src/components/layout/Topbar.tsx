"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Menu,
  X,
  LogOut,
  Pencil,
  Search,
  Flame,
  CheckCheck,
  CreditCard,
  Trophy,
  Gift,
  Bot,
  Sparkles,
  CheckCircle2,
  Info,
  BookOpen,
  Radio,
  Zap,
  ChevronRight,
} from "lucide-react";
import { useUIStore } from "@/stores/ui-store";
import { useAuthStore } from "@/stores/auth-store";
import { useGamifyStore } from "@/stores/gamify-store";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { CommandPalette } from "@/components/ui/CommandPalette";
import { cn } from "@/lib/cn";
import notificationService from "@/services/notification.service";

function formatRelativeTime(dateStr?: string | Date): string {
  if (!dateStr) return "Just now";
  const date = new Date(dateStr);
  const now = new Date();
  const diffSec = Math.floor((now.getTime() - date.getTime()) / 1000);
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function getNotificationIcon(type?: string, title?: string) {
  const t = (type || "").toLowerCase();
  const titleLow = (title || "").toLowerCase();

  if (titleLow.includes("welcome") || t === "welcome") {
    return <Sparkles className="h-4 w-4 text-[#6D28D9]" aria-hidden />;
  }
  if (titleLow.includes("referral") || titleLow.includes("bonus") || t === "referral") {
    return <Gift className="h-4 w-4 text-[#D946EF]" aria-hidden />;
  }
  if (titleLow.includes("aptitude") || t === "aptitude") {
    return <Trophy className="h-4 w-4 text-[#2563EB]" aria-hidden />;
  }
  if (titleLow.includes("vocabulary") || t === "vocabulary") {
    return <BookOpen className="h-4 w-4 text-[#2563EB]" aria-hidden />;
  }
  if (titleLow.includes("speed drill") || t === "speed_drill") {
    return <Zap className="h-4 w-4 text-[#F59E0B]" aria-hidden />;
  }
  if (titleLow.includes("broadcast") || t === "broadcast" || t === "system") {
    return <Radio className="h-4 w-4 text-[#2563EB]" aria-hidden />;
  }
  if (t === "achievement") {
    return <Trophy className="h-4 w-4 text-[#6D28D9]" aria-hidden />;
  }
  if (t === "success") {
    return <CheckCircle2 className="h-4 w-4 text-[#16A34A]" aria-hidden />;
  }
  if (t === "ai") {
    return <Bot className="h-4 w-4 text-[#6D28D9]" aria-hidden />;
  }
  if (t === "warning") {
    return <Info className="h-4 w-4 text-[#F59E0B]" aria-hidden />;
  }
  return <Bell className="h-4 w-4 text-[#64748B]" aria-hidden />;
}

const PAGE_META: Array<[string, string, string]> = [
  ["/dashboard/career-score", "Career Development", "Career Score"],
  ["/career-score", "Career Development", "Career Score"],
  ["/dashboard", "Workspace", "Student Dashboard"],
  ["/ats-scanner", "Resume & Jobs", "ATS Resume Analyzer"],
  ["/ats-check", "Resume & Jobs", "ATS Resume Analyzer"],
  ["/resume", "Resume & Jobs", "Resume Workbench"],
  ["/content", "AI Learning", "AI Content Studio"],
  ["/interviews", "Interview Prep", "Interview Studio"],
  ["/studio", "Interview Prep", "Interview Studio"],
  ["/mentor", "AI Learning", "AI Mentor"],
  ["/roadmaps", "Career Development", "Skill Engine & Roadmaps"],
  ["/skills", "Career Development", "Skill Engine & Roadmaps"],
  ["/tests", "Career Development", "Aptitude & SQL Practice"],
  ["/aptitude", "Career Development", "Aptitude & SQL Practice"],
  ["/voice-practice", "Interview Prep", "Voice Practice"],
  ["/voice", "Interview Prep", "Voice Practice"],
  ["/explorers", "Career Development", "Role Explorer"],
  ["/daily-challenge", "Progress", "Daily Challenge"],
  ["/leaderboard", "Progress", "Leaderboard"],
  ["/billing", "Account", "Billing & Plans"],
  ["/settings", "Account", "Settings"],
  ["/achievements", "Progress", "XP & Achievements"],
  ["/notifications", "Account", "Notifications"],
  ["/refer", "Progress", "Refer & Earn"],
  ["/admin", "Admin", "Admin Dashboard"],
];

function resolvePageMeta(pathname: string): { section: string; title: string } {
  if (!pathname || pathname === "/") return { section: "Workspace", title: "Dashboard" };
  const matched = PAGE_META.find(([path]) => pathname === path || pathname.startsWith(path + "/"));
  if (matched) return { section: matched[1], title: matched[2] };

  const segment = pathname.split("/").filter(Boolean).pop() || "";
  if (!segment) return { section: "Workspace", title: "Dashboard" };
  return {
    section: "Workspace",
    title: segment
      .split("-")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" "),
  };
}

const PROFILE_LINKS = [
  { label: "Edit Profile", path: "/settings?tab=profile", icon: Pencil },
  { label: "Achievements", path: "/achievements", icon: Trophy },
  { label: "Refer & Earn", path: "/refer", icon: Gift },
  { label: "Billing", path: "/settings?tab=billing", icon: CreditCard },
];

export function Topbar() {
  const pathname = usePathname();
  const router = useRouter();
  const unreadCount = useUIStore((s) => s.unreadCount);
  const notifications = useUIStore((s) => s.notifications);
  const setNotifications = useUIStore((s) => s.setNotifications);
  const markRead = useUIStore((s) => s.markRead);
  const markAllRead = useUIStore((s) => s.markAllRead);
  const toggleMobileSidebar = useUIStore((s) => s.toggleMobileSidebar);
  const toggleSidebarCollapse = useUIStore((s) => s.toggleSidebarCollapse);
  const sidebarCollapsed = useUIStore((s) => s.sidebarCollapsed);
  const mobileSidebarOpen = useUIStore((s) => s.mobileSidebarOpen);
  const aiMentorOpen = useUIStore((s) => s.aiMentorOpen);
  const toggleAiMentor = useUIStore((s) => s.toggleAiMentor);
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const xp = useGamifyStore((s) => s.xp);
  const streak = useGamifyStore((s) => s.streak);

  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    void useGamifyStore.getState().refreshProgress();
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllRead();
    } catch {
      /* optimistic */
    }
    markAllRead();
  };

  const handleMarkSingleRead = async (id: number | string) => {
    markRead(id);
    try {
      await notificationService.markRead(Number(id));
    } catch {
      /* optimistic */
    }
  };

  const handleToggleNotif = async () => {
    const willOpen = !notifOpen;
    setNotifOpen(willOpen);
    if (willOpen) {
      try {
        const list = await notificationService.getAll();
        if (Array.isArray(list)) setNotifications(list);
      } catch {
        /* best-effort */
      }
    }
  };

  const { title } = resolvePageMeta(pathname);
  const firstName = user?.name?.trim().split(/\s+/)[0] || "Student";

  return (
    <header className="sticky top-0 z-40 h-14 shrink-0 border-b border-indigo-100/80 bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex h-full w-full max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-5 lg:px-6">
        {/* Left: Sidebar Toggle + Compact Rounded Search Bar matching reference */}
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <button
            type="button"
            onClick={toggleMobileSidebar}
            className="rounded-xl p-1.5 text-[#1E1B4B] hover:text-indigo-700 hover:bg-indigo-50/70 active:scale-95 transition-all lg:hidden cursor-pointer shrink-0"
            aria-label="Toggle mobile menu"
            aria-expanded={mobileSidebarOpen}
          >
            {mobileSidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <button
            type="button"
            onClick={toggleSidebarCollapse}
            className="hidden lg:inline-flex rounded-xl p-1.5 text-[#1E1B4B] hover:text-indigo-700 hover:bg-indigo-50/70 active:scale-95 transition-all cursor-pointer shrink-0"
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <Menu className="h-5 w-5" aria-hidden />
          </button>

          <div className="lg:hidden shrink-0">
            <BrandLogo size="sm" href="/dashboard" showText={false} />
          </div>

          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            aria-label="Search skills, features, or topics"
            className="hidden sm:flex items-center justify-between gap-3 rounded-full border border-indigo-100/90 bg-white/90 backdrop-blur-sm py-1.5 pl-4 pr-3 text-xs text-[#64748B] shadow-2xs transition hover:border-indigo-200 hover:text-indigo-700 w-64 md:w-80 lg:w-96 cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 truncate">
              <Search className="h-3.5 w-3.5 shrink-0 text-indigo-500" aria-hidden />
              <span className="truncate">Search courses, skills, or topics...</span>
            </span>
            <kbd className="hidden md:inline-block rounded-full border border-indigo-100 bg-indigo-50/60 px-2 py-0.5 text-[10px] font-semibold text-indigo-500">
              ⌘K
            </kbd>
          </button>

          <span className="sm:hidden truncate text-xs font-bold text-[#11183F]">{title}</span>
        </div>

        {/* Right: Quick Search Icon (xs), Gamification badge, Bell, AI Mentor, User Pill */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="sm:hidden rounded-[10px] p-1.5 text-[#64748B] hover:bg-[#EFF6FF] hover:text-[#2563EB] cursor-pointer"
            aria-label="Open search"
          >
            <Search className="h-4 w-4" aria-hidden />
          </button>

          <Link
            href="/achievements"
            className="hidden xl:inline-flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-[#FAFBFF] px-2.5 py-1 text-[11px] font-bold text-[#11183F] hover:border-[#C7D9FF] transition-colors"
            title="XP & Streak"
          >
            <Trophy className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden />
            <span className="text-[#6D28D9] tabular-nums">{xp} XP</span>
            <span className="h-3 w-px bg-[#E2E8F0]" />
            <Flame className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden />
            <span className="tabular-nums">{streak}d</span>
          </Link>

          {/* Notifications */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => void handleToggleNotif()}
              className="relative flex h-9 w-9 items-center justify-center rounded-full border border-indigo-100/90 bg-white/90 text-[#1E1B4B] hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-700 transition-all cursor-pointer"
              aria-label="Notifications"
              aria-expanded={notifOpen}
            >
              <Bell className="h-4 w-4" aria-hidden />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#DC2626] px-1 text-[9px] font-bold text-white ring-2 ring-white">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="slide-up absolute right-0 top-full z-50 mt-2 w-80 max-w-[calc(100vw-1.5rem)] max-h-[calc(100dvh-5rem)] flex flex-col overflow-hidden rounded-2xl border border-indigo-100 bg-white/95 backdrop-blur-md shadow-[0_12px_32px_rgba(99,102,241,0.14)] sm:w-96">
                <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#FAFBFF] px-4 py-3">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-[#11183F]">Notifications</p>
                    {unreadCount > 0 && (
                      <span className="rounded-full bg-[#EFF6FF] border border-[#C7D9FF] px-2 py-0.5 text-[10px] font-bold text-[#2563EB]">
                        {unreadCount} new
                      </span>
                    )}
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() => void handleMarkAllRead()}
                      className="flex items-center gap-1 text-[11px] font-semibold text-[#2563EB] hover:underline cursor-pointer"
                    >
                      <CheckCheck className="h-3 w-3" aria-hidden /> Mark all read
                    </button>
                  )}
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-[#EEF2FF]">
                  {notifications.length === 0 ? (
                    <div className="flex flex-col items-center justify-center px-4 py-8 text-center">
                      <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#EFF6FF] border border-[#C7D9FF] text-[#2563EB]">
                        <Bell className="h-5 w-5" />
                      </div>
                      <p className="text-sm font-bold text-[#11183F]">You&apos;re all caught up</p>
                      <p className="mt-1 text-xs text-[#64748B]">No new notifications right now.</p>
                    </div>
                  ) : (
                    notifications.slice(0, 6).map((item) => (
                      <div
                        key={item.id}
                        onClick={() => !item.read && void handleMarkSingleRead(item.id)}
                        className={cn(
                          "flex items-start gap-3 p-3.5 transition-colors cursor-pointer text-left hover:bg-[#FAFBFF]",
                          !item.read ? "bg-[#EFF6FF]/45" : "opacity-80",
                        )}
                      >
                        <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border border-[#E2E8F0] bg-[#FAFBFF]">
                          {getNotificationIcon(item.type as string, item.title as string)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <p className={cn("text-xs truncate", !item.read ? "font-bold text-[#11183F]" : "font-medium text-[#1E293B]")}>
                              {item.title || "Notification"}
                            </p>
                            <span className="shrink-0 text-[10px] text-[#94A3B8] font-medium">
                              {formatRelativeTime(item.createdAt as string)}
                            </span>
                          </div>
                          <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-[#64748B]">
                            {item.message}
                          </p>
                        </div>
                        {!item.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#2563EB]" />}
                      </div>
                    ))
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen(false);
                    router.push("/notifications");
                  }}
                  className="w-full border-t border-[#E2E8F0] bg-[#FAFBFF] py-2.5 text-center text-xs font-semibold text-[#2563EB] transition hover:bg-[#EFF6FF] cursor-pointer"
                >
                  View all notifications
                </button>
              </div>
            )}
          </div>

          {/* AI Mentor Shortcut */}
          <button
            id="ai-mentor-toggle"
            type="button"
            onClick={toggleAiMentor}
            className={cn(
              "relative inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition cursor-pointer border",
              aiMentorOpen
                ? "bg-[linear-gradient(105deg,#8B5CF6_0%,#D946EF_100%)] text-white border-transparent shadow-sm"
                : "bg-[#F5F0FF] text-[#6D28D9] border-[#DDD0FF] hover:border-[#8B5CF6]",
            )}
            aria-label="Open AI Mentor"
            aria-pressed={aiMentorOpen}
            title="AI Mentor"
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span className="hidden md:inline">AI Mentor</span>
          </button>

          {/* User Profile Dropdown matching reference dark circle + Name chevron */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => setProfileOpen((o) => !o)}
              className="flex items-center gap-2 rounded-full border border-indigo-100/90 bg-white/90 backdrop-blur-sm py-1 pl-1 pr-2.5 text-xs font-bold text-[#1E1B4B] transition hover:border-indigo-200 hover:bg-indigo-50/50 cursor-pointer"
              aria-label="Profile menu"
              aria-expanded={profileOpen}
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1E1B4B] text-[11px] font-bold text-white">
                {firstName.charAt(0).toUpperCase()}
              </span>
              <span className="hidden sm:inline max-w-[96px] truncate">{firstName}</span>
              <ChevronRight className={cn("h-3.5 w-3.5 text-[#64748B] transition-transform", profileOpen ? "rotate-90" : "rotate-90")} aria-hidden />
            </button>
            {profileOpen && (
              <div className="slide-up absolute right-0 top-full z-50 mt-2 w-64 max-w-[calc(100vw-1.5rem)] max-h-[calc(100dvh-5rem)] flex flex-col overflow-hidden rounded-2xl border border-indigo-100 bg-white/95 backdrop-blur-md shadow-[0_12px_32px_rgba(99,102,241,0.14)]">
                <div className="border-b border-[#E2E8F0] bg-[#FAFBFF] px-4 py-3">
                  <p className="truncate text-sm font-bold text-[#11183F]">{user?.name || "Student"}</p>
                  <p className="truncate text-xs text-[#64748B]">{user?.email || "Student account"}</p>
                </div>
                <div className="p-1.5 space-y-0.5">
                  {PROFILE_LINKS.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        router.push(item.path);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-xs font-semibold text-[#1E293B] transition hover:bg-[#EFF6FF] hover:text-[#2563EB] cursor-pointer"
                    >
                      <item.icon className="h-4 w-4 text-[#2563EB]" aria-hidden />
                      {item.label}
                    </button>
                  ))}
                  <div className="my-1 h-px bg-[#EEF2FF]" />
                  <button
                    type="button"
                    onClick={() => logout()}
                    className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-xs font-semibold text-[#DC2626] transition hover:bg-[#DC2626]/10 cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" aria-hidden /> Logout
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </header>
  );
}

export default Topbar;

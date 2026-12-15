"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  Home,
  FileText,
  Brain,
  Mic,
  Sparkles,
  PenTool,
  Video,
  Trophy,
  Settings,
  LogOut,
  X,
  Target,
  Users,
  CalendarDays,
  BarChart3,
  Compass,
  Shield,
  ShieldCheck,
  ChevronDown,
  ChevronRight,
  FolderKanban,
  Briefcase,
  TrendingUp,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";
import { useAuthStore } from "@/stores/auth-store";
import { useUIStore } from "@/stores/ui-store";
import { Tooltip } from "@/components/ui/Tooltip";

export interface NavEntry {
  id: string;
  label: string;
  path: string;
  icon: LucideIcon;
  badge?: string;
  isAi?: boolean;
}

export interface NavGroup {
  id: string;
  label: string;
  icon: LucideIcon;
  items: NavEntry[];
}

export const OVERVIEW_ENTRY: NavEntry = {
  id: "overview",
  label: "Overview",
  path: "/dashboard",
  icon: Home,
};

export const NAV_GROUPS: NavGroup[] = [
  {
    id: "career",
    label: "Career Development",
    icon: TrendingUp,
    items: [
      { id: "career-score", label: "Career Score", path: "/career-score", icon: Shield },
      { id: "skills", label: "Skill Engine", path: "/skills", icon: Brain },
      { id: "aptitude", label: "Aptitude Practice", path: "/aptitude", icon: Target },
      { id: "explorers", label: "Role Explorer", path: "/explorers", icon: Compass },
    ],
  },
  {
    id: "resume",
    label: "Resume & Jobs",
    icon: Briefcase,
    items: [
      { id: "ats-check", label: "Resume ATS Analyzer", path: "/ats-check", icon: ShieldCheck },
      { id: "resume", label: "Resume Workbench", path: "/resume", icon: FileText },
      { id: "content", label: "AI Content Studio", path: "/content", icon: PenTool, isAi: true },
    ],
  },
  {
    id: "interview",
    label: "Interview Preparation",
    icon: FolderKanban,
    items: [
      { id: "studio", label: "Interview Studio", path: "/studio", icon: Video },
      { id: "voice", label: "Voice Practice", path: "/voice", icon: Mic },
    ],
  },
  {
    id: "ai-learning",
    label: "AI Learning",
    icon: Sparkles,
    items: [
      { id: "mentor", label: "AI Mentor", path: "/mentor", icon: Sparkles, badge: "AI", isAi: true },
      { id: "daily-challenge", label: "Daily Challenge", path: "/daily-challenge", icon: CalendarDays },
    ],
  },
  {
    id: "progress",
    label: "Progress",
    icon: Trophy,
    items: [
      { id: "achievements", label: "XP & Achievements", path: "/achievements", icon: Trophy },
      { id: "leaderboard", label: "Leaderboard", path: "/leaderboard", icon: BarChart3 },
      { id: "refer", label: "Refer & Earn", path: "/refer", icon: Users },
    ],
  },
];

function isPathMatch(pathname: string, itemPath: string): boolean {
  if (itemPath === "/dashboard") return pathname === "/dashboard";
  return pathname === itemPath || pathname.startsWith(`${itemPath}/`);
}

function SubNavItem({ item, collapsed }: { item: NavEntry; collapsed: boolean }) {
  const pathname = usePathname();
  const isActive = isPathMatch(pathname, item.path);
  const setMobileSidebarOpen = useUIStore((s) => s.setMobileSidebarOpen);
  const Icon = item.icon;

  const content = (
    <Link
      href={item.path}
      onClick={() => setMobileSidebarOpen(false)}
      prefetch
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "group relative flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] transition-all duration-150 cursor-pointer",
        isActive
          ? "bg-gradient-to-r from-indigo-100/90 to-purple-100/80 text-indigo-700 font-semibold shadow-2xs"
          : "text-[#475569] font-medium hover:bg-indigo-50/60 hover:text-indigo-700",
        collapsed && "justify-center px-0 py-2.5"
      )}
    >
      <Icon
        className={cn(
          "h-4 w-4 shrink-0 transition-transform duration-150 group-hover:scale-105",
          isActive ? "text-indigo-600" : item.isAi ? "text-[#6D28D9]" : "text-indigo-500/80 group-hover:text-indigo-600"
        )}
        aria-hidden
      />
      {!collapsed && <span className="truncate flex-1">{item.label}</span>}
      {!collapsed && item.badge && (
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-[9px] font-bold uppercase",
            isActive
              ? "bg-white/80 text-indigo-700 border border-indigo-200/80"
              : "bg-indigo-50 text-indigo-600 border border-indigo-100"
          )}
        >
          {item.badge}
        </span>
      )}
    </Link>
  );

  if (collapsed) return <Tooltip content={item.label} side="right">{content}</Tooltip>;
  return content;
}

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const sidebarCollapsed = useUIStore((s) => s.sidebarCollapsed);
  const mobileSidebarOpen = useUIStore((s) => s.mobileSidebarOpen);
  const setMobileSidebarOpen = useUIStore((s) => s.setMobileSidebarOpen);
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const isOverviewActive = pathname === "/dashboard";
  const isSettingsActive = isPathMatch(pathname, "/settings");

  const activeGroupId = useMemo(
    () => NAV_GROUPS.find((g) => g.items.some((item) => isPathMatch(pathname, item.path)))?.id ?? "career",
    [pathname]
  );

  // One-by-one collapsible section state; derived cleanly without setState-in-effect
  const [groupOverride, setGroupOverride] = useState<{ groupId: string; forActive: string } | null>(null);
  const openGroupId =
    groupOverride && groupOverride.forActive === activeGroupId ? groupOverride.groupId : activeGroupId;

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024 && mobileSidebarOpen) {
        setMobileSidebarOpen(false);
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [mobileSidebarOpen, setMobileSidebarOpen]);

  const collapsed = sidebarCollapsed && !mobileSidebarOpen;

  return (
    <>
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#11183F]/35 backdrop-blur-xs transition-opacity lg:hidden"
          onClick={() => setMobileSidebarOpen(false)}
          aria-hidden
        />
      )}

      <aside
        className={cn(
          "fixed left-0 top-0 z-50 flex h-dvh max-h-dvh flex-col overflow-hidden border-r border-indigo-100/80 bg-white/90 backdrop-blur-md transition-all duration-200 shadow-[0_8px_30px_rgba(99,102,241,0.08)] lg:shadow-none",
          collapsed ? "lg:w-[72px]" : "lg:w-[236px]",
          mobileSidebarOpen ? "w-[268px] max-w-[85vw] translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Top Centered Brand Header matching reference */}
        <div
          className={cn(
            "relative flex shrink-0 flex-col items-center justify-center border-b border-indigo-100/70 px-3",
            collapsed ? "h-14" : "py-3.5"
          )}
        >
          <Link
            href="/dashboard"
            onClick={() => setMobileSidebarOpen(false)}
            className="flex flex-col items-center gap-1.5 group focus-visible:outline-none"
          >
            <Image
              src="/Logo.png"
              alt="CareerSphereAI Logo"
              width={collapsed ? 34 : 46}
              height={collapsed ? 34 : 46}
              priority
              className={cn(
                "object-contain transition-transform duration-200 group-hover:scale-105",
                collapsed ? "h-8 w-8 rounded-[8px]" : "h-11 w-11 rounded-[12px]"
              )}
            />
            {!collapsed && (
              <span className="text-[15px] font-extrabold tracking-tight text-[#11183F] leading-none">
                Career<span className="text-[#2563EB]">Sphere</span>
                <span className="bg-[linear-gradient(105deg,#8B5CF6_0%,#D946EF_100%)] bg-clip-text text-transparent">
                  AI
                </span>
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setMobileSidebarOpen(false)}
            className="absolute right-2.5 top-2.5 rounded-[10px] p-1.5 text-[#64748B] hover:bg-[#EFF6FF] hover:text-[#11183F] lg:hidden cursor-pointer"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>

        {/* Navigation: Top Overview Highlight Pill + One-by-one Collapsible Groups */}
        <nav className="scrollbar-thin flex-1 min-h-0 overflow-y-auto px-2.5 py-3 space-y-2 overscroll-contain">
          {/* Primary Overview Item */}
          <div>
            {collapsed ? (
              <Tooltip content="Overview" side="right">
                <Link
                  href="/dashboard"
                  onClick={() => setMobileSidebarOpen(false)}
                  aria-current={isOverviewActive ? "page" : undefined}
                  className={cn(
                    "flex h-10 w-full items-center justify-center rounded-xl transition-all cursor-pointer",
                    isOverviewActive
                      ? "bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white shadow-md shadow-indigo-500/25"
                      : "text-indigo-500 hover:bg-indigo-50/70 hover:text-indigo-700"
                  )}
                >
                  <Home className="h-[18px] w-[18px]" aria-hidden />
                </Link>
              </Tooltip>
            ) : (
              <Link
                href="/dashboard"
                onClick={() => setMobileSidebarOpen(false)}
                aria-current={isOverviewActive ? "page" : undefined}
                className={cn(
                  "flex items-center justify-between rounded-xl px-3.5 py-2.5 text-[13px] transition-all duration-150 cursor-pointer",
                  isOverviewActive
                    ? "bg-gradient-to-r from-indigo-100/90 to-purple-100/80 text-indigo-700 font-semibold shadow-2xs"
                    : "text-[#1E1B4B] font-semibold bg-white/80 border border-indigo-100/80 hover:border-indigo-200 hover:bg-indigo-50/60"
                )}
              >
                <span className="flex items-center gap-2.5">
                  <Home className={cn("h-4 w-4 shrink-0", isOverviewActive ? "text-indigo-600" : "text-indigo-500")} aria-hidden />
                  <span>Overview</span>
                </span>
                <ChevronRight
                  className={cn("h-3.5 w-3.5", isOverviewActive ? "text-indigo-600" : "text-[#94A3B8]")}
                  aria-hidden
                />
              </Link>
            )}
          </div>

          <div className="h-px bg-indigo-100/60" />

          {/* One-by-one collapsible groups */}
          <div className="space-y-1">
            {NAV_GROUPS.map((group) => {
              const GroupIcon = group.icon;
              const isOpen = collapsed || openGroupId === group.id;
              const hasActiveChild = group.items.some((item) => isPathMatch(pathname, item.path));

              return (
                <div key={group.id} className="space-y-0.5">
                  {!collapsed ? (
                    <button
                      type="button"
                      onClick={() =>
                        setGroupOverride({
                          groupId: openGroupId === group.id ? "" : group.id,
                          forActive: activeGroupId,
                        })
                      }
                      aria-expanded={isOpen}
                      className={cn(
                        "flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-[12px] font-bold transition-colors cursor-pointer",
                        hasActiveChild || isOpen
                          ? "text-[#1E1B4B] bg-indigo-50/40"
                          : "text-[#1E293B] hover:bg-indigo-50/40 hover:text-[#1E1B4B]"
                      )}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <GroupIcon
                          className={cn(
                            "h-4 w-4 shrink-0",
                            hasActiveChild ? "text-indigo-600" : "text-indigo-500/80"
                          )}
                          aria-hidden
                        />
                        <span className="truncate">{group.label}</span>
                      </span>
                      <ChevronDown
                        className={cn(
                          "h-3.5 w-3.5 shrink-0 text-[#94A3B8] transition-transform duration-150",
                          isOpen && "rotate-180 text-indigo-600"
                        )}
                        aria-hidden
                      />
                    </button>
                  ) : (
                    <div className="mx-auto my-1.5 h-px w-8 bg-indigo-100/60" />
                  )}

                  <div
                    className={cn(
                      "grid transition-all duration-200 ease-out",
                      isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                    )}
                  >
                    <div className={cn("overflow-hidden space-y-0.5", !collapsed && "pl-2")}>
                      {group.items.map((item) => (
                        <SubNavItem key={item.path} item={item} collapsed={collapsed} />
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </nav>

        {/* Bottom Pinned Section: Settings + User / Logout */}
        <div className="shrink-0 border-t border-indigo-100/70 bg-white/75 backdrop-blur-sm px-2.5 py-2.5 space-y-1.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
          {collapsed ? (
            <Tooltip content="Settings" side="right">
              <Link
                href="/settings"
                onClick={() => setMobileSidebarOpen(false)}
                className={cn(
                  "flex h-9 w-full items-center justify-center rounded-xl transition-colors",
                  isSettingsActive
                    ? "bg-gradient-to-r from-indigo-100/90 to-purple-100/80 text-indigo-700"
                    : "text-indigo-500/80 hover:bg-indigo-50/70 hover:text-indigo-700"
                )}
              >
                <Settings className="h-4 w-4" aria-hidden />
              </Link>
            </Tooltip>
          ) : (
            <Link
              href="/settings"
              onClick={() => setMobileSidebarOpen(false)}
              className={cn(
                "flex items-center justify-between rounded-xl px-3 py-2 text-[13px] font-semibold transition-all cursor-pointer",
                isSettingsActive
                  ? "bg-gradient-to-r from-indigo-100/90 to-purple-100/80 text-indigo-700 shadow-2xs"
                  : "text-[#1E293B] hover:bg-indigo-50/60 hover:text-indigo-700"
              )}
            >
              <span className="flex items-center gap-2.5">
                <Settings className={cn("h-4 w-4 shrink-0", isSettingsActive ? "text-indigo-600" : "text-indigo-500/80")} aria-hidden />
                <span>Settings</span>
              </span>
              <ChevronRight className={cn("h-3.5 w-3.5", isSettingsActive ? "text-indigo-600" : "text-[#94A3B8]")} aria-hidden />
            </Link>
          )}

          <div className={cn("flex items-center gap-2", collapsed && "justify-center")}>
            {!collapsed && user && (
              <Link
                href="/settings?tab=profile"
                onClick={() => setMobileSidebarOpen(false)}
                className="flex min-w-0 flex-1 items-center gap-2 rounded-xl bg-white/90 border border-indigo-100/80 px-2.5 py-1.5 hover:border-indigo-200 transition-colors"
              >
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#11183F] text-[11px] font-bold text-white">
                  {(user.name || user.email || "U").charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] font-bold text-[#11183F] leading-tight">
                    {user.name || "Student"}
                  </p>
                  <p className="truncate text-[10px] font-medium text-[#64748B]">
                    {(user.target_role as string | undefined) || "Profile"}
                  </p>
                </div>
              </Link>
            )}
            <button
              type="button"
              onClick={() => {
                logout();
                setMobileSidebarOpen(false);
                router.replace("/login");
              }}
              title="Logout"
              aria-label="Logout"
              className={cn(
                "flex h-9 shrink-0 items-center justify-center rounded-[10px] border border-[#E2E8F0] bg-white px-2.5 text-[#64748B] hover:border-red-200 hover:bg-red-50 hover:text-[#DC2626] transition-colors cursor-pointer",
                collapsed && "w-full"
              )}
            >
              <LogOut className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;

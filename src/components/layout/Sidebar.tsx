"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  Award,
  BarChart3,
  Bot,
  Briefcase,
  ChevronDown,
  ChevronRight,
  Compass,
  FileCheck2,
  FileText,
  Gauge,
  Gift,
  GraduationCap,
  History,
  Home,
  LayoutGrid,
  Mic,
  Settings,
  Sparkles,
  Target,
  Trophy,
  Video,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { useWorkspaceStore } from "@/stores/workspace-store";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  matchPaths?: string[];
}

interface NavGroup {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    id: "career",
    label: "Career Development",
    icon: BarChart3,
    items: [
      { label: "Career Score", href: "/career-score", icon: Gauge },
      { label: "Skill Engine", href: "/skills", icon: Target, matchPaths: ["/skills", "/roadmaps"] },
      { label: "Aptitude Practice", href: "/aptitude", icon: GraduationCap, matchPaths: ["/aptitude", "/tests"] },
    ],
  },
  {
    id: "resume",
    label: "Resume & Jobs",
    icon: Briefcase,
    items: [
      { label: "Resume ATS Analyzer", href: "/ats-check", icon: FileCheck2, matchPaths: ["/ats-check", "/ats-scanner"] },
      { label: "Resume Builder", href: "/resume", icon: FileText },
      { label: "Job Matching", href: "/explorers", icon: Compass },
      { label: "AI Content Studio", href: "/content", icon: Sparkles },
    ],
  },
  {
    id: "interview",
    label: "Interview Preparation",
    icon: Video,
    items: [
      { label: "Interview Studio", href: "/studio", icon: Video },
      { label: "Mock Interviews", href: "/interviews", icon: LayoutGrid },
      { label: "Voice Practice", href: "/voice", icon: Mic, matchPaths: ["/voice", "/voice-practice"] },
    ],
  },
  {
    id: "ai",
    label: "AI Learning",
    icon: Bot,
    items: [
      { label: "AI Mentor", href: "/mentor", icon: Bot },
      { label: "Career Insights", href: "/daily-challenge", icon: Sparkles },
    ],
  },
  {
    id: "progress",
    label: "Progress",
    icon: Trophy,
    items: [
      { label: "XP & Achievements", href: "/achievements", icon: Award },
      { label: "Leaderboard", href: "/leaderboard", icon: Trophy },
      { label: "Refer & Earn", href: "/refer", icon: Gift },
      { label: "Learning History", href: "/notifications", icon: History },
    ],
  },
];

export function Sidebar({ collapsed = false }: { collapsed?: boolean }) {
  const pathname = usePathname() || "/dashboard";
  const mobileOpen = useWorkspaceStore((s) => s.sidebarOpenMobile);
  const setMobileOpen = useWorkspaceStore((s) => s.setSidebarOpenMobile);

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    career: true,
    resume: true,
    interview: true,
    ai: true,
    progress: true,
  });

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const isItemActive = (item: NavItem) => {
    if (pathname === item.href) return true;
    if (item.matchPaths?.some((p) => pathname.startsWith(p))) return true;
    return false;
  };

  const overviewActive = pathname === "/dashboard";
  const settingsActive = pathname.startsWith("/settings") || pathname.startsWith("/billing");

  const sidebarContent = (
    <aside
      aria-label="Workspace Navigation"
      className={cn(
        "flex h-full flex-col bg-white/95 backdrop-blur-xl border-r border-[#E6EAF8] shadow-[4px_0_28px_rgba(99,102,241,0.06)] transition-all duration-200",
        collapsed ? "w-[76px]" : "w-[232px]",
      )}
    >
      {/* Brand Lockup matching exact reference screenshots */}
      <div className="relative flex flex-col items-center px-3 pt-3.5 pb-2.5">
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation menu"
          className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full text-[#5B6488] hover:bg-[#EEF2FF] lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>

        <Link
          href="/dashboard"
          onClick={() => setMobileOpen(false)}
          className="flex flex-col items-center gap-1 group focus-visible:outline-none"
        >
          <div className={cn("relative transition-transform group-hover:scale-105", collapsed ? "h-9 w-9" : "h-[52px] w-[52px]")}>
            <Image
              src="/Logo.png"
              alt="CareerSphereAI"
              fill
              sizes="52px"
              className="object-contain"
              priority
            />
          </div>
          {!collapsed && (
            <span className="text-[15.5px] font-extrabold tracking-tight leading-none">
              <span className="text-[#11183F]">CareerSphere</span>
              <span className="bg-gradient-to-r from-[#6366F1] to-[#D946EF] bg-clip-text text-transparent">
                AI
              </span>
            </span>
          )}
        </Link>
      </div>

      {/* Primary Overview Pill */}
      <div className="px-3 pb-1.5">
        <Link
          href="/dashboard"
          onClick={() => setMobileOpen(false)}
          className={cn(
            "relative flex items-center justify-between rounded-xl px-3 py-2 text-[13px] font-bold transition-all",
            overviewActive
              ? "bg-gradient-to-r from-[#EDF3FF] via-[#F3EBFF] to-[#FCEEFF] text-[#4F46E5] shadow-[0_4px_14px_rgba(99,102,241,0.10)]"
              : "bg-gradient-to-r from-[#F4F7FF] to-[#F9F3FF] text-[#4F46E5] hover:from-[#EDF3FF] hover:to-[#F3E8FF]",
          )}
        >
          {overviewActive && (
            <span
              aria-hidden="true"
              className="absolute -left-3 top-1.5 bottom-1.5 w-[5px] rounded-r-full bg-gradient-to-b from-[#3B82F6] to-[#A855F7]"
            />
          )}
          <span className="flex items-center gap-2.5 truncate">
            <Home className="h-[16px] w-[16px] shrink-0 text-[#3B82F6]" />
            {!collapsed && <span>Overview</span>}
          </span>
          {!collapsed && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#6366F1]" />}
        </Link>
      </div>

      {/* Scrollable Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-0.5 space-y-1.5 cs-scrollbar-hide">
        {NAV_GROUPS.map((group) => {
          const GroupIcon = group.icon;
          const isOpen = openGroups[group.id] ?? true;

          return (
            <div key={group.id} className="space-y-0.5">
              {!collapsed ? (
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-[12px] font-bold text-[#11183F] transition hover:bg-[#F5F7FF]"
                >
                  <span className="flex items-center gap-2 truncate">
                    <GroupIcon className="h-3.5 w-3.5 shrink-0 text-[#3B82F6]" />
                    <span className="truncate">{group.label}</span>
                  </span>
                  <ChevronDown
                    className={cn(
                      "h-3.5 w-3.5 shrink-0 text-[#6B7599] transition-transform duration-150",
                      !isOpen && "-rotate-90",
                    )}
                  />
                </button>
              ) : (
                <div className="my-1 border-t border-[#EDF0FA]" />
              )}

              {(isOpen || collapsed) && (
                <ul className={cn("space-y-0.5", !collapsed && "pl-2")}>
                  {group.items.map((item) => {
                    const ItemIcon = item.icon;
                    const active = isItemActive(item);
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={() => setMobileOpen(false)}
                          title={collapsed ? item.label : undefined}
                          className={cn(
                            "flex items-center gap-2 rounded-xl px-2.5 py-[5px] text-[12px] transition-all whitespace-nowrap",
                            active
                              ? "bg-gradient-to-r from-[#EDF3FF] via-[#F3EBFF] to-[#FCEEFF] font-bold text-[#4F46E5] border border-[#E4D9FF]/80 shadow-[0_2px_10px_rgba(99,102,241,0.08)]"
                              : "font-medium text-[#374166] hover:bg-[#F5F7FF] hover:text-[#11183F]",
                          )}
                        >
                          <ItemIcon
                            className={cn(
                              "h-3.5 w-3.5 shrink-0",
                              active ? "text-[#4F46E5]" : "text-[#4F6AF5]/80",
                            )}
                          />
                          {!collapsed && <span className="truncate">{item.label}</span>}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </nav>

      {/* Bottom Settings Link */}
      <div className="border-t border-[#EDF0FA] px-3 py-2">
        <Link
          href="/settings"
          onClick={() => setMobileOpen(false)}
          className={cn(
            "flex items-center justify-between rounded-xl px-3 py-2 text-[12.5px] font-bold transition-all",
            settingsActive
              ? "bg-gradient-to-r from-[#EDF3FF] via-[#F3EBFF] to-[#FCEEFF] text-[#4F46E5]"
              : "text-[#11183F] hover:bg-[#F5F7FF]",
          )}
        >
          <span className="flex items-center gap-2.5 truncate">
            <Settings className="h-4 w-4 shrink-0 text-[#3B82F6]" />
            {!collapsed && <span>Settings</span>}
          </span>
          {!collapsed && <ChevronRight className="h-3.5 w-3.5 text-[#6B7599]" />}
        </Link>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <div className="hidden lg:block lg:shrink-0 lg:sticky lg:top-0 lg:h-dvh z-30">
        {sidebarContent}
      </div>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden bg-[#11183F]/30 backdrop-blur-xs"
          onClick={() => setMobileOpen(false)}
        >
          <div className="h-full" onClick={(e) => e.stopPropagation()}>
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}

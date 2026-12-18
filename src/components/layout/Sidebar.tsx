"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Gauge,
  Layers,
  Brain,
  Flame,
  FileSearch,
  FileText,
  Compass,
  Sparkles,
  Video,
  Mic,
  MessageSquareHeart,
  Trophy,
  Award,
  Gift,
  Bell,
  Settings,
  ChevronDown,
  LogOut,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  Shield,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { useUiStore } from "@/stores/ui-store";
import { useAuthStore } from "@/stores/auth-store";
import { useGamifyStore } from "@/stores/gamify-store";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  matchPrefixes?: string[];
}

interface NavGroup {
  id: string;
  title: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    id: "career",
    title: "Career Intelligence",
    items: [
      { href: "/career-score", label: "CareerScore", icon: Gauge },
      { href: "/skills", label: "Skill Engine", icon: Layers, matchPrefixes: ["/roadmaps"] },
      { href: "/aptitude", label: "Aptitude Practice", icon: Brain, matchPrefixes: ["/tests"] },
      { href: "/daily-challenge", label: "Daily Challenge", icon: Flame },
    ],
  },
  {
    id: "resume",
    title: "Resume & Jobs",
    items: [
      { href: "/ats-check", label: "Resume ATS", icon: FileSearch, matchPrefixes: ["/ats-scanner"] },
      { href: "/resume", label: "Resume Builder", icon: FileText },
      { href: "/explorers", label: "Role Explorer", icon: Compass },
      { href: "/content", label: "AI Content Studio", icon: Sparkles },
    ],
  },
  {
    id: "interview",
    title: "Interview & Voice",
    items: [
      { href: "/studio", label: "Interview Studio", icon: Video, matchPrefixes: ["/interviews"] },
      { href: "/voice", label: "Voice Practice", icon: Mic, matchPrefixes: ["/voice-practice"] },
      { href: "/mentor", label: "AI Mentor", icon: MessageSquareHeart },
    ],
  },
  {
    id: "community",
    title: "Community & Growth",
    items: [
      { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
      { href: "/achievements", label: "XP & Achievements", icon: Award },
      { href: "/refer", label: "Refer & Earn", icon: Gift },
    ],
  },
  {
    id: "system",
    title: "System",
    items: [
      { href: "/notifications", label: "Notifications", icon: Bell },
      { href: "/settings", label: "Settings", icon: Settings, matchPrefixes: ["/profile", "/billing"] },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname() || "/dashboard";
  const router = useRouter();
  const { sidebarCollapsed, toggleSidebar, mobileMenuOpen, setMobileMenuOpen } = useUiStore();
  const { user, logout } = useAuthStore();
  const { progress } = useGamifyStore();
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  const isActive = (item: NavItem) => {
    if (pathname === item.href || pathname.startsWith(`${item.href}/`)) return true;
    return (item.matchPrefixes ?? []).some((p) => pathname === p || pathname.startsWith(`${p}/`));
  };

  const toggleGroup = (id: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSignOut = async () => {
    await logout();
    router.push("/login");
  };

  const navContent = (isMobile = false) => {
    const compact = sidebarCollapsed && !isMobile;
    return (
      <div className="flex h-full flex-col bg-white border-r border-[#E1E5F5]">
        {/* Brand Header */}
        <div className={cn("flex items-center justify-between gap-2 px-4 h-16 border-b border-[#E1E5F5] shrink-0", compact && "px-2 justify-center")}>
          <Link
            href="/dashboard"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2.5 min-w-0"
          >
            <img
              src="/Logo.png"
              alt="CareerSphereAI logo"
              className="h-9 w-9 rounded-xl object-contain shrink-0"
            />
            {!compact && (
              <div className="min-w-0">
                <span className="block text-sm font-extrabold text-[#111B55] tracking-tight truncate">
                  CareerSphereAI
                </span>
                <span className="block text-[10px] font-semibold text-[#68739B] uppercase tracking-wider">
                  Career Workspace
                </span>
              </div>
            )}
          </Link>

          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="h-8 w-8 rounded-full border border-[#E1E5F5] text-[#68739B] flex items-center justify-center cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label={compact ? "Expand sidebar" : "Collapse sidebar"}
              className={cn(
                "hidden lg:flex h-8 w-8 rounded-full border border-[#E1E5F5] text-[#68739B] hover:text-[#111B55] hover:bg-[#F5F6FF] items-center justify-center shrink-0 cursor-pointer",
                compact && "hidden",
              )}
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-4">
          {compact && (
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label="Expand sidebar"
              className="w-full h-9 rounded-xl border border-[#E1E5F5] text-[#68739B] hover:text-[#111B55] hover:bg-[#F5F6FF] flex items-center justify-center cursor-pointer"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          )}

          {/* Top Overview link */}
          <Link
            href="/dashboard"
            onClick={() => setMobileMenuOpen(false)}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all whitespace-nowrap",
              pathname === "/dashboard"
                ? "bg-brand-gradient text-white shadow-soft"
                : "text-[#111B55] hover:bg-[#EAF3FF]/75 hover:text-[#3185F6]",
              compact && "justify-center px-0",
            )}
            title={compact ? "Overview" : undefined}
          >
            <LayoutDashboard className="h-4 w-4 shrink-0" />
            {!compact && <span className="truncate">Overview</span>}
          </Link>

          {NAV_GROUPS.map((group) => {
            const isAdmin =
              user?.role === "admin" ||
              user?.role === "super_admin" ||
              user?.role === "content_admin";
            const items =
              group.id === "system" && isAdmin
                ? [
                    ...group.items,
                    { href: "/admin", label: "Admin Console", icon: Shield },
                  ]
                : group.items;
            const isGroupCollapsed = Boolean(collapsedGroups[group.id]) && !compact;
            return (
              <div key={group.id} className="space-y-1">
                {!compact && (
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.id)}
                    className="w-full flex items-center justify-between px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#68739B] hover:text-[#111B55] cursor-pointer"
                  >
                    <span>{group.title}</span>
                    <ChevronDown
                      className={cn(
                        "h-3.5 w-3.5 transition-transform",
                        isGroupCollapsed && "-rotate-90",
                      )}
                    />
                  </button>
                )}

                {!isGroupCollapsed && (
                  <div className="space-y-1">
                    {items.map((item) => {
                      const active = isActive(item);
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMobileMenuOpen(false)}
                          title={compact ? item.label : undefined}
                          className={cn(
                            "flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all whitespace-nowrap",
                            active
                              ? "bg-[#EAF3FF] text-[#3185F6] font-semibold border border-[#3185F6]/20"
                              : "text-[#68739B] hover:bg-[#F5F6FF] hover:text-[#111B55]",
                            compact && "justify-center px-0 py-2.5",
                          )}
                        >
                          <Icon
                            className={cn(
                              "h-4 w-4 shrink-0",
                              active ? "text-[#7138E8]" : "text-[#68739B]",
                            )}
                          />
                          {!compact && <span className="truncate">{item.label}</span>}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Bottom User Card */}
        <div className={cn("border-t border-[#E1E5F5] p-3 shrink-0", compact && "p-2")}>
          {!compact ? (
            <div className="rounded-2xl bg-[#F5F6FF] border border-[#E1E5F5] p-3 space-y-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-9 w-9 rounded-full bg-brand-gradient text-white flex items-center justify-center text-xs font-bold shrink-0">
                  {(user?.name || "A").charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-[#111B55] truncate">
                    {user?.name || "Aarav Sharma"}
                  </p>
                  <p className="text-[11px] text-[#68739B] truncate">
                    {progress?.level || "Lv.3 Builder"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full h-8 rounded-full border border-[#E1E5F5] bg-white text-xs font-semibold text-[#68739B] hover:text-[#EF476F] hover:border-[#EF476F]/30 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleSignOut}
              title="Sign Out"
              aria-label="Sign Out"
              className="w-full h-9 rounded-xl border border-[#E1E5F5] text-[#68739B] hover:text-[#EF476F] flex items-center justify-center cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      <aside
        className={cn(
          "hidden lg:block shrink-0 transition-all duration-200 sticky top-0 h-screen z-30",
          sidebarCollapsed ? "w-[76px]" : "w-[260px]",
        )}
      >
        {navContent(false)}
      </aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#111B55]/45 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-[280px] max-w-[85vw] h-full shadow-soft-lg">
            {navContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}

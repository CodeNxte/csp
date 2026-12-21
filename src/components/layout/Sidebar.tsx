"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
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
  ChevronRight,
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
import { MOTION_EASE } from "@/components/ui/MotionPrimitives";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  matchPrefixes?: string[];
}

interface NavGroup {
  id: string;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    id: "career",
    title: "Career Development",
    icon: Gauge,
    items: [
      { href: "/career-score", label: "Career Score", icon: Gauge },
      { href: "/skills", label: "Skill Engine", icon: Layers, matchPrefixes: ["/roadmaps"] },
      { href: "/aptitude", label: "Aptitude Practice", icon: Brain, matchPrefixes: ["/tests"] },
      { href: "/daily-challenge", label: "Daily Challenge", icon: Flame },
    ],
  },
  {
    id: "resume",
    title: "Resume & Jobs",
    icon: FileText,
    items: [
      { href: "/ats-check", label: "Resume ATS Analyzer", icon: FileSearch, matchPrefixes: ["/ats-scanner"] },
      { href: "/resume", label: "Resume Builder", icon: FileText },
      { href: "/explorers", label: "Role & Job Matching", icon: Compass },
      { href: "/content", label: "AI Content Studio", icon: Sparkles },
    ],
  },
  {
    id: "interview",
    title: "Interview Preparation",
    icon: Video,
    items: [
      { href: "/studio", label: "Interview Studio", icon: Video, matchPrefixes: ["/interviews"] },
      { href: "/voice", label: "Voice Practice", icon: Mic, matchPrefixes: ["/voice-practice"] },
    ],
  },
  {
    id: "ai",
    title: "AI Learning",
    icon: MessageSquareHeart,
    items: [
      { href: "/mentor", label: "AI Mentor", icon: MessageSquareHeart },
    ],
  },
  {
    id: "community",
    title: "Progress",
    icon: Trophy,
    items: [
      { href: "/achievements", label: "XP & Achievements", icon: Award },
      { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
      { href: "/refer", label: "Refer & Earn", icon: Gift },
    ],
  },
  {
    id: "system",
    title: "System",
    icon: Settings,
    items: [
      { href: "/notifications", label: "Notifications", icon: Bell },
      { href: "/settings", label: "Settings", icon: Settings, matchPrefixes: ["/profile", "/billing"] },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname() || "/dashboard";
  const router = useRouter();
  const { sidebarCollapsed, toggleSidebarCollapse, mobileMenuOpen, setMobileMenuOpen } = useUiStore();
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
      <div className="flex h-full flex-col bg-white/95 backdrop-blur-md border-r border-[#E1E5F5]/85 shadow-[4px_0_24px_rgba(67,97,238,0.06)]">
        {/* Brand Header */}
        <div
          className={cn(
            "flex items-center justify-between gap-2 px-3 h-[72px] border-b border-[#E1E5F5]/75 shrink-0",
            compact && "px-2 justify-center",
          )}
        >
          <Link
            href="/dashboard"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2 min-w-0"
          >
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#EAF3FF] to-[#F0EBFF] border border-white shadow-sm flex items-center justify-center shrink-0 overflow-hidden">
              <img
                src="/Logo.png"
                alt="CareerSphereAI logo"
                className="h-7 w-7 object-contain"
              />
            </div>
            {!compact && (
              <div className="min-w-0">
                <span className="block text-[14px] font-extrabold text-[#111B55] tracking-tight truncate">
                  Career<span className="text-brand-gradient">SphereAI</span>
                </span>
                <span className="block text-[9.5px] font-semibold text-[#68739B] uppercase tracking-wider">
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
              className="h-8 w-8 rounded-full border border-[#E1E5F5] bg-white text-[#68739B] flex items-center justify-center cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            !compact && (
              <button
                type="button"
                onClick={toggleSidebarCollapse}
                aria-label="Collapse sidebar"
                className="hidden lg:flex h-7 w-7 rounded-full border border-[#E1E5F5] bg-white/85 text-[#68739B] hover:text-[#111B55] hover:bg-[#EAF3FF]/60 items-center justify-center shrink-0 cursor-pointer transition-colors"
              >
                <PanelLeftClose className="h-3.5 w-3.5" />
              </button>
            )
          )}
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-2.5 space-y-1.5">
          {compact && (
            <button
              type="button"
              onClick={toggleSidebarCollapse}
              aria-label="Expand sidebar"
              className="w-full h-9 rounded-xl border border-[#E1E5F5] bg-white text-[#68739B] hover:text-[#111B55] hover:bg-[#EAF3FF]/60 flex items-center justify-center cursor-pointer"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          )}

          {/* Top Overview Link matching Reference 1 */}
          <Link
            href="/dashboard"
            onClick={() => setMobileMenuOpen(false)}
            aria-current={pathname === "/dashboard" ? "page" : undefined}
            className={cn(
              "flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-[13px] font-bold transition-all whitespace-nowrap",
              pathname === "/dashboard"
                ? "bg-gradient-to-r from-[#E6EFFF] via-[#EFE8FF] to-[#F9E6FF] text-[#3185F6] shadow-[0_4px_14px_rgba(113,56,232,0.12)] border border-[#7138E8]/15"
                : "text-[#111B55] hover:bg-[#EAF3FF]/70 hover:text-[#3185F6]",
              compact && "justify-center px-0",
            )}
            title={compact ? "Overview" : undefined}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={cn(
                  "h-6.5 w-6.5 rounded-lg flex items-center justify-center shrink-0 p-1",
                  pathname === "/dashboard"
                    ? "bg-gradient-to-br from-[#3185F6] to-[#7138E8] text-white shadow-sm"
                    : "bg-[#EAF3FF] text-[#3185F6]",
                )}
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
              </div>
              {!compact && <span className="truncate">Overview</span>}
            </div>
            {!compact && pathname === "/dashboard" && (
              <ChevronRight className="h-3.5 w-3.5 text-[#7138E8] shrink-0" />
            )}
          </Link>

          {NAV_GROUPS.map((group) => {
            const isAdmin =
              user?.role === "admin" ||
              user?.role === "super_admin" ||
              user?.role === "content_admin";
            const items =
              group.id === "system" && isAdmin
                ? [...group.items, { href: "/admin", label: "Admin Console", icon: Shield }]
                : group.items;
            const isGroupCollapsed = Boolean(collapsedGroups[group.id]) && !compact;
            const GroupIcon = group.icon;

            return (
              <div key={group.id} className="space-y-0.5">
                {!compact && (
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.id)}
                    aria-expanded={!isGroupCollapsed}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 text-[11.5px] font-bold text-[#111B55] hover:text-[#3185F6] rounded-xl hover:bg-[#F5F6FF]/80 transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2 min-w-0 truncate">
                      <GroupIcon className="h-3.5 w-3.5 text-[#3185F6] shrink-0" />
                      <span className="truncate">{group.title}</span>
                    </span>
                    <ChevronDown
                      className={cn(
                        "h-3.5 w-3.5 text-[#68739B] transition-transform duration-200 shrink-0",
                        isGroupCollapsed && "-rotate-90",
                      )}
                    />
                  </button>
                )}

                <AnimatePresence initial={false}>
                  {!isGroupCollapsed && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2, ease: MOTION_EASE }}
                      className={cn("overflow-hidden space-y-0.5", !compact && "pl-1.5")}
                    >
                      {items.map((item) => {
                        const active = isActive(item);
                        const Icon = item.icon;
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setMobileMenuOpen(false)}
                            aria-current={active ? "page" : undefined}
                            title={compact ? item.label : undefined}
                            className={cn(
                              "flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-[12px] transition-all whitespace-nowrap",
                              active
                                ? "bg-gradient-to-r from-[#EAF3FF] to-[#F0EBFF] text-[#3185F6] font-bold border border-[#3185F6]/20 shadow-xs"
                                : "text-[#475280] font-medium hover:bg-[#F5F6FF] hover:text-[#111B55]",
                              compact && "justify-center px-0 py-2",
                            )}
                          >
                            <Icon
                              className={cn(
                                "h-3.5 w-3.5 shrink-0",
                                active ? "text-[#7138E8]" : "text-[#68739B]",
                              )}
                            />
                            {!compact && <span className="truncate">{item.label}</span>}
                          </Link>
                        );
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </nav>

        {/* Bottom User Card */}
        <div className={cn("border-t border-[#E1E5F5]/70 p-2.5 shrink-0", compact && "p-2")}>
          {!compact ? (
            <div className="rounded-2xl bg-gradient-to-br from-[#EAF3FF]/80 to-[#F0EBFF]/70 border border-white shadow-xs p-2.5 space-y-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-9 w-9 rounded-full bg-brand-gradient text-white flex items-center justify-center text-xs font-extrabold shadow-sm shrink-0">
                  {(user?.name || "L").charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-extrabold text-[#111B55] truncate">
                    {user?.name || "Learner"}
                  </p>
                  <p className="text-[11px] font-medium text-[#68739B] truncate">
                    {progress?.level
                      ? String(progress.level).match(/^(lv|level)/i)
                        ? String(progress.level)
                        : `Level ${progress.level}`
                      : "Active Learner"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full h-8 rounded-full border border-[#E1E5F5] bg-white/95 text-xs font-semibold text-[#68739B] hover:text-[#EF476F] hover:border-[#EF476F]/30 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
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
              className="w-full h-9 rounded-xl border border-[#E1E5F5] bg-white text-[#68739B] hover:text-[#EF476F] flex items-center justify-center cursor-pointer"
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
          sidebarCollapsed ? "w-[68px]" : "w-[218px]",
        )}
      >
        {navContent(false)}
      </aside>

      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-[#111B55]/45 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.25, ease: MOTION_EASE }}
              className="relative z-10 w-[280px] max-w-[85vw] h-full shadow-soft-lg"
            >
              {navContent(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  ChevronDown,
  Gauge,
  Gift,
  LogOut,
  Menu,
  Search,
  Settings,
  Shield,
  Sparkles,
  User,
} from "lucide-react";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { cn } from "@/lib/cn";

const QUICK_SEARCH_ITEMS = [
  { label: "Overview Dashboard", group: "Workspace", href: "/dashboard" },
  { label: "CareerScore™ Diagnostic", group: "Career Development", href: "/career-score" },
  { label: "Skill Engine & Roadmaps", group: "Career Development", href: "/skills" },
  { label: "Aptitude Practice", group: "Career Development", href: "/aptitude" },
  { label: "Resume ATS Analyzer", group: "Resume & Jobs", href: "/ats-check" },
  { label: "Resume Builder Workbench", group: "Resume & Jobs", href: "/resume" },
  { label: "Role & Job Matching", group: "Resume & Jobs", href: "/explorers" },
  { label: "AI Content Studio", group: "Resume & Jobs", href: "/content" },
  { label: "AI Interview Studio", group: "Interview Prep", href: "/studio" },
  { label: "Mock Interviews", group: "Interview Prep", href: "/interviews" },
  { label: "Voice Practice & Speed Drills", group: "Interview Prep", href: "/voice" },
  { label: "AI Mentor (Sphere)", group: "AI Learning", href: "/mentor" },
  { label: "Daily Challenge", group: "AI Learning", href: "/daily-challenge" },
  { label: "XP & Achievements", group: "Progress", href: "/achievements" },
  { label: "Leaderboard", group: "Progress", href: "/leaderboard" },
  { label: "Refer & Earn (+200 XP)", group: "Progress", href: "/refer" },
  { label: "Settings & Billing", group: "Account", href: "/settings" },
];

export function Topbar({ onToggleCollapse }: { onToggleCollapse: () => void }) {
  const router = useRouter();
  const user = useWorkspaceStore((s) => s.user);
  const notifications = useWorkspaceStore((s) => s.notifications);
  const markNotificationRead = useWorkspaceStore((s) => s.markNotificationRead);
  const setSidebarOpenMobile = useWorkspaceStore((s) => s.setSidebarOpenMobile);

  const [query, setQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => n.unread).length;

  useEffect(() => {
    const closeOnOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchRef.current && !searchRef.current.contains(target)) setSearchFocused(false);
      if (notifRef.current && !notifRef.current.contains(target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(target)) setProfileOpen(false);
    };
    document.addEventListener("mousedown", closeOnOutside);
    return () => document.removeEventListener("mousedown", closeOnOutside);
  }, []);

  const filteredSearch = query.trim()
    ? QUICK_SEARCH_ITEMS.filter(
        (item) =>
          item.label.toLowerCase().includes(query.toLowerCase()) ||
          item.group.toLowerCase().includes(query.toLowerCase()),
      ).slice(0, 6)
    : QUICK_SEARCH_ITEMS.slice(0, 5);

  const userInitial = (user.name || "S").charAt(0).toUpperCase();

  return (
    <header className="sticky top-0 z-20 flex h-16 w-full items-center justify-between gap-3 px-4 sm:px-6 lg:px-7 backdrop-blur-md bg-white/35 border-b border-white/60">
      {/* Left: Hamburger + Frosted Pill Search */}
      <div className="flex flex-1 items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={() => {
            if (window.innerWidth < 1024) {
              setSidebarOpenMobile(true);
            } else {
              onToggleCollapse();
            }
          }}
          aria-label="Toggle navigation sidebar"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#11183F] transition hover:bg-white/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1]/40"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div ref={searchRef} className="relative w-full max-w-[360px]">
          <div className="flex h-10 items-center gap-2.5 rounded-full border border-white/95 bg-white/88 px-4 shadow-[0_4px_18px_rgba(99,102,241,0.07)] backdrop-blur-md transition focus-within:border-[#C7D4FF] focus-within:bg-white">
            <Search className="h-4 w-4 shrink-0 text-[#5B6488]" aria-hidden />
            <input
              type="search"
              value={query}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && filteredSearch[0]) {
                  router.push(filteredSearch[0].href);
                  setSearchFocused(false);
                  setQuery("");
                }
              }}
              placeholder="Search courses, skills, or topics..."
              aria-label="Search courses, skills, or topics"
              className="w-full bg-transparent text-[13px] font-medium text-[#11183F] placeholder:text-[#7C86A8] focus:outline-none"
            />
          </div>

          {searchFocused && (
            <div className="absolute left-0 right-0 z-40 mt-2 overflow-hidden rounded-2xl border border-[#E4E9F7] bg-white/98 p-1.5 shadow-[0_18px_42px_rgba(17,24,63,0.12)] backdrop-blur-xl">
              {filteredSearch.length > 0 ? (
                filteredSearch.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => {
                      setSearchFocused(false);
                      setQuery("");
                    }}
                    className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-[#11183F] transition hover:bg-gradient-to-r hover:from-[#EFF4FF] hover:to-[#F6EEFF] hover:text-[#4F46E5]"
                  >
                    <span>{item.label}</span>
                    <span className="text-[11px] font-medium text-[#7C86A8]">{item.group}</span>
                  </Link>
                ))
              ) : (
                <p className="px-3 py-2.5 text-xs font-medium text-[#6B7599]">
                  No matching modules for &ldquo;{query}&rdquo;
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right: Notification Bell + Dark Navy Avatar Dropdown */}
      <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
        {/* Notifications Bell */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((o) => !o);
              setProfileOpen(false);
            }}
            aria-label={`Notifications (${unreadCount} unread)`}
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/90 bg-white/80 text-[#11183F] shadow-[0_4px_14px_rgba(99,102,241,0.06)] transition hover:bg-white"
          >
            <Bell className="h-[18px] w-[18px]" />
            {unreadCount > 0 && (
              <span className="cs-tabular absolute -right-0.5 -top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#EF4444] px-1 text-[10px] font-extrabold text-white ring-2 ring-white">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 z-40 mt-2 w-[310px] overflow-hidden rounded-2xl border border-[#E4E9F7] bg-white/98 p-3 shadow-[0_18px_46px_rgba(17,24,63,0.14)] backdrop-blur-xl">
              <div className="mb-2 flex items-center justify-between px-1">
                <p className="text-xs font-extrabold text-[#11183F]">Notifications</p>
                <Link
                  href="/notifications"
                  onClick={() => setNotifOpen(false)}
                  className="text-[11px] font-bold text-[#4F46E5] hover:underline"
                >
                  View All
                </Link>
              </div>
              <div className="space-y-1.5">
                {notifications.slice(0, 3).map((n) => (
                  <Link
                    key={n.id}
                    href={n.href}
                    onClick={() => {
                      markNotificationRead(n.id);
                      setNotifOpen(false);
                    }}
                    className={cn(
                      "block rounded-xl p-2.5 transition",
                      n.unread ? "bg-[#F3F0FF]/80 hover:bg-[#ECE6FF]" : "hover:bg-[#F5F7FF]",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-[#11183F] truncate">{n.title}</p>
                      <span className="text-[10px] font-semibold text-[#7C86A8] shrink-0">
                        {n.timeAgo}
                      </span>
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-[#5B6488]">{n.body}</p>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Pill */}
        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((o) => !o);
              setNotifOpen(false);
            }}
            aria-label="Open user menu"
            aria-expanded={profileOpen}
            className="inline-flex items-center gap-2 rounded-full py-1 pl-1 pr-2.5 transition hover:bg-white/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1]/40"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#11183F] text-sm font-extrabold text-white shadow-sm">
              {userInitial}
            </span>
            <span className="hidden sm:inline text-[13.5px] font-bold text-[#11183F]">
              {user.name}
            </span>
            <ChevronDown className="hidden sm:inline h-3.5 w-3.5 text-[#5B6488]" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 z-40 mt-2 w-56 overflow-hidden rounded-2xl border border-[#E4E9F7] bg-white/98 p-1.5 shadow-[0_18px_46px_rgba(17,24,63,0.14)] backdrop-blur-xl">
              <div className="border-b border-[#EDF0FA] px-3 py-2.5">
                <p className="text-xs font-extrabold text-[#11183F]">{user.fullName}</p>
                <p className="text-[11px] font-medium text-[#6B7599] truncate">{user.targetRole}</p>
                <p className="mt-1 text-[11px] font-bold text-[#4F46E5] cs-tabular">
                  {user.xp.toLocaleString()} XP · {user.plan} Plan
                </p>
              </div>
              <div className="py-1 space-y-0.5">
                {[
                  { label: "Profile & Skills", href: "/settings?tab=profile", icon: User },
                  { label: "CareerScore™ Hub", href: "/career-score", icon: Gauge },
                  { label: "Refer & Earn (+200 XP)", href: "/refer", icon: Gift },
                  { label: "Settings & Billing", href: "/settings?tab=billing", icon: Settings },
                  { label: "Public Site Home", href: "/", icon: Sparkles },
                  { label: "Admin Console", href: "/admin", icon: Shield },
                ].map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#11183F] transition hover:bg-[#F4F6FF] hover:text-[#4F46E5]"
                  >
                    <item.icon className="h-3.5 w-3.5 text-[#4F46E5]" />
                    <span>{item.label}</span>
                  </Link>
                ))}
              </div>
              <div className="border-t border-[#EDF0FA] pt-1">
                <Link
                  href="/login"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-[#E11D48] transition hover:bg-[#FEECEF]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign Out</span>
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

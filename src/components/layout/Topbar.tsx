"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Menu,
  Search,
  Bell,
  Flame,
  Zap,
  ChevronDown,
  Gauge,
  Settings,
  CreditCard,
  ShieldCheck,
  LogOut,
} from "lucide-react";
import { useUiStore } from "@/stores/ui-store";
import { useAuthStore } from "@/stores/auth-store";
import { useGamifyStore } from "@/stores/gamify-store";
import { apiFetch } from "@/lib/http";

const QUICK_ROUTES = [
  { label: "Dashboard Overview", href: "/dashboard", group: "Overview" },
  { label: "CareerScore Analytics", href: "/career-score", group: "Intelligence" },
  { label: "Skill Engine & Roadmaps", href: "/skills", group: "Intelligence" },
  { label: "Aptitude Practice", href: "/aptitude", group: "Intelligence" },
  { label: "Daily Challenge", href: "/daily-challenge", group: "Intelligence" },
  { label: "Resume ATS Analyzer", href: "/ats-check", group: "Resume" },
  { label: "Resume Builder", href: "/resume", group: "Resume" },
  { label: "Role & Skill Explorer", href: "/explorers", group: "Resume" },
  { label: "AI Content Studio", href: "/content", group: "Resume" },
  { label: "Interview Studio", href: "/studio", group: "Interview" },
  { label: "Voice Practice", href: "/voice", group: "Interview" },
  { label: "Sphere AI Mentor", href: "/mentor", group: "Interview" },
  { label: "Refer & Earn", href: "/refer", group: "Community" },
  { label: "Leaderboard", href: "/leaderboard", group: "Community" },
  { label: "XP & Achievements", href: "/achievements", group: "Community" },
  { label: "Settings & Billing", href: "/settings", group: "System" },
];

export function Topbar() {
  const router = useRouter();
  const { setMobileMenuOpen } = useUiStore();
  const { user, logout } = useAuthStore();
  const { progress } = useGamifyStore();
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const searchRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let mounted = true;
    apiFetch<{ unreadCount?: number; notifications?: Array<{ read?: boolean }> }>("/api/notifications")
      .then((res) => {
        if (!mounted) return;
        const count =
          typeof res.unreadCount === "number"
            ? res.unreadCount
            : Array.isArray(res.notifications)
              ? res.notifications.filter((n) => !n.read).length
              : 0;
        setUnreadCount(count);
      })
      .catch(() => null);
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setSearchOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const filtered = query.trim()
    ? QUICK_ROUTES.filter(
        (r) =>
          r.label.toLowerCase().includes(query.toLowerCase()) ||
          r.group.toLowerCase().includes(query.toLowerCase()),
      ).slice(0, 6)
    : QUICK_ROUTES.slice(0, 5);

  const xp = progress?.xp ?? user?.xp ?? 0;
  const streak = progress?.streak ?? user?.streak ?? 0;
  const isAdmin = user && ["admin", "super_admin", "content_admin"].includes(user.role);

  return (
    <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur-xs border-b border-[#E1E5F5] px-4 sm:px-6 flex items-center justify-between gap-3">
      {/* Left: Mobile Drawer Button + Search */}
      <div className="flex items-center gap-3 flex-1 min-w-0 max-w-xl">
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Open navigation menu"
          className="lg:hidden h-10 w-10 rounded-full border border-[#E1E5F5] bg-white text-[#111B55] flex items-center justify-center shrink-0 cursor-pointer"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div ref={searchRef} className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#68739B]" />
          <input
            type="search"
            value={query}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setSearchOpen(true);
            }}
            placeholder="Search tools, skills, ATS, interviews..."
            aria-label="Quick search workspace modules"
            className="w-full h-10 rounded-full border border-[#E1E5F5] bg-[#F5F6FF] pl-10 pr-4 text-sm text-[#111B55] placeholder:text-[#68739B] focus:bg-white focus:border-[#3185F6] focus:outline-none"
          />
          {searchOpen && (
            <div className="absolute left-0 right-0 mt-2 rounded-2xl border border-[#E1E5F5] bg-white p-2 shadow-soft-lg z-40">
              {filtered.length === 0 ? (
                <p className="px-3 py-2 text-xs text-[#68739B]">No matching module found.</p>
              ) : (
                filtered.map((item) => (
                  <button
                    key={item.href}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      setQuery("");
                      router.push(item.href);
                    }}
                    className="w-full rounded-xl px-3 py-2 text-left text-sm flex items-center justify-between hover:bg-[#F5F6FF] text-[#111B55] cursor-pointer"
                  >
                    <span className="font-medium truncate">{item.label}</span>
                    <span className="text-[11px] font-semibold text-[#68739B] shrink-0">{item.group}</span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right: Metrics Pills, Notifications, Profile Menu */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <div
          className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#F59E0B]/10 border border-[#F59E0B]/25 px-3 py-1.5 text-xs font-bold text-[#B45309] tabular-nums whitespace-nowrap shrink-0"
          title="Current learning streak"
        >
          <Flame className="h-3.5 w-3.5 text-[#F59E0B]" />
          <span>{streak}d Streak</span>
        </div>

        <Link
          href="/achievements"
          className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-[#F0EBFF] border border-[#7138E8]/20 px-3 py-1.5 text-xs font-bold text-[#7138E8] tabular-nums whitespace-nowrap shrink-0 hover:brightness-95"
        >
          <Zap className="h-3.5 w-3.5" />
          <span>{xp.toLocaleString()} XP</span>
        </Link>

        <Link
          href="/notifications"
          aria-label="Notifications"
          className="relative h-10 w-10 rounded-full border border-[#E1E5F5] bg-white text-[#68739B] hover:text-[#111B55] hover:border-[#3185F6]/40 flex items-center justify-center shrink-0"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] rounded-full bg-[#EF476F] text-white text-[10px] font-bold flex items-center justify-center px-1 tabular-nums">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Link>

        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => setProfileOpen((p) => !p)}
            aria-expanded={profileOpen}
            className="flex items-center gap-2 rounded-full border border-[#E1E5F5] bg-white pl-1.5 pr-3 py-1 hover:border-[#3185F6]/45 transition-colors cursor-pointer"
          >
            <span className="h-7 w-7 rounded-full bg-brand-gradient text-white text-xs font-bold flex items-center justify-center shrink-0">
              {(user?.name || "A").charAt(0).toUpperCase()}
            </span>
            <span className="hidden sm:block text-xs font-bold text-[#111B55] max-w-[110px] truncate">
              {user?.name?.split(" ")[0] || "Aarav"}
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-[#68739B]" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-[#E1E5F5] bg-white p-2 shadow-soft-lg z-40">
              <div className="px-3 py-2 border-b border-[#E1E5F5] mb-1">
                <p className="text-xs font-bold text-[#111B55] truncate">{user?.name || "Aarav Sharma"}</p>
                <p className="text-[11px] text-[#68739B] truncate">{user?.email || "candidate@careersphere.ai"}</p>
              </div>
              <Link
                href="/career-score"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#111B55] hover:bg-[#F5F6FF]"
              >
                <Gauge className="h-4 w-4 text-[#3185F6]" />
                CareerScore Hub
              </Link>
              <Link
                href="/settings"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#111B55] hover:bg-[#F5F6FF]"
              >
                <Settings className="h-4 w-4 text-[#7138E8]" />
                Profile & Settings
              </Link>
              <Link
                href="/billing"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#111B55] hover:bg-[#F5F6FF]"
              >
                <CreditCard className="h-4 w-4 text-[#16B981]" />
                Plan & Billing
              </Link>
              {isAdmin && (
                <Link
                  href="/admin"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#7138E8] hover:bg-[#F0EBFF]"
                >
                  <ShieldCheck className="h-4 w-4" />
                  Admin Portal
                </Link>
              )}
              <button
                type="button"
                onClick={async () => {
                  setProfileOpen(false);
                  await logout();
                  router.push("/login");
                }}
                className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#EF476F] hover:bg-[#EF476F]/10 mt-1 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

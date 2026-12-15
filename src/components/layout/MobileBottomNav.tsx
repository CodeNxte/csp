"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Map, ClipboardCheck, Sparkles, User } from "lucide-react";
import { cn } from "@/lib/cn";

const MOBILE_TABS = [
  {
    id: "home",
    label: "Home",
    href: "/dashboard",
    icon: Home,
    match: ["/dashboard", "/career-score"],
  },
  {
    id: "roadmaps",
    label: "Skills",
    href: "/skills?tab=roadmap",
    icon: Map,
    match: ["/skills", "/roadmaps", "/explorers"],
  },
  {
    id: "tests",
    label: "Practice",
    href: "/aptitude",
    icon: ClipboardCheck,
    match: ["/aptitude", "/tests", "/daily-challenge", "/ats-check", "/ats-scanner", "/resume"],
  },
  {
    id: "ai",
    label: "AI",
    href: "/mentor",
    icon: Sparkles,
    match: ["/mentor", "/studio", "/interviews", "/voice", "/voice-practice", "/content"],
  },
  {
    id: "profile",
    label: "Profile",
    href: "/settings?tab=profile",
    icon: User,
    match: ["/settings", "/profile", "/achievements", "/notifications"],
  },
] as const;

export function MobileBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-indigo-100/80 bg-white/90 backdrop-blur-md shadow-[0_-4px_20px_rgba(99,102,241,0.08)] lg:hidden pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-16 px-1">
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = tab.match.some(
            (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
          );
          return (
            <Link
              key={tab.id}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-bold transition-colors",
                active
                  ? "text-indigo-700"
                  : "text-[#64748B] hover:text-[#1E1B4B]",
              )}
            >
              <span
                className={cn(
                  "flex h-7 w-11 items-center justify-center rounded-full transition-colors",
                  active && "bg-gradient-to-r from-indigo-100/90 to-purple-100/80 text-indigo-700",
                )}
              >
                <Icon className="h-4 w-4" aria-hidden />
              </span>
              <span className="truncate leading-none">{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export default MobileBottomNav;

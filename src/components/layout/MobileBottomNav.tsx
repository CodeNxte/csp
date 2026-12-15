"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Award, Bot, Gauge, Home, Target } from "lucide-react";
import { cn } from "@/lib/cn";

const MOBILE_TABS = [
  { label: "Overview", href: "/dashboard", icon: Home },
  { label: "Score", href: "/career-score", icon: Gauge },
  { label: "Skills", href: "/skills", icon: Target },
  { label: "Mentor", href: "/mentor", icon: Bot },
  { label: "Rewards", href: "/achievements", icon: Award },
];

export function MobileBottomNav() {
  const pathname = usePathname() || "/dashboard";

  return (
    <nav
      aria-label="Mobile Navigation"
      className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-white/90 bg-white/92 px-2 py-2 backdrop-blur-xl shadow-[0_-6px_24px_rgba(99,102,241,0.08)] lg:hidden"
    >
      {MOBILE_TABS.map((tab) => {
        const active = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
        const Icon = tab.icon;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              "flex min-w-[60px] flex-col items-center gap-0.5 rounded-xl px-2.5 py-1.5 text-[10px] font-bold transition",
              active
                ? "bg-gradient-to-r from-[#EDF3FF] to-[#F4ECFF] text-[#4F46E5]"
                : "text-[#5B6488] hover:text-[#11183F]",
            )}
          >
            <Icon className={cn("h-4 w-4", active ? "text-[#4F46E5]" : "text-[#6B7599]")} />
            <span>{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

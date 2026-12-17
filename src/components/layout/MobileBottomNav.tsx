"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Gauge, Layers, Video, MessageSquareHeart } from "lucide-react";
import { cn } from "@/lib/cn";

const ITEMS = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/career-score", label: "Score", icon: Gauge },
  { href: "/skills", label: "Skills", icon: Layers },
  { href: "/studio", label: "Studio", icon: Video },
  { href: "/mentor", label: "Mentor", icon: MessageSquareHeart },
];

export function MobileBottomNav() {
  const pathname = usePathname() || "/dashboard";
  return (
    <nav
      aria-label="Mobile quick navigation"
      className="fixed bottom-0 left-0 right-0 z-30 lg:hidden bg-white border-t border-[#E1E5F5] px-2 py-1.5 flex items-center justify-around"
    >
      {ITEMS.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex flex-col items-center justify-center gap-0.5 rounded-xl px-2.5 py-1 text-[11px] font-semibold transition-colors",
              active ? "text-[#3185F6] bg-[#EAF3FF]" : "text-[#68739B]",
            )}
          >
            <Icon className="h-4 w-4" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, ArrowRight } from "lucide-react";
import { cn } from "@/lib/cn";

const NAV_LINKS = [
  { label: "Features", href: "/features" },
  { label: "How It Works", href: "/how-it-works" },
  { label: "Career Paths", href: "/career-paths" },
  { label: "Pricing", href: "/pricing" },
  { label: "FAQ", href: "/faq" },
  { label: "About", href: "/about" },
];

export default function SharedNavbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-white/80 bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-[1280px] items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/Logo.png"
            alt="CareerSphereAI"
            className="h-9 w-9 object-contain"
          />
          <span className="text-lg font-extrabold tracking-tight text-[#11183F]">
            CareerSphere<span className="bg-gradient-to-r from-[#3B82F6] via-[#6366F1] to-[#C026D3] bg-clip-text text-transparent">AI</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-full px-3.5 py-2 text-xs font-bold transition",
                  active
                    ? "bg-[#EEF2FF] text-[#4F46E5]"
                    : "text-[#4B5578] hover:bg-white/90 hover:text-[#11183F]",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          <Link
            href="/login"
            className="rounded-full border border-[#DCE4FF] bg-white px-4 py-2 text-xs font-bold text-[#11183F] transition hover:border-[#818CF8]"
          >
            Sign In
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#3B82F6] via-[#6366F1] to-[#C026D3] px-4 py-2 text-xs font-bold text-white shadow-[0_8px_22px_rgba(99,102,241,0.3)] transition hover:brightness-105"
          >
            Open Workspace
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-[#DCE4FF] bg-white text-[#11183F] md:hidden"
          aria-label="Toggle menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-[#E6ECFF] bg-white/95 px-4 py-4 backdrop-blur-xl md:hidden">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-2xl px-4 py-2.5 text-sm font-bold text-[#11183F] hover:bg-[#F3F5FF]"
              >
                {item.label}
              </Link>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <Link
              href="/login"
              onClick={() => setOpen(false)}
              className="flex-1 rounded-full border border-[#DCE4FF] bg-white py-2.5 text-center text-xs font-bold text-[#11183F]"
            >
              Sign In
            </Link>
            <Link
              href="/dashboard"
              onClick={() => setOpen(false)}
              className="flex-1 rounded-full bg-gradient-to-r from-[#3B82F6] via-[#6366F1] to-[#C026D3] py-2.5 text-center text-xs font-bold text-white"
            >
              Open Workspace
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

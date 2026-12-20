"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Menu, X, ArrowRight } from "lucide-react";

const LINKS = [
  { href: "/features", label: "Features" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/career-paths", label: "Career Paths" },
  { href: "/pricing", label: "Pricing" },
  { href: "/faq", label: "FAQ" },
];

export default function SharedNavbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full bg-white/90 backdrop-blur-md border-b border-[#E1E5F5]/80">
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <img
            src="/Logo.png"
            alt="CareerSphereAI logo"
            className="h-9 w-9 rounded-xl object-contain"
          />
          <span className="text-base font-extrabold text-[#111B55] tracking-tight">
            CareerSphereAI
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-full px-3.5 py-2 text-sm font-medium text-[#68739B] hover:text-[#111B55] hover:bg-[#EAF3FF]/60 transition-colors whitespace-nowrap shrink-0"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          <Link
            href="/login"
            className="rounded-full px-4 py-2 text-sm font-semibold text-[#111B55] hover:bg-[#F5F6FF] transition-colors whitespace-nowrap shrink-0"
          >
            Sign In
          </Link>
          <Link
            href="/register"
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-gradient px-5 py-2.5 text-sm font-semibold text-white shadow-soft hover:brightness-105 transition-all whitespace-nowrap shrink-0"
          >
            <span>Get Started Free</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-label="Toggle navigation menu"
          aria-expanded={open}
          className="md:hidden h-10 w-10 rounded-full border border-[#E1E5F5] text-[#111B55] flex items-center justify-center cursor-pointer"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="md:hidden border-t border-[#E1E5F5] bg-white px-4 py-4 space-y-2">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="block rounded-xl px-3 py-2.5 text-sm font-semibold text-[#111B55] hover:bg-[#F5F6FF]"
            >
              {l.label}
            </Link>
          ))}
          <div className="pt-2 flex flex-col gap-2">
            <Link
              href="/login"
              onClick={() => setOpen(false)}
              className="w-full text-center rounded-full border border-[#E1E5F5] py-2.5 text-sm font-semibold text-[#111B55]"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              onClick={() => setOpen(false)}
              className="w-full text-center rounded-full bg-brand-gradient py-2.5 text-sm font-semibold text-white"
            >
              Get Started Free
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

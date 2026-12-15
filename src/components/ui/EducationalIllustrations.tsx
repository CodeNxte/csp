import React from "react";
import { cn } from "@/lib/cn";

export function CodeLaptopIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 84"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("w-full h-full", className)}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="cs-laptop-bg" x1="0" y1="0" x2="120" y2="84" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EFF6FF" />
          <stop offset="100%" stopColor="#F3EFFF" />
        </linearGradient>
        <linearGradient id="cs-screen-grad" x1="20" y1="14" x2="100" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="55%" stopColor="#6D28D9" />
          <stop offset="100%" stopColor="#D946EF" />
        </linearGradient>
      </defs>
      <rect width="120" height="84" rx="14" fill="url(#cs-laptop-bg)" />
      <circle cx="22" cy="18" r="10" fill="#DDD0FF" opacity="0.55" />
      <circle cx="98" cy="66" r="12" fill="#C7D9FF" opacity="0.55" />
      {/* Laptop body */}
      <rect x="24" y="16" width="72" height="46" rx="7" fill="#11183F" />
      <rect x="27" y="19" width="66" height="40" rx="5" fill="url(#cs-screen-grad)" />
      {/* Code brackets </> */}
      <path d="M47 34L40 39L47 44" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M73 34L80 39L73 44" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M63 32L57 46" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
      {/* Laptop base */}
      <path d="M16 64H104L99 70H21L16 64Z" fill="#CBD5E1" />
      <rect x="50" y="65.5" width="20" height="2" rx="1" fill="#94A3B8" />
    </svg>
  );
}

export function SkillRoadmapIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 84" fill="none" xmlns="http://www.w3.org/2000/svg" className={cn("w-full h-full", className)} aria-hidden="true">
      <defs>
        <linearGradient id="cs-skill-bg" x1="0" y1="0" x2="120" y2="84" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F5F0FF" />
          <stop offset="100%" stopColor="#EEF4FF" />
        </linearGradient>
      </defs>
      <rect width="120" height="84" rx="14" fill="url(#cs-skill-bg)" />
      <path d="M22 60C36 60 40 30 56 30C72 30 74 48 96 24" stroke="#2563EB" strokeWidth="3.2" strokeLinecap="round" strokeDasharray="5 5" />
      <circle cx="22" cy="60" r="6" fill="#FFFFFF" stroke="#2563EB" strokeWidth="3" />
      <circle cx="56" cy="30" r="7" fill="#FFFFFF" stroke="#6D28D9" strokeWidth="3" />
      <circle cx="96" cy="24" r="8" fill="#16A34A" />
      <path d="M92.5 24L95 26.5L100 21.5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function EmptyEducationIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 72" fill="none" xmlns="http://www.w3.org/2000/svg" className={cn("w-20 h-16", className)} aria-hidden="true">
      <rect x="16" y="14" width="64" height="44" rx="10" fill="#EFF6FF" stroke="#C7D9FF" strokeWidth="2" />
      <rect x="26" y="25" width="28" height="6" rx="3" fill="#2563EB" opacity="0.25" />
      <rect x="26" y="36" width="44" height="5" rx="2.5" fill="#6D28D9" opacity="0.2" />
      <rect x="26" y="45" width="32" height="5" rx="2.5" fill="#94A3B8" opacity="0.25" />
      <circle cx="72" cy="20" r="9" fill="#F5F0FF" stroke="#DDD0FF" strokeWidth="2" />
      <path d="M69 20H75M72 17V23" stroke="#6D28D9" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

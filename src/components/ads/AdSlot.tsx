"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * Route patterns where advertisements MUST NEVER render.
 * Critical UX Guard: Users taking exams, tests, quizzes, or active
 * interview/practice simulations require zero distractions.
 * Section 0 Non-Negotiable: ZERO ads in active test, assessment, aptitude,
 * or live AI interview environments.
 */
export const RESTRICTED_PATH_PATTERNS: RegExp[] = [
  /\/test(\/|$|\?)/i,
  /\/exam(\/|$|\?)/i,
  /\/assessment(\/|$|\?)/i,
  /\/quiz(\/|$|\?)/i,
  /\/aptitude\/test(\/|$|\?)/i,
  /\/daily-challenge(\/|$|\?)/i,
  /\/practice\/run/i,
  /\/practice-test/i,
  /\/mock-interview/i,
  /\/interview\/session/i,
  /\/voice\/session/i,
  /\/voice\/live/i,
  /\/live-speaking/i,
  /\/speaking-mock/i,
];

/**
 * Evaluates whether a given route pathname belongs to a restricted test
 * or active practice session.
 *
 * @param pathname The router pathname to check
 * @returns true if ads must be suppressed on this route
 */
export function isRestrictedRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  const normalized = pathname.trim().toLowerCase();

  // Fast substring matching for core test tokens & simulation routes
  if (
    normalized.includes("/test") ||
    normalized.includes("/exam") ||
    normalized.includes("/assessment") ||
    normalized.includes("/quiz") ||
    normalized.includes("/practice/run") ||
    normalized.includes("/practice-test") ||
    normalized.includes("/mock-interview") ||
    normalized.includes("/interview/session") ||
    normalized.includes("/speaking-mock") ||
    normalized.includes("/live-speaking") ||
    normalized.includes("/daily-challenge")
  ) {
    return true;
  }

  return RESTRICTED_PATH_PATTERNS.some((pattern) => pattern.test(normalized));
}

export interface AdSlotProps {
  /**
   * Layout presentation variant:
   * - `sidebar-box`: Compact rectangular card for the navigation sidebar or secondary grid.
   * - `inline-strip`: Sleek single-line horizontal bar for headers, analytics, and history tables.
   */
  variant?: "sidebar-box" | "inline-strip";
  /** Optional unique identifier for Google AdSense or sponsor telemetry */
  slotId?: string;
  /** Optional custom CSS classes */
  className?: string;
  /**
   * Flag indicating if parent container (e.g., sidebar) is collapsed.
   * Automatically collapses/hides ad when true.
   */
  collapsed?: boolean;
  /** Force-hide the ad slot (e.g., during active modal tests or customized views) */
  forceHide?: boolean;
  /** Promotional headline / title */
  title?: string;
  /** Promotional body text */
  description?: string;
  /** Call-to-action button/link text */
  ctaText?: string;
  /** Call-to-action URL destination */
  ctaUrl?: string;
  /** Left accent bar color for `inline-strip` variant ('blue' = #2563EB | 'purple' = #2563EB) */
  accentColor?: "blue" | "purple";
  /** Text shown in the tiny sponsor badge (defaults to 'Sponsored' or 'Ad') */
  badgeText?: string;
  /** Optional custom children for Google AdSense or external ad network embeds */
  children?: React.ReactNode;
}

/**
 * AdSlot Component
 *
 * Implements lightweight, non-intrusive ad spaces adhering strictly to the
 * Editorial Luxury theme palette:
 * - Primary Blue: #2563EB
 * - Accent Purple: #2563EB
 * - Surface Light: #F8FAFC
 * - Pure White: #FFFFFF
 *
 * Built-in Route Guard:
 * Automatically reads the current pathname via Next.js `usePathname()`.
 * Renders `null` on any test, exam, assessment, or active practice route.
 */
export function AdSlot({
  variant = "sidebar-box",
  slotId,
  className,
  collapsed = false,
  forceHide = false,
  title,
  description,
  ctaText,
  ctaUrl = "/pricing",
  accentColor = "blue",
  badgeText,
  children,
}: AdSlotProps) {
  const pathname = usePathname();

  // Fail-safe check: Never render ads on test/assessment routes, when
  // in fullscreen examination mode, or when sidebar is collapsed.
  if (collapsed || forceHide || isRestrictedRoute(pathname)) {
    return null;
  }

  // 1. Sidebar Box Variant
  if (variant === "sidebar-box") {
    return (
      <div
        id={slotId}
        data-slot-id={slotId}
        data-ad-variant="sidebar-box"
        className={cn(
          "group relative w-full max-w-[240px] min-h-[110px] rounded-xl p-3",
          "bg-[#F8FAFC] border border-slate-200/80",
          "flex flex-col justify-between overflow-hidden",
          "transition-all duration-200 hover:border-slate-300 hover:shadow-xs",
          className
        )}
      >
        {/* Ambient subtle glow on hover */}
        <div
          className="pointer-events-none absolute -right-6 -top-6 h-16 w-16 rounded-full bg-[#2563EB]/5 blur-xl transition-opacity duration-300 group-hover:bg-[#2563EB]/10"
          aria-hidden
        />

        {children ? (
          children
        ) : (
          <>
            <div>
              {/* Badge & Decorative Icon */}
              <div className="flex items-center justify-between gap-1 mb-1.5">
                <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {badgeText || "Sponsored"}
                </span>
                <Sparkles className="h-3 w-3 text-[#2563EB]/70" aria-hidden />
              </div>

              {/* Title */}
              <h4 className="text-xs font-bold leading-tight text-slate-800 line-clamp-1">
                {title || "CareerSphereAI Pro"}
              </h4>

              {/* Description */}
              <p className="mt-1 text-[11px] leading-snug text-slate-500 line-clamp-2">
                {description || "Unlock AI mock interviews & curated skill tracks to stand out."}
              </p>
            </div>

            {/* Subtle CTA link in brand #2563EB */}
            <a
              href={ctaUrl}
              className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#2563EB] transition-colors duration-150 hover:opacity-80"
            >
              <span>{ctaText || "Explore Plans"}</span>
              <ArrowUpRight className="h-3 w-3 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>
          </>
        )}
      </div>
    );
  }

  // 2. Inline Strip Variant
  return (
    <div
      id={slotId}
      data-slot-id={slotId}
      data-ad-variant="inline-strip"
      className={cn(
        "w-full py-2 px-4 rounded-lg flex items-center justify-between gap-3",
        "bg-[#F8FAFC] border border-slate-200/80",
        accentColor === "purple"
          ? "border-l-4 border-l-[#2563EB]"
          : "border-l-4 border-l-[#2563EB]",
        "transition-all duration-200 hover:border-slate-300",
        className
      )}
    >
      {children ? (
        children
      ) : (
        <>
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            {/* Small Ad Pill Badge */}
            <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 shrink-0">
              {badgeText || "Ad"}
            </span>

            {/* Single-line promotional text area (truncated smoothly on smaller screens) */}
            <p className="truncate text-xs font-medium text-slate-600">
              {description ||
                title ||
                "Accelerate your career journey: Unlock premium AI-guided mock tests & resume reviews."}
            </p>
          </div>

          {/* Subtle CTA button in brand #2563EB */}
          <a
            href={ctaUrl}
            className="shrink-0 inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:opacity-80 hover:underline whitespace-nowrap transition-colors"
          >
            <span>{ctaText || "Learn More"}</span>
            <ArrowUpRight className="h-3 w-3" />
          </a>
        </>
      )}
    </div>
  );
}

export default AdSlot;

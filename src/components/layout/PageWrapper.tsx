"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";
import { cn } from "@/lib/cn";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface PageWrapperProps {
  title: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  breadcrumbs?: BreadcrumbItem[];
  actions?: ReactNode;
  headerArtwork?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function PageWrapper({
  title,
  subtitle,
  icon,
  breadcrumbs,
  actions,
  headerArtwork,
  children,
  className,
}: PageWrapperProps) {
  return (
    <div
      className={cn(
        "mx-auto w-full max-w-[1400px] px-4 pt-3 pb-6 sm:px-6 lg:px-7 space-y-5",
        className,
      )}
    >
      {/* Breadcrumb + Header Area matching exact CareerScore, Refer, Leaderboard, Achievements headers */}
      <div className="relative">
        {breadcrumbs && breadcrumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="mb-2 flex flex-wrap items-center gap-1.5 text-[12.5px] font-medium text-[#5B6488]">
            <Link
              href="/dashboard"
              aria-label="Home"
              className="inline-flex items-center text-[#4F46E5] hover:text-[#2563EB] transition"
            >
              <Home className="h-3.5 w-3.5" />
            </Link>
            {breadcrumbs.map((crumb, idx) => {
              const isLast = idx === breadcrumbs.length - 1;
              return (
                <span key={`${crumb.label}-${idx}`} className="inline-flex items-center gap-1.5">
                  <ChevronRight className="h-3 w-3 text-[#8B95B5]" aria-hidden />
                  {crumb.href && !isLast ? (
                    <Link href={crumb.href} className="hover:text-[#11183F] transition">
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className={cn(isLast ? "font-bold text-[#11183F]" : "text-[#5B6488]")}>
                      {crumb.label}
                    </span>
                  )}
                </span>
              );
            })}
          </nav>
        )}

        <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 z-10">
            <div className="flex items-center gap-3">
              {icon && <div className="shrink-0">{icon}</div>}
              <h1 className="text-[26px] sm:text-[30px] font-extrabold tracking-tight text-[#11183F] leading-tight">
                {title}
              </h1>
            </div>
            {subtitle && (
              <p className="mt-1 text-[13.5px] font-medium text-[#4B5578] max-w-2xl leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 z-10">{actions}</div>

          {headerArtwork && (
            <div className="pointer-events-none hidden xl:block absolute right-0 -top-6 z-0">
              {headerArtwork}
            </div>
          )}
        </div>
      </div>

      {children}
    </div>
  );
}

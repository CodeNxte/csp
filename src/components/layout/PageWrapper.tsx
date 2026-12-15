"use client";
import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronRight, Home } from "lucide-react";
import { cn } from "@/lib/cn";
import { QuickNavStrip, type QuickNavButtonItem } from "@/components/ui/QuickNavStrip";

export interface PageBreadcrumb {
  label: string;
  href?: string;
  onClick?: () => void;
}

export interface PageWrapperProps {
  children?: ReactNode;
  className?: string;
  title?: ReactNode;
  subtitle?: ReactNode;
  breadcrumbs?: PageBreadcrumb[];
  showBreadcrumbHome?: boolean;
  backToOverview?: { label?: string; onClick: () => void } | null;
  quickNav?: QuickNavButtonItem[];
  actions?: ReactNode;
  tabs?: ReactNode;
  compactHeader?: boolean;
}

export function PageWrapper({
  children,
  className,
  title,
  subtitle,
  breadcrumbs,
  showBreadcrumbHome = true,
  backToOverview,
  quickNav,
  actions,
  tabs,
  compactHeader = false,
}: PageWrapperProps) {
  return (
    <div className={cn("w-full page-enter overflow-x-hidden", className)}>
      <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-5 lg:px-6 py-4 space-y-4">
        {quickNav && quickNav.length > 0 && <QuickNavStrip items={quickNav} />}

        {(breadcrumbs?.length || backToOverview || (!compactHeader && (title || actions))) && (
          <div className="space-y-1.5">
            {(breadcrumbs?.length || backToOverview) && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                {breadcrumbs && breadcrumbs.length > 0 ? (
                  <nav aria-label="Page breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-[#64748B]">
                    {showBreadcrumbHome && (
                      <>
                        <Link
                          href="/dashboard"
                          aria-label="Dashboard Home"
                          className="inline-flex items-center text-[#64748B] hover:text-[#2563EB] transition-colors"
                        >
                          <Home className="h-3.5 w-3.5" aria-hidden />
                        </Link>
                        <ChevronRight className="h-3.5 w-3.5 text-[#94A3B8]" aria-hidden />
                      </>
                    )}
                    {breadcrumbs.map((crumb, idx) => (
                      <span key={`${crumb.label}-${idx}`} className="inline-flex items-center gap-1.5">
                        {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-[#94A3B8]" aria-hidden />}
                        {crumb.onClick ? (
                          <button
                            type="button"
                            onClick={crumb.onClick}
                            className="font-semibold hover:text-[#2563EB] transition-colors cursor-pointer"
                          >
                            {crumb.label}
                          </button>
                        ) : crumb.href ? (
                          <Link href={crumb.href} className="font-semibold hover:text-[#2563EB] transition-colors">
                            {crumb.label}
                          </Link>
                        ) : (
                          <span className="font-semibold text-[#11183F]">{crumb.label}</span>
                        )}
                      </span>
                    ))}
                  </nav>
                ) : (
                  <div />
                )}

                {backToOverview && (
                  <button
                    type="button"
                    onClick={backToOverview.onClick}
                    className="inline-flex items-center gap-1.5 rounded-full border border-indigo-100 bg-white/90 backdrop-blur-sm px-3.5 py-1.5 text-xs font-semibold text-indigo-700 shadow-2xs hover:bg-indigo-50/70 transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
                    {backToOverview.label || "Back to Overview"}
                  </button>
                )}
              </div>
            )}

            {!compactHeader && (title || actions) && (
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  {title && <h1 className="text-lg sm:text-xl font-bold tracking-tight text-[#11183F] break-words">{title}</h1>}
                  {subtitle && <p className="text-xs sm:text-[13px] text-[#64748B] break-words mt-0.5">{subtitle}</p>}
                </div>
                {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
              </div>
            )}
          </div>
        )}

        {tabs && (
          <div className="rounded-[14px] border border-[#E2E8F0] bg-[#FFFFFF] p-1.5 shadow-card overflow-x-auto no-scrollbar">
            {tabs}
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

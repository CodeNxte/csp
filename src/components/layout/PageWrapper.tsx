import React from "react";
import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";
import { cn } from "@/lib/cn";
import { PageTransition } from "@/components/ui/MotionPrimitives";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function PageWrapper({
  title,
  subtitle,
  icon,
  breadcrumb,
  breadcrumbs,
  showBreadcrumbHome = true,
  actions,
  hideHeader = false,
  children,
  className,
}: {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  breadcrumb?: string;
  breadcrumbs?: BreadcrumbItem[];
  showBreadcrumbHome?: boolean;
  actions?: React.ReactNode;
  hideHeader?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <PageTransition className={cn("mx-auto w-full max-w-[1440px] space-y-5 sm:space-y-6", className)}>
      {!hideHeader && (
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5 min-w-0 flex-1">
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-[#68739B]">
              {showBreadcrumbHome && (
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1 hover:text-[#3185F6] transition-colors"
                >
                  <Home className="h-3.5 w-3.5" />
                  <span>Home</span>
                </Link>
              )}
              {breadcrumbs && breadcrumbs.length > 0 ? (
                breadcrumbs.map((bc, idx) => (
                  <React.Fragment key={`${bc.label}-${idx}`}>
                    {(showBreadcrumbHome || idx > 0) && (
                      <ChevronRight className="h-3.5 w-3.5 text-[#68739B]/60 shrink-0" />
                    )}
                    {bc.href ? (
                      <Link href={bc.href} className="hover:text-[#3185F6] transition-colors whitespace-nowrap">
                        {bc.label}
                      </Link>
                    ) : (
                      <span className="text-[#111B55] font-semibold">{bc.label}</span>
                    )}
                  </React.Fragment>
                ))
              ) : (
                <>
                  {showBreadcrumbHome && (
                    <ChevronRight className="h-3.5 w-3.5 text-[#68739B]/60 shrink-0" />
                  )}
                  <span className="text-[#111B55] font-semibold">
                    {breadcrumb || (typeof title === "string" ? title : "Workspace")}
                  </span>
                </>
              )}
            </nav>

            <div className="flex items-start sm:items-center gap-3">
              {icon && (
                <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-2xl bg-brand-gradient text-white flex items-center justify-center shadow-soft shrink-0">
                  {icon}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <h1 className="text-xl sm:text-2xl font-extrabold text-[#111B55] tracking-tight leading-snug text-balance">
                  {title}
                </h1>
                {subtitle && (
                  <p className="text-xs sm:text-sm text-[#68739B] mt-0.5 leading-relaxed max-w-3xl">{subtitle}</p>
                )}
              </div>
            </div>
          </div>

          {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
        </div>
      )}

      {children}
    </PageTransition>
  );
}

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
  actions,
  hideHeader = false,
  children,
  className,
}: {
  title: React.ReactNode;
  subtitle?: string;
  icon?: React.ReactNode;
  breadcrumb?: string;
  breadcrumbs?: BreadcrumbItem[];
  actions?: React.ReactNode;
  hideHeader?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <PageTransition className={cn("mx-auto w-full max-w-[1440px] space-y-5 sm:space-y-6", className)}>
      {!hideHeader && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5 min-w-0">
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-[#68739B]">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1 hover:text-[#3185F6] transition-colors"
              >
                <Home className="h-3.5 w-3.5" />
                <span>Home</span>
              </Link>
              {breadcrumbs && breadcrumbs.length > 0 ? (
                breadcrumbs.map((bc, idx) => (
                  <React.Fragment key={`${bc.label}-${idx}`}>
                    <ChevronRight className="h-3.5 w-3.5 text-[#68739B]/60" />
                    {bc.href ? (
                      <Link href={bc.href} className="hover:text-[#3185F6] transition-colors">
                        {bc.label}
                      </Link>
                    ) : (
                      <span className="text-[#111B55] font-semibold truncate">{bc.label}</span>
                    )}
                  </React.Fragment>
                ))
              ) : (
                <>
                  <ChevronRight className="h-3.5 w-3.5 text-[#68739B]/60" />
                  <span className="text-[#111B55] font-semibold truncate">
                    {breadcrumb || (typeof title === "string" ? title : "Workspace")}
                  </span>
                </>
              )}
            </nav>

            <div className="flex items-center gap-3">
              {icon && (
                <div className="h-10 w-10 rounded-2xl bg-brand-gradient text-white flex items-center justify-center shadow-soft shrink-0">
                  {icon}
                </div>
              )}
              <div className="min-w-0">
                <h1 className="text-xl sm:text-2xl font-extrabold text-[#111B55] tracking-tight truncate">
                  {title}
                </h1>
                {subtitle && (
                  <p className="text-xs sm:text-sm text-[#68739B] mt-0.5 line-clamp-2">{subtitle}</p>
                )}
              </div>
            </div>
          </div>

          {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
        </div>
      )}

      {children}
    </PageTransition>
  );
}

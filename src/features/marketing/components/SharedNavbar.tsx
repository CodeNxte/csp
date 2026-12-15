"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X, ArrowRight, Sparkles, ChevronDown } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { cn } from "@/lib/cn";
import {
  BENTO_CHROME_SHELL,
  BENTO_GRADIENT_CTA,
  BENTO_PILL_SECONDARY,
  FEATURE_MENU,
  MARKETING_NAV,
} from "@/features/marketing/data/site";

export default function SharedNavbar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [featuresOpen, setFeaturesOpen] = useState(false);

  const onNavClick = useCallback(() => setMenuOpen(false), []);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 768 && menuOpen) setMenuOpen(false);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [menuOpen]);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="fixed inset-x-0 top-0 z-50 w-full">
      <header className="w-full border-b border-[#E2E8F0] bg-white/95 backdrop-blur-md shadow-[0_2px_12px_rgba(30,64,175,0.04)]">
        <div className={cn(BENTO_CHROME_SHELL, "flex h-16 items-center justify-between gap-4")}>
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogo size="lg" href="/" ariaLabel="CareerSphereAI Home" priority />
            <span className="hidden xl:inline-flex items-center gap-1.5 rounded-full border border-[#DDD0FF] bg-[#F5F0FF] px-2.5 py-0.5 text-[11px] font-bold text-[#6D28D9]">
              <Sparkles className="h-3 w-3 shrink-0 text-[#8B5CF6]" aria-hidden />
              AI Career Platform
            </span>
          </div>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
            {MARKETING_NAV.map((link) =>
              link.href === "/features" ? (
                <div
                  key={link.href}
                  className="relative"
                  onMouseEnter={() => setFeaturesOpen(true)}
                  onMouseLeave={() => setFeaturesOpen(false)}
                >
                  <Link
                    href={link.href}
                    aria-haspopup="true"
                    aria-expanded={featuresOpen}
                    onFocus={() => setFeaturesOpen(true)}
                    className={cn(
                      "flex items-center gap-1 rounded-[10px] px-3.5 py-2 text-sm font-semibold transition-colors",
                      isActive(link.href)
                        ? "bg-[#EFF6FF] text-[#2563EB]"
                        : "text-[#64748B] hover:bg-[#EFF6FF]/70 hover:text-[#11183F]",
                    )}
                  >
                    {link.label}
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden />
                  </Link>
                  <AnimatePresence>
                    {featuresOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 6 }}
                        transition={{ duration: 0.16 }}
                        className="absolute left-1/2 top-full z-20 mt-1.5 w-72 -translate-x-1/2 overflow-hidden rounded-[16px] border border-[#E2E8F0] bg-white p-2 shadow-card-hover"
                      >
                        <div className="mb-1 flex items-center justify-between px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                          <span className="flex items-center gap-1.5 text-[#6D28D9]">
                            <Sparkles className="h-3 w-3 text-[#8B5CF6]" aria-hidden /> Platform Modules
                          </span>
                          <span className="rounded-full bg-[#EFF6FF] px-2 py-0.5 text-[9px] font-bold text-[#2563EB]">
                            7 Modules
                          </span>
                        </div>
                        {FEATURE_MENU.map((feature) => (
                          <Link
                            key={feature.href}
                            href={feature.href}
                            onClick={() => setFeaturesOpen(false)}
                            className={cn(
                              "flex items-center justify-between rounded-[10px] px-3 py-2 text-sm font-medium transition-colors",
                              isActive(feature.href)
                                ? "bg-[#EFF6FF] text-[#2563EB] font-semibold"
                                : "text-[#1E293B] hover:bg-[#EFF6FF]/70 hover:text-[#2563EB]",
                            )}
                          >
                            <span>{feature.label}</span>
                            <span
                              className={cn(
                                "h-1.5 w-1.5 rounded-full",
                                isActive(feature.href) ? "bg-[#2563EB]" : "bg-[#C7D9FF]",
                              )}
                              aria-hidden
                            />
                          </Link>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "rounded-[10px] px-3.5 py-2 text-sm font-semibold transition-colors",
                    isActive(link.href)
                      ? "bg-[#EFF6FF] text-[#2563EB]"
                      : "text-[#64748B] hover:bg-[#EFF6FF]/70 hover:text-[#11183F]",
                  )}
                  aria-current={isActive(link.href) ? "page" : undefined}
                >
                  {link.label}
                </Link>
              ),
            )}
          </nav>

          <div className="hidden items-center gap-2.5 md:flex shrink-0">
            <Link
              href="/login"
              className={cn(BENTO_PILL_SECONDARY, "inline-flex h-9 items-center justify-center px-4 text-sm font-semibold")}
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className={cn(BENTO_GRADIENT_CTA, "inline-flex h-9 items-center justify-center gap-1.5 px-4 text-sm font-semibold")}
            >
              Start Free
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </div>

          <button
            type="button"
            className="relative rounded-[10px] border border-[#E2E8F0] bg-white p-2 text-[#11183F] shadow-card md:hidden hover:border-[#C7D9FF]"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="mobile-nav-drawer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-x-0 top-16 bottom-0 z-50 overflow-y-auto bg-[#11183F]/30 backdrop-blur-xs md:hidden"
            onClick={(e) => {
              if (e.target === e.currentTarget) setMenuOpen(false);
            }}
          >
            <motion.div
              initial={{ y: -10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -10, opacity: 0 }}
              className="border-b border-[#E2E8F0] bg-white px-4 py-4 shadow-card-hover pb-[max(1.25rem,env(safe-area-inset-bottom))]"
            >
              <div className="mb-3 flex items-center justify-between rounded-[12px] border border-[#DDD0FF] bg-[#F5F0FF] px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider text-[#6D28D9]">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-[#8B5CF6]" aria-hidden />
                  CareerSphereAI
                </span>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] text-[#2563EB] border border-[#C7D9FF]">
                  Live Workspace
                </span>
              </div>

              <div className="space-y-1">
                {MARKETING_NAV.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={onNavClick}
                    aria-current={isActive(link.href) ? "page" : undefined}
                    className={cn(
                      "block rounded-[10px] px-3.5 py-2.5 text-base font-semibold transition-colors",
                      isActive(link.href)
                        ? "bg-[#EFF6FF] text-[#2563EB]"
                        : "text-[#1E293B] hover:bg-[#EFF6FF]",
                    )}
                  >
                    {link.label}
                  </Link>
                ))}
              </div>

              <details className="mt-2 rounded-[12px] border border-[#E2E8F0] bg-[#FAFBFF]">
                <summary className="cursor-pointer list-none px-3.5 py-2.5 text-sm font-bold text-[#11183F]">
                  All 7 Platform Modules
                </summary>
                <div className="px-2 pb-2 space-y-0.5">
                  {FEATURE_MENU.map((feature) => (
                    <Link
                      key={feature.href}
                      href={feature.href}
                      onClick={onNavClick}
                      className={cn(
                        "block rounded-[8px] px-3 py-2 text-sm font-medium transition-colors",
                        isActive(feature.href)
                          ? "bg-[#EFF6FF] text-[#2563EB] font-semibold"
                          : "text-[#64748B] hover:bg-[#EFF6FF] hover:text-[#11183F]",
                      )}
                    >
                      {feature.label}
                    </Link>
                  ))}
                </div>
              </details>

              <div className="mt-4 flex flex-col gap-2.5 border-t border-[#E2E8F0] pt-4">
                <Link
                  href="/login"
                  onClick={onNavClick}
                  className={cn(BENTO_PILL_SECONDARY, "flex h-11 w-full items-center justify-center text-sm font-semibold")}
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  onClick={onNavClick}
                  className={cn(BENTO_GRADIENT_CTA, "flex h-11 w-full items-center justify-center gap-1.5 text-sm font-semibold")}
                >
                  Start Free <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

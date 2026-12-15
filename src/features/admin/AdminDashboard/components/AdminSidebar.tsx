"use client";

import { useEffect, useMemo, useState } from 'react';
import { PanelLeftClose, LogOut, Plus, ChevronDown } from 'lucide-react';
import Image from "next/image";
import Link from "next/link";
import { cn } from '@/lib/cn';
import { useAuthStore } from '@/stores/auth-store';
import { ADMIN_TABS } from '@/features/admin/AdminDashboard/components/adminData';
import type { AdminTab } from '@/features/admin/AdminDashboard/components/adminData';

export interface AdminSidebarProps {
  activeTab: AdminTab['id'];
  onSelectTab: (id: AdminTab['id']) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  /** Role-filtered tabs from the shell; defaults to every tab. */
  tabs?: AdminTab[];
}

export default function AdminSidebar({
  activeTab,
  onSelectTab,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  tabs = ADMIN_TABS,
}: AdminSidebarProps) {
  const { user, logout } = useAuthStore();

  const groups = useMemo(() => [...new Set(tabs.map((t) => t.group))], [tabs]);
  const activeGroup = useMemo(
    () => tabs.find((t) => t.id === activeTab)?.group ?? groups[0] ?? 'Overview',
    [tabs, activeTab, groups]
  );
  const [groupOverride, setGroupOverride] = useState<{ group: string | null; forActive: string } | null>(null);
  const openGroup =
    groupOverride && groupOverride.forActive === activeGroup ? groupOverride.group : activeGroup;

  // Lock body scroll on mobile when drawer is active
  useEffect(() => {
    if (mobileOpen) {
      const original = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = original;
      };
    }
  }, [mobileOpen]);

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-[#11183F]/40 backdrop-blur-xs lg:hidden" onClick={onCloseMobile} />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex flex-col h-dvh max-h-dvh overflow-hidden bg-[#FFFFFF] border-r border-[#E2E8F0] shadow-card lg:shadow-none transition-all duration-200',
          collapsed ? 'w-[72px]' : 'w-[252px] max-w-[85vw]',
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        {/* Brand */}
        <div className="flex items-center gap-2.5 h-16 px-4 border-b border-[#E2E8F0] shrink-0">
          <Image src="/Logo.png" alt="CareerSphereAI Logo" width={36} height={36} className="w-9 h-9 rounded-xl object-contain shrink-0" />
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#11183F] leading-tight tracking-tight">
                Career<span className="text-[#2563EB]">Sphere</span><span className="text-[#6D28D9]">AI</span>
              </p>
              <p className="text-[10px] text-[#6D28D9] uppercase tracking-wider font-bold">Admin Console</p>
            </div>
          )}
          <button
            onClick={onToggleCollapse}
            className="ml-auto hidden lg:flex h-8 w-8 items-center justify-center rounded-lg text-[#64748B] hover:text-[#11183F] hover:bg-[#EFF6FF] transition-colors cursor-pointer"
            aria-label="Toggle sidebar"
          >
            <PanelLeftClose className={cn('w-4 h-4 transition-transform', collapsed && 'rotate-180')} />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 min-h-0 overflow-y-auto px-3 py-4 space-y-2.5 no-scrollbar overscroll-contain">
          {groups.map((group) => {
            const isGroupOpen = collapsed || openGroup === group;
            const groupTabs = tabs.filter((t) => t.group === group);
            return (
              <div key={group} className="space-y-1">
                {!collapsed && (
                  <button
                    type="button"
                    onClick={() =>
                      setGroupOverride({
                        group: openGroup === group ? null : group,
                        forActive: activeGroup,
                      })
                    }
                    aria-expanded={isGroupOpen}
                    className="flex w-full items-center justify-between px-2.5 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest text-[#64748B] hover:text-[#11183F] hover:bg-[#FAFBFF] transition-colors cursor-pointer"
                  >
                    <span>{group}</span>
                    <ChevronDown
                      className={cn(
                        'h-3.5 w-3.5 text-[#94A3B8] transition-transform duration-200',
                        isGroupOpen && 'rotate-180 text-[#2563EB]'
                      )}
                      aria-hidden
                    />
                  </button>
                )}
                {isGroupOpen && (
                  <div className="space-y-0.5">
                    {groupTabs.map((tab) => {
                      const Icon = tab.icon;
                      const active = activeTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          onClick={() => { onSelectTab(tab.id); onCloseMobile(); }}
                          title={collapsed ? tab.label : undefined}
                          className={cn(
                            'group relative flex items-center gap-3 w-full px-3 py-2 rounded-[10px] text-[13px] transition-all duration-200 cursor-pointer',
                            active
                              ? 'bg-gradient-to-r from-[#2563EB] via-[#6D28D9] to-[#D946EF] text-white font-semibold shadow-sm'
                              : 'text-[#64748B] font-medium hover:text-[#11183F] hover:bg-[#EFF6FF]',
                            collapsed && 'justify-center px-0'
                          )}
                        >
                          <Icon className={cn('w-[17px] h-[17px] shrink-0', active ? 'text-white' : 'text-[#64748B] group-hover:text-[#2563EB]')} />
                          {!collapsed && <span className="truncate">{tab.label}</span>}
                          {!collapsed && tab.badge ? (
                            <span className={cn(
                              'ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded-full',
                              active ? 'bg-white/20 text-white' : 'bg-[#EEF4FF] text-[#2563EB]'
                            )}>
                              {tab.badge}
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          {/* Quick add */}
          {!collapsed && (
            <div className="pt-2">
              <button
                onClick={() => onSelectTab('vocabulary')}
                className="flex items-center justify-center gap-2 w-full py-2.5 rounded-[10px] bg-gradient-to-r from-[#2563EB] via-[#6D28D9] to-[#D946EF] text-white text-xs font-semibold shadow-sm hover:opacity-95 transition-opacity cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Add Content
              </button>
            </div>
          )}
        </nav>

        {/* Footer: admin profile */}
        <div className="p-3 border-t border-[#E2E8F0] shrink-0 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-[#FAFBFF]">
          <div className={cn('flex items-center gap-2.5', collapsed && 'justify-center')}>
            <div className="w-8 h-8 rounded-full bg-[#EEF4FF] border border-[#C7D9FF] text-[#2563EB] flex items-center justify-center text-xs font-bold shrink-0">
              {(user?.name || user?.email || 'A').charAt(0).toUpperCase()}
            </div>
            {!collapsed && (
              <>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[#11183F] truncate">{user?.name || 'Administrator'}</p>
                  <p className="text-[10px] text-[#64748B] truncate">{user?.email || 'admin@sphere.ai'}</p>
                </div>
                <button
                  onClick={() => logout('/admin-login')}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[#94A3B8] hover:text-[#DC2626] hover:bg-red-50 transition-colors cursor-pointer"
                  aria-label="Sign out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
          {!collapsed && (
            <Link href="/dashboard" className="mt-2 block text-center text-[11px] text-[#64748B] hover:text-[#2563EB] font-semibold transition-colors">
              ← Back to student app
            </Link>
          )}
        </div>
      </aside>
    </>
  );
}

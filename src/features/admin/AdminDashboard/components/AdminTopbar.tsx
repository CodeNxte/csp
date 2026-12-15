"use client";

import { useEffect } from 'react';
import { Search, Menu, Globe } from 'lucide-react';
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Badge } from '@/components/ui/Badge';
import { ADMIN_TABS } from '@/features/admin/AdminDashboard/components/adminData';
import AdminNotifications from '@/features/admin/AdminDashboard/components/AdminNotifications';

export default function AdminTopbar({ activeTab, onOpenMobile }: { activeTab: string; onOpenMobile: () => void }) {
  const tab = ADMIN_TABS.find((t) => t.id === activeTab);
  const router = useRouter();

  // "View all in Activity" button inside the notifications dropdown
  // navigates to the Activity panel.
  useEffect(() => {
    const openActivity = () => router.push('/admin?tab=activity');
    window.addEventListener('admin-open-activity', openActivity);
    return () => window.removeEventListener('admin-open-activity', openActivity);
  }, [router]);

  return (
    <header className="h-14 shrink-0 flex items-center gap-3 px-4 sm:px-6 bg-[#FFFFFF]/80 backdrop-blur-md border-b border-[#E2E8F0]">
      <button
        className="lg:hidden text-[#11183F] hover:text-[#2563EB] rounded-[10px] p-1.5 hover:bg-[#EFF6FF] transition-colors cursor-pointer"
        onClick={onOpenMobile}
        aria-label="Open menu"
      >
        <Menu className="w-5 h-5" />
      </button>

      <div className="flex items-center gap-2 lg:hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/Logo.png" alt="CareerSphereAI Logo" width={28} height={28} className="h-7 w-7 rounded-lg object-contain" />
        <span className="text-sm font-bold tracking-tight text-[#11183F]">
          Career<span className="text-[#2563EB]">Sphere</span><span className="text-[#6D28D9]">AI</span>
        </span>
      </div>

      <div className="hidden lg:block min-w-0">
        <h2 className="text-sm font-bold text-[#11183F] truncate">{tab?.label || 'Admin Control'}</h2>
        <p className="text-[11px] text-[#64748B] font-medium">Admin Console · Platform Operations & Analytics</p>
      </div>

      {/* Global search */}
      <div className="hidden md:flex relative ml-6 flex-1 max-w-sm">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8]" />
        <input
          type="text"
          placeholder="Search users, assessments, records…"
          className="w-full h-9 bg-[#FFFFFF] border border-[#E2E8F0] rounded-full pl-9 pr-4 text-xs text-[#1E293B] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 transition-all shadow-2xs"
        />
      </div>

      <div className="ml-auto flex items-center gap-2">
        <Badge color="green" dot className="hidden sm:inline-flex">All systems operational</Badge>
        <Link
          href="/"
          className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#2563EB] px-3 py-1.5 rounded-[10px] hover:bg-[#EFF6FF] transition-colors"
        >
          <Globe className="w-3.5 h-3.5" /> View Main Site
        </Link>
        <AdminNotifications />
      </div>
    </header>
  );
}

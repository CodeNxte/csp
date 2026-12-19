"use client";

import React, { useEffect } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { useAuthStore } from "@/stores/auth-store";
import { useGamifyStore } from "@/stores/gamify-store";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { initialized, fetchMe } = useAuthStore();
  const { progress, fetchProgress } = useGamifyStore();

  useEffect(() => {
    if (!initialized) void fetchMe();
  }, [initialized, fetchMe]);

  useEffect(() => {
    if (!progress) void fetchProgress();
  }, [progress, fetchProgress]);

  return (
    <div className="min-h-screen flex text-[#111B55]">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar />
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-5 sm:py-6 pb-24 lg:pb-8">
          {children}
        </main>
      </div>
      <MobileBottomNav />
    </div>
  );
}

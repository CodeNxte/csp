"use client";

import { useState, type ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { MobileBottomNav } from "./MobileBottomNav";

export function AppShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="relative flex min-h-dvh w-full overflow-x-hidden">
      <Sidebar collapsed={collapsed} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onToggleCollapse={() => setCollapsed((c) => !c)} />
        <main className="flex-1 w-full pb-20 lg:pb-8">{children}</main>
      </div>
      <MobileBottomNav />
    </div>
  );
}

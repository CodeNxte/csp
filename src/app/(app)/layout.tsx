import type { ReactNode } from "react";
import type { Metadata } from "next";
import { AppShell } from "@/components/layout/AppShell";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

/**
 * Protected workspace group.
 *
 * `src/proxy.ts` already redirects anonymous requests to `/login` and verifies
 * the httpOnly session cookie, so this layout only needs to mount the shared
 * chrome (Sidebar + Topbar + AI Mentor) and the session-restore gate.
 */
export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}



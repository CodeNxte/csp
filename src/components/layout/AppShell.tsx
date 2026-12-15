"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth-store";
import { useUIStore } from "@/stores/ui-store";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { AIMentorWidget } from "./AIMentorWidget";
import { MobileBottomNav } from "./MobileBottomNav";
import { cn } from "@/lib/cn";
import notificationService from "@/services/notification.service";
import { useActiveSessionStore } from "@/stores/active-session-store";
import { ActiveSessionGuardModal } from "@/components/session/ActiveSessionGuardModal";

export function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();

  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isLoading = useAuthStore((s) => s.isLoading);
  const hydrated = useAuthStore((s) => s.hydrated);
  const sessionChecked = useAuthStore((s) => s.sessionChecked);
  const fetchProfile = useAuthStore((s) => s.fetchProfile);
  const hydrate = useAuthStore((s) => s.hydrate);
  const sidebarCollapsed = useUIStore((s) => s.sidebarCollapsed);
  const setNotifications = useUIStore((s) => s.setNotifications);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!isAuthenticated) return;
    let alive = true;
    void (async () => {
      try {
        const rows = await notificationService.getAll();
        if (alive) {
          setNotifications(rows.map((n) => ({ ...n, read: Boolean(n.read) })));
        }
      } catch {
        /* badge remains quiet if offline */
      }
    })();
    return () => {
      alive = false;
    };
  }, [isAuthenticated, setNotifications]);

  useEffect(() => {
    if (isAuthenticated && !user && !isLoading) {
      void fetchProfile();
    }
  }, [isAuthenticated, user, isLoading, fetchProfile]);

  useEffect(() => {
    if (hydrated && sessionChecked && !isAuthenticated) router.replace("/login");
  }, [hydrated, sessionChecked, isAuthenticated, router]);

  useEffect(() => {
    const handleDocumentClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest?.("a") as HTMLAnchorElement | null;
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href) return;
      if (href.startsWith("#") || anchor.target === "_blank") return;
      if (anchor.origin !== window.location.origin && !href.startsWith("/")) return;

      const sessionStore = useActiveSessionStore.getState();
      if (sessionStore.isSessionActive()) {
        const currentPath = window.location.pathname + window.location.search;
        if (href !== currentPath) {
          e.preventDefault();
          e.stopPropagation();
          sessionStore.requestNavigation({ type: "url", targetUrl: href });
        }
      }
    };

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (useActiveSessionStore.getState().isSessionActive()) {
        e.preventDefault();
        e.returnValue = "";
        return "";
      }
    };

    const handlePopState = () => {
      const sessionStore = useActiveSessionStore.getState();
      if (sessionStore.isSessionActive()) {
        window.history.pushState({ activeSessionGuard: true }, "", window.location.href);
        sessionStore.requestNavigation({ type: "popstate" });
      }
    };

    document.addEventListener("click", handleDocumentClick, true);
    window.addEventListener("beforeunload", handleBeforeUnload);
    window.addEventListener("popstate", handlePopState);

    return () => {
      document.removeEventListener("click", handleDocumentClick, true);
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  if (!hydrated || !sessionChecked || (!user && isLoading)) {
    return (
      <div className="relative flex h-dvh max-h-dvh w-full overflow-hidden bg-[url('/image.png')] bg-cover bg-center bg-no-repeat" role="status" aria-label="Loading workspace">
        <aside className="hidden lg:flex w-64 h-dvh max-h-dvh flex-col border-r border-[#E2E8F0] bg-white p-4 space-y-4 shrink-0 animate-pulse">
          <div className="h-9 w-40 rounded-[10px] bg-[#EEF2FF]" />
          <div className="space-y-2 pt-6">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="h-9 w-full rounded-[10px] bg-[#F5F7FF]" />
            ))}
          </div>
        </aside>

        <div className="flex h-dvh max-h-dvh flex-1 flex-col overflow-hidden">
          <header className="h-16 w-full border-b border-[#E2E8F0] bg-white px-6 flex items-center justify-between animate-pulse shrink-0">
            <div className="h-7 w-48 rounded-[10px] bg-[#EEF2FF]" />
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-full bg-[#F5F7FF]" />
              <div className="h-8 w-8 rounded-full bg-[#F5F7FF]" />
            </div>
          </header>

          <main className="relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto p-4 sm:p-6 lg:p-8 space-y-6 animate-pulse">
            <div className="space-y-2">
              <div className="h-7 w-52 rounded-[10px] bg-[#EEF2FF]" />
              <div className="h-4 w-80 rounded-[8px] bg-[#FAFBFF]" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-24 bg-white border border-[#E2E8F0] rounded-[16px] shadow-card" />
              ))}
            </div>
            <div className="h-72 bg-white border border-[#E2E8F0] rounded-[20px] shadow-card" />
          </main>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) return null;

  return (
    <div
      style={{
        ["--sidebar-width" as string]: sidebarCollapsed ? "72px" : "236px",
        ["--navbar-height" as string]: "56px",
      }}
      className="relative flex h-dvh max-h-dvh w-full overflow-hidden bg-[#F5F7FF]"
    >
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 bg-[url('/image.png')] bg-cover bg-center bg-no-repeat"
      />
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 bg-[#F5F7FF]/20"
      />

      <Sidebar />
      <div
        className={cn(
          "relative z-10 flex h-dvh max-h-dvh flex-1 flex-col overflow-hidden transition-all duration-200",
          sidebarCollapsed ? "lg:ml-[72px]" : "lg:ml-[236px]",
        )}
      >
        <Topbar />
        <AIMentorWidget />
        <ActiveSessionGuardModal />
        <main
          id="workspace-viewport"
          className="relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain pb-20 lg:pb-6"
        >
          {children}
        </main>
        <MobileBottomNav />
      </div>
    </div>
  );
}

export default AppShell;

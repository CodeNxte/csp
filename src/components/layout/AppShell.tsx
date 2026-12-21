"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth-store";
import { useUIStore } from "@/stores/ui-store";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { AIMentorWidget } from "./AIMentorWidget";
import { MobileBottomNav } from "./MobileBottomNav";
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
      <div className="relative flex h-dvh max-h-dvh w-full overflow-hidden bg-[#F5F7FF]" role="status" aria-label="Loading workspace">
        <aside className="hidden lg:flex w-[218px] h-dvh max-h-dvh flex-col border-r border-[#E2E8F0] bg-white p-3 space-y-4 shrink-0 animate-pulse">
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
        ["--sidebar-width" as string]: sidebarCollapsed ? "68px" : "218px",
        ["--navbar-height" as string]: "72px",
      }}
      className="relative flex h-dvh max-h-dvh w-full overflow-hidden bg-[#F5F7FF]"
    >
      <div
        aria-hidden
        className="pointer-events-none select-none fixed inset-0 z-0 overflow-hidden"
      >
        <div
          className="absolute inset-0 bg-[url('/image.png')] bg-cover bg-center bg-no-repeat opacity-20"
          style={{
            maskImage: "radial-gradient(ellipse at center, rgba(0,0,0,0.85) 20%, transparent 92%)",
            WebkitMaskImage: "radial-gradient(ellipse at center, rgba(0,0,0,0.85) 20%, transparent 92%)",
          }}
        />
        <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(245,247,255,0.90)_0%,rgba(255,255,255,0.88)_52%,rgba(245,240,255,0.90)_100%)]" />
        <div
          className="absolute -top-36 -left-24 h-[480px] w-[480px] rounded-full bg-[#3185F6]/[0.04] blur-[110px] will-change-transform animate-aurora-drift"
          style={{
            maskImage: "radial-gradient(circle, black 10%, transparent 70%)",
            WebkitMaskImage: "radial-gradient(circle, black 10%, transparent 70%)",
          }}
        />
        <div
          className="absolute -bottom-32 right-0 h-[480px] w-[480px] rounded-full bg-[#7138E8]/[0.04] blur-[110px] will-change-transform animate-aurora-drift [animation-delay:-11s]"
          style={{
            maskImage: "radial-gradient(circle, black 10%, transparent 70%)",
            WebkitMaskImage: "radial-gradient(circle, black 10%, transparent 70%)",
          }}
        />
      </div>

      <Sidebar />
      <div className="relative z-10 flex h-dvh max-h-dvh min-w-0 flex-1 flex-col overflow-hidden">
        <Topbar />
        <AIMentorWidget />
        <ActiveSessionGuardModal />
        <main
          id="workspace-viewport"
          className="relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-4 sm:px-5 lg:px-6 py-4 sm:py-5 pb-24 lg:pb-8"
        >
          {children}
        </main>
        <MobileBottomNav />
      </div>
    </div>
  );
}

export default AppShell;

"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth-store";
import { GlobalLoader } from "@/components/shared/GlobalLoader";

/**
 * Standalone admin gate: authenticated + role in
 * admin/super_admin/content_admin, else /admin-login. No main-app chrome (the
 * dashboard renders its own admin UI).
 */
export function AdminGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isLoading = useAuthStore((s) => s.isLoading);
  const hydrated = useAuthStore((s) => s.hydrated);
  const sessionChecked = useAuthStore((s) => s.sessionChecked);
  const fetchProfile = useAuthStore((s) => s.fetchProfile);
  const hydrate = useAuthStore((s) => s.hydrate);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (isAuthenticated && !user && !isLoading) {
      fetchProfile().catch(() => {});
    }
  }, [isAuthenticated, user, isLoading, fetchProfile]);

  const sessionReady = hydrated && sessionChecked && (!isLoading || !!user);
  const roleOk =
    user?.role === "admin" || user?.role === "super_admin" || user?.role === "content_admin";

  useEffect(() => {
    if (!hydrated || !sessionChecked) return;
    if (!isAuthenticated) router.replace("/admin-login");
    else if (sessionReady && !roleOk) router.replace("/admin-login");
  }, [hydrated, sessionChecked, isAuthenticated, sessionReady, roleOk, router]);

  if (!hydrated || !sessionChecked || !isAuthenticated) return null;

  if (!sessionReady) {
    return (
      <div className="min-h-dvh w-full bg-[#F8FAFC] flex items-center justify-center">
        <GlobalLoader variant="page" className="" label="Verifying admin session…" />
      </div>
    );
  }

  if (!roleOk) return null;

  return <>{children}</>;
}

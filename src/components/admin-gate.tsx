"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth-store";
import { GlobalLoader } from "@/components/shared/GlobalLoader";

export function AdminGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, initialized, fetchMe } = useAuthStore();

  useEffect(() => {
    if (!initialized) {
      void fetchMe();
    }
  }, [initialized, fetchMe]);

  useEffect(() => {
    if (initialized && (!user || !["admin", "super_admin", "content_admin"].includes(user.role))) {
      router.replace("/admin-login");
    }
  }, [initialized, user, router]);

  if (!initialized || !user) {
    return <GlobalLoader label="Verifying admin session..." />;
  }

  if (!["admin", "super_admin", "content_admin"].includes(user.role)) {
    return <GlobalLoader label="Redirecting to Admin Sign In..." />;
  }

  return <>{children}</>;
}

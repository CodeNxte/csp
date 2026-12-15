"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth-store";

/**
 * Router-aware auth facade for Client Components.
 *
 * `requireAuth` (default true) redirects to /login once the store has settled
 * and reports no session.
 */
export function useAuth(requireAuth = true) {
  const router = useRouter();
  const { user, isAuthenticated, isLoading, login, register, logout, fetchProfile, error, clearError } =
    useAuthStore();

  useEffect(() => {
    if (isAuthenticated && !user) {
      void fetchProfile().catch((error: unknown) => {
        if (process.env.NODE_ENV === "development") {
          console.warn("[useAuth] fetchProfile failed", error);
        }
      });
    }
  }, [isAuthenticated, user, fetchProfile]);

  useEffect(() => {
    if (requireAuth && !isAuthenticated && !isLoading) {
      router.push("/login");
    }
  }, [requireAuth, isAuthenticated, isLoading, router]);

  return {
    user,
    isAuthenticated,
    isLoading,
    login,
    register,
    logout,
    fetchProfile,
    error,
    clearError,
  };
}

export default useAuth;

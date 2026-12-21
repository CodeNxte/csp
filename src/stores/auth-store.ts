"use client";

import { create } from "zustand";
import { useRouter } from "next/navigation";
import {
  authService,
  type AuthUser,
  type LoginCredentials,
  type RegisterPayload,
  type SessionPayload,
} from "@/services/auth.service";
import { clearCachedQueries } from "@/lib/query-client";
import { clearTokens } from "@/lib/auth-tokens";
import { ApiError, apiFetch } from "@/lib/http";

const ADMIN_ROLES = ["admin", "super_admin", "content_admin"] as const;

export type { AuthUser };

export interface AuthState {
  user: AuthUser | null;
  token: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  /** False until the client has read localStorage - prevents SSR hydration mismatches. */
  hydrated: boolean;
  initialized: boolean;
  /** True once the initial server session check has settled (cookie-authenticated). */
  sessionChecked: boolean;
  error: string | null;

  login: (credentials: LoginCredentials) => Promise<AuthUser>;
  adminLogin: (credentials: LoginCredentials) => Promise<AuthUser>;
  register: (payload: RegisterPayload) => Promise<unknown>;
  completeVerification: (data: SessionPayload) => Promise<SessionPayload>;
  logout: (redirectTo?: string) => void;
  fetchProfile: () => Promise<void>;
  setUser: (user: AuthUser | null) => void;
  setError: (message: string | null) => void;
  clearError: () => void;
  hydrate: () => void;
  reset: () => void;
  fetchMe: () => Promise<AuthUser | null>;
}

function errorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error && err.message) return err.message;
  const maybeAxios = err as { response?: { data?: { message?: string } } } | null;
  return maybeAxios?.response?.data?.message || fallback;
}

/** Warm the XP/streak/level store so the chrome renders real values on first paint. */
async function warmGamify() {
  try {
    const { useGamifyStore } = await import("./gamify-store");
    await useGamifyStore.getState().refreshProgress();
  } catch {
    /* progress sync is non-critical */
  }
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  refreshToken: null,
  isAuthenticated: false,
  isLoading: false,
  hydrated: false,
  initialized: false,
  sessionChecked: false,
  error: null,

  /**
   * Session restore is server-verified: the httpOnly cookie authenticates a
   * /me round-trip. No tokens are ever read from (or written to) JS storage,
   * so XSS cannot exfiltrate a session.
   */
  fetchMe: async () => {
    set({ isLoading: true });
    try {
      const data = await apiFetch<{ user?: AuthUser } & Partial<AuthUser>>("/api/auth/me");
      const user = (data && "user" in data && data.user ? data.user : data) as AuthUser | null;
      set({ user, isAuthenticated: Boolean(user), isLoading: false, initialized: true });
      return user;
    } catch {
      set({ isLoading: false, initialized: true });
      return null;
    }
  },

  hydrate: () => {
    if (get().hydrated) return;
    set({ hydrated: true });
    void get().fetchProfile();
  },

  login: async (credentials) => {
    set({ isLoading: true, error: null });
    try {
      const result = await authService.login(credentials);
      if (!result?.user) throw new Error("Login response did not include a user.");

      // Session lives in the httpOnly cookie (Set-Cookie on the response).
      // Body tokens are intentionally NOT persisted anywhere.
      clearTokens();
      set({
        user: result.user,
        token: null,
        refreshToken: null,
        isAuthenticated: true,
        isLoading: false,
        sessionChecked: true,
      });

      // Login returns the raw user row (no derived fields). Pull /me so computed
      // profile state (e.g. `onboarded`) is present immediately.
      void get().fetchProfile();
      void warmGamify();
      return result.user;
    } catch (error) {
      set({ error: errorMessage(error, "Login failed"), isLoading: false });
      throw error;
    }
  },

  adminLogin: async (credentials) => {
    set({ isLoading: true, error: null });
    try {
      const result = await authService.login(credentials);
      const user = result?.user;
      if (!user || !(ADMIN_ROLES as readonly string[]).includes(user.role)) {
        throw new Error("Access denied. An administrator account is required.");
      }
      clearTokens();
      set({
        user,
        token: null,
        refreshToken: null,
        isAuthenticated: true,
        isLoading: false,
        sessionChecked: true,
      });
      void get().fetchProfile();
      return user;
    } catch (error) {
      set({ error: errorMessage(error, "Admin login failed"), isLoading: false });
      throw error;
    }
  },

  register: async (payload) => {
    set({ isLoading: true, error: null });
    try {
      // Registration does not create a session - the user must verify their email
      // with an OTP first. Tokens arrive only after OTP verification.
      const result = await authService.register(payload);
      set({ isLoading: false });
      return result;
    } catch (error) {
      set({ error: errorMessage(error, "Registration failed"), isLoading: false });
      throw error;
    }
  },

  /** Establishes the session after a successful OTP verification. */
  completeVerification: async (data) => {
    if (data?.user) {
      clearTokens();
      set({
        user: data.user,
        token: null,
        refreshToken: null,
        isAuthenticated: true,
        isLoading: false,
        sessionChecked: true,
        error: null,
      });
      void warmGamify();
    }
    return data;
  },

  logout: (redirectTo = "/login") => {
    void authService.logout().catch(() => {});
    clearTokens();
    clearCachedQueries();
    set({
      user: null,
      token: null,
      refreshToken: null,
      isAuthenticated: false,
      error: null,
      isLoading: false,
    });
    if (typeof window !== "undefined") {
      // Path-only redirect: never allow an absolute external URL (open-redirect guard).
      window.location.href = redirectTo.startsWith("/") ? redirectTo : "/login";
    }
  },

  fetchProfile: async () => {
    set({ isLoading: true });
    try {
      const res = await authService.getProfile();
      const data = (res && typeof res === "object" && "user" in res ? res.user : res) as AuthUser;
      set({ user: data, isAuthenticated: true, isLoading: false, sessionChecked: true });
      if (data) {
        void warmGamify();
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        get().logout();
      }
      set({ isLoading: false, sessionChecked: true });
    }
  },

  setUser: (user) => set({ user, isAuthenticated: Boolean(user) }),

  setError: (error) => set({ error }),
  clearError: () => set({ error: null }),

  reset: () => {
    clearTokens();
    clearCachedQueries();
    set({
      user: null,
      token: null,
      refreshToken: null,
      isAuthenticated: false,
      error: null,
      isLoading: false,
    });
  },
}));

/** Router-aware convenience hook for Client Components. */
export function useRequireAuth() {
  const router = useRouter();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const logout = useAuthStore((s) => s.logout);

  return {
    redirect: () => {
      if (!isAuthenticated) router.replace("/login");
    },
    logout,
  };
}

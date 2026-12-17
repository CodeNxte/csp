"use client";

import { create } from "zustand";
import { apiFetch, setClientAuthToken } from "@/lib/http";

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  username?: string | null;
  role: string;
  planId: string;
  target_role?: string | null;
  location?: string | null;
  bio?: string | null;
  profile_image?: string | null;
  xp: number;
  streak: number;
  verified?: boolean;
}

interface AuthState {
  user: AuthUser | null;
  loading: boolean;
  initialized: boolean;
  setUser: (user: AuthUser | null) => void;
  fetchMe: () => Promise<AuthUser | null>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: false,
  initialized: false,
  setUser: (user) => set({ user, initialized: true }),
  async fetchMe() {
    set({ loading: true });
    try {
      const data = await apiFetch<{ user: AuthUser } | AuthUser>("/api/auth/me");
      const user = data && "user" in data ? data.user : (data as AuthUser);
      set({ user, loading: false, initialized: true });
      return user;
    } catch {
      set({ user: null, loading: false, initialized: true });
      return null;
    }
  },
  async logout() {
    setClientAuthToken(null);
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
    } catch {
      /* ignore */
    }
    set({ user: null, initialized: true });
  },
}));

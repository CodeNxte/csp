"use client";

import { create } from "zustand";
import { apiFetch } from "@/lib/http";

export interface GamifyProgress {
  xp: number;
  levelNumber: number;
  level: string;
  streak: number;
  badges: string[];
  levelProgress: {
    level: number;
    xp: number;
    intoLevel: number;
    needed: number;
    percent: number;
    nextLevelXp: number;
  };
}

interface GamifyState {
  progress: GamifyProgress | null;
  loading: boolean;
  fetchProgress: () => Promise<GamifyProgress | null>;
  setProgress: (p: GamifyProgress | null) => void;
}

export const useGamifyStore = create<GamifyState>((set) => ({
  progress: null,
  loading: false,
  setProgress: (progress) => set({ progress }),
  async fetchProgress() {
    set({ loading: true });
    try {
      const p = await apiFetch<GamifyProgress>("/api/gamify");
      set({ progress: p, loading: false });
      return p;
    } catch {
      set({ loading: false });
      return null;
    }
  },
}));

"use client";

import { create } from "zustand";

export interface UINotification {
  id: number | string;
  title?: string;
  message: string;
  read: boolean;
  createdAt?: string;
  [key: string]: unknown;
}

export interface UIState {
  sidebarOpen: boolean;
  sidebarCollapsed: boolean;
  mobileSidebarOpen: boolean;
  mobileMenuOpen: boolean;
  notifications: UINotification[];
  unreadCount: number;
  aiMentorOpen: boolean;
  soundEnabled: boolean;
  voicePracticeSound: boolean;

  toggleSidebar: () => void;
  toggleSidebarCollapse: () => void;
  setMobileSidebarOpen: (value: boolean) => void;
  toggleMobileSidebar: () => void;
  setMobileMenuOpen: (open: boolean) => void;
  setAiMentorOpen: (value: boolean) => void;
  toggleAiMentor: () => void;
  setNotifications: (notifications: UINotification[]) => void;
  addNotification: (notification: UINotification) => void;
  markAllRead: () => void;
  markRead: (id: number | string) => void;
  setSoundEnabled: (value: boolean) => void;
  setVoicePracticeSound: (value: boolean) => void;
}

export const useUIStore = create<UIState>((set) => ({
  sidebarOpen: true,
  sidebarCollapsed: false,
  mobileSidebarOpen: false,
  mobileMenuOpen: false,
  notifications: [],
  unreadCount: 0,
  aiMentorOpen: false,
  soundEnabled: true,
  voicePracticeSound: true,

  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  toggleSidebarCollapse: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  setMobileSidebarOpen: (value) => set({ mobileSidebarOpen: value }),
  toggleMobileSidebar: () => set((state) => ({ mobileSidebarOpen: !state.mobileSidebarOpen })),
  setMobileMenuOpen: (open) => set({ mobileMenuOpen: open }),
  setAiMentorOpen: (value) => set({ aiMentorOpen: value }),
  toggleAiMentor: () => set((state) => ({ aiMentorOpen: !state.aiMentorOpen })),
  setNotifications: (notifications) =>
    set({ notifications, unreadCount: notifications.filter((n) => !n.read).length }),
  addNotification: (notification) =>
    set((state) => ({
      notifications: [notification, ...state.notifications],
      unreadCount: state.unreadCount + 1,
    })),
  markAllRead: () =>
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, read: true })),
      unreadCount: 0,
    })),
  markRead: (id) =>
    set((state) => ({
      notifications: state.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
      unreadCount: Math.max(0, state.unreadCount - 1),
    })),
  setSoundEnabled: (value) => set({ soundEnabled: value }),
  setVoicePracticeSound: (value) => set({ voicePracticeSound: value }),
}));

/** Alias used by legacy consumers importing `useUiStore`. */
export const useUiStore = useUIStore;

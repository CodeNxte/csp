"use client";

import api, { type CompatResponse } from "@/services/api";
import type { AppNotification } from "@/types";

/** Unwraps response data safely across different API formats */
function unwrapList(res: CompatResponse<AppNotification[]>): AppNotification[] {
  return (res?.data?.data ?? (res as unknown) ?? []) as AppNotification[];
}

let inFlightNotifications: Promise<AppNotification[]> | null = null;
let lastNotificationFetch = 0;
let cachedNotifications: AppNotification[] | null = null;
const NOTIF_DEDUPE_MS = 10_000;

/**
 * Enterprise Notification Service
 * Handles user notification fetching, unread tracking, and read state synchronization.
 * Includes in-flight deduplication and 10-second request caching to eliminate duplicate API calls.
 */
export const notificationService = {
  /** Fetch all notifications (latest 100) with automatic deduplication */
  getAll: async (force = false): Promise<AppNotification[]> => {
    if (!force && cachedNotifications && Date.now() - lastNotificationFetch < NOTIF_DEDUPE_MS) {
      return cachedNotifications;
    }
    if (!force && inFlightNotifications) {
      return inFlightNotifications;
    }

    inFlightNotifications = (async () => {
      try {
        const list = unwrapList(await api.get<AppNotification[]>("/api/notifications"));
        cachedNotifications = list;
        lastNotificationFetch = Date.now();
        return list;
      } finally {
        inFlightNotifications = null;
      }
    })();

    return inFlightNotifications;
  },

  /** Get count of unread notifications */
  getUnreadCount: async (): Promise<number> => {
    const list = await notificationService.getAll();
    return list.filter((n) => !n.read).length;
  },

  /** Mark a single notification as read */
  markRead: async (id: number): Promise<AppNotification | null> => {
    cachedNotifications = null;
    const res = await api.patch<AppNotification>(`/api/notifications/${id}/read`);
    return res.data?.data ?? null;
  },

  /** Mark all notifications as read */
  markAllRead: async (): Promise<null> => {
    cachedNotifications = null;
    const res = await api.post<null>("/api/notifications/read-all");
    return res.data?.data ?? null;
  },

  /** Clear/delete all notifications for the current user */
  clearAll: async (): Promise<null> => {
    cachedNotifications = null;
    const res = await api.delete<null>("/api/notifications");
    return res.data?.data ?? null;
  },
};

export type NotificationService = typeof notificationService;
export type NotificationsService = NotificationService;
export { notificationService as notificationsService };
export default notificationService;

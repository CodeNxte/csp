"use client";

import React, { useEffect, useState } from "react";
import { Bell, CheckCheck, CheckCircle2, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { apiFetch } from "@/lib/http";
import { activityService } from "@/services/api";

interface NotificationRow {
  id: number;
  title: string;
  message: string;
  type: string;
  read: boolean;
  createdAt: string;
}

export function NotificationsPage() {
  const [items, setItems] = useState<NotificationRow[]>([]);
  const [loading, setLoading] = useState(true);

  const loadNotifications = async () => {
    try {
      const res = await apiFetch<NotificationRow[]>("/api/notifications");
      setItems(Array.isArray(res) ? res : []);
    } catch {
      toast.error("Could not load notifications.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    queueMicrotask(() => {
      void loadNotifications();
    });
  }, []);

  const handleMarkRead = async (id: number) => {
    await activityService.markNotificationRead(id).catch(() => null);
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const handleMarkAll = async () => {
    await activityService.markAllNotificationsRead().catch(() => null);
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
    toast.success("All notifications marked as read.");
  };

  const handleClearAll = async () => {
    await apiFetch("/api/notifications", { method: "DELETE" }).catch(() => null);
    setItems([]);
    toast.success("Notifications cleared.");
  };

  if (loading) {
    return (
      <PageWrapper title="Notifications" subtitle="Loading your activity alerts...">
        <LoadingSkeleton className="h-64" />
      </PageWrapper>
    );
  }

  const unreadCount = items.filter((i) => !i.read).length;

  return (
    <PageWrapper
      title="Notifications"
      subtitle="Stay updated on CareerScore shifts, Skill Engine unlocks, and referral bonuses."
      icon={<Bell className="h-5 w-5" />}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleMarkAll} disabled={unreadCount === 0}>
            <CheckCheck className="h-3.5 w-3.5 text-[#3185F6]" />
            <span>Mark All Read</span>
          </Button>
          {items.length > 0 && (
            <Button variant="ghost" size="sm" onClick={handleClearAll}>
              <Trash2 className="h-3.5 w-3.5 text-[#EF476F]" />
              <span>Clear</span>
            </Button>
          )}
        </div>
      }
    >
      {items.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-6 w-6" />}
          title="You're all caught up"
          description="New CareerScore updates, milestone unlocks, and referral credits will appear here."
        />
      ) : (
        <div className="space-y-3">
          {unreadCount > 0 && (
            <p className="text-xs font-bold text-[#3185F6]">{unreadCount} unread notification{unreadCount > 1 ? "s" : ""}</p>
          )}
          {items.map((n) => (
            <Card
              key={n.id}
              tint={n.read ? "white" : "blue"}
              padding="md"
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Badge tone={n.read ? "neutral" : "blue"}>{n.type || "update"}</Badge>
                  <span className="text-xs text-[#68739B]">
                    {new Date(n.createdAt).toLocaleString()}
                  </span>
                </div>
                <h3 className="text-sm sm:text-base font-bold text-[#111B55]">{n.title}</h3>
                <p className="text-xs sm:text-sm text-[#68739B]">{n.message}</p>
              </div>
              {!n.read && (
                <Button size="sm" variant="soft" onClick={() => handleMarkRead(n.id)}>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Mark Read</span>
                </Button>
              )}
            </Card>
          ))}
        </div>
      )}
    </PageWrapper>
  );
}

export default NotificationsPage;

"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Bell,
  CheckCheck,
  Sparkles,
  Trophy,
  Video,
  Clock,
  ArrowRight,
} from "lucide-react";
import toast from "react-hot-toast";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Button } from "@/components/ui/Button";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { cn } from "@/lib/cn";

export default function NotificationsPage() {
  const {
    notifications,
    activities,
    markNotificationRead,
    markAllNotificationsRead,
  } = useWorkspaceStore();

  const [filter, setFilter] = useState<"All" | "Unread" | "Score" | "Milestone" | "Interview">("All");

  const unreadCount = notifications.filter((n) => n.unread).length;
  const filtered = notifications.filter((item) => {
    if (filter === "Unread") return item.unread;
    if (filter === "All") return true;
    return item.category === filter;
  });

  return (
    <PageWrapper
      breadcrumbs={[
        { label: "Progress", href: "/achievements" },
        { label: "Learning History & Notifications" },
      ]}
      icon={
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#3B82F6] via-[#6366F1] to-[#A855F7] text-white shadow-md">
          <Bell className="h-5 w-5" />
        </div>
      }
      title="Notifications & Learning History"
      subtitle="Track verified career alerts, leaderboard climbs, assessment diagnostics, and your recent activity ledger."
      actions={
        <Button
          variant="secondary"
          iconLeft={<CheckCheck className="h-4 w-4" />}
          onClick={() => {
            markAllNotificationsRead();
            toast.success("All notifications marked as read.");
          }}
        >
          Mark All Read ({unreadCount})
        </Button>
      }
    >
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Notifications Stream */}
        <div className="cs-frosted-card space-y-4 p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-[#11183F]">Inbox Alerts</h2>
            <div className="flex flex-wrap gap-1.5">
              {(["All", "Unread", "Score", "Milestone", "Interview"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-semibold transition",
                    filter === tab
                      ? "bg-gradient-to-r from-[#3B82F6] to-[#8B5CF6] text-white"
                      : "bg-[#F4F6FF] text-[#4B5578] hover:bg-[#E8EDFF]",
                  )}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {filtered.length === 0 ? (
              <div className="rounded-2xl border border-[#E6ECFF] bg-[#F8FAFF] p-8 text-center">
                <p className="text-sm font-bold text-[#11183F]">You&apos;re all caught up!</p>
                <p className="mt-1 text-xs text-[#6B7599]">No alerts match this filter right now.</p>
              </div>
            ) : (
              filtered.map((item) => {
                const Icon =
                  item.category === "Milestone"
                    ? Trophy
                    : item.category === "Interview"
                      ? Video
                      : Sparkles;
                return (
                  <div
                    key={item.id}
                    onClick={() => markNotificationRead(item.id)}
                    className={cn(
                      "cursor-pointer rounded-2xl border p-4 transition",
                      item.unread
                        ? "border-[#C7D2FE] bg-[#F5F7FF]"
                        : "border-[#E6ECFF] bg-white/85 hover:border-[#C7D2FE]",
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#3B82F6] to-[#8B5CF6] text-white">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-bold text-[#11183F]">{item.title}</p>
                          <span className="shrink-0 text-[11px] font-medium text-[#6B7599]">{item.timeAgo}</span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#4B5578]">{item.body}</p>
                        <Link
                          href={item.href}
                          className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#4F46E5] hover:underline"
                        >
                          Open Module <ArrowRight className="h-3 w-3" />
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Learning History Ledger */}
        <div className="cs-frosted-card space-y-4 p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#11183F]">Learning History Ledger</h2>
            <span className="rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[11px] font-bold text-[#4F46E5]">
              {activities.length} Records
            </span>
          </div>
          <div className="space-y-2.5">
            {activities.map((act) => (
              <Link
                key={act.id}
                href={act.href}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#E6ECFF] bg-white/90 px-4 py-3 transition hover:border-[#A5B4FC]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={cn(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white",
                      act.type === "completed"
                        ? "bg-[#10B981]"
                        : act.type === "badge"
                          ? "bg-[#F59E0B]"
                          : "bg-[#6366F1]",
                    )}
                  >
                    <Clock className="h-3.5 w-3.5" />
                  </div>
                  <p className="truncate text-xs font-bold text-[#11183F]">{act.title}</p>
                </div>
                <span className="shrink-0 text-[11px] font-medium text-[#6B7599]">{act.timeAgo}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}

"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { Search, User, Users, Send, Clock, Mail, AlertCircle, CheckCircle2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { cn } from "@/lib/cn";

type BroadcastMode = "all" | "specific";
type BroadcastType = "system" | "ai" | "info" | "success" | "warning";

interface BroadcastUser {
  id: number;
  name: string;
  email: string;
  username: string | null;
  status: string;
}

const TYPES: BroadcastType[] = ["system", "info", "success", "warning", "ai"];

/**
 * Broadcast notifications (admin/super_admin).
 *
 * Sends through POST /api/admin/broadcast: an in-app notification to every
 * active user, or to one or more selected users. Recipient count is previewed
 * before dispatch and every send is audit-logged server-side. This panel does
 * not send email - email delivery automation is a separate surface (Delivery Log).
 */
export default function BroadcastPanel() {
  // ── Selection ───────────────────────────────────────────────────────────
  const [mode, setMode] = useState<BroadcastMode>("all");
  const [targetUserIds, setTargetUserIds] = useState<Set<number>>(new Set());

  // User search
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<BroadcastUser[]>([]);
  const [searching, setSearching] = useState(false);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Content ─────────────────────────────────────────────────────────────
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [type, setType] = useState<BroadcastType>("system");

  // ── Delivery state ──────────────────────────────────────────────────────
  const [recipientCount, setRecipientCount] = useState<number | null>(null);
  const [fetchingCount, setFetchingCount] = useState(false);
  const [busy, setBusy] = useState(false);
  const [lastResult, setLastResult] = useState<{ delivered: number; mode: string } | null>(null);
  const [deliveryError, setDeliveryError] = useState<string | null>(null);
  const sendRef = useRef(false); // prevents duplicate submissions

  // ── User search (debounced) ─────────────────────────────────────────────
  const searchUsers = useCallback(async (q: string) => {
    if (!q.trim()) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    try {
      const res = await fetch(`/api/admin/users?search=${encodeURIComponent(q.trim())}&page=1&pageSize=10`);
      if (!res.ok) throw new Error("User search failed");
      const data = await res.json();
      const rows: Array<{ id: number; name: string; email: string; username: string | null; status: string }> =
        Array.isArray(data) ? data : (data.rows ?? []);
      setSearchResults(
        rows.map((u) => ({
          id: u.id,
          name: u.name ?? "",
          email: u.email ?? "",
          username: u.username ?? null,
          status: u.status ?? "active",
        }))
      );
    } catch {
      setSearchResults([]);
      toast.error("User search failed");
    } finally {
      setSearching(false);
    }
  }, []);

  const handleSearchChange = useCallback(
    (val: string) => {
      setSearchQuery(val);
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
      searchTimeoutRef.current = setTimeout(() => {
        void searchUsers(val);
      }, 300);
    },
    [searchUsers]
  );

  const toggleUser = (id: number) => {
    setTargetUserIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const isUserSelected = (id: number) => targetUserIds.has(id);

  // ── Recipient count preview ─────────────────────────────────────────────
  const fetchRecipientCount = useCallback(async () => {
    setFetchingCount(true);
    setRecipientCount(null);
    try {
      const params = new URLSearchParams();
      if (mode === "specific") {
        if (targetUserIds.size === 0) {
          setRecipientCount(0);
          return;
        }
        params.set("userIds", Array.from(targetUserIds).join(","));
      } else {
        params.set("segment", "all");
      }
      const res = await fetch(`/api/admin/broadcast?${params.toString()}`);
      if (!res.ok) throw new Error("Recipient preview failed");
      const data = await res.json();
      setRecipientCount(Number(data.recipientCount ?? 0));
    } catch {
      setRecipientCount(null);
      toast.error("Recipient preview failed");
    } finally {
      setFetchingCount(false);
    }
  }, [mode, targetUserIds]);

  useEffect(() => {
    // Recompute preview when selection changes, but not while a send is in flight.
    if (!sendRef.current) void fetchRecipientCount();
  }, [mode, targetUserIds, fetchRecipientCount]);

  // ── Send ────────────────────────────────────────────────────────────────
  const canSend = Boolean(message.trim()) && (mode === "all" || targetUserIds.size > 0);

  const send = async () => {
    if (!canSend || busy || sendRef.current) return;
    if (!message.trim()) {
      toast.error("Message is required");
      return;
    }
    if (mode === "specific" && targetUserIds.size === 0) {
      toast.error("Select at least one recipient");
      return;
    }

    sendRef.current = true;
    setBusy(true);
    setDeliveryError(null);
    setLastResult(null);

    try {
      const body: Record<string, unknown> = {
        title: title.trim() || "Admin Announcement",
        message: message.trim(),
        type,
      };
      if (mode === "specific") {
        body.mode = "specific_users";
        body.targetUserIds = Array.from(targetUserIds);
      } else {
        body.mode = "segment";
        body.segment = "all";
      }

      const res = await fetch("/api/admin/broadcast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Broadcast failed");

      setLastResult({ delivered: Number(data.deliveredCount ?? 0), mode: data.mode ?? mode });
      setDeliveryError(null);
      toast.success(
        `Notification sent to ${data.deliveredCount ?? 0} recipient${
          data.deliveredCount === 1 ? "" : "s"
        }`,
      );

      // Reset form after a successful send.
      setTitle("");
      setMessage("");
      setTargetUserIds(new Set());
      setRecipientCount(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Broadcast failed";
      setDeliveryError(msg);
      toast.error(msg);
    } finally {
      setBusy(false);
      sendRef.current = false;
    }
  };

  const selectedUsers = searchResults.filter((u) => targetUserIds.has(u.id));

  const typeLabel: Record<BroadcastType, string> = {
    system: "System",
    ai: "AI",
    info: "Info",
    success: "Success",
    warning: "Warning",
  };

  return (
    <div className="flex flex-col gap-6">
      <SectionHeader
        title="Broadcast Notification"
        subtitle="Send an in-app notification to all active users or to selected users. Every send is audit-logged."
        action={
          <Button variant="outline" size="sm" disabled={busy} onClick={() => setLastResult(null)}>
            <Clock className="w-3.5 h-3.5" /> Clear status
          </Button>
        }
      />

      <Card>
        <CardContent className="p-5 space-y-5">
          {/* Mode */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Send to</label>
            <div className="flex items-center gap-3 border rounded-lg border-[#E2E8F0] p-2 bg-slate-50/70">
              <button
                role="radio"
                aria-checked={mode === "all"}
                onClick={() => {
                  setMode("all");
                  setTargetUserIds(new Set());
                }}
                className={cn(
                  "flex items-center gap-2 rounded-md px-3 py-1.5 text-sm transition-colors",
                  mode === "all"
                    ? "bg-accent text-[#FFFFFF]"
                    : "text-slate-500 hover:text-slate-900 hover:bg-slate-50/80",
                )}
              >
                <input type="radio" readOnly checked={mode === "all"} aria-hidden />
                <Users className="w-3.5 h-3.5" />
                <span>All active users</span>
              </button>
              <button
                role="radio"
                aria-checked={mode === "specific"}
                onClick={() => setMode("specific")}
                className={cn(
                  "flex items-center gap-2 rounded-md px-3 py-1.5 text-sm transition-colors",
                  mode === "specific"
                    ? "bg-accent text-[#FFFFFF]"
                    : "text-slate-500 hover:text-slate-900 hover:bg-slate-50/80",
                )}
              >
                <input type="radio" readOnly checked={mode === "specific"} aria-hidden />
                <User className="w-3.5 h-3.5" />
                <span>Specific users</span>
              </button>
            </div>
          </div>

          {/* Specific user picker */}
          {mode === "specific" && (
            <div className="space-y-2">
              <div className="flex gap-2">
                <Input
                  value={searchQuery}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder="Search users by name, email or username…"
                  disabled={searching}
                  className="flex-1"
                  prefixIcon={searching ? Clock : Search}
                />
                <Button size="sm" disabled={searching || !searchQuery.trim()} onClick={() => void searchUsers(searchQuery)}>
                  Search
                </Button>
              </div>
              {searching && <p className="text-xs text-slate-500">Searching users…</p>}
              {searchResults.length > 0 && (
                <div className="border rounded-lg border-[#E2E8F0] max-h-60 overflow-y-auto">
                  <EmptyState
                    compact
                    title={searchResults.length === 0 ? "No users found" : undefined}
                    description={searchResults.length === 0 ? "Try a different name, email or username." : undefined}
                  />
                  {searchResults.map((u) => (
                    <button
                      key={u.id}
                      onClick={() => toggleUser(u.id)}
                      className={`flex items-center justify-between w-full px-3 py-2 text-sm border-b border-slate-200/60 last:border-b-0 transition-colors hover:bg-slate-50/80 ${
                        isUserSelected(u.id) ? "bg-[#EFF6FF] text-[#2563EB] text-[#2563EB]" : "text-slate-900"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-slate-50/70 flex items-center justify-center">
                          <User className="w-4 h-4 text-slate-500" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-slate-900 truncate">{u.name}</p>
                          <p className="text-xs text-slate-500 truncate">{u.email}</p>
                          {u.username && (
                            <p className="text-xs text-slate-500 truncate">@{u.username}</p>
                          )}
                        </div>
                      </div>
                      <Badge color={isUserSelected(u.id) ? "accent" : "gray"} size="xs">
                        {isUserSelected(u.id) ? "Selected" : "Select"}
                      </Badge>
                    </button>
                  ))}
                  {searchResults.length > 0 && selectedUsers.length > 0 && (
                    <p className="text-xs text-[#2563EB] px-3 py-1 font-medium">
                      {selectedUsers.length} user{selectedUsers.length === 1 ? "" : "s"} selected
                    </p>
                  )}
                </div>
              )}
              {searchResults.length === 0 && searchQuery.trim() && !searching && (
                <EmptyState compact title="No users found" description="Try a different name, email or username." />
              )}
            </div>
          )}

          {/* Content */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Title (optional)</label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Admin Announcement"
              maxLength={300}
            />
          </div>
          <div className="space-y-2">
            <div className="flex justify-between items-baseline gap-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Message</label>
              <span className="text-xs text-slate-500">{message.length}/2000</span>
            </div>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={4}
              maxLength={2000}
              placeholder="Write the announcement users will see in their notifications…"
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as BroadcastType)}
                className="w-full rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
              >
                {TYPES.map((t) => (
                  <option key={t} value={t}>
                    {typeLabel[t]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Preview */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Preview</label>
            <div className="rounded-lg border border-[#E2E8F0] bg-slate-50/70 p-3 text-sm">
              <div className="flex items-center gap-2 mb-1">
                <Mail className="w-4 h-4 text-slate-500" />
                <span className="font-semibold text-slate-900">{title.trim() || "Admin Announcement"}</span>
                <Badge color="gray" size="xs">{typeLabel[type]}</Badge>
              </div>
              <p className="text-slate-900">{message.trim() || "Your message will appear here."}</p>
            </div>
          </div>

          {/* Recipient count */}
          <div className="space-y-2">
            <div className="flex justify-between items-baseline gap-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Recipients</label>
              {fetchingCount ? (
                <span className="text-xs text-slate-500 flex items-center gap-1"><Clock className="w-3 h-3 animate-spin" /> Computing…</span>
              ) : recipientCount === null ? (
                <span className="text-xs text-slate-500">-</span>
              ) : (
                <span className={`text-xs font-semibold ${recipientCount === 0 ? "text-error" : "text-success"}`}>
                  {recipientCount} recipient{recipientCount === 1 ? "" : "s"}
                </span>
              )}
            </div>
            {mode === "specific" && targetUserIds.size > 0 && recipientCount === 0 && (
              <p className="text-xs text-error">None of the selected users are eligible (or were not found).</p>
            )}
            {mode === "specific" && targetUserIds.size > 0 && recipientCount != null && recipientCount > 0 && (
              <p className="text-xs text-slate-500">
                Confirm: this will send one notification to each of these {recipientCount} user(s). Sends cannot be recalled.
              </p>
            )}
          </div>

          {deliveryError && (
            <div className="rounded-lg bg-error/10 border border-error/20 p-3 text-sm">
              <AlertCircle className="w-4 h-4 text-error mb-1" />
              <p className="text-error font-medium">Send failed</p>
              <p className="text-xs text-error/80">{deliveryError}</p>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => {
              setTitle("");
              setMessage("");
              setTargetUserIds(new Set());
              setRecipientCount(null);
              setDeliveryError(null);
              setLastResult(null);
            }}>
              Reset
            </Button>
            <Button
              disabled={!canSend || busy}
              isLoading={busy}
              onClick={send}
            >
              {busy ? (
                <Send className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              {mode === "all" ? "Broadcast to all active users" : "Send to selected users"}
            </Button>
          </div>

          {lastResult && (
            <div className="mt-4 rounded-lg bg-success/10 border border-success/20 p-3 text-sm flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-success shrink-0" />
              <div>
                <p className="font-semibold text-slate-900">Delivered</p>
                <p className="text-xs text-slate-500">
                  {lastResult.delivered} notification{lastResult.delivered === 1 ? "" : "s"} sent to{" "}
                  {lastResult.mode === "all" ? "all active users" : "selected users"}.
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import {
  Database,
  Flag,
  Gift,
  Mail,
  Megaphone,
  MessageSquareWarning,
  Send,
  ShieldCheck,
  Trophy,
} from "lucide-react";
import toast from "react-hot-toast";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { Dropdown } from "@/components/ui/Dropdown";
import { Modal } from "@/components/ui/Modal";
import { apiFetch } from "@/lib/http";

interface FeatureFlag {
  id: string;
  label: string;
  description: string;
  enabled: boolean;
}

interface EscalationRow {
  id: number;
  userName: string;
  userEmail: string;
  status: string;
  category: string;
  priority: string;
  reason: string;
  summary: string;
  resolution?: string | null;
  internalNotes?: string | null;
  createdAt: string;
  transcript?: Array<{ role: string; content: string; createdAt: string }>;
}

interface AuditEntry {
  id: number;
  admin: string;
  action: string;
  target: string;
  time: string;
  severity: string;
}

interface DbTableInfo {
  name: string;
  label: string;
  group: string;
  count: number;
}

interface ReferralItem {
  id: number;
  code: string;
  status: string;
  rewardXp: number;
  referrerName: string;
  refereeName: string | null;
}

export function AdminCommsAndGovernance({ mode }: { mode: "comms" | "governance" }) {
  // Broadcast state
  const [segment, setSegment] = useState("all");
  const [recipientPreview, setRecipientPreview] = useState<number | null>(null);
  const [broadcastTitle, setBroadcastTitle] = useState("");
  const [broadcastType, setBroadcastType] = useState("system");
  const [broadcastMsg, setBroadcastMsg] = useState("");
  const [sendingBroadcast, setSendingBroadcast] = useState(false);

  // Templates & Campaigns
  const [emailTemplates, setEmailTemplates] = useState<Array<{ id: number; key: string; name: string; subject: string; status: string }>>([]);
  const [notifTemplates, setNotifTemplates] = useState<Array<{ id: number; key: string; name: string; title: string; type: string; status: string }>>([]);
  const [campaigns, setCampaigns] = useState<Array<{ id: string; name: string; templateKey: string; status: string }>>([]);

  // Escalations
  const [escalations, setEscalations] = useState<EscalationRow[]>([]);
  const [activeEsc, setActiveEsc] = useState<EscalationRow | null>(null);
  const [escStatus, setEscStatus] = useState("resolved");
  const [escResolution, setEscResolution] = useState("");
  const [savingEsc, setSavingEsc] = useState(false);

  // Referrals & Leaderboard
  const [referralMetrics, setReferralMetrics] = useState<{ totalReferrals: number; completedReferrals: number; conversionRate: number } | null>(null);
  const [referrals, setReferrals] = useState<ReferralItem[]>([]);
  const [leaderboard, setLeaderboard] = useState<Array<{ rank?: number; name: string; xp: number; streak: number }>>([]);

  // Governance & DB
  const [flags, setFlags] = useState<FeatureFlag[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);
  const [dbTables, setDbTables] = useState<DbTableInfo[]>([]);
  const [selectedTable, setSelectedTable] = useState("User");
  const [tableRows, setTableRows] = useState<Array<Record<string, unknown>>>([]);

  useEffect(() => {
    if (mode === "comms") {
      apiFetch<typeof emailTemplates>("/api/admin/email-templates").then((r) => setEmailTemplates(Array.isArray(r) ? r : [])).catch(() => null);
      apiFetch<typeof notifTemplates>("/api/admin/notification-templates").then((r) => setNotifTemplates(Array.isArray(r) ? r : [])).catch(() => null);
      apiFetch<typeof campaigns>("/api/admin/campaigns").then((r) => setCampaigns(Array.isArray(r) ? r : [])).catch(() => null);
      apiFetch<EscalationRow[]>("/api/admin/mentor/escalations?pageSize=20").then((r) => setEscalations(Array.isArray(r) ? r : [])).catch(() => null);
      apiFetch<{ metrics?: typeof referralMetrics; items?: ReferralItem[] }>("/api/admin/referrals")
        .then((r) => {
          if (r.metrics) setReferralMetrics(r.metrics);
          setReferrals(r.items || []);
        })
        .catch(() => null);
      apiFetch<{ leaderboard?: typeof leaderboard; entries?: typeof leaderboard } | typeof leaderboard>("/api/admin/leaderboard")
        .then((r) => {
          const list = Array.isArray(r) ? r : r.leaderboard || r.entries || [];
          setLeaderboard(list.slice(0, 10));
        })
        .catch(() => null);
    } else {
      apiFetch<FeatureFlag[]>("/api/admin/settings").then((r) => setFlags(Array.isArray(r) ? r : [])).catch(() => null);
      apiFetch<AuditEntry[]>("/api/admin/audit").then((r) => setAuditLogs(Array.isArray(r) ? r : [])).catch(() => null);
      apiFetch<DbTableInfo[]>("/api/admin/db/tables").then((r) => setDbTables(Array.isArray(r) ? r : [])).catch(() => null);
    }
  }, [mode]);

  useEffect(() => {
    if (mode !== "comms") return;
    apiFetch<{ recipientCount: number }>(`/api/admin/broadcast?segment=${encodeURIComponent(segment)}`)
      .then((r) => setRecipientPreview(r.recipientCount))
      .catch(() => setRecipientPreview(null));
  }, [mode, segment]);

  useEffect(() => {
    if (mode !== "governance" || !selectedTable) return;
    apiFetch<{ rows?: Array<Record<string, unknown>> }>(`/api/admin/db/${encodeURIComponent(selectedTable)}?pageSize=12`)
      .then((r) => setTableRows(r.rows || []))
      .catch(() => setTableRows([]));
  }, [mode, selectedTable]);

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastMsg.trim()) return;
    setSendingBroadcast(true);
    try {
      const res = await apiFetch<{ message?: string }>("/api/admin/broadcast", {
        method: "POST",
        body: JSON.stringify({
          title: broadcastTitle.trim() || "CareerSphereAI Announcement",
          type: broadcastType,
          segment,
          message: broadcastMsg.trim(),
        }),
      });
      toast.success(res.message || "Broadcast dispatched.");
      setBroadcastTitle("");
      setBroadcastMsg("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Broadcast failed.");
    } finally {
      setSendingBroadcast(false);
    }
  };

  const handleOpenEscalation = async (id: number) => {
    try {
      const full = await apiFetch<EscalationRow>(`/api/admin/mentor/escalations/${id}`);
      setActiveEsc(full);
      setEscStatus(full.status || "resolved");
      setEscResolution(full.resolution || "");
    } catch {
      toast.error("Could not load escalation transcript.");
    }
  };

  const handleSaveEscalation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEsc) return;
    setSavingEsc(true);
    try {
      await apiFetch(`/api/admin/mentor/escalations/${activeEsc.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: escStatus,
          resolution: escResolution.trim() || undefined,
        }),
      });
      toast.success("Escalation updated.");
      setActiveEsc(null);
      const refreshed = await apiFetch<EscalationRow[]>("/api/admin/mentor/escalations?pageSize=20");
      setEscalations(Array.isArray(refreshed) ? refreshed : []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update escalation.");
    } finally {
      setSavingEsc(false);
    }
  };

  const handleToggleFlag = async (flag: FeatureFlag) => {
    try {
      await apiFetch("/api/admin/settings", {
        method: "PUT",
        body: JSON.stringify({ id: flag.id, enabled: !flag.enabled }),
      });
      setFlags((prev) => prev.map((f) => (f.id === flag.id ? { ...f, enabled: !f.enabled } : f)));
      toast.success(`${flag.label} ${!flag.enabled ? "enabled" : "disabled"}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not toggle flag.");
    }
  };

  if (mode === "comms") {
    return (
      <div className="space-y-6">
        {/* Broadcast + Escalations */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card padding="lg" className="lg:col-span-6 space-y-4">
            <CardHeader
              title="Broadcast Announcement"
              subtitle="Send targeted workspace notifications to active candidate segments."
              icon={<Megaphone className="h-4 w-4" />}
              action={
                recipientPreview !== null ? <Badge tone="blue">{recipientPreview} recipients</Badge> : undefined
              }
            />
            <form onSubmit={handleSendBroadcast} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Dropdown
                  label="Audience Segment"
                  value={segment}
                  onChange={setSegment}
                  options={[
                    { value: "all", label: "All Active Users" },
                    { value: "verified", label: "Verified Accounts" },
                    { value: "pro", label: "Pro Subscribers" },
                    { value: "free", label: "Free Plan Users" },
                  ]}
                />
                <Dropdown
                  label="Notification Type"
                  value={broadcastType}
                  onChange={setBroadcastType}
                  options={[
                    { value: "system", label: "System" },
                    { value: "challenge", label: "Challenge" },
                    { value: "ai", label: "AI Update" },
                    { value: "info", label: "Announcement" },
                  ]}
                />
              </div>
              <Input
                label="Headline"
                placeholder="New Mock Interview Questions Live!"
                value={broadcastTitle}
                onChange={(e) => setBroadcastTitle(e.target.value)}
              />
              <textarea
                rows={3}
                placeholder="Announcement message..."
                value={broadcastMsg}
                onChange={(e) => setBroadcastMsg(e.target.value)}
                required
                className="w-full rounded-xl border border-[#E1E5F5] bg-white p-3 text-sm text-[#111B55]"
              />
              <Button type="submit" loading={sendingBroadcast}>
                <Send className="h-3.5 w-3.5" />
                <span>Send Broadcast</span>
              </Button>
            </form>
          </Card>

          <Card padding="lg" className="lg:col-span-6 space-y-4">
            <CardHeader
              title={`Mentor Escalations (${escalations.length})`}
              subtitle="Review escalated candidate conversations and resolve tickets."
              icon={<MessageSquareWarning className="h-4 w-4" />}
            />
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {escalations.length === 0 ? (
                <p className="text-xs text-[#68739B] py-6 text-center">No mentor escalations in queue.</p>
              ) : (
                escalations.map((esc) => (
                  <div key={esc.id} className="rounded-xl border border-[#E1E5F5] p-3 text-xs flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-bold text-[#111B55] truncate">{esc.userName} · {esc.category}</p>
                      <p className="text-[#68739B] truncate">{esc.reason || esc.summary}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge tone={esc.status === "resolved" ? "success" : "warning"}>{esc.status}</Badge>
                      <Button size="sm" variant="secondary" onClick={() => handleOpenEscalation(esc.id)}>
                        Inspect
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>

        {/* Templates, Campaigns, Referrals & Leaderboard */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card padding="md" className="lg:col-span-4 space-y-3">
            <CardHeader title={`Email & Notification Templates (${emailTemplates.length + notifTemplates.length})`} icon={<Mail className="h-4 w-4" />} />
            <div className="space-y-1.5 max-h-56 overflow-y-auto text-xs">
              {emailTemplates.map((t) => (
                <div key={`e-${t.id}`} className="rounded-xl border border-[#E1E5F5] px-3 py-2 flex items-center justify-between">
                  <span className="font-semibold text-[#111B55] truncate">{t.name}</span>
                  <Badge tone="blue">Email</Badge>
                </div>
              ))}
              {notifTemplates.map((t) => (
                <div key={`n-${t.id}`} className="rounded-xl border border-[#E1E5F5] px-3 py-2 flex items-center justify-between">
                  <span className="font-semibold text-[#111B55] truncate">{t.name}</span>
                  <Badge tone="purple">Push</Badge>
                </div>
              ))}
              {campaigns.map((c) => (
                <div key={`c-${c.id}`} className="rounded-xl border border-[#E1E5F5] px-3 py-2 flex items-center justify-between">
                  <span className="font-semibold text-[#111B55] truncate">{c.name}</span>
                  <Badge tone="neutral">{c.status}</Badge>
                </div>
              ))}
            </div>
          </Card>

          <Card padding="md" className="lg:col-span-4 space-y-3">
            <CardHeader
              title="Referral Program"
              subtitle={
                referralMetrics
                  ? `${referralMetrics.totalReferrals} codes · ${referralMetrics.completedReferrals} completed (${referralMetrics.conversionRate}%)`
                  : "Referral performance"
              }
              icon={<Gift className="h-4 w-4" />}
            />
            <div className="space-y-1.5 max-h-56 overflow-y-auto text-xs">
              {referrals.slice(0, 10).map((r) => (
                <div key={r.id} className="rounded-xl border border-[#E1E5F5] px-3 py-2 flex items-center justify-between">
                  <div className="min-w-0">
                    <p className="font-bold text-[#111B55] truncate">{r.referrerName}</p>
                    <p className="text-[#68739B] font-sans tabular-nums">{r.code}</p>
                  </div>
                  <Badge tone={r.status === "completed" ? "success" : "neutral"}>{r.status}</Badge>
                </div>
              ))}
            </div>
          </Card>

          <Card padding="md" className="lg:col-span-4 space-y-3">
            <CardHeader title="Top Cohort Leaderboard" icon={<Trophy className="h-4 w-4" />} />
            <div className="space-y-1.5 max-h-56 overflow-y-auto text-xs">
              {leaderboard.map((entry, idx) => (
                <div key={idx} className="rounded-xl border border-[#E1E5F5] px-3 py-2 flex items-center justify-between">
                  <span className="font-bold text-[#111B55] truncate">#{entry.rank ?? idx + 1} {entry.name}</span>
                  <Badge tone="purple">{Number(entry.xp || 0).toLocaleString()} XP</Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <Modal
          open={Boolean(activeEsc)}
          onClose={() => setActiveEsc(null)}
          title={`Escalation #${activeEsc?.id || ""} — ${activeEsc?.userName || ""}`}
          maxWidth="max-w-2xl"
        >
          {activeEsc && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-[#F5F6FF] p-3 text-xs space-y-1">
                <p className="font-bold text-[#111B55]">{activeEsc.reason}</p>
                <p className="text-[#68739B]">{activeEsc.summary}</p>
              </div>
              {activeEsc.transcript && activeEsc.transcript.length > 0 && (
                <div className="max-h-48 overflow-y-auto space-y-1.5 rounded-xl border border-[#E1E5F5] p-3 text-xs">
                  {activeEsc.transcript.slice(-8).map((msg, i) => (
                    <p key={i}>
                      <span className="font-bold text-[#111B55] uppercase">{msg.role}: </span>
                      <span className="text-[#68739B]">{msg.content}</span>
                    </p>
                  ))}
                </div>
              )}
              <form onSubmit={handleSaveEscalation} className="space-y-3">
                <Dropdown
                  label="Status"
                  value={escStatus}
                  onChange={setEscStatus}
                  options={[
                    { value: "open", label: "Open" },
                    { value: "in_progress", label: "In Progress" },
                    { value: "resolved", label: "Resolved" },
                    { value: "closed", label: "Closed" },
                  ]}
                />
                <textarea
                  rows={3}
                  value={escResolution}
                  onChange={(e) => setEscResolution(e.target.value)}
                  placeholder="Resolution summary sent to candidate..."
                  className="w-full rounded-xl border border-[#E1E5F5] bg-white p-3 text-xs text-[#111B55]"
                />
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="secondary" onClick={() => setActiveEsc(null)}>Cancel</Button>
                  <Button type="submit" loading={savingEsc}>Update Escalation</Button>
                </div>
              </form>
            </div>
          )}
        </Modal>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Live Feature Flags + Audit Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card padding="lg" className="lg:col-span-5 space-y-4">
          <CardHeader
            title="Platform Feature Flags"
            subtitle="Toggle real-time platform capabilities stored in AppConfig."
            icon={<Flag className="h-4 w-4" />}
          />
          <div className="space-y-2.5">
            {flags.map((f) => (
              <div key={f.id} className="flex items-center justify-between gap-3 rounded-2xl border border-[#E1E5F5] px-4 py-3">
                <div>
                  <p className="text-xs font-bold text-[#111B55]">{f.label}</p>
                  <p className="text-[11px] text-[#68739B]">{f.description}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={f.enabled}
                  onClick={() => handleToggleFlag(f)}
                  className={`relative h-6 w-11 shrink-0 rounded-full transition-colors cursor-pointer ${
                    f.enabled ? "bg-[#16B981]" : "bg-[#E1E5F5]"
                  }`}
                >
                  <span
                    className={`block h-5 w-5 rounded-full bg-white shadow-soft transition-transform ${
                      f.enabled ? "translate-x-5.5" : "translate-x-0.5"
                    }`}
                  />
                </button>
              </div>
            ))}
          </div>
        </Card>

        <Card padding="lg" className="lg:col-span-7 space-y-4">
          <CardHeader
            title="Admin Audit Ledger"
            subtitle="Immutable log of sensitive permission, ban, content, and flag changes."
            icon={<ShieldCheck className="h-4 w-4" />}
          />
          <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
            {auditLogs.length === 0 ? (
              <p className="text-xs text-[#68739B] py-6 text-center">No audit entries recorded yet.</p>
            ) : (
              auditLogs.slice(0, 20).map((entry) => (
                <div key={entry.id} className="rounded-xl border border-[#E1E5F5] px-3.5 py-2.5 text-xs flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold text-[#111B55] truncate">{entry.action}</p>
                    <p className="text-[11px] text-[#68739B] truncate">{entry.admin} · {entry.target} · {new Date(entry.time).toLocaleString()}</p>
                  </div>
                  <Badge tone={entry.severity === "critical" ? "error" : entry.severity === "warning" ? "warning" : "neutral"}>
                    {entry.severity}
                  </Badge>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      {/* Live Prisma DB Explorer */}
      <Card padding="lg" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardHeader
            title="Prisma Database Explorer"
            subtitle="Read sanitized records across all application tables."
            icon={<Database className="h-4 w-4" />}
          />
          <div className="w-72">
            <Dropdown
              value={selectedTable}
              onChange={setSelectedTable}
              options={dbTables.map((t) => ({ value: t.name, label: `${t.label} (${t.count})` }))}
            />
          </div>
        </div>
        <div className="space-y-2 max-h-80 overflow-y-auto">
          {tableRows.length === 0 ? (
            <p className="text-xs text-[#68739B] py-4 text-center">No rows in {selectedTable}.</p>
          ) : (
            tableRows.map((row, idx) => (
              <pre key={idx} className="rounded-xl border border-[#E1E5F5] bg-[#F5F6FF] p-3 text-[11px] text-[#111B55] overflow-x-auto">
                {JSON.stringify(row, null, 2)}
              </pre>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}

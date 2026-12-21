"use client";

import React, { useEffect, useState } from "react";
import {
  Ban,
  Eye,
  Plus,
  RotateCcw,
  ShieldAlert,
  Trash2,
  UserCog,
} from "lucide-react";
import toast from "react-hot-toast";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { Dropdown } from "@/components/ui/Dropdown";
import { Modal } from "@/components/ui/Modal";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { apiFetch } from "@/lib/http";

export interface AdminUserRow {
  id: number;
  name: string;
  email: string;
  username?: string | null;
  role: string;
  planId: string;
  xp: number;
  dailyStreak?: number;
  overallScore?: number;
  profileCompletion?: number;
  status: string;
  targetRole?: string | null;
}

interface AdminUserDetail {
  id: number;
  name: string;
  email: string;
  status: string;
  role: string;
  planId: string;
  xp: number;
  streak: number;
  targetRole: string;
  profileCompletion: number;
  aptitudeScore: number;
  skillScore: number;
  overallScore: number;
  testsCompleted: number;
  skills: Array<{ name: string; level: string | null; verified: boolean }>;
  resume: { status: string; title: string; atsScore: number };
  tests: Array<{ id: number; type: string; name: string; score: number; accuracy: number; date: string }>;
  activity: Array<{ id: number; type: string; detail: string; module: string; at: string }>;
}

interface BannedUserRow {
  id: number;
  email: string;
  reason: string;
  adminNotes: string | null;
  isActive: boolean;
  bannedAt: string;
  unbannedAt: string | null;
}

export function AdminUsersAndBans({ onMutated }: { onMutated?: () => void }) {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [search, setSearch] = useState("");
  const [loadingUsers, setLoadingUsers] = useState(true);

  const [bans, setBans] = useState<BannedUserRow[]>([]);
  const [banSearch, setBanSearch] = useState("");
  const [newBanEmail, setNewBanEmail] = useState("");
  const [newBanReason, setNewBanReason] = useState("");
  const [addingBan, setAddingBan] = useState(false);

  // Modals
  const [inspecting, setInspecting] = useState<AdminUserDetail | null>(null);
  const [loadingInspect, setLoadingInspect] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUserRow | null>(null);
  const [editRole, setEditRole] = useState("user");
  const [editPlan, setEditPlan] = useState("free");
  const [editSuspended, setEditSuspended] = useState(false);
  const [savingUser, setSavingUser] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<AdminUserRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadUsers = async (q = search) => {
    setLoadingUsers(true);
    try {
      const data = await apiFetch<AdminUserRow[]>(
        `/api/admin/users?pageSize=50&search=${encodeURIComponent(q.trim())}`,
      );
      setUsers(Array.isArray(data) ? data : []);
    } catch {
      toast.error("Could not load users.");
    } finally {
      setLoadingUsers(false);
    }
  };

  const loadBans = async (q = banSearch) => {
    try {
      const data = await apiFetch<BannedUserRow[]>(
        `/api/admin/banned-users?pageSize=50&search=${encodeURIComponent(q.trim())}`,
      );
      setBans(Array.isArray(data) ? data : []);
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    queueMicrotask(() => {
      void loadUsers("");
      void loadBans("");
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleInspect = async (userId: number) => {
    setLoadingInspect(true);
    try {
      const detail = await apiFetch<AdminUserDetail>(`/api/admin/users/${userId}`);
      setInspecting(detail);
    } catch {
      toast.error("Could not load candidate 360° summary.");
    } finally {
      setLoadingInspect(false);
    }
  };

  const openEdit = (u: AdminUserRow) => {
    setEditingUser(u);
    setEditRole(u.role);
    setEditPlan(u.planId || "free");
    setEditSuspended(u.status === "suspended");
  };

  const handleSaveUserEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setSavingUser(true);
    try {
      await apiFetch(`/api/admin/users/${editingUser.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          role: editRole,
          planId: editPlan,
          suspended: editSuspended,
        }),
      });
      toast.success("Candidate permissions & plan updated.");
      setEditingUser(null);
      await loadUsers();
      onMutated?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update user.");
    } finally {
      setSavingUser(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/admin/users/${confirmDelete.id}`, { method: "DELETE" });
      toast.success("Account deleted.");
      setConfirmDelete(null);
      await loadUsers();
      onMutated?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete user.");
    } finally {
      setDeleting(false);
    }
  };

  const handleCreateBan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBanEmail.trim() || !newBanReason.trim()) return;
    setAddingBan(true);
    try {
      await apiFetch("/api/admin/banned-users", {
        method: "POST",
        body: JSON.stringify({ email: newBanEmail.trim(), reason: newBanReason.trim() }),
      });
      toast.success("Email banned.");
      setNewBanEmail("");
      setNewBanReason("");
      await loadBans();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create ban.");
    } finally {
      setAddingBan(false);
    }
  };

  const handleToggleBan = async (ban: BannedUserRow) => {
    try {
      await apiFetch(`/api/admin/banned-users/${ban.id}`, {
        method: "PATCH",
        body: JSON.stringify(ban.isActive ? { unban: true } : { reban: true }),
      });
      toast.success(ban.isActive ? "Ban lifted." : "Ban re-activated.");
      await loadBans();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update ban.");
    }
  };

  const handleDeleteBan = async (id: number) => {
    try {
      await apiFetch(`/api/admin/banned-users/${id}`, { method: "DELETE" });
      toast.success("Ban record removed.");
      await loadBans();
    } catch {
      toast.error("Could not remove ban record.");
    }
  };

  const userCols: ColumnDef<AdminUserRow>[] = [
    {
      key: "name",
      header: "Candidate",
      render: (u) => (
        <div>
          <p className="font-bold text-[#111B55]">{u.name}</p>
          <p className="text-xs text-[#68739B]">{u.email}</p>
        </div>
      ),
    },
    {
      key: "role",
      header: "Role",
      render: (u) => <Badge tone={u.role.includes("admin") ? "purple" : "blue"}>{u.role}</Badge>,
    },
    {
      key: "planId",
      header: "Plan",
      render: (u) => <Badge tone={u.planId !== "free" ? "success" : "neutral"}>{u.planId}</Badge>,
    },
    {
      key: "xp",
      header: "Score / XP",
      align: "right",
      render: (u) => (
        <span className="text-xs font-bold text-[#111B55] tabular-nums">
          {u.overallScore ?? 0}% · {Number(u.xp || 0).toLocaleString()} XP
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (u) => (
        <Badge tone={u.status === "suspended" ? "error" : "success"}>
          {u.status === "suspended" ? "Suspended" : "Active"}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (u) => (
        <div className="inline-flex items-center gap-1.5">
          <Button size="sm" variant="secondary" onClick={() => handleInspect(u.id)}>
            <Eye className="h-3.5 w-3.5" />
          </Button>
          <Button size="sm" variant="secondary" onClick={() => openEdit(u)}>
            <UserCog className="h-3.5 w-3.5" />
          </Button>
          <Button size="sm" variant="danger" onClick={() => setConfirmDelete(u)}>
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <Card padding="md" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-[#111B55]">Candidate &amp; Admin Directory</h2>
            <p className="text-xs text-[#68739B]">Inspect 360° telemetry, assign roles/plans, suspend, or remove accounts.</p>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Input
              placeholder="Search name, email, username..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") void loadUsers(search);
              }}
            />
            <Button size="sm" onClick={() => loadUsers(search)} loading={loadingUsers}>
              Search
            </Button>
          </div>
        </div>
        <DataTable columns={userCols} rows={users} keyExtractor={(u) => u.id} emptyMessage="No users match your query." />
      </Card>

      {/* Banned Emails Moderation */}
      <Card padding="md" className="space-y-4">
        <CardHeader
          title="Banned Emails & Moderation Queue"
          subtitle="Block compromised or abusive emails from signing in or registering."
          icon={<Ban className="h-4 w-4" />}
        />
        <form onSubmit={handleCreateBan} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-4">
            <Input
              label="Email to Ban"
              type="email"
              value={newBanEmail}
              onChange={(e) => setNewBanEmail(e.target.value)}
              placeholder="abuse@example.com"
              required
            />
          </div>
          <div className="sm:col-span-6">
            <Input
              label="Reason"
              value={newBanReason}
              onChange={(e) => setNewBanReason(e.target.value)}
              placeholder="Policy violation / spam"
              required
            />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" loading={addingBan} className="w-full">
              <Plus className="h-3.5 w-3.5" />
              <span>Ban</span>
            </Button>
          </div>
        </form>

        <div className="space-y-2">
          {bans.length === 0 ? (
            <p className="text-xs text-[#68739B] py-4 text-center">No banned email records on file.</p>
          ) : (
            bans.map((b) => (
              <div
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E1E5F5] px-4 py-3 text-xs"
              >
                <div>
                  <p className="font-bold text-[#111B55]">{b.email}</p>
                  <p className="text-[#68739B]">{b.reason}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={b.isActive ? "error" : "neutral"}>
                    {b.isActive ? "Active Ban" : "Lifted"}
                  </Badge>
                  <Button size="sm" variant="secondary" onClick={() => handleToggleBan(b)}>
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>{b.isActive ? "Unban" : "Re-ban"}</span>
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => handleDeleteBan(b.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>

      {/* 360° Candidate Inspector */}
      <Modal
        open={Boolean(inspecting) || loadingInspect}
        onClose={() => setInspecting(null)}
        title={inspecting ? `360° Candidate View — ${inspecting.name}` : "Loading Candidate Profile..."}
        maxWidth="max-w-3xl"
      >
        {inspecting && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl bg-[#EAF3FF] p-3">
                <p className="text-[11px] font-semibold text-[#68739B]">CareerScore</p>
                <p className="text-xl font-extrabold text-[#111B55]">{inspecting.overallScore}%</p>
              </div>
              <div className="rounded-xl bg-[#F0EBFF] p-3">
                <p className="text-[11px] font-semibold text-[#68739B]">Aptitude / Skill</p>
                <p className="text-xl font-extrabold text-[#111B55]">{inspecting.aptitudeScore}% / {inspecting.skillScore}%</p>
              </div>
              <div className="rounded-xl bg-[#FBEAFF] p-3">
                <p className="text-[11px] font-semibold text-[#68739B]">Resume ATS</p>
                <p className="text-xl font-extrabold text-[#111B55]">{inspecting.resume.atsScore}%</p>
              </div>
              <div className="rounded-xl bg-[#16B981]/10 p-3">
                <p className="text-[11px] font-semibold text-[#68739B]">XP / Streak</p>
                <p className="text-xl font-extrabold text-[#111B55]">{inspecting.xp} · {inspecting.streak}d</p>
              </div>
            </div>

            {inspecting.skills.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-bold text-[#111B55]">Verified &amp; Extracted Skills</p>
                <div className="flex flex-wrap gap-1.5">
                  {inspecting.skills.map((s) => (
                    <Badge key={s.name} tone={s.verified ? "success" : "blue"}>
                      {s.name}{s.level ? ` (${s.level})` : ""}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-[#E1E5F5] p-3.5 space-y-2">
                <p className="text-xs font-bold text-[#111B55]">Recent Tests ({inspecting.tests.length})</p>
                {inspecting.tests.slice(0, 5).map((t) => (
                  <div key={t.id} className="flex items-center justify-between text-xs border-b border-[#E1E5F5] pb-1.5 last:border-0">
                    <span className="truncate font-medium text-[#111B55]">{t.name}</span>
                    <Badge tone="purple">{t.score}%</Badge>
                  </div>
                ))}
              </div>
              <div className="rounded-2xl border border-[#E1E5F5] p-3.5 space-y-2">
                <p className="text-xs font-bold text-[#111B55]">Recent Activity ({inspecting.activity.length})</p>
                {inspecting.activity.slice(0, 5).map((a) => (
                  <div key={a.id} className="text-xs border-b border-[#E1E5F5] pb-1.5 last:border-0">
                    <p className="font-semibold text-[#111B55] truncate">{a.detail}</p>
                    <p className="text-[11px] text-[#68739B]">{a.module} · {new Date(a.at).toLocaleDateString()}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Edit User Modal */}
      <Modal
        open={Boolean(editingUser)}
        onClose={() => setEditingUser(null)}
        title={`Edit User — ${editingUser?.name || ""}`}
      >
        {editingUser && (
          <form onSubmit={handleSaveUserEdit} className="space-y-4">
            <Dropdown
              label="Role"
              value={editRole}
              onChange={setEditRole}
              options={[
                { value: "user", label: "Candidate (user)" },
                { value: "content_admin", label: "Content Admin (content_admin)" },
                { value: "admin", label: "Admin (admin)" },
                { value: "super_admin", label: "Super Admin (super_admin)" },
              ]}
            />
            <Dropdown
              label="Subscription Plan"
              value={editPlan}
              onChange={setEditPlan}
              options={[
                { value: "free", label: "Starter Free (free)" },
                { value: "pro", label: "Pro Career Accelerator (pro)" },
                { value: "pro_monthly", label: "Pro Monthly (pro_monthly)" },
                { value: "pro_yearly", label: "Pro Yearly (pro_yearly)" },
              ]}
            />
            <div className="flex items-center justify-between rounded-xl border border-[#E1E5F5] px-4 py-3">
              <span className="text-xs font-bold text-[#111B55]">Suspend Account</span>
              <input
                type="checkbox"
                checked={editSuspended}
                onChange={(e) => setEditSuspended(e.target.checked)}
                className="h-4 w-4 accent-[#EF476F]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setEditingUser(null)}>
                Cancel
              </Button>
              <Button type="submit" loading={savingUser}>
                Save Changes
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Delete User Confirmation */}
      <Modal
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        title="Confirm Account Deletion"
      >
        {confirmDelete && (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-2xl bg-[#EF476F]/10 p-4 text-xs text-[#111B55]">
              <ShieldAlert className="h-5 w-5 text-[#EF476F] shrink-0" />
              <p>
                Permanently delete <span className="font-bold">{confirmDelete.name}</span> ({confirmDelete.email}) and their workspace records? This action is audited and cannot be undone.
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setConfirmDelete(null)}>Cancel</Button>
              <Button variant="danger" loading={deleting} onClick={handleDeleteUser}>Delete Account</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

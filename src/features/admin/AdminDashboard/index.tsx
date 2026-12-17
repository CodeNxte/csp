"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  Database,
  LogOut,
  Shield,
  Sparkles,
  Users,
} from "lucide-react";
import toast from "react-hot-toast";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { Tabs } from "@/components/ui/Tabs";
import { StatisticCard } from "@/components/ui/StatisticCard";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { Dropdown } from "@/components/ui/Dropdown";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { apiFetch, setClientAuthToken } from "@/lib/http";
import { useAuthStore } from "@/stores/auth-store";

interface AdminDashboardStats {
  users: { total: number; active: number; suspended: number; today: number };
  activity: { activeToday: number; testsToday: number; aptitudeAttempts: number; resumeUpdates: number };
  performance: { avgAptitude: number; avgSkill: number };
  content: {
    vocabulary: number;
    aptitudeQuestions: number;
    skillQuestions: number;
    topics: number;
    roles: number;
    speedDrills: number;
  };
}

interface AdminUserRow {
  id: number;
  name: string;
  email: string;
  role: string;
  planId: string;
  xp: number;
  streak: number;
  suspended: boolean;
}

export function AdminDashboard() {
  const { user, fetchMe, logout } = useAuthStore();
  const [tab, setTab] = useState("overview");
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [search, setSearch] = useState("");
  const [contentKey, setContentKey] = useState("roles");
  const [contentRows, setContentRows] = useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);

  const loadAdmin = async () => {
    try {
      await fetchMe();
      const dash = await apiFetch<AdminDashboardStats>("/api/admin/dashboard");
      setStats(dash);
      const uRes = (await apiFetch<{ users?: AdminUserRow[]; rows?: AdminUserRow[] }>("/api/admin/users?pageSize=25").catch(() => ({ users: [] }))) as { users?: AdminUserRow[]; rows?: AdminUserRow[] };
      setUsers(uRes.users || uRes.rows || []);
      setForbidden(false);
    } catch {
      setForbidden(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    queueMicrotask(() => {
      void loadAdmin();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (tab !== "content" || forbidden) return;
    apiFetch<{ rows?: Array<Record<string, unknown>>; items?: Array<Record<string, unknown>> }>(`/api/admin/content/${contentKey}?limit=20`)
      .then((res) => setContentRows(res.rows || res.items || (Array.isArray(res) ? res : [])))
      .catch(() => setContentRows([]));
  }, [tab, contentKey, forbidden]);

  const handleActivateDemoAdmin = async () => {
    try {
      const data = await apiFetch<{ token?: string }>("/api/auth/demo", {
        method: "POST",
        body: JSON.stringify({ role: "admin" }),
      });
      if (data?.token) setClientAuthToken(data.token);
      toast.success("Switched to Demo Super Admin session.");
      setLoading(true);
      await loadAdmin();
    } catch {
      toast.error("Could not switch to Demo Admin.");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F6FF] p-6 sm:p-10">
        <div className="mx-auto max-w-7xl space-y-6">
          <LoadingSkeleton className="h-20" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <LoadingSkeleton className="h-28" />
            <LoadingSkeleton className="h-28" />
            <LoadingSkeleton className="h-28" />
            <LoadingSkeleton className="h-28" />
          </div>
          <LoadingSkeleton className="h-80" />
        </div>
      </div>
    );
  }

  if (forbidden) {
    return (
      <div className="min-h-screen bg-[#F5F6FF] flex items-center justify-center p-4">
        <Card className="max-w-md w-full text-center space-y-4" padding="lg">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-[#F0EBFF] text-[#7138E8] flex items-center justify-center">
            <Shield className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-extrabold text-[#111B55]">Admin Authorization Required</h1>
          <p className="text-sm text-[#68739B]">
            Sign in with a super admin account or activate the Demo Admin session to inspect platform analytics and content datasets.
          </p>
          <div className="flex flex-col gap-2">
            <Button onClick={handleActivateDemoAdmin}>
              <Sparkles className="h-4 w-4" />
              <span>Enter Demo Admin Console</span>
            </Button>
            <Link href="/dashboard" className="text-xs font-bold text-[#3185F6] hover:underline pt-1">
              Return to Candidate Dashboard
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const filteredUsers = users.filter((u) => {
    const q = search.trim().toLowerCase();
    return !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
  });

  const userCols: ColumnDef<AdminUserRow>[] = [
    {
      key: "name",
      header: "User",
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
      header: "XP",
      align: "right",
      render: (u) => <span className="font-bold text-[#111B55] tabular-nums">{Number(u.xp || 0).toLocaleString()}</span>,
    },
    {
      key: "status",
      header: "Status",
      align: "right",
      render: (u) => <Badge tone={u.suspended ? "error" : "success"}>{u.suspended ? "Suspended" : "Active"}</Badge>,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F5F6FF]">
      <header className="sticky top-0 z-30 border-b border-[#E1E5F5] bg-white/95 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img src="/Logo.png" alt="CareerSphereAI" className="h-8 w-8 rounded-lg object-contain" />
            <div>
              <h1 className="text-base font-extrabold text-[#111B55]">CareerSphereAI Admin Console</h1>
              <p className="text-[11px] text-[#68739B]">Platform analytics, user governance &amp; curriculum pools</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Badge tone="purple">{user?.name || "Admin"}</Badge>
            <Link
              href="/dashboard"
              className="rounded-full border border-[#E1E5F5] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#111B55] hover:border-[#3185F6]"
            >
              Student View
            </Link>
            <Button
              size="sm"
              variant="ghost"
              onClick={async () => {
                await logout();
                window.location.href = "/admin-login";
              }}
            >
              <LogOut className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Tabs
            tabs={[
              { id: "overview", label: "Overview KPIs" },
              { id: "users", label: "Users & Plans" },
              { id: "content", label: "Curriculum Datasets" },
            ]}
            activeId={tab}
            onChange={setTab}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatisticCard label="Total Candidates" value={stats?.users.total ?? 0} subtext={`${stats?.users.active ?? 0} verified`} icon={<Users className="h-5 w-5" />} tone="blue" />
          <StatisticCard label="Aptitude Attempts" value={stats?.activity.aptitudeAttempts ?? 0} subtext={`Avg ${stats?.performance.avgAptitude ?? 0}%`} icon={<Activity className="h-5 w-5" />} tone="purple" />
          <StatisticCard label="Curriculum Items" value={(stats?.content.roles ?? 0) + (stats?.content.topics ?? 0) + (stats?.content.vocabulary ?? 0)} subtext={`${stats?.content.roles ?? 0} IT Roles active`} icon={<Database className="h-5 w-5" />} tone="success" />
          <StatisticCard label="Suspended Accounts" value={stats?.users.suspended ?? 0} subtext="Moderation queue" icon={<AlertTriangle className="h-5 w-5" />} tone="warning" />
        </div>

        {tab === "overview" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card padding="md">
              <CardHeader title="Dataset Inventory" subtitle="Live counts across active learning pools" />
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl bg-[#EAF3FF]/80 p-3.5">
                  <p className="text-xs text-[#68739B]">IT Roles</p>
                  <p className="text-xl font-extrabold text-[#111B55] tabular-nums">{stats?.content.roles ?? 0}</p>
                </div>
                <div className="rounded-xl bg-[#F0EBFF]/80 p-3.5">
                  <p className="text-xs text-[#68739B]">Aptitude MCQs</p>
                  <p className="text-xl font-extrabold text-[#111B55] tabular-nums">{stats?.content.aptitudeQuestions ?? 0}</p>
                </div>
                <div className="rounded-xl bg-[#FBEAFF]/80 p-3.5">
                  <p className="text-xs text-[#68739B]">Skill Questions</p>
                  <p className="text-xl font-extrabold text-[#111B55] tabular-nums">{stats?.content.skillQuestions ?? 0}</p>
                </div>
                <div className="rounded-xl bg-[#16B981]/10 p-3.5">
                  <p className="text-xs text-[#68739B]">Vocabulary Bank</p>
                  <p className="text-xl font-extrabold text-[#111B55] tabular-nums">{stats?.content.vocabulary ?? 0}</p>
                </div>
              </div>
            </Card>

            <Card padding="md">
              <CardHeader title="Platform Performance Benchmarks" subtitle="Mean verified candidate scores" />
              <div className="space-y-4">
                <div className="flex items-center justify-between rounded-xl border border-[#E1E5F5] p-4">
                  <span className="text-sm font-bold text-[#111B55]">Mean Skill Readiness</span>
                  <Badge tone="blue">{stats?.performance.avgSkill ?? 0}%</Badge>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-[#E1E5F5] p-4">
                  <span className="text-sm font-bold text-[#111B55]">Mean Aptitude Accuracy</span>
                  <Badge tone="purple">{stats?.performance.avgAptitude ?? 0}%</Badge>
                </div>
              </div>
            </Card>
          </div>
        )}

        {tab === "users" && (
          <Card padding="md" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-extrabold text-[#111B55]">Registered Candidates</h2>
              <div className="w-full sm:w-72">
                <Input placeholder="Search name or email..." value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
            </div>
            <DataTable columns={userCols} rows={filteredUsers} keyExtractor={(u) => u.id} />
          </Card>
        )}

        {tab === "content" && (
          <Card padding="md" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-extrabold text-[#111B55]">Curriculum Pool Inspector</h2>
              <div className="w-60">
                <Dropdown
                  value={contentKey}
                  onChange={setContentKey}
                  options={[
                    { value: "roles", label: "IT Role Catalog" },
                    { value: "skills", label: "Skill Topics" },
                    { value: "aptitude_questions", label: "Aptitude MCQs" },
                    { value: "achievements", label: "Achievements" },
                  ]}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {contentRows.slice(0, 10).map((row, idx) => (
                <div key={idx} className="rounded-xl border border-[#E1E5F5] bg-[#F5F6FF]/60 p-3.5 text-xs space-y-1">
                  <p className="font-bold text-[#111B55]">
                    {String(row.title || row.name || row.question || `Record #${idx + 1}`)}
                  </p>
                  <p className="text-[#68739B] line-clamp-2">
                    {String(row.category || row.description || row.topic || "Active dataset item")}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        )}
      </main>
    </div>
  );
}

export default AdminDashboard;

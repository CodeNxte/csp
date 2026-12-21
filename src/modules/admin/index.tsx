"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  Bot,
  Database,
  LogOut,
  Megaphone,
  Settings2,
  Shield,
  Sparkles,
  Users,
} from "lucide-react";
import toast from "react-hot-toast";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Tabs } from "@/components/ui/Tabs";
import { StatisticCard } from "@/components/ui/StatisticCard";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { apiFetch, setClientAuthToken } from "@/lib/http";
import { useAuthStore } from "@/stores/auth-store";
import { AdminUsersAndBans } from "@/modules/admin/AdminUsersAndBans";
import { AdminContentAndAiOps } from "@/modules/admin/AdminContentAndAiOps";
import { AdminCommsAndGovernance } from "@/modules/admin/AdminCommsAndGovernance";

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

interface AdminAnalytics {
  users: { new30d: number; verified: number; byPlan: Record<string, number> };
  builders: { resumes: number; publishedResumes: number };
  aiUsage: { resumeAnalyses: number; recordedGenerations: number; atsScoredResumes: number };
  engagement: { activities30d: number; assessmentsTotal: number; avgAssessmentScore: number };
  billing: { activeSubscriptions: number; successfulPayments: number; grossVolumePaise: number };
}

export function AdminDashboard() {
  const { user, fetchMe, logout } = useAuthStore();
  const [tab, setTab] = useState("overview");
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);

  const loadAdmin = async () => {
    try {
      await fetchMe();
      const [dash, an] = await Promise.all([
        apiFetch<AdminDashboardStats>("/api/admin/dashboard"),
        apiFetch<AdminAnalytics>("/api/admin/analytics").catch(() => null),
      ]);
      setStats(dash);
      setAnalytics(an);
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
      <div className="min-h-screen p-6 sm:p-10">
        <div className="mx-auto max-w-7xl space-y-6">
          <LoadingSkeleton className="h-20" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-3.5 gap-y-4">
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
      <div className="min-h-screen flex items-center justify-center p-4">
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

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-[#E1E5F5]/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 min-h-[72px] py-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img src="/Logo.png" alt="CareerSphereAI" className="h-9 w-9 rounded-xl object-contain bg-white p-0.5 shadow-xs shrink-0" />
            <div className="min-w-0">
              <h1 className="text-base font-extrabold text-[#111B55] truncate">CareerSphereAI Admin Console</h1>
              <p className="text-[11px] text-[#68739B] truncate">Full-stack governance, users, 10 content banks, AI ops &amp; DB explorer</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Badge tone="purple">{user?.name || "Admin"}</Badge>
            <Link
              href="/dashboard"
              className="rounded-full border border-[#E1E5F5] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#111B55] hover:border-[#3185F6] whitespace-nowrap"
            >
              Student View
            </Link>
            <Button
              size="sm"
              variant="ghost"
              aria-label="Sign out of admin console"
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
        <Tabs
          tabs={[
            { id: "overview", label: "Overview & Analytics", icon: <Activity className="h-3.5 w-3.5" /> },
            { id: "users", label: "Users & Bans", icon: <Users className="h-3.5 w-3.5" /> },
            { id: "content", label: "Content Banks", icon: <Database className="h-3.5 w-3.5" /> },
            { id: "ai_ops", label: "AI Ops & QA", icon: <Bot className="h-3.5 w-3.5" /> },
            { id: "comms", label: "Comms & Escalations", icon: <Megaphone className="h-3.5 w-3.5" /> },
            { id: "governance", label: "Governance & DB", icon: <Settings2 className="h-3.5 w-3.5" /> },
          ]}
          activeId={tab}
          onChange={setTab}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-3.5 gap-y-4">
          <StatisticCard
            label="Total Candidates"
            value={stats?.users.total ?? 0}
            subtext={`${stats?.users.active ?? 0} verified`}
            icon={<Users className="h-5 w-5" />}
            tone="blue"
          />
          <StatisticCard
            label="Aptitude Attempts"
            value={stats?.activity.aptitudeAttempts ?? 0}
            subtext={`Avg ${stats?.performance.avgAptitude ?? 0}%`}
            icon={<Activity className="h-5 w-5" />}
            tone="purple"
          />
          <StatisticCard
            label="Curriculum Items"
            value={(stats?.content.roles ?? 0) + (stats?.content.topics ?? 0) + (stats?.content.vocabulary ?? 0) + (stats?.content.aptitudeQuestions ?? 0)}
            subtext={`${stats?.content.roles ?? 0} IT Roles active`}
            icon={<Database className="h-5 w-5" />}
            tone="success"
          />
          <StatisticCard
            label="Suspended Accounts"
            value={stats?.users.suspended ?? 0}
            subtext="Moderation queue"
            icon={<AlertTriangle className="h-5 w-5" />}
            tone="warning"
          />
        </div>

        {tab === "overview" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-5 items-stretch">
            <Card padding="md" className="flex flex-col justify-between">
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
              <CardHeader title="Platform Performance & Billing" subtitle="Verified candidate averages & subscription volume" />
              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-xl border border-[#E1E5F5] p-3.5">
                  <span className="text-sm font-bold text-[#111B55]">Mean Skill Readiness</span>
                  <Badge tone="blue">{stats?.performance.avgSkill ?? 0}%</Badge>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-[#E1E5F5] p-3.5">
                  <span className="text-sm font-bold text-[#111B55]">Mean Aptitude Accuracy</span>
                  <Badge tone="purple">{stats?.performance.avgAptitude ?? 0}%</Badge>
                </div>
                {analytics && (
                  <div className="grid grid-cols-2 gap-3 text-xs pt-1">
                    <div className="rounded-xl bg-[#F5F6FF] p-3">
                      <p className="text-[#68739B]">Active Paid Plans</p>
                      <p className="text-lg font-extrabold text-[#111B55] tabular-nums">{analytics.billing.activeSubscriptions}</p>
                    </div>
                    <div className="rounded-xl bg-[#F5F6FF] p-3">
                      <p className="text-[#68739B]">Gross Revenue</p>
                      <p className="text-lg font-extrabold text-[#111B55] tabular-nums">
                        ₹{Math.round(analytics.billing.grossVolumePaise / 100).toLocaleString()}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </Card>
          </div>
        )}

        {tab === "users" && <AdminUsersAndBans onMutated={loadAdmin} />}
        {tab === "content" && <AdminContentAndAiOps mode="content" />}
        {tab === "ai_ops" && <AdminContentAndAiOps mode="ai_ops" />}
        {tab === "comms" && <AdminCommsAndGovernance mode="comms" />}
        {tab === "governance" && <AdminCommsAndGovernance mode="governance" />}
      </main>
    </div>
  );
}

export default AdminDashboard;

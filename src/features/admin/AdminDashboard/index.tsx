"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Users,
  Database,
  Sparkles,
  Activity,
  Settings,
  ArrowLeft,
  CheckCircle2,
  Plus,
} from "lucide-react";
import toast from "react-hot-toast";
import { CanvasBackdrop } from "@/features/marketing/components/CanvasBackdrop";
import { Button } from "@/components/ui/Button";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { cn } from "@/lib/cn";

type AdminTab = "overview" | "users" | "question-gen" | "content-bank" | "traces" | "settings";

export default function AdminDashboard() {
  const { leaderboard } = useWorkspaceStore();
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [genTopic, setGenTopic] = useState("PostgreSQL Indexing & Query Plans");
  const [genJobs, setGenJobs] = useState([
    { id: "job-1", topic: "React Server Components", count: 30, status: "Completed" },
    { id: "job-2", topic: "Quantitative Percentages & Ratios", count: 50, status: "Completed" },
  ]);

  const handleTriggerGen = (e: React.FormEvent) => {
    e.preventDefault();
    if (!genTopic.trim()) return;
    setGenJobs((prev) => [
      { id: `job-${Date.now()}`, topic: genTopic.trim(), count: 25, status: "Completed" },
      ...prev,
    ]);
    setGenTopic("");
    toast.success("Question generation job completed & indexed.");
  };

  return (
    <div className="relative min-h-screen text-[#11183F]">
      <CanvasBackdrop />

      {/* Top Admin Chrome */}
      <header className="sticky top-0 z-30 border-b border-white/80 bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/Logo.png" alt="CareerSphereAI" className="h-9 w-9 object-contain" />
            <div>
              <p className="text-sm font-extrabold text-[#11183F]">CareerSphereAI Admin</p>
              <p className="text-[11px] font-semibold text-[#5B4CE6]">Operations & Content Console</p>
            </div>
          </div>

          <Link href="/dashboard">
            <Button variant="secondary" size="sm" iconLeft={<ArrowLeft className="h-3.5 w-3.5" />}>
              Back to Workspace
            </Button>
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6">
        {/* Horizontal Pill Navigation */}
        <div className="cs-frosted-card mb-6 flex flex-wrap items-center gap-1.5 p-2.5">
          {(
            [
              { id: "overview", label: "Overview", icon: ShieldCheck },
              { id: "users", label: "Candidates", icon: Users },
              { id: "question-gen", label: "Question Gen Center", icon: Sparkles },
              { id: "content-bank", label: "Content Bank", icon: Database },
              { id: "traces", label: "AI Traces", icon: Activity },
              { id: "settings", label: "Platform Settings", icon: Settings },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition",
                  active
                    ? "bg-gradient-to-r from-[#3B82F6] via-[#6366F1] to-[#A855F7] text-white shadow-sm"
                    : "text-[#4B5578] hover:bg-[#F3F5FF] hover:text-[#11183F]",
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Overview KPIs */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-[20px] bg-gradient-to-br from-[#3B82F6] via-[#6366F1] to-[#C026D3] p-5 text-white shadow-md">
                <p className="text-xs font-semibold text-white/85">Active Cohort Learners</p>
                <p className="cs-tabular mt-1.5 text-3xl font-extrabold">{leaderboard.length}</p>
                <p className="mt-1 text-xs text-white/80">100% verified profiles</p>
              </div>
              <div className="cs-frosted-card p-5">
                <p className="text-xs font-semibold text-[#6B7599]">Question Bank Items</p>
                <p className="cs-tabular mt-1.5 text-2xl font-extrabold text-[#11183F]">4,820</p>
                <p className="mt-1 text-xs text-[#10B981]">Skill + Aptitude + SQL</p>
              </div>
              <div className="cs-frosted-card p-5">
                <p className="text-xs font-semibold text-[#6B7599]">Avg Evaluation Latency</p>
                <p className="cs-tabular mt-1.5 text-2xl font-extrabold text-[#11183F]">420 ms</p>
                <p className="mt-1 text-xs text-[#5B4CE6]">Multi-provider routing</p>
              </div>
              <div className="cs-frosted-card p-5">
                <p className="text-xs font-semibold text-[#6B7599]">Published Credentials</p>
                <p className="cs-tabular mt-1.5 text-2xl font-extrabold text-[#11183F]">64</p>
                <p className="mt-1 text-xs text-[#6B7599]">Bronze to Platinum tiers</p>
              </div>
            </div>

            <div className="cs-frosted-card p-6">
              <h2 className="text-base font-extrabold text-[#11183F]">Recent Candidate Activity</h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E6ECFF] text-[#6B7599]">
                      <th className="py-2.5 font-bold">Candidate</th>
                      <th className="py-2.5 font-bold">Role</th>
                      <th className="py-2.5 font-bold">Tier</th>
                      <th className="py-2.5 font-bold">CareerScore™</th>
                      <th className="py-2.5 text-right font-bold">Verified XP</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF2FF]">
                    {leaderboard.slice(0, 8).map((row) => (
                      <tr key={row.id} className="hover:bg-[#F7F9FF]">
                        <td className="py-3 font-bold text-[#11183F]">{row.name}</td>
                        <td className="py-3 text-[#4B5578]">{row.role}</td>
                        <td className="py-3">
                          <span className="rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[11px] font-bold text-[#4F46E5]">
                            {row.level}
                          </span>
                        </td>
                        <td className="cs-tabular py-3 font-bold text-[#11183F]">{row.careerScore}/100</td>
                        <td className="cs-tabular py-3 text-right font-extrabold text-[#4F46E5]">
                          {row.xp.toLocaleString()} XP
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Users Tab */}
        {activeTab === "users" && (
          <div className="cs-frosted-card p-6">
            <h2 className="text-base font-extrabold text-[#11183F]">Registered Candidates ({leaderboard.length})</h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {leaderboard.map((u) => (
                <div key={u.id} className="flex items-center justify-between rounded-2xl border border-[#E6ECFF] bg-white p-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#11183F]">{u.name}</p>
                    <p className="truncate text-xs text-[#6B7599]">{u.role}</p>
                  </div>
                  <span className="cs-tabular shrink-0 rounded-full bg-[#EEF2FF] px-3 py-1 text-xs font-extrabold text-[#4F46E5]">
                    {u.xp} XP
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Question Gen Center */}
        {activeTab === "question-gen" && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <form onSubmit={handleTriggerGen} className="cs-frosted-card space-y-4 p-6 lg:col-span-5">
              <h2 className="text-base font-extrabold text-[#11183F]">Generate Verified MCQ Batch</h2>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#4B5578]">Topic or Skill</label>
                <input
                  value={genTopic}
                  onChange={(e) => setGenTopic(e.target.value)}
                  className="w-full rounded-full border border-[#DCE4FF] bg-white px-4 py-2.5 text-sm text-[#11183F] outline-none focus:border-[#6366F1]"
                />
              </div>
              <Button type="submit" variant="gradient" iconLeft={<Plus className="h-4 w-4" />}>
                Queue Generation Job
              </Button>
            </form>

            <div className="cs-frosted-card space-y-3 p-6 lg:col-span-7">
              <h2 className="text-base font-extrabold text-[#11183F]">Recent Generation Jobs</h2>
              {genJobs.map((job) => (
                <div key={job.id} className="flex items-center justify-between rounded-2xl border border-[#E6ECFF] bg-white p-4">
                  <div>
                    <p className="text-sm font-bold text-[#11183F]">{job.topic}</p>
                    <p className="text-xs text-[#6B7599]">{job.count} curated MCQs indexed</p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-3 py-1 text-xs font-bold text-[#15803D]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {job.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Content Bank / Traces / Settings */}
        {(activeTab === "content-bank" || activeTab === "traces" || activeTab === "settings") && (
          <div className="cs-frosted-card p-6">
            <h2 className="text-base font-extrabold text-[#11183F]">
              {activeTab === "content-bank"
                ? "Verified Content Bank"
                : activeTab === "traces"
                  ? "AI Routing & Evaluation Traces"
                  : "Platform Configuration"}
            </h2>
            <p className="mt-1.5 text-xs text-[#4B5578]">
              All CareerSphereAI operational modules are synced with the unified luminous frosted Bento design system.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                { label: "Aptitude Dataset", value: "62 Topic Packs" },
                { label: "Skill Roadmaps", value: "12 Curated Tracks" },
                { label: "AI Rubric Engine", value: "Active · Healthy" },
              ].map((item) => (
                <div key={item.label} className="rounded-2xl bg-[#F6F8FF] p-4">
                  <p className="text-xs font-semibold text-[#6B7599]">{item.label}</p>
                  <p className="mt-1 text-sm font-extrabold text-[#11183F]">{item.value}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

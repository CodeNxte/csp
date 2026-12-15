"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  BarChart3,
  Cpu,
  Play,
  Pause,
  RotateCcw,
  RefreshCw,
  Clock,
  CheckCircle2,
  XCircle,
  Zap,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Database,
  TrendingUp,
  Activity,
  Target,
  ListChecks,
  Layers,
  Upload,
} from "lucide-react";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type DataTableColumn } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { Pagination, FilterSelect, SearchInput } from "@/features/admin/AdminDashboard/components/crmShared";

// ── Types ─────────────────────────────────────────────────────────────────

export interface SkillInventoryItem {
  id?: number;
  skillCatalogId?: number;
  name: string;
  normalizedKey: string;
  classification: "Core" | "Normal" | "Advanced" | "Framework" | "Tool";
  category: string;
  associatedRoles: string[];
  targetCount: number;
  validExistingQuestions: number;
  missingQuestions: number;
  readinessPercentage: number;
  status: "pending" | "running" | "complete" | "failed" | "paused";
  lastRunAt: string | null;
  lastRunBy: string | null;
  lastModel: string | null;
  lastError: string | null;
  totalInserted: number;
  schedulerEnabled: boolean;
}

interface InventorySummary {
  totalSkills: number;
  skillsMeetingTarget: number;
  skillsNeedingQuestions: number;
  totalValidQuestions: number;
  totalTargetQuestions: number;
  totalMissingQuestions: number;
}

interface SchedulerConfig {
  enabled: boolean;
  timezone: string;
  windowStart: number;
  windowEnd: number;
}

interface SchedulerRun {
  id: number;
  startedAt: string;
  finishedAt: string | null;
  status: string;
  skillsProcessed: number;
  questionsAdded: number;
  jobsAttempted: number;
  jobsFailed: number;
  triggeredBy: string;
  errorSummary: string | null;
}

// ── Status & Classification Badges ────────────────────────────────────────
// Semantic status colours shared with the rest of the admin UI.

const STATUS_CONFIG: Record<
  string,
  { label: string; badge: "success" | "warning" | "danger" | "gray"; icon: React.ReactNode }
> = {
  complete: {
    label: "Ready",
    badge: "success",
    icon: <CheckCircle2 className="w-3 h-3 text-success" />,
  },
  pending: {
    label: "Queued",
    badge: "warning",
    icon: <Clock className="w-3 h-3 text-warning" />,
  },
  running: {
    label: "Generating",
    badge: "warning",
    icon: <Activity className="w-3 h-3 text-warning animate-pulse" />,
  },
  failed: {
    label: "Failed",
    badge: "danger",
    icon: <XCircle className="w-3 h-3 text-danger" />,
  },
  paused: {
    label: "Paused",
    badge: "gray",
    icon: <Pause className="w-3 h-3 text-slate-500" />,
  },
};

const CLASSIFICATION_CONFIG: Record<
  string,
  { label: string; badge: "success" | "warning" | "danger" | "gray" }
> = {
  Core: { label: "Core Skill", badge: "success" },
  Normal: { label: "Normal Skill", badge: "gray" },
  Advanced: { label: "Advanced Skill", badge: "warning" },
  Framework: { label: "Framework", badge: "warning" },
  Tool: { label: "Tool", badge: "gray" },
};

// ── Sub-components ────────────────────────────────────────────────────────

function StatCard({
  label,
  value,
  icon,
  color = "text-slate-900",
  sublabel,
}: {
  label: string;
  value: number | string;
  icon: React.ReactNode;
  color?: string;
  sublabel?: string;
}) {
  return (
    <Card className="p-3.5">
      <CardContent className="p-0">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {label}
          </span>
          <span className={color}>{icon}</span>
        </div>
        <div className="mt-1 text-xl font-bold tracking-tight text-slate-900">{value}</div>
        {sublabel && <div className="text-[11px] text-slate-500">{sublabel}</div>}
      </CardContent>
    </Card>
  );
}

function ProgressBar({
  value,
  max,
}: {
  value: number;
  max: number;
}) {
  const pct = max === 0 ? 0 : Math.min(100, Math.round((value / max) * 100));
  const colorClass =
    pct >= 100 ? "bg-success" : pct >= 60 ? "bg-accent" : pct >= 30 ? "bg-warning" : "bg-danger";

  return (
    <div className="w-full bg-slate-50/70 rounded-full h-1.5 overflow-hidden">
      <div className={`h-full rounded-full transition-all duration-500 ${colorClass}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

// ── Main Unified Component ────────────────────────────────────────────────

export default function QuestionGenCenterPanel() {
  const router = useRouter();
  // Inventory state
  const [items, setItems] = useState<SkillInventoryItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [summary, setSummary] = useState<InventorySummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [classificationFilter, setClassificationFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [availableRoles, setAvailableRoles] = useState<string[]>([]);

  // Selection
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  // In-flight actions
  const [runningJobId, setRunningJobId] = useState<number | null>(null);
  const [bulkActionBusy, setBulkActionBusy] = useState(false);
  const [syncBusy, setSyncBusy] = useState(false);

  // Modals & Panels
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [showActivityModal, setShowActivityModal] = useState(false);
  const [showSchedulerPanel, setShowSchedulerPanel] = useState(false);

  // Scheduler state
  const [schedulerConfig, setSchedulerConfig] = useState<SchedulerConfig | null>(null);
  const [schedulerRuns, setSchedulerRuns] = useState<SchedulerRun[]>([]);
  const [schedulerBusy, setSchedulerBusy] = useState(false);

  // Search debounce ref
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const triggerRefresh = useCallback(() => {
    setRefreshTrigger((v) => v + 1);
  }, []);

  // Fetch Inventory Data
  useEffect(() => {
    let cancelled = false;

    async function fetchInventory() {
      setError(null);
      try {
        const params = new URLSearchParams({
          view: "inventory",
          page: String(page),
          pageSize: String(pageSize),
        });

        if (search.trim()) params.set("search", search.trim());
        if (classificationFilter !== "all") params.set("classification", classificationFilter);
        if (roleFilter !== "all") params.set("role", roleFilter);
        if (statusFilter !== "all") params.set("status", statusFilter);

        const res = await fetch(`/api/admin/question-gen/jobs?${params.toString()}`);
        if (!res.ok) throw new Error("Failed to load skill inventory");
        const data = await res.json();
        if (cancelled) return;

        const inventoryItems: SkillInventoryItem[] = data.items || [];
        setItems(inventoryItems);
        setTotal(data.total || 0);
        if (data.summary) setSummary(data.summary);

        const rolesSet = new Set<string>();
        for (const item of inventoryItems) {
          for (const r of item.associatedRoles) {
            if (r) rolesSet.add(r);
          }
        }
        setAvailableRoles((prev) => Array.from(new Set([...prev, ...Array.from(rolesSet)])).sort());
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to refresh skill inventory");
          toast.error("Failed to refresh skill inventory");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void fetchInventory();

    return () => {
      cancelled = true;
    };
  }, [page, pageSize, search, classificationFilter, roleFilter, statusFilter, refreshTrigger]);

  // Fetch Scheduler Info
  useEffect(() => {
    let cancelled = false;

    fetch("/api/admin/question-gen/scheduler")
      .then((res) => (res.ok ? res.json() : null))
      .then((body) => {
        if (!cancelled && body) {
          setSchedulerConfig(body.config);
          setSchedulerRuns(body.runs || []);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [refreshTrigger]);

  // Handle Search input
  const handleSearchChange = (val: string) => {
    setSearch(val);
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = setTimeout(() => {
      setPage(1);
    }, 300);
  };

  // Selection handlers
  const handleSelect = (id: number, checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  const allPageIds = useMemo(() => {
    return items.map((i) => i.id).filter((id): id is number => typeof id === "number");
  }, [items]);

  const allSelected = allPageIds.length > 0 && allPageIds.every((id) => selectedIds.has(id));

  const handleSelectAll = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        allPageIds.forEach((id) => next.add(id));
        return next;
      });
    } else {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        allPageIds.forEach((id) => next.delete(id));
        return next;
      });
    }
  }, [allPageIds]);

  // Sync / Discover skills
  const handleSyncSkills = async () => {
    setSyncBusy(true);
    try {
      const res = await fetch("/api/admin/question-gen/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "refresh_inventory" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Sync failed");
      toast.success(data.message || "Discovered and synchronized skills");
      triggerRefresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Skill sync failed");
    } finally {
      setSyncBusy(false);
    }
  };

  // Run single job
  const handleRunJob = useCallback(async (id?: number) => {
    if (!id || runningJobId !== null) return;
    setRunningJobId(id);
    try {
      const res = await fetch(`/api/admin/question-gen/jobs/${id}/run`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Generation failed");
      const r = data.result;
      if (r?.inserted > 0) {
        toast.success(`Generated ${r.inserted} questions for ${r.skillName}`);
      } else {
        toast.success("Skill question bank is complete");
      }
      triggerRefresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Job run failed");
    } finally {
      setRunningJobId(null);
    }
  }, [runningJobId, triggerRefresh]);

  // Pause / Resume single job
  const handleTogglePause = useCallback(async (item: SkillInventoryItem) => {
    if (!item.id) return;
    const isPaused = item.status === "paused";
    const action = isPaused ? "resume" : "pause";
    try {
      const res = await fetch("/api/admin/question-gen/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, jobId: item.id }),
      });
      if (!res.ok) throw new Error("Action failed");
      toast.success(isPaused ? `Resumed ${item.name}` : `Paused ${item.name}`);
      triggerRefresh();
    } catch {
      toast.error("Could not update job status");
    }
  }, [triggerRefresh]);

  // Bulk run selected
  const handleRunSelected = async () => {
    if (selectedIds.size === 0 || bulkActionBusy) return;
    setBulkActionBusy(true);
    try {
      const res = await fetch("/api/admin/question-gen/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generate_selected",
          jobIds: Array.from(selectedIds),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Bulk generation failed");
      toast.success(
        `Bulk generation completed: +${data.batchResult?.totalInserted || 0} questions`,
      );
      setSelectedIds(new Set());
      triggerRefresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Bulk generation failed");
    } finally {
      setBulkActionBusy(false);
    }
  };

  // Generate All Missing
  const handleRunAllMissing = async () => {
    setShowBulkModal(false);
    setBulkActionBusy(true);
    try {
      const res = await fetch("/api/admin/question-gen/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "generate_all_missing", limit: 30 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Bulk generation failed");
      toast.success(
        `Batch processed: ${data.batchResult?.completed || 0} complete, +${
          data.batchResult?.totalInserted || 0
        } questions`,
      );
      triggerRefresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Generation failed");
    } finally {
      setBulkActionBusy(false);
    }
  };

  // Retry Failed
  const handleRetryFailed = async () => {
    setBulkActionBusy(true);
    try {
      const res = await fetch("/api/admin/question-gen/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "retry_failed" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Retry failed");
      toast.success(`Retried ${data.retryResult?.retriedCount || 0} failed jobs`);
      triggerRefresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Retry failed");
    } finally {
      setBulkActionBusy(false);
    }
  };

  const handleResetFilters = () => {
    setSearch("");
    setClassificationFilter("all");
    setRoleFilter("all");
    setStatusFilter("all");
  };

  // ── Table columns ─────────────────────────────────────────────────────

  const columns: DataTableColumn<SkillInventoryItem>[] = useMemo(
    () => [
      {
        key: "select",
        label: <input type="checkbox" checked={allSelected} onChange={handleSelectAll} aria-label="Select all skills on page" />,
        align: "center",
        cellClassName: "w-10 text-center",
        render: (item) =>
          item.id ? (
            <input
              type="checkbox"
              checked={selectedIds.has(item.id)}
              onChange={(e) => handleSelect(item.id!, e.target.checked)}
              aria-label={`Select ${item.name}`}
            />
          ) : null,
      },
      {
        key: "skill",
        label: "Skill & Classification",
        minWidth: undefined,
        render: (item) => {
          const classInfo = CLASSIFICATION_CONFIG[item.classification] || CLASSIFICATION_CONFIG.Normal;
          return (
            <div className="flex flex-col gap-1">
              <span className="font-semibold text-slate-900 text-sm">{item.name}</span>
              <div className="flex items-center gap-1.5">
                <Badge color={classInfo.badge} size="sm" className="text-[10px] px-2 py-0.5">
                  {classInfo.label} • {item.targetCount}
                </Badge>
                {item.category && item.category !== "General" && (
                  <span className="text-[10px] text-slate-500 truncate max-w-[120px]">{item.category}</span>
                )}
              </div>
            </div>
          );
        },
      },
      {
        key: "roles",
        label: "Associated Roles",
        render: (item) => {
          if (item.associatedRoles.length === 0) {
            return <span className="text-slate-500 text-[11px]">-</span>;
          }
          return (
            <div className="flex flex-wrap gap-1 max-w-[200px]">
              {item.associatedRoles.slice(0, 2).map((role) => (
                <span
                  key={role}
                  className="text-[10px] text-slate-900 border border-slate-200/60 px-1.5 py-0.5 rounded truncate max-w-[150px]"
                  title={role}
                >
                  {role}
                </span>
              ))}
              {item.associatedRoles.length > 2 && (
                <span className="text-[10px] text-slate-500 px-1.5 py-0.5 rounded cursor-help" title={item.associatedRoles.join(", ")}>
                  +{item.associatedRoles.length - 2}
                </span>
              )}
            </div>
          );
        },
      },
      {
        key: "readiness",
        label: "Readiness",
        align: "center",
        cellClassName: "w-36",
        render: (item) => (
          <div className="flex flex-col gap-1 items-center">
            <div className="w-full flex justify-between items-center text-[11px]">
              <span className="text-slate-500">Readiness</span>
              <span className="font-semibold text-slate-900">{item.readinessPercentage}%</span>
            </div>
            <ProgressBar value={item.validExistingQuestions} max={item.targetCount} />
          </div>
        ),
      },
      {
        key: "validTarget",
        label: "Valid / Target",
        align: "right",
        cellClassName: "w-28 text-right",
        render: (item) => (
          <div>
            <span className="font-semibold text-slate-900">{item.validExistingQuestions}</span>{" "}
            <span className="text-slate-500">/ {item.targetCount}</span>
          </div>
        ),
      },
      {
        key: "missing",
        label: "Missing",
        align: "right",
        cellClassName: "w-24 text-right",
        render: (item) =>
          item.missingQuestions > 0 ? (
            <span className="text-error font-semibold bg-error/10 px-2 py-0.5 rounded border border-error/20">
              −{item.missingQuestions}
            </span>
          ) : (
            <span className="text-success font-medium">✓ Ready</span>
          ),
      },
      {
        key: "status",
        label: "Status",
        align: "center",
        cellClassName: "w-28 text-center",
        render: (item) => {
          const statusInfo = STATUS_CONFIG[item.status] || STATUS_CONFIG.pending;
          return (
            <Badge color={statusInfo.badge} size="sm" className="flex items-center gap-1 text-[11px] px-2 py-0.5">
              {statusInfo.icon}
              {statusInfo.label}
            </Badge>
          );
        },
      },
      {
        key: "lastActivity",
        label: "Last Activity",
        render: (item) => {
          if (item.lastError) {
            return (
              <div className="text-error text-[11px] truncate max-w-[130px] cursor-help" title={item.lastError}>
                ⚠️ {item.lastError}
              </div>
            );
          }
          if (item.lastRunAt) {
            return (
              <div className="text-[11px]">
                <div>{new Date(item.lastRunAt).toLocaleDateString()}</div>
                {item.lastModel && (
                  <div className="text-[10px] text-slate-500 truncate max-w-[110px]">{item.lastModel.split(":")[0]}</div>
                )}
              </div>
            );
          }
          return <span className="text-slate-500">-</span>;
        },
      },
      {
        key: "actions",
        label: "Actions",
        align: "center",
        cellClassName: "w-28 text-center",
        render: (item) => {
          const isRunning = item.id === runningJobId;
          return (
            <div className="inline-flex items-center gap-1">
              <button
                onClick={() => handleRunJob(item.id)}
                disabled={isRunning || item.missingQuestions === 0 || !item.id}
                className="p-1.5 rounded-lg bg-[#EFF6FF] text-[#2563EB] hover:bg-blue-100 text-[#2563EB] text-[#2563EB] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                title={
                  item.missingQuestions === 0 ? "Target met" : "Generate missing questions"
                }
                aria-label={item.missingQuestions === 0 ? "Target met" : `Generate ${item.name}`}
              >
                {isRunning ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
              </button>
              {item.id && (
                <button
                  onClick={() => handleTogglePause(item)}
                  className="p-1.5 rounded-lg border border-slate-200/60 hover:bg-slate-50/80 text-slate-500 transition-colors"
                  title={item.status === "paused" ? "Resume Job" : "Pause Job"}
                  aria-label={item.status === "paused" ? `Resume ${item.name}` : `Pause ${item.name}`}
                >
                  {item.status === "paused" ? (
                    <Play className="w-3.5 h-3.5 text-success" />
                  ) : (
                    <Pause className="w-3.5 h-3.5" />
                  )}
                </button>
              )}
              {item.status === "failed" && item.id && (
                <button
                  onClick={() => handleRunJob(item.id)}
                  disabled={isRunning}
                  className="p-1.5 rounded-lg bg-danger/10 hover:bg-danger/20 text-danger transition-colors"
                  title="Retry failed generation"
                  aria-label={`Retry ${item.name}`}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          );
        },
      },
    ],
    [allSelected, selectedIds, runningJobId, handleRunJob, handleSelectAll, handleTogglePause],
  );

  // ── Render ────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <SectionHeader
        title="Skill Engine Question Generation Center"
        subtitle="Unified, automated question bank management for all role and roadmap skills"
        icon={Cpu}
        action={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowActivityModal(true)}
              className="gap-2"
            >
              <Activity className="w-3.5 h-3.5" /> Activity Log
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleSyncSkills}
              disabled={syncBusy}
              className="gap-2"
            >
              {syncBusy ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Database className="w-3.5 h-3.5" />
              )}
              Sync Skills
            </Button>
          </div>
        }
      />

      {/* Summary KPI Cards */}
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <StatCard label="Total Skills" value={summary.totalSkills} icon={<Database className="w-4 h-4" />} />
          <StatCard
            label="Ready Skills"
            value={summary.skillsMeetingTarget}
            icon={<CheckCircle2 className="w-4 h-4" />}
            color="text-success"
          />
          <StatCard
            label="Needs Questions"
            value={summary.skillsNeedingQuestions}
            icon={<Target className="w-4 h-4" />}
            color="text-warning"
          />
          <StatCard
            label="Valid Questions"
            value={summary.totalValidQuestions.toLocaleString()}
            icon={<BarChart3 className="w-4 h-4" />}
            color="text-[#2563EB]"
          />
          <StatCard
            label="Target Questions"
            value={summary.totalTargetQuestions.toLocaleString()}
            icon={<Layers className="w-4 h-4" />}
            color="text-slate-500"
          />
          <StatCard
            label="Missing Total"
            value={summary.totalMissingQuestions.toLocaleString()}
            icon={<TrendingUp className="w-4 h-4" />}
            color="text-error"
          />
        </div>
      )}

      {/* Scheduler Accordion */}
      <Card className="overflow-hidden">
        <CardContent className="p-0">
          <div className="border-b border-[#C4B5FD] px-4 py-3 flex items-center justify-between">
            <button
              onClick={() => setShowSchedulerPanel((v) => !v)}
              className="w-full flex items-center justify-between px-0 py-0 text-xs font-semibold text-slate-900 hover:text-[#2563EB]"
            >
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4" />
                <span>Nightly Candidate Scheduler & Idle Worker</span>
                {schedulerConfig && (
                  <Badge
                    color={schedulerConfig.enabled ? "success" : "gray"}
                    size="sm"
                    className="text-[10px] px-2 py-0.5"
                  >
                    {schedulerConfig.enabled ? "Active (Prepare-Only Cron)" : "Disabled"}
                  </Badge>
                )}
              </div>
              {showSchedulerPanel ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>

          {showSchedulerPanel && schedulerConfig && (
            <div className="p-4 border-t border-[#C4B5FD] flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
              <div>
                <span className="font-semibold text-slate-900">Execution Window:</span>{" "}
                01:00 – 05:00 ({schedulerConfig.timezone})
                <p className="text-[11px] mt-0.5">
                  Nightly cron prepares candidates and updates missing counts without blocking active users.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    setSchedulerBusy(true);
                    try {
                      const res = await fetch("/api/admin/question-gen/scheduler", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          action: "toggle",
                          enabled: !schedulerConfig.enabled,
                        }),
                      });
                      const d = await res.json();
                      if (res.ok) {
                        setSchedulerConfig((c) => (c ? { ...c, enabled: d.enabled } : null));
                        toast.success(d.message);
                      }
                    } finally {
                      setSchedulerBusy(false);
                    }
                  }}
                  disabled={schedulerBusy}
                  className="text-xs"
                >
                  {schedulerConfig.enabled ? "Disable Scheduler" : "Enable Scheduler"}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Search, Filter, and Bulk Actions Toolbar */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        {/* Search & Filters */}
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <SearchInput
            value={search}
            onChange={handleSearchChange}
            placeholder="Search by skill name or role…"
          />
          <FilterSelect
            value={classificationFilter === "all" ? "" : classificationFilter}
            onChange={(v) => {
              setClassificationFilter(v === "" ? "all" : v);
              setPage(1);
            }}
            options={["Core", "Normal", "Advanced", "Framework", "Tool"]}
            label="Classification"
          />
          <FilterSelect
            value={roleFilter === "all" ? "" : roleFilter}
            onChange={(v) => {
              setRoleFilter(v === "" ? "all" : v);
              setPage(1);
            }}
            options={availableRoles}
            label="Associated Roles"
          />
          <FilterSelect
            value={statusFilter === "all" ? "" : statusFilter}
            onChange={(v) => {
              setStatusFilter(v === "" ? "all" : v);
              setPage(1);
            }}
            options={["ready", "missing", "queued", "generating", "failed", "paused"]}
            label="Status"
          />
          <Button
            variant={statusFilter === "missing" ? "primary" : "outline"}
            size="sm"
            onClick={() => {
              setStatusFilter((prev) => (prev === "missing" ? "all" : "missing"));
              setPage(1);
            }}
            className="gap-1.5 text-xs h-9"
            id="missing-questions-queue-toggle"
            title="Filter to skills with missing questions"
          >
            <Target className="w-3.5 h-3.5" />
            Missing Queue {summary ? `(${summary.skillsNeedingQuestions})` : ""}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              router.push("/admin?tab=content&collection=skillQuestions");
            }}
            className="gap-1.5 text-xs h-9"
            title="Import MCQs via bulk JSON or CSV"
            id="bulk-import-mcqs-btn"
          >
            <Upload className="w-3.5 h-3.5" />
            Bulk Import MCQs
          </Button>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 shrink-0">
          {selectedIds.size > 0 && (
            <Button
              id="generate-selected-btn"
              size="sm"
              onClick={handleRunSelected}
              disabled={bulkActionBusy}
              className="gap-1.5"
            >
              {bulkActionBusy ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              Generate Selected ({selectedIds.size})
            </Button>
          )}

          <Button
            id="generate-all-missing-btn"
            size="sm"
            onClick={() => setShowBulkModal(true)}
            disabled={bulkActionBusy || (summary?.skillsNeedingQuestions || 0) === 0}
            className="gap-1.5"
          >
            <Zap className="w-3.5 h-3.5" />
            Generate All Missing
          </Button>

          <Button
            id="retry-failed-btn"
            variant="outline"
            size="sm"
            onClick={handleRetryFailed}
            disabled={bulkActionBusy}
            title="Retry failed generation jobs"
          >
            <RotateCcw className="w-3.5 h-3.5 text-warning" />
            Retry Failed
          </Button>

          <Button
            id="refresh-inventory-btn"
            variant="ghost"
            size="sm"
            onClick={() => triggerRefresh()}
            disabled={loading}
            title="Refresh Table"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </Button>

          {error && (
            <Button variant="danger" size="sm" onClick={triggerRefresh} title="Retry">
              <RotateCcw className="w-3 h-3" />
            </Button>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={handleResetFilters}
            disabled={search === "" && classificationFilter === "all" && roleFilter === "all" && statusFilter === "all"}
          >
            Reset Filters
          </Button>
        </div>
      </div>

      {/* Main Inventory Table */}
      <Card className="overflow-hidden">
        <CardContent className="p-0">
          <DataTable
            columns={columns}
            rows={items}
            rowKey="id"
            loading={loading}
            minWidth="min-w-[900px]"
            empty={{
              icon: ListChecks,
              title: error ? "Unable to load skill inventory" : "No skills match the current search or filters.",
              description: error
                ? "Check your connection and retry, or reset the filters."
                : "Try resetting the filters or syncing skills.",
              action: error ? (
                <Button size="sm" onClick={triggerRefresh}>
                  <RotateCcw className="w-3 h-3" /> Retry
                </Button>
              ) : (
                <Button size="sm" onClick={handleResetFilters}>
                  Reset Filters
                </Button>
              ),
            }}
            footer={
              <>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500">
                    Showing {(page - 1) * pageSize + (items.length > 0 ? 1 : 0)}–{" "}
                    {Math.min(page * pageSize, total)} of {total} skills{" "}
                    {selectedIds.size > 0 && `(${selectedIds.size} selected)`}
                  </span>
                  <span className="text-[11px] text-slate-500">Per page:</span>
                  <select
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setPage(1);
                    }}
                    className="rounded-lg border border-[#C4B5FD] bg-[#FFFFFF] px-2 py-1 text-xs text-slate-900 focus:border-[#2563EB]"
                  >
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                  </select>
                </div>
                <Pagination page={page} pageSize={pageSize} total={total} onPage={setPage} />
              </>
            }
          />
        </CardContent>
      </Card>

      {/* Bulk Run Confirmation Modal */}
      <Modal
        open={showBulkModal}
        onClose={() => setShowBulkModal(false)}
        title="Confirm Bulk Generation"
        size="md"
      >
        <p className="text-xs text-slate-500 leading-relaxed mb-4">
          You are about to enqueue automated question generation for eligible skills that are short of their question
          target.
        </p>
        <div className="bg-slate-50/70 border border-[#C4B5FD] rounded-xl p-3.5 space-y-2 text-xs">
          <div className="flex justify-between">
            <span className="text-slate-500">Skills Needing Questions:</span>
            <span className="font-semibold text-slate-900">{summary?.skillsNeedingQuestions || 0}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Total Missing Questions:</span>
            <span className="font-semibold text-slate-900">{summary?.totalMissingQuestions.toLocaleString() || 0}</span>
          </div>
          <div className="flex justify-between border-t border-slate-200/60 pt-2">
            <span className="text-slate-500">Immediate Batch Limit:</span>
            <span className="font-semibold text-slate-900">30 skills (bounded concurrency)</span>
          </div>
        </div>
        <div className="text-[11px] text-slate-500 bg-[#EFF6FF] text-[#2563EB] border border-[#2563EB]/20 p-2.5 rounded-lg flex items-start gap-2">
          <Sparkles className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Generation runs sequentially in bounded batches to preserve AI provider rate limits and avoid saturating
            system resources.
          </span>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" size="sm" onClick={() => setShowBulkModal(false)}>
            Cancel
          </Button>
          <Button size="sm" onClick={handleRunAllMissing} disabled={bulkActionBusy}>
            Start Bounded Generation
          </Button>
        </div>
      </Modal>

      {/* Activity Log Modal */}
      <Modal
        open={showActivityModal}
        onClose={() => setShowActivityModal(false)}
        title="Scheduler & Activity History"
        size="lg"
      >
        <div className="overflow-y-auto max-h-[70vh] space-y-2 text-xs">
          {schedulerRuns.length === 0 ? (
            <EmptyState compact icon={Activity} title="No scheduler runs recorded yet." />
          ) : (
            schedulerRuns.map((run) => (
              <div key={run.id} className="p-3 bg-slate-50/70 border border-[#C4B5FD] rounded-xl space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        run.status === "complete" ? "bg-success" : run.status === "running" ? "bg-warning animate-pulse" : "bg-error"
                      }`}
                    />
                    <span className="font-semibold text-slate-900">
                      Run #{run.id} • {run.triggeredBy}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500">
                    {new Date(run.startedAt).toLocaleString()}
                  </span>
                </div>

                <div className="flex items-center gap-4 text-[11px] text-slate-500">
                  <span>Skills Processed: {run.skillsProcessed}</span>
                  <span>Questions Added: +{run.questionsAdded}</span>
                  {run.jobsFailed > 0 && (
                    <span className="text-danger">Jobs Failed: {run.jobsFailed}</span>
                  )}
                </div>

                {run.errorSummary && (
                  <div className="text-[11px] text-danger bg-danger/10 p-2 rounded">
                    {run.errorSummary}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
        <div className="mt-4 flex justify-end">
          <Button variant="outline" size="sm" onClick={() => setShowActivityModal(false)}>
            Close
          </Button>
        </div>
      </Modal>
    </div>
  );
}

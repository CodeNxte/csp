"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  GitBranch,
  History,
  RotateCcw,
  Sparkles,
  Target,
} from "lucide-react";
import toast from "react-hot-toast";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { CircularProgress } from "@/components/ui/Progress";
import { apiFetch } from "@/lib/http";

export interface OptimizePlanItem {
  sectionKey: string;
  entryId?: string;
  bulletIndex?: number;
  label?: string;
  before?: string;
  after?: string;
  text?: string;
  reason?: string;
}

export interface SnapshotItem {
  id: number;
  label: string;
  created_at: string;
}

export interface ResumeVersionItem {
  id: number;
  title: string;
  template: string;
  versionLabel?: string | null;
  atsScore?: number | null;
  created_at: string;
}

interface OptimizeResponse {
  engine: string;
  items: OptimizePlanItem[];
  degraded?: string | null;
  message?: string;
  jdComparison?: {
    matchedKeywords?: string[];
    missingKeywords?: string[];
    coveragePct?: number;
  } | null;
}

interface AtsCheckPayload {
  score: number;
  keywordScore?: number;
  formattingScore?: number;
  matchedKeywords?: string[];
  missingKeywords?: string[];
  improvements?: string[];
}

interface Props {
  open: boolean;
  initialTab: "optimize" | "ats" | "snapshots";
  resumeId: number | null;
  jobDescription: string;
  onJobDescriptionChange: (jd: string) => void;
  onClose: () => void;
  onRefreshResume: () => Promise<void>;
  onSelectResumeId: (id: number) => void;
}

export function ResumeOptimizeAndAuditModal({
  open,
  initialTab,
  resumeId,
  jobDescription,
  onJobDescriptionChange,
  onClose,
  onRefreshResume,
  onSelectResumeId,
}: Props) {
  const [tab, setTab] = useState<"optimize" | "ats" | "snapshots">(initialTab);
  const [runningOpt, setRunningOpt] = useState(false);
  const [applyingOpt, setApplyingOpt] = useState(false);
  const [optResult, setOptResult] = useState<OptimizeResponse | null>(null);
  const [selectedKeys, setSelectedKeys] = useState<Record<number, boolean>>({});
  const [editedTexts, setEditedTexts] = useState<Record<number, string>>({});

  const [runningAts, setRunningAts] = useState(false);
  const [atsData, setAtsData] = useState<AtsCheckPayload | null>(null);

  const [snapshots, setSnapshots] = useState<SnapshotItem[]>([]);
  const [versions, setVersions] = useState<ResumeVersionItem[]>([]);
  const [snapLabel, setSnapLabel] = useState("");
  const [loadingSnaps, setLoadingSnaps] = useState(false);
  const [creatingSnap, setCreatingSnap] = useState(false);

  React.useEffect(() => {
    queueMicrotask(() => {
      setTab(initialTab);
    });
  }, [initialTab, open]);

  const loadSnapshotsAndVersions = async () => {
    if (!resumeId) return;
    setLoadingSnaps(true);
    try {
      const [sRes, vRes] = await Promise.all([
        apiFetch<{ snapshots: SnapshotItem[] }>(`/api/resume/${resumeId}/snapshots`),
        apiFetch<{ versions: ResumeVersionItem[] }>(`/api/resume/${resumeId}/versions`),
      ]);
      setSnapshots(sRes.snapshots || []);
      setVersions(vRes.versions || []);
    } catch {
      toast.error("Could not load snapshots and versions.");
    } finally {
      setLoadingSnaps(false);
    }
  };

  React.useEffect(() => {
    if (open && resumeId && tab === "snapshots") {
      queueMicrotask(() => {
        void loadSnapshotsAndVersions();
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, resumeId, tab]);

  const handleRunOptimize = async () => {
    if (!resumeId) return;
    setRunningOpt(true);
    try {
      const res = await apiFetch<OptimizeResponse>(`/api/resume/${resumeId}/optimize`, {
        method: "POST",
        body: JSON.stringify({ jobDescription }),
      });
      setOptResult(res);
      const sel: Record<number, boolean> = {};
      const edits: Record<number, string> = {};
      (res.items || []).forEach((it, idx) => {
        sel[idx] = true;
        edits[idx] = it.after || it.text || "";
      });
      setSelectedKeys(sel);
      setEditedTexts(edits);
      if (res.message) toast(res.message);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not run resume optimization.");
    } finally {
      setRunningOpt(false);
    }
  };

  const handleApplyOptimize = async () => {
    if (!resumeId || !optResult) return;
    const chosen = (optResult.items || [])
      .map((item, idx) => ({ item, idx }))
      .filter(({ idx }) => selectedKeys[idx])
      .map(({ item, idx }) => ({
        sectionKey: item.sectionKey,
        ...(item.entryId ? { entryId: item.entryId } : {}),
        ...(typeof item.bulletIndex === "number" ? { bulletIndex: item.bulletIndex } : {}),
        text: (editedTexts[idx] ?? item.after ?? item.text ?? "").trim(),
      }))
      .filter((x) => x.text.length > 0);

    if (chosen.length === 0) {
      toast.error("Select at least one suggestion to apply.");
      return;
    }
    setApplyingOpt(true);
    try {
      await apiFetch(`/api/resume/${resumeId}/optimize/apply`, {
        method: "POST",
        body: JSON.stringify({ items: chosen }),
      });
      toast.success(`Applied ${chosen.length} optimization improvement(s)!`);
      await onRefreshResume();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to apply optimizations.");
    } finally {
      setApplyingOpt(false);
    }
  };

  const handleRunAts = async (withJd: boolean) => {
    if (!resumeId) return;
    if (withJd && !jobDescription.trim()) {
      toast.error("Paste a Job Description first to run JD benchmark.");
      return;
    }
    setRunningAts(true);
    try {
      const res = withJd
        ? await apiFetch<AtsCheckPayload>(`/api/resume/${resumeId}/ats/jd`, {
            method: "POST",
            body: JSON.stringify({ jobDescription }),
          })
        : await apiFetch<AtsCheckPayload>(`/api/resume/${resumeId}/ats`);
      setAtsData(res);
      await onRefreshResume();
      toast.success(`ATS Health: ${res.score}%`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "ATS audit failed.");
    } finally {
      setRunningAts(false);
    }
  };

  const handleCaptureSnapshot = async () => {
    if (!resumeId) return;
    setCreatingSnap(true);
    try {
      await apiFetch(`/api/resume/${resumeId}/snapshots`, {
        method: "POST",
        body: JSON.stringify({ label: snapLabel.trim() || `Checkpoint ${new Date().toLocaleTimeString()}` }),
      });
      setSnapLabel("");
      toast.success("Snapshot saved!");
      await loadSnapshotsAndVersions();
    } catch {
      toast.error("Could not capture snapshot.");
    } finally {
      setCreatingSnap(false);
    }
  };

  const handleRestoreSnapshot = async (snapId: number) => {
    if (!resumeId) return;
    try {
      await apiFetch(`/api/resume/${resumeId}/snapshots/${snapId}/restore`, { method: "POST" });
      toast.success("Resume restored to selected snapshot.");
      await onRefreshResume();
      onClose();
    } catch {
      toast.error("Restore failed.");
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="AI Optimizer, Inline ATS & Version History"
      subtitle="Refine bullets for target JDs, inspect ATS score, or restore saved checkpoints."
      maxWidth="max-w-3xl"
    >
      <div className="space-y-5">
        <div className="flex flex-wrap gap-2 border-b border-[#E1E5F5] pb-3">
          {(
            [
              { id: "optimize", label: "AI JD Optimizer", icon: Sparkles },
              { id: "ats", label: "Inline ATS Health", icon: Target },
              { id: "snapshots", label: "Snapshots & Versions", icon: History },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                  tab === t.id
                    ? "bg-brand-gradient text-white shadow-sm"
                    : "bg-[#F5F6FF] text-[#68739B] border border-[#E1E5F5]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {tab === "optimize" && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#111B55]">
                Target Job Description (Optional — improves keyword tailoring)
              </label>
              <textarea
                rows={3}
                value={jobDescription}
                onChange={(e) => onJobDescriptionChange(e.target.value)}
                placeholder="Paste target job description here..."
                className="w-full rounded-xl border border-[#E1E5F5] bg-white p-3 text-xs sm:text-sm text-[#111B55] focus:outline-none focus:ring-2 focus:ring-[#3185F6]/25"
              />
            </div>

            <Button loading={runningOpt} onClick={handleRunOptimize}>
              <Sparkles className="h-4 w-4" />
              <span>Analyze &amp; Build Optimization Plan</span>
            </Button>

            {optResult?.jdComparison && (
              <div className="rounded-2xl border border-[#3185F6]/20 bg-[#EAF3FF]/60 p-3.5 text-xs space-y-2">
                <p className="font-bold text-[#111B55]">
                  JD Keyword Coverage: {optResult.jdComparison.coveragePct ?? 0}%
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(optResult.jdComparison.missingKeywords || []).slice(0, 10).map((k) => (
                    <Badge key={k} tone="warning">Missing: {k}</Badge>
                  ))}
                </div>
              </div>
            )}

            {optResult && optResult.items.length > 0 && (
              <div className="space-y-3 max-h-[38vh] overflow-y-auto pr-1">
                {optResult.items.map((item, idx) => (
                  <div key={idx} className="rounded-2xl border border-[#E1E5F5] bg-[#F5F6FF]/55 p-3.5 space-y-2">
                    <label className="flex items-center justify-between gap-2 text-xs font-bold text-[#111B55] cursor-pointer">
                      <span className="inline-flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={Boolean(selectedKeys[idx])}
                          onChange={(e) => setSelectedKeys((p) => ({ ...p, [idx]: e.target.checked }))}
                          className="h-4 w-4 accent-[#3185F6]"
                        />
                        <span>{item.label || item.sectionKey}</span>
                      </span>
                      <Badge tone="purple">{optResult.engine}</Badge>
                    </label>
                    {item.before && (
                      <p className="text-[11px] text-[#68739B] line-through">{item.before}</p>
                    )}
                    <textarea
                      rows={2}
                      value={editedTexts[idx] ?? ""}
                      onChange={(e) => setEditedTexts((p) => ({ ...p, [idx]: e.target.value }))}
                      className="w-full rounded-xl border border-[#E1E5F5] bg-white p-2.5 text-xs text-[#111B55]"
                    />
                  </div>
                ))}
                <div className="flex justify-end pt-2">
                  <Button loading={applyingOpt} onClick={handleApplyOptimize}>
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Apply Selected Improvements</span>
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === "ats" && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" loading={runningAts} onClick={() => handleRunAts(false)}>
                Audit General ATS
              </Button>
              <Button loading={runningAts} onClick={() => handleRunAts(true)}>
                Audit Against Job Description
              </Button>
            </div>
            <textarea
              rows={3}
              value={jobDescription}
              onChange={(e) => onJobDescriptionChange(e.target.value)}
              placeholder="Paste Job Description for JD-aware scoring..."
              className="w-full rounded-xl border border-[#E1E5F5] bg-white p-3 text-xs sm:text-sm text-[#111B55]"
            />
            {atsData && (
              <div className="rounded-2xl border border-[#E1E5F5] bg-[#F5F6FF]/60 p-4 flex flex-col sm:flex-row items-center gap-5">
                <CircularProgress value={atsData.score} size={96} strokeWidth={9} label={`${atsData.score}%`} />
                <div className="flex-1 space-y-2 text-xs">
                  <p className="font-bold text-[#111B55]">
                    Matched ({atsData.matchedKeywords?.length ?? 0}) · Missing ({atsData.missingKeywords?.length ?? 0})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {(atsData.missingKeywords || []).slice(0, 8).map((k) => (
                      <Badge key={k} tone="warning">{k}</Badge>
                    ))}
                  </div>
                  {(atsData.improvements || []).slice(0, 3).map((imp, idx) => (
                    <p key={idx} className="text-[#68739B]">• {imp}</p>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {tab === "snapshots" && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="flex-1">
                <Input
                  placeholder="Checkpoint label (e.g. Before Amazon Tailoring)"
                  value={snapLabel}
                  onChange={(e) => setSnapLabel(e.target.value)}
                />
              </div>
              <Button loading={creatingSnap} onClick={handleCaptureSnapshot}>
                Save Snapshot
              </Button>
            </div>

            {loadingSnaps ? (
              <p className="text-xs text-[#68739B]">Loading checkpoints...</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#68739B]">Saved Snapshots</p>
                  {snapshots.length === 0 ? (
                    <p className="text-xs text-[#68739B]">No snapshots saved yet.</p>
                  ) : (
                    snapshots.map((s) => (
                      <div key={s.id} className="flex items-center justify-between gap-2 rounded-xl border border-[#E1E5F5] bg-white px-3 py-2.5 text-xs">
                        <div>
                          <p className="font-bold text-[#111B55]">{s.label}</p>
                          <p className="text-[11px] text-[#68739B]">{new Date(s.created_at).toLocaleString()}</p>
                        </div>
                        <Button size="sm" variant="soft" onClick={() => handleRestoreSnapshot(s.id)}>
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Restore</span>
                        </Button>
                      </div>
                    ))
                  )}
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#68739B] flex items-center gap-1.5">
                    <GitBranch className="h-3.5 w-3.5" /> Tailored Versions
                  </p>
                  {versions.length === 0 ? (
                    <p className="text-xs text-[#68739B]">Duplicate this draft to create role-tailored child versions.</p>
                  ) : (
                    versions.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => { onSelectResumeId(v.id); onClose(); }}
                        className="w-full text-left flex items-center justify-between gap-2 rounded-xl border border-[#E1E5F5] bg-white px-3 py-2.5 text-xs hover:border-[#3185F6] cursor-pointer"
                      >
                        <div>
                          <p className="font-bold text-[#111B55]">{v.title}</p>
                          <p className="text-[11px] text-[#68739B]">{v.template} · {v.versionLabel || "Tailored"}</p>
                        </div>
                        {v.atsScore != null && <Badge tone="blue">{v.atsScore}%</Badge>}
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}

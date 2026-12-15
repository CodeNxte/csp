"use client";

import { useState, useMemo } from "react";
import toast from "react-hot-toast";
import {
  Sparkles,
  Bot,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  Layers,
  Calendar,
  Save,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/features/admin/AdminDashboard/components/crmShared";
import { cn } from "@/lib/cn";
import { apiErrorMessage } from "@/lib/http";
import type { CreativityContentType } from "@/lib/creativity-ai";

export interface CreativityAIModalProps {
  isOpen?: boolean;
  open?: boolean;
  onClose: () => void;
  contentType: CreativityContentType;
  defaultTopic?: string;
  defaultCategory?: string;
  defaultRole?: string;
  skillId?: number;
  title?: string;
  onSuccess?: () => void;
  onCommitted?: () => void;
}

interface PreviewItem {
  tempId: string;
  data: Record<string, unknown>;
  isValid: boolean;
  errors: string[];
  isDuplicate: boolean;
  selected: boolean;
}

export function CreativityAIModal({
  isOpen,
  open,
  onClose,
  contentType,
  defaultTopic = "General",
  defaultCategory = "General",
  defaultRole,
  skillId,
  title: customTitle,
  onSuccess,
  onCommitted,
}: CreativityAIModalProps) {
  const [activeTab, setActiveTab] = useState<"generate" | "schedule">("generate");

  // Configuration state
  const [topic, setTopic] = useState(defaultTopic);
  const [category, setCategory] = useState(defaultCategory);
  const [role, setRole] = useState(defaultRole || "");
  const [difficulty, setDifficulty] = useState<"Easy" | "Medium" | "Hard" | "Mixed">("Mixed");
  const [count, setCount] = useState(25);
  const [isHighVolume, setIsHighVolume] = useState(false);
  const [distribution, setDistribution] = useState({ Easy: 100, Medium: 100, Hard: 100 });
  const [instructions, setInstructions] = useState("");

  // Preview & Execution state
  const [generating, setGenerating] = useState(false);
  const [previewItems, setPreviewItems] = useState<PreviewItem[]>([]);
  const [filterMode, setFilterMode] = useState<"all" | "valid" | "issues">("all");
  const [committing, setCommitting] = useState(false);
  const [stats, setStats] = useState<{ requested: number; generated: number; validated: number; rejected: number; shortfall: number } | null>(null);

  // Generation handler
  const handleGenerate = async () => {
    setGenerating(true);
    setStats(null);
    try {
      const payload: Record<string, unknown> = {
        action: "generate_preview",
        contentType,
        topic: topic.trim() || undefined,
        category: category.trim() || undefined,
        role: role.trim() || undefined,
        skillId,
        difficulty,
        instructions: instructions.trim() || undefined,
        count: isHighVolume ? undefined : count,
        distribution: isHighVolume ? distribution : undefined,
      };

      const res = await fetch("/api/admin/creativity-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json?.error?.message || "Generation failed. Please try again.");
        return;
      }

      const data = json.data;
      const items: PreviewItem[] = (data.items || []).map((it: Record<string, unknown>) => ({
        tempId: String(it.tempId || ""),
        data: (it.data as Record<string, unknown>) || {},
        isValid: Boolean(it.isValid),
        errors: (it.errors as string[]) || [],
        isDuplicate: Boolean(it.isDuplicate),
        selected: Boolean(it.isValid) && !it.isDuplicate,
      }));

      setPreviewItems(items);
      setStats({
        requested: data.requestedCount,
        generated: data.generatedCount,
        validated: data.validatedCount,
        rejected: data.rejectedCount,
        shortfall: data.shortfall,
      });

      if (items.length > 0) {
        toast.success(`Generated ${items.length} items for review.`);
      } else {
        toast("No valid items generated. Try adjusting your prompt.", { icon: "⚠️" });
      }
    } catch (e) {
      toast.error(apiErrorMessage(e, "Error generating content"));
    } finally {
      setGenerating(false);
    }
  };

  // Selection handlers
  const toggleSelectAll = (checked: boolean) => {
    setPreviewItems((prev) =>
      prev.map((item) => (item.isValid ? { ...item, selected: checked } : item))
    );
  };

  const toggleItem = (tempId: string) => {
    setPreviewItems((prev) =>
      prev.map((item) => (item.tempId === tempId ? { ...item, selected: !item.selected } : item))
    );
  };

  const removeItem = (tempId: string) => {
    setPreviewItems((prev) => prev.filter((item) => item.tempId !== tempId));
  };

  const selectedCount = useMemo(() => previewItems.filter((i) => i.selected).length, [previewItems]);

  const filteredItems = useMemo(() => {
    if (filterMode === "valid") return previewItems.filter((i) => i.isValid && !i.isDuplicate);
    if (filterMode === "issues") return previewItems.filter((i) => !i.isValid || i.isDuplicate);
    return previewItems;
  }, [previewItems, filterMode]);

  // Commit handler
  const handleCommit = async () => {
    const toCommit = previewItems.filter((i) => i.selected).map((i) => i.data);
    if (toCommit.length === 0) {
      toast.error("Please select at least one item to commit");
      return;
    }

    setCommitting(true);
    try {
      const res = await fetch("/api/admin/creativity-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "commit_approved",
          contentType,
          items: toCommit,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json?.error?.message || "Failed to commit content");
        return;
      }

      toast.success(json.data.message || `Successfully added ${json.data.committedCount} items!`);
      onSuccess?.();
      onCommitted?.();
      onClose();
    } catch (e) {
      toast.error(apiErrorMessage(e, "Failed to commit items"));
    } finally {
      setCommitting(false);
    }
  };

  // Scheduling handler
  const [scheduling, setScheduling] = useState(false);
  const handleSchedule = async () => {
    setScheduling(true);
    try {
      const res = await fetch("/api/admin/creativity-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "schedule_job",
          contentType,
          skillName: topic || defaultTopic,
          category,
          targetCount: isHighVolume ? 300 : count,
          priority: 50,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json?.error?.message || "Failed to schedule job");
        return;
      }

      toast.success("Scheduled generation job created! The server will process it.");
      onClose();
    } catch (e) {
      toast.error(apiErrorMessage(e, "Failed to schedule generation job"));
    } finally {
      setScheduling(false);
    }
  };

  const contentTypeLabel = {
    vocabulary: "Vocabulary Words",
    aptitude: "Aptitude Questions",
    skill_questions: "Skill Test Questions",
    speed_drills: "Speed Drill Phrases",
    speaking_scenarios: "Speaking Scenarios",
    interview_questions: "Interview Bank Questions",
  }[contentType];

  return (
    <Modal
      open={Boolean(isOpen ?? open)}
      onClose={onClose}
      size="xl"
      title={
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[#EFF6FF] text-[#2563EB] text-[#2563EB] border border-[#2563EB]/25">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">{customTitle || "Creativity AI Studio"}</h3>
            <p className="text-xs text-slate-500">Generate & refine {contentTypeLabel}</p>
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Sub-tabs */}
        <div className="flex items-center gap-2 border-b border-slate-200/70 pb-3">
          <button
            type="button"
            onClick={() => setActiveTab("generate")}
            className={cn(
              "flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all",
              activeTab === "generate"
                ? "bg-[#EFF6FF] text-[#2563EB] text-[#2563EB] border border-[#2563EB]/30"
                : "text-slate-500 hover:text-slate-900 hover:bg-slate-50/50"
            )}
          >
            <Bot className="w-3.5 h-3.5" /> Interactive Generation
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("schedule")}
            className={cn(
              "flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all",
              activeTab === "schedule"
                ? "bg-[#EFF6FF] text-[#2563EB] text-[#2563EB] border border-[#2563EB]/30"
                : "text-slate-500 hover:text-slate-900 hover:bg-slate-50/50"
            )}
          >
            <Calendar className="w-3.5 h-3.5" /> Scheduled AI Job
          </button>
        </div>

        {activeTab === "generate" && (
          <div className="space-y-5">
            {/* Generation Parameters */}
            <div className="p-4 rounded-xl border border-slate-200/70 bg-[#FFFFFF]/60 space-y-4">
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {contentType !== "vocabulary" && (
                  <div>
                    <label className="text-[11px] font-semibold text-slate-500 mb-1 block">Topic / Skill</label>
                    <Input
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      placeholder="e.g. Percentages, React, SQL"
                    />
                  </div>
                )}
                <div>
                  <label className="text-[11px] font-semibold text-slate-500 mb-1 block">Category</label>
                  <Input
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="e.g. Quantitative, Technical"
                  />
                </div>
                {contentType === "interview_questions" && (
                  <div>
                    <label className="text-[11px] font-semibold text-slate-500 mb-1 block">Target Role</label>
                    <Input
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      placeholder="e.g. Software Engineer"
                    />
                  </div>
                )}
                <div>
                  <label className="text-[11px] font-semibold text-slate-500 mb-1 block">Difficulty</label>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as "Easy" | "Medium" | "Hard" | "Mixed")}
                    className="w-full rounded-xl border border-[#C4B5FD] bg-slate-50/70 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                  >
                    <option value="Mixed">Mixed (All Tiers)</option>
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                </div>
              </div>

              {/* High-Volume Toggle for Aptitude/Skill Banks */}
              {(contentType === "aptitude" || contentType === "skill_questions") && (
                <div className="p-3 rounded-lg border border-[#2563EB]/20 bg-accent/[0.04] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-[#2563EB]" /> High-Volume Generation
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Generate large sets with distributed tiers (e.g. 100 Easy, 100 Medium, 100 Hard)
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant={isHighVolume ? "primary" : "outline"}
                      size="sm"
                      onClick={() => setIsHighVolume(!isHighVolume)}
                      className="text-xs shrink-0"
                    >
                      {isHighVolume ? "Enabled (300 items)" : "Enable High-Volume"}
                    </Button>
                  </div>
                </div>
              )}

              {!isHighVolume ? (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-semibold text-slate-500">Count: {count} items</label>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="100"
                    step="5"
                    value={count}
                    onChange={(e) => setCount(Number(e.target.value))}
                    className="w-full accent-accent"
                  />
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-[10px] text-slate-500 font-semibold block">Easy: {distribution.Easy}</label>
                    <Input
                      type="number"
                      value={distribution.Easy}
                      onChange={(e) => setDistribution({ ...distribution, Easy: Number(e.target.value) })}
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 font-semibold block">Medium: {distribution.Medium}</label>
                    <Input
                      type="number"
                      value={distribution.Medium}
                      onChange={(e) => setDistribution({ ...distribution, Medium: Number(e.target.value) })}
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 font-semibold block">Hard: {distribution.Hard}</label>
                    <Input
                      type="number"
                      value={distribution.Hard}
                      onChange={(e) => setDistribution({ ...distribution, Hard: Number(e.target.value) })}
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="text-[11px] font-semibold text-slate-500 mb-1 block">Custom Instructions</label>
                <Input
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="e.g. Focus on modern syntax, edge cases, real-world scenarios"
                />
              </div>

              <div className="flex justify-end pt-2">
                <Button gradient onClick={handleGenerate} isLoading={generating} className="gap-2">
                  <Sparkles className="w-4 h-4" /> Generate Preview
                </Button>
              </div>
            </div>

            {/* Stats Summary Bar */}
            {stats && (
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-slate-200/70 bg-slate-50/50 text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-slate-500">Requested: <strong className="text-slate-900">{stats.requested}</strong></span>
                  <span className="text-slate-500">Generated: <strong className="text-slate-900">{stats.generated}</strong></span>
                  <span className="text-success flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Validated: {stats.validated}
                  </span>
                  {stats.rejected > 0 && (
                    <span className="text-danger flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" /> Rejected: {stats.rejected}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setFilterMode("all")}
                    className={cn("px-2 py-1 rounded text-[11px] font-semibold", filterMode === "all" ? "bg-blue-100 text-[#2563EB] text-[#2563EB]" : "text-slate-500")}
                  >
                    All ({previewItems.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterMode("valid")}
                    className={cn("px-2 py-1 rounded text-[11px] font-semibold", filterMode === "valid" ? "bg-blue-100 text-[#2563EB] text-[#2563EB]" : "text-slate-500")}
                  >
                    Valid ({previewItems.filter((i) => i.isValid && !i.isDuplicate).length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterMode("issues")}
                    className={cn("px-2 py-1 rounded text-[11px] font-semibold", filterMode === "issues" ? "bg-blue-100 text-[#2563EB] text-[#2563EB]" : "text-slate-500")}
                  >
                    Issues ({previewItems.filter((i) => !i.isValid || i.isDuplicate).length})
                  </button>
                </div>
              </div>
            )}

            {/* Preview List */}
            {previewItems.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-500 px-1">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={selectedCount === previewItems.filter((i) => i.isValid).length && selectedCount > 0}
                      onChange={(e) => toggleSelectAll(e.target.checked)}
                      className="rounded accent-accent"
                    />
                    <span>Select All Valid ({selectedCount} selected)</span>
                  </div>
                  <span>Previewing {filteredItems.length} items</span>
                </div>

                <div className="max-h-96 overflow-y-auto space-y-2 pr-1">
                  {filteredItems.map((item) => {
                    const d = item.data;
                    return (
                      <div
                        key={item.tempId}
                        className={cn(
                          "p-3 rounded-xl border text-xs transition-all flex items-start gap-3",
                          item.isDuplicate
                            ? "border-warning/40 bg-warning/[0.04]"
                            : !item.isValid
                              ? "border-danger/40 bg-danger/[0.04]"
                              : item.selected
                                ? "border-[#2563EB]/40 bg-accent/[0.03]"
                                : "border-slate-200/60 bg-[#FFFFFF]/60"
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={item.selected}
                          disabled={!item.isValid}
                          onChange={() => toggleItem(item.tempId)}
                          className="mt-1 rounded accent-accent"
                        />
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-slate-900">
                              {String(d.word || d.question || d.phrase || d.title || "Item")}
                            </span>
                            {Boolean(d.difficulty) && (
                              <Badge color="gray" size="xs">{String(d.difficulty)}</Badge>
                            )}
                            {item.isDuplicate && (
                              <Badge color="yellow" size="xs">Duplicate</Badge>
                            )}
                            {!item.isValid && (
                              <Badge color="red" size="xs">Invalid</Badge>
                            )}
                          </div>

                          {Boolean(d.meaning) && (
                            <p className="text-slate-500 line-clamp-2">Meaning: {String(d.meaning)}</p>
                          )}
                          {Boolean(d.example) && (
                            <p className="text-[11px] text-slate-500 italic">Ex: {String(d.example)}</p>
                          )}
                          {Array.isArray(d.options) && (
                            <div className="grid grid-cols-2 gap-1 text-[11px] text-slate-500 mt-1">
                              {d.options.map((opt: string, i: number) => (
                                <span
                                  key={i}
                                  className={cn(
                                    "px-1.5 py-0.5 rounded",
                                    opt === d.correctAnswer ? "text-success font-semibold bg-success/10" : ""
                                  )}
                                >
                                  {String.fromCharCode(65 + i)}. {opt}
                                </span>
                              ))}
                            </div>
                          )}

                          {item.errors.length > 0 && (
                            <p className="text-[10px] text-danger">{item.errors.join(", ")}</p>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => removeItem(item.tempId)}
                            className="p-1 text-slate-500 hover:text-danger rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Commit Action */}
                <div className="flex items-center justify-between pt-3 border-t border-slate-200/70">
                  <div className="text-xs text-slate-500">
                    Ready to persist: <strong className="text-slate-900">{selectedCount}</strong> items to production bank.
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" onClick={onClose} size="sm">
                      Cancel
                    </Button>
                    <Button
                      gradient
                      onClick={handleCommit}
                      isLoading={committing}
                      disabled={selectedCount === 0}
                      className="gap-2"
                    >
                      <Save className="w-4 h-4" /> Add / Commit ({selectedCount})
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "schedule" && (
          <div className="space-y-4 p-4 rounded-xl border border-slate-200/70 bg-[#FFFFFF]/60">
            <div>
              <h4 className="text-sm font-bold text-slate-900">Schedule Automated Question Generation</h4>
              <p className="text-xs text-slate-500 mt-0.5">
                The server scheduler will run generation in the background without keeping this browser tab open.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-500 mb-1 block">Topic / Target</label>
                <Input value={topic} onChange={(e) => setTopic(e.target.value)} />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-500 mb-1 block">Category</label>
                <Input value={category} onChange={(e) => setCategory(e.target.value)} />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <Button gradient onClick={handleSchedule} isLoading={scheduling} className="gap-2">
                <Calendar className="w-4 h-4" /> Save Scheduled Job
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

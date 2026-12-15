"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import {
  Sparkles,
  Edit3,
  RotateCcw,
  Copy,
  Check,
  Search,
  AlertCircle,
  Code2,
  CheckCircle2,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Tabs } from "@/components/ui/Tabs";
import { DataTable, type DataTableColumn } from "@/components/ui/DataTable";
import { Input } from "@/components/ui/Input";
import toast from "react-hot-toast";
import adminService from "@/services/admin.service";

interface RealAIPromptItem {
  id: string;
  name: string;
  feature: string;
  category: "Skills" | "Interview" | "Voice" | "Resume" | "Content" | "Mentor";
  description: string;
  caller: string;
  model: string;
  prompt: string;
  defaultPrompt: string;
  requiredVariables: string[];
  isEditable: boolean;
  isCustomized: boolean;
  status: "active" | "draft" | "source_controlled";
  notes?: string;
}

const CATEGORIES = ["All", "Skills", "Interview", "Voice", "Resume", "Content", "Mentor"];

export default function AIPromptsPanel() {
  const [prompts, setPrompts] = useState<RealAIPromptItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [editingItem, setEditingItem] = useState<RealAIPromptItem | null>(null);
  const [editedPrompt, setEditedPrompt] = useState("");
  const [editedName, setEditedName] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const fetchPrompts = useCallback(async () => {
    try {
      const data = await adminService.getPrompts();
      setPrompts(Array.isArray(data) ? (data as unknown as RealAIPromptItem[]) : []);
      setLoadError(false);
    } catch (err) {
      console.error("Failed to load AI prompts:", err);
      setLoadError(true);
      toast.error("Failed to load AI prompts");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const run = async () => {
      await fetchPrompts();
    };
    void run();
  }, [fetchPrompts]);

  const filtered = useMemo(() => {
    return prompts.filter((p) => {
      const matchCat = categoryFilter === "All" || p.category === categoryFilter;
      const matchSearch =
        !searchQuery.trim() ||
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.feature.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [prompts, categoryFilter, searchQuery]);

  const handleEdit = (p: RealAIPromptItem) => {
    if (!p.isEditable) {
      toast.error(`"${p.name}" is source-controlled / deterministic and cannot be edited via Admin.`);
      return;
    }
    setEditingItem(p);
    setEditedPrompt(p.prompt);
    setEditedName(p.name);
  };

  const handleSave = async () => {
    if (!editingItem) return;

    // Client-side variable check
    const missing = editingItem.requiredVariables.filter((v) => !editedPrompt.includes(v));
    if (missing.length > 0) {
      toast.error(`Missing required placeholder variable(s): ${missing.join(", ")}`);
      return;
    }

    try {
      setSaving(true);
      await adminService.updatePrompt(editingItem.id, {
        name: editedName,
        prompt: editedPrompt,
      });
      setPrompts((prev) =>
        prev.map((p) =>
          p.id === editingItem.id
            ? { ...p, prompt: editedPrompt, name: editedName, isCustomized: true }
            : p,
        ),
      );
      setEditingItem(null);
      toast.success("Prompt saved and connected to backend services");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update prompt";
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleResetToDefault = async (p: RealAIPromptItem) => {
    if (!p.isCustomized) {
      toast("Prompt is already using the system default.");
      return;
    }
    const confirmed = window.confirm(`Reset "${p.name}" to its system default prompt?`);
    if (!confirmed) return;

    try {
      await adminService.deletePrompt(p.id);
      setPrompts((prev) =>
        prev.map((item) =>
          item.id === p.id
            ? { ...item, prompt: item.defaultPrompt, isCustomized: false }
            : item,
        ),
      );
      toast.success(`Prompt "${p.name}" reset to default.`);
    } catch {
      toast.error("Failed to reset prompt");
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      toast.success("Prompt copied to clipboard");
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      toast.error("Could not copy prompt");
    }
  };

  const promptColumns: DataTableColumn<RealAIPromptItem>[] = [
    {
      key: "id",
      label: "Prompt & Feature",
      render: (p) => (
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-semibold text-[#2563EB]">{p.id}</span>
            {p.isCustomized ? (
              <Badge color="green" size="sm">Customized</Badge>
            ) : (
              <Badge color="gray" size="sm">Default</Badge>
            )}
          </div>
          <p className="text-sm font-medium text-slate-900">{p.name}</p>
          <p className="text-xs text-slate-500">{p.feature}</p>
        </div>
      ),
    },
    {
      key: "description",
      label: "Purpose & Variables",
      render: (p) => (
        <div className="space-y-1.5 max-w-md">
          <p className="text-xs text-slate-900 line-clamp-2">{p.description}</p>
          {p.requiredVariables.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {p.requiredVariables.map((v) => (
                <span
                  key={v}
                  className="rounded bg-slate-50/70 px-1.5 py-0.5 text-[10px] font-mono text-[#2563EB] border border-[#C4B5FD]"
                >
                  {v}
                </span>
              ))}
            </div>
          )}
          <div className="flex items-center gap-1 text-[11px] text-slate-500">
            <Code2 className="w-3 h-3" />
            <span className="font-mono text-[10px]">{p.caller}</span>
          </div>
        </div>
      ),
    },
    {
      key: "category",
      label: "Category",
      render: (p) => <Badge color="indigo">{p.category}</Badge>,
    },
    {
      key: "status",
      label: "Engine / State",
      render: (p) => (
        <div className="space-y-1">
          <Badge color={p.isEditable ? "blue" : "yellow"} size="sm">
            {p.isEditable ? "Editable" : "Source Controlled"}
          </Badge>
          <div className="text-[11px] text-slate-500 font-mono">{p.model}</div>
        </div>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      align: "right",
      render: (p) => (
        <div className="flex items-center justify-end gap-1">
          <Button
            variant="ghost"
            size="sm"
            title="Copy prompt"
            onClick={() => handleCopy(p.id, p.prompt)}
          >
            {copiedId === p.id ? (
              <Check className="w-3.5 h-3.5 text-success" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </Button>
          {p.isEditable ? (
            <Button
              variant="ghost"
              size="sm"
              title="Edit Prompt"
              onClick={() => handleEdit(p)}
            >
              <Edit3 className="w-3.5 h-3.5 text-[#2563EB]" />
            </Button>
          ) : (
            <span
              className="text-xs text-slate-500 px-2 py-1"
              title={p.notes || "Deterministic pipeline - cannot be edited via LLM prompts"}
            >
              N/A
            </span>
          )}
          {p.isCustomized && (
            <Button
              variant="ghost"
              size="sm"
              title="Reset to system default"
              onClick={() => handleResetToDefault(p)}
            >
              <RotateCcw className="w-3.5 h-3.5 text-warning" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  if (loading && prompts.length === 0) {
    return (
      <div className="space-y-6">
        <SectionHeader
          title="AI Prompt Manager"
          subtitle="Real backend AI prompts connected to production services"
          icon={Sparkles}
        />
        <Card>
          <CardContent className="p-8 text-center text-sm text-slate-500">
            Loading backend AI prompts…
          </CardContent>
        </Card>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="space-y-6">
        <SectionHeader
          title="AI Prompt Manager"
          subtitle="Real backend AI prompts connected to production services"
          icon={Sparkles}
        />
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-sm font-semibold text-slate-900">Could not load AI prompts</p>
            <p className="mt-1 text-xs text-slate-500">Check your connection and try again.</p>
            <Button size="sm" className="mt-4" onClick={fetchPrompts}>
              Retry
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title="AI Prompt Manager"
        subtitle="Live registry of all 10 backend AI prompts wired directly to application services"
        icon={Sparkles}
        action={
          <Button variant="secondary" size="sm" onClick={fetchPrompts} className="gap-1.5">
            <RotateCcw className="w-3.5 h-3.5" /> Refresh
          </Button>
        }
      />

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="rounded-[12px] border border-[#E2E8F0] bg-[#FFFFFF] p-1 shadow-card w-full sm:w-auto">
          <Tabs
            tabs={CATEGORIES.map((c) => ({ id: c, label: c }))}
            active={categoryFilter}
            onChange={setCategoryFilter}
            variant="underline"
          />
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search prompts or features..."
            className="pl-9 h-9 text-xs"
          />
        </div>
      </div>

      {/* Edit Modal / Drawer */}
      {editingItem && (
        <Card className="border-[#2563EB]/40 shadow-lg ring-1 ring-accent/20">
          <CardContent className="p-5 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#2563EB]">
                    {editingItem.id}
                  </span>
                  <Badge color="indigo">{editingItem.category}</Badge>
                </div>
                <h3 className="text-sm font-semibold text-slate-900 mt-1">{editingItem.name}</h3>
                <p className="text-xs text-slate-500">{editingItem.feature} • {editingItem.caller}</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setEditingItem(null)}
                className="text-slate-500 hover:text-slate-900"
              >
                ✕
              </Button>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-900">Prompt Label / Display Name</label>
              <Input
                value={editedName}
                onChange={(e) => setEditedName(e.target.value)}
                placeholder="e.g. Skill Roadmap Generator"
              />
            </div>

            {/* Required Variable Notice */}
            {editingItem.requiredVariables.length > 0 && (
              <div className="rounded-lg bg-slate-50/70 p-3 border border-[#C4B5FD] space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                  <AlertCircle className="w-4 h-4 text-[#2563EB]" />
                  <span>Required Variables (Must be included in prompt):</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {editingItem.requiredVariables.map((v) => {
                    const present = editedPrompt.includes(v);
                    return (
                      <span
                        key={v}
                        className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-mono border ${
                          present
                            ? "bg-success/10 border-success/30 text-success"
                            : "bg-error/10 border-error/30 text-error"
                        }`}
                      >
                        {present ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                        {v}
                      </span>
                    );
                  })}
                </div>
                <p className="text-[11px] text-slate-500">
                  Backend call sites dynamically populate these placeholders. Saving without them will be rejected.
                </p>
              </div>
            )}

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-900">Prompt Template</label>
                <button
                  type="button"
                  onClick={() => setEditedPrompt(editingItem.defaultPrompt)}
                  className="text-[11px] text-[#2563EB] hover:underline flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" /> Revert to system default
                </button>
              </div>
              <textarea
                value={editedPrompt}
                onChange={(e) => setEditedPrompt(e.target.value)}
                rows={10}
                className="w-full rounded-lg border border-[#C4B5FD] bg-slate-50/70 px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]/30 resize-y"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setEditingItem(null)}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                gradient
                onClick={handleSave}
                disabled={saving}
              >
                {saving ? "Saving…" : "Save Active Prompt"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Prompts Table */}
      <Card>
        <CardContent className="p-0">
          <DataTable
            columns={promptColumns}
            rows={filtered}
            minWidth="min-w-[850px]"
            empty={{
              icon: Sparkles,
              title: `No prompts found`,
              description: "No AI prompts match the selected filter or search query.",
            }}
            footer={
              <div className="p-3 text-xs text-slate-500 border-t border-[#C4B5FD] flex items-center justify-between">
                <span>
                  Showing {filtered.length} of {prompts.length} canonical backend prompts
                </span>
                <span className="text-[11px] text-slate-500">
                  All prompts use Primary AI Engine with offline heuristics fallback
                </span>
              </div>
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}

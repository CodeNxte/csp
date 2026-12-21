"use client";

import React, { useEffect, useState } from "react";
import {
  Activity,
  AlertOctagon,
  Bot,
  Database,
  Play,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
} from "lucide-react";
import toast from "react-hot-toast";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { Dropdown } from "@/components/ui/Dropdown";
import { Modal } from "@/components/ui/Modal";
import { apiFetch } from "@/lib/http";

const CONTENT_BANKS = [
  { value: "roles", label: "IT Role Catalog (roles)" },
  { value: "skills", label: "Skill Topics (skills)" },
  { value: "aptitude", label: "Aptitude MCQs (aptitude)" },
  { value: "skill_questions", label: "Skill Questions (skill_questions)" },
  { value: "interview_questions", label: "Interview Questions (interview_questions)" },
  { value: "vocabulary", label: "Vocabulary Words (vocabulary)" },
  { value: "speed_drills", label: "Speed Drills (speed_drills)" },
  { value: "speaking_scenarios", label: "Speaking Scenarios (speaking_scenarios)" },
  { value: "daily_challenges", label: "Daily Challenges (daily_challenges)" },
  { value: "achievements", label: "Achievements (achievements)" },
];

const ADD_JSON_HINTS: Record<string, string> = {
  roles: '{\n  "title": "Cloud Solutions Architect",\n  "category": "Cloud",\n  "description": "Designs scalable AWS/GCP cloud systems",\n  "requiredSkills": ["AWS", "Terraform", "Kubernetes"]\n}',
  skills: '{\n  "name": "System Design",\n  "category": "Architecture",\n  "description": "Scalability, caching, and distributed systems"\n}',
  aptitude: '{\n  "topic": "Percentages",\n  "difficulty": "Medium",\n  "question": "If a price rises by 25%, by what % must it fall to return to original?",\n  "options": ["20%", "25%", "16.67%", "15%"],\n  "answer": "20%",\n  "explanation": "100 -> 125 -> drop 25/125 = 20%"\n}',
  skill_questions: '{\n  "skill": "React",\n  "difficulty": "Medium",\n  "question": "Which hook memoizes expensive computed values between renders?",\n  "options": ["useMemo", "useRef", "useEffect", "useId"],\n  "answer": "useMemo"\n}',
  interview_questions: '{\n  "question": "How do you prevent N+1 queries in relational ORMs?",\n  "category": "Backend",\n  "difficulty": "Medium",\n  "kind": "Technical",\n  "role": "Backend Engineer",\n  "idealAnswer": "Use eager loading / join batching or DataLoader."\n}',
  vocabulary: '{\n  "word": "Pragmatic",\n  "partOfSpeech": "adjective",\n  "definition": "Dealing with things sensibly and realistically in a practical way.",\n  "example": "She took a pragmatic approach to shipping the MVP."\n}',
  speed_drills: '{\n  "phrase": "Let me break this down into three concrete milestones.",\n  "category": "Executive Clarity",\n  "difficulty": "Easy",\n  "level": 1\n}',
  speaking_scenarios: '{\n  "title": "Handling Production Outage Update",\n  "category": "Stakeholder Comms",\n  "difficulty": "Medium",\n  "prompt": "Brief your VP of Engineering on root cause and mitigation within 90 seconds."\n}',
  daily_challenges: '{\n  "title": "Array Sliding Window Sprint",\n  "category": "Algorithms",\n  "difficulty": "Medium",\n  "question": "What is the time complexity of finding max sum subarray of size K using sliding window?",\n  "options": ["O(n)", "O(n log n)", "O(n^2)", "O(k)"],\n  "answer": "O(n)"\n}',
  achievements: '{\n  "badgeId": "custom_mentor_star",\n  "name": "Mentor Star",\n  "description": "Completed 5 reflective coaching sessions.",\n  "category": "Engagement",\n  "xpReward": 150\n}',
};

interface QuestionGenJob {
  id: number;
  skillName: string;
  category: string;
  status: string;
  targetCount: number;
  existingCount?: number;
  missingCount?: number;
}

interface PromptEntry {
  id: string;
  name: string;
  feature: string;
  caller: string;
  model: string;
  prompt: string;
  requiredVariables: string[];
  isEditable: boolean;
  isCustomized: boolean;
}

interface AiTraceSummary {
  total: number;
  succeeded: number;
  failed: number;
  fallbacks: number;
  avgDurationMs: number | null;
  last24h: number;
}

interface AiTraceRow {
  id: number;
  feature: string;
  operation: string;
  finalStatus: string;
  providerSelected?: string | null;
  durationMs?: number | null;
  createdAt: string;
}

interface ErrorLogRow {
  id?: string | number;
  category?: string;
  message: string;
  timestamp?: string;
}

interface QuestionStatRow {
  id: string;
  question: string;
  type: string;
  topic: string;
  difficulty: string;
  attempts: number;
  accuracy: number;
}

export function AdminContentAndAiOps({ mode }: { mode: "content" | "ai_ops" }) {
  // Content bank state
  const [contentKey, setContentKey] = useState("roles");
  const [contentSearch, setContentSearch] = useState("");
  const [contentRows, setContentRows] = useState<Array<Record<string, unknown>>>([]);
  const [bankStats, setBankStats] = useState<Record<string, unknown> | null>(null);
  const [resumeTemplates, setResumeTemplates] = useState<Array<{ id: number; templateId: string; name: string; category: string; status: string }>>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [addJson, setAddJson] = useState(ADD_JSON_HINTS.roles);
  const [submittingAdd, setSubmittingAdd] = useState(false);

  // AI Ops state
  const [creativityType, setCreativityType] = useState("aptitude");
  const [creativityTopic, setCreativityTopic] = useState("Percentages & Ratios");
  const [creativityDifficulty, setCreativityDifficulty] = useState("Medium");
  const [creativityCount, setCreativityCount] = useState(3);
  const [generatingPreview, setGeneratingPreview] = useState(false);
  const [previewItems, setPreviewItems] = useState<Array<Record<string, unknown>>>([]);
  const [committingItems, setCommittingItems] = useState(false);

  const [jobs, setJobs] = useState<QuestionGenJob[]>([]);
  const [runningJobs, setRunningJobs] = useState(false);
  const [prompts, setPrompts] = useState<PromptEntry[]>([]);
  const [editingPrompt, setEditingPrompt] = useState<PromptEntry | null>(null);
  const [promptDraft, setPromptDraft] = useState("");
  const [savingPrompt, setSavingPrompt] = useState(false);

  const [traceSummary, setTraceSummary] = useState<AiTraceSummary | null>(null);
  const [traces, setTraces] = useState<AiTraceRow[]>([]);
  const [errorLogs, setErrorLogs] = useState<ErrorLogRow[]>([]);
  const [questionAnalytics, setQuestionAnalytics] = useState<QuestionStatRow[]>([]);

  const loadContentBank = async (key = contentKey, q = contentSearch) => {
    try {
      const rows = await apiFetch<Array<Record<string, unknown>>>(
        `/api/admin/content/${key}?pageSize=30&search=${encodeURIComponent(q.trim())}`,
      );
      setContentRows(Array.isArray(rows) ? rows : []);
    } catch {
      setContentRows([]);
    }
  };

  useEffect(() => {
    if (mode === "content") {
      apiFetch<Array<Record<string, unknown>>>(
        `/api/admin/content/${contentKey}?pageSize=30&search=`,
      )
        .then((rows) => setContentRows(Array.isArray(rows) ? rows : []))
        .catch(() => setContentRows([]));
      apiFetch<Record<string, unknown>>("/api/admin/content/bank-stats").then(setBankStats).catch(() => null);
      apiFetch<typeof resumeTemplates>("/api/admin/resume-templates").then((r) => setResumeTemplates(Array.isArray(r) ? r : [])).catch(() => null);
    } else {
      apiFetch<{ jobs?: QuestionGenJob[] }>("/api/admin/question-gen/jobs?take=25")
        .then((r) => setJobs(r.jobs || []))
        .catch(() => null);
      apiFetch<PromptEntry[]>("/api/admin/prompts").then((p) => setPrompts(Array.isArray(p) ? p : [])).catch(() => null);
      apiFetch<AiTraceSummary>("/api/admin/ai-traces?mode=summary").then(setTraceSummary).catch(() => null);
      apiFetch<{ traces?: AiTraceRow[] }>("/api/admin/ai-traces?limit=15")
        .then((r) => setTraces(r.traces || []))
        .catch(() => null);
      apiFetch<ErrorLogRow[]>("/api/admin/error-logs?limit=15")
        .then((r) => setErrorLogs(Array.isArray(r) ? r : []))
        .catch(() => null);
      apiFetch<QuestionStatRow[]>("/api/admin/question-analytics")
        .then((r) => setQuestionAnalytics(Array.isArray(r) ? r.slice(0, 12) : []))
        .catch(() => null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  useEffect(() => {
    if (mode === "content") {
      queueMicrotask(() => {
        void loadContentBank(contentKey, contentSearch);
        setAddJson(ADD_JSON_HINTS[contentKey] || "{\n}");
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contentKey]);

  const handleCreateContentRow = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingAdd(true);
    try {
      const payload = JSON.parse(addJson) as Record<string, unknown>;
      await apiFetch(`/api/admin/content/${contentKey}`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      toast.success(`Added item to ${contentKey}.`);
      setAddOpen(false);
      await loadContentBank();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Invalid JSON or create error.");
    } finally {
      setSubmittingAdd(false);
    }
  };

  const handleDeleteContentRow = async (id: unknown) => {
    if (!id) return;
    try {
      await apiFetch(`/api/admin/content/${contentKey}/${String(id)}`, { method: "DELETE" });
      toast.success("Item deleted.");
      await loadContentBank();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete item.");
    }
  };

  const handleGeneratePreview = async () => {
    setGeneratingPreview(true);
    try {
      const res = await apiFetch<{ items?: Array<Record<string, unknown>> }>("/api/admin/creativity-ai", {
        method: "POST",
        body: JSON.stringify({
          action: "generate_preview",
          contentType: creativityType,
          topic: creativityTopic.trim() || undefined,
          difficulty: creativityDifficulty,
          count: creativityCount,
        }),
      });
      const generated = Array.isArray(res.items) ? res.items : [];
      setPreviewItems(generated);
      toast.success(`Generated ${generated.length} draft items for review.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "AI generation failed.");
    } finally {
      setGeneratingPreview(false);
    }
  };

  const handleCommitGenerated = async () => {
    if (!previewItems.length) return;
    setCommittingItems(true);
    try {
      const res = await apiFetch<{ message?: string }>("/api/admin/creativity-ai", {
        method: "POST",
        body: JSON.stringify({
          action: "commit_approved",
          contentType: creativityType,
          items: previewItems,
        }),
      });
      toast.success(res.message || "Items committed to curriculum pool.");
      setPreviewItems([]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not commit items.");
    } finally {
      setCommittingItems(false);
    }
  };

  const handleJobAction = async (action: string, jobId?: number) => {
    setRunningJobs(true);
    try {
      await apiFetch("/api/admin/question-gen/jobs", {
        method: "POST",
        body: JSON.stringify({ action, ...(jobId ? { jobId } : {}), ...(action === "generate_all_missing" ? { limit: 3 } : {}) }),
      });
      toast.success(`Job action "${action}" completed.`);
      const refreshed = await apiFetch<{ jobs?: QuestionGenJob[] }>("/api/admin/question-gen/jobs?take=25");
      setJobs(refreshed.jobs || []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Job action failed.");
    } finally {
      setRunningJobs(false);
    }
  };

  const handleSavePrompt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPrompt) return;
    setSavingPrompt(true);
    try {
      await apiFetch("/api/admin/prompts", {
        method: "POST",
        body: JSON.stringify({ id: editingPrompt.id, name: editingPrompt.name, prompt: promptDraft }),
      });
      toast.success("Prompt saved.");
      setEditingPrompt(null);
      const refreshed = await apiFetch<PromptEntry[]>("/api/admin/prompts");
      setPrompts(Array.isArray(refreshed) ? refreshed : []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update prompt.");
    } finally {
      setSavingPrompt(false);
    }
  };

  const handleClearErrorLogs = async () => {
    try {
      await apiFetch("/api/admin/error-logs", { method: "DELETE" });
      setErrorLogs([]);
      toast.success("Error logs cleared.");
    } catch {
      toast.error("Could not clear logs.");
    }
  };

  if (mode === "content") {
    return (
      <div className="space-y-6">
        <Card padding="md" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-[#111B55]">Curriculum Pool CRUD (10 Collections)</h2>
              <p className="text-xs text-[#68739B]">Inspect, search, create, or delete records across every student-facing learning pool.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="w-64">
                <Dropdown value={contentKey} onChange={setContentKey} options={CONTENT_BANKS} />
              </div>
              <Input
                placeholder="Filter items..."
                value={contentSearch}
                onChange={(e) => setContentSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") void loadContentBank(contentKey, contentSearch);
                }}
              />
              <Button size="sm" variant="secondary" onClick={() => loadContentBank(contentKey, contentSearch)}>
                Filter
              </Button>
              <Button size="sm" onClick={() => setAddOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                <span>Add Row</span>
              </Button>
            </div>
          </div>

          {bankStats && Array.isArray((bankStats as { banks?: unknown[] }).banks) && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              {((bankStats as { banks: Array<{ kind: string; name: string; validTotal: number; capacity: number }> }).banks).slice(0, 8).map((b, idx) => (
                <div key={`${b.kind}-${b.name}-${idx}`} className="rounded-xl bg-[#F5F6FF] px-3 py-2 flex items-center justify-between gap-2">
                  <span className="text-[#68739B] truncate">{b.name}</span>
                  <span className="font-extrabold text-[#111B55] tabular-nums shrink-0">{b.validTotal}/{b.capacity}</span>
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {contentRows.length === 0 ? (
              <p className="text-xs text-[#68739B] py-6 col-span-2 text-center">No records found in {contentKey}.</p>
            ) : (
              contentRows.map((row, idx) => (
                <div
                  key={String(row.id ?? idx)}
                  className="rounded-2xl border border-[#E1E5F5] bg-[#F5F6FF]/60 p-3.5 text-xs flex items-start justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="font-bold text-[#111B55] truncate">
                      {String(row.title || row.name || row.word || row.phrase || row.question || `Record #${idx + 1}`)}
                    </p>
                    <p className="text-[#68739B] line-clamp-2">
                      {String(row.category || row.topic || row.difficulty || row.definition || row.description || "Active item")}
                    </p>
                  </div>
                  {row.id !== undefined && (
                    <Button size="sm" variant="danger" onClick={() => handleDeleteContentRow(row.id)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              ))
            )}
          </div>
        </Card>

        <Card padding="md" className="space-y-3">
          <CardHeader
            title={`Resume Templates Registry (${resumeTemplates.length})`}
            subtitle="Active A4 resume layouts exposed to candidates in Resume Builder."
            icon={<Database className="h-4 w-4" />}
          />
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
            {resumeTemplates.slice(0, 15).map((tpl) => (
              <div key={tpl.id} className="rounded-xl border border-[#E1E5F5] p-3 text-xs space-y-1">
                <p className="font-bold text-[#111B55] truncate">{tpl.name}</p>
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] text-[#68739B] truncate">{tpl.category}</span>
                  <Badge tone={tpl.status === "active" ? "success" : "neutral"}>{tpl.status}</Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Modal open={addOpen} onClose={() => setAddOpen(false)} title={`Add Record to ${contentKey}`} maxWidth="max-w-xl">
          <form onSubmit={handleCreateContentRow} className="space-y-3">
            <p className="text-xs text-[#68739B]">Provide JSON fields matching the collection schema:</p>
            <textarea
              rows={9}
              value={addJson}
              onChange={(e) => setAddJson(e.target.value)}
              className="w-full rounded-xl border border-[#E1E5F5] bg-white p-3 font-sans text-xs text-[#111B55] focus:border-[#3185F6]/50 focus:outline-none focus:ring-2 focus:ring-[#3185F6]/20"
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setAddOpen(false)}>Cancel</Button>
              <Button type="submit" loading={submittingAdd}>Create Record</Button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Creativity AI Generator */}
      <Card padding="lg" className="space-y-4">
        <CardHeader
          title="Creativity AI Content Studio"
          subtitle="Generate preview batches of aptitude MCQs, interview prompts, vocabulary, or speed drills and commit approved rows."
          icon={<Sparkles className="h-4 w-4" />}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          <Dropdown
            label="Target Bank"
            value={creativityType}
            onChange={setCreativityType}
            options={[
              { value: "aptitude", label: "Aptitude MCQs" },
              { value: "skill_questions", label: "Skill Questions" },
              { value: "interview_questions", label: "Interview Questions" },
              { value: "vocabulary", label: "Vocabulary Words" },
              { value: "speed_drills", label: "Speed Drills" },
            ]}
          />
          <Input label="Topic / Focus" value={creativityTopic} onChange={(e) => setCreativityTopic(e.target.value)} />
          <Dropdown
            label="Difficulty"
            value={creativityDifficulty}
            onChange={setCreativityDifficulty}
            options={[
              { value: "Easy", label: "Easy" },
              { value: "Medium", label: "Medium" },
              { value: "Hard", label: "Hard" },
              { value: "Mixed", label: "Mixed" },
            ]}
          />
          <div className="flex gap-2">
            <Input
              label="Count"
              type="number"
              min={1}
              max={10}
              value={String(creativityCount)}
              onChange={(e) => setCreativityCount(Math.max(1, Math.min(10, Number(e.target.value) || 3)))}
            />
            <Button onClick={handleGeneratePreview} loading={generatingPreview} className="self-end">
              Generate
            </Button>
          </div>
        </div>

        {previewItems.length > 0 && (
          <div className="rounded-2xl border border-[#E1E5F5] bg-[#F5F6FF] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-[#111B55]">Draft Preview ({previewItems.length} items)</p>
              <Button size="sm" onClick={handleCommitGenerated} loading={committingItems}>
                Commit All Approved
              </Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {previewItems.map((it, idx) => (
                <div key={idx} className="rounded-xl bg-white border border-[#E1E5F5] p-3 text-xs space-y-1">
                  <p className="font-bold text-[#111B55]">{String(it.question || it.word || it.phrase || `Item ${idx + 1}`)}</p>
                  <p className="text-[#68739B]">{String(it.answer || it.definition || it.idealAnswer || "")}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* Automated Question Generation Jobs + Prompts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card padding="md" className="lg:col-span-6 space-y-4">
          <CardHeader
            title="Question Gen Jobs Queue"
            subtitle="Automated skill-bank coverage jobs."
            action={
              <div className="flex gap-1.5">
                <Button size="sm" variant="secondary" loading={runningJobs} onClick={() => handleJobAction("refresh_inventory")}>
                  <RefreshCw className="h-3.5 w-3.5" />
                </Button>
                <Button size="sm" loading={runningJobs} onClick={() => handleJobAction("generate_all_missing")}>
                  <Play className="h-3.5 w-3.5" />
                  <span>Run Missing</span>
                </Button>
              </div>
            }
          />
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {jobs.length === 0 ? (
              <p className="text-xs text-[#68739B] py-4 text-center">No jobs queued yet. Click refresh to sync inventory.</p>
            ) : (
              jobs.slice(0, 12).map((j) => (
                <div key={j.id} className="flex items-center justify-between gap-2 rounded-xl border border-[#E1E5F5] px-3 py-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-[#111B55] truncate">{j.skillName}</p>
                    <p className="text-[11px] text-[#68739B]">
                      {j.category} · {j.existingCount ?? 0}/{j.targetCount}
                    </p>
                  </div>
                  <Badge tone={j.status === "completed" ? "success" : j.status === "failed" ? "error" : "blue"}>
                    {j.status}
                  </Badge>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card padding="md" className="lg:col-span-6 space-y-4">
          <CardHeader
            title={`Registered AI Prompts (${prompts.length})`}
            subtitle="Inspect or customize backend Gemini system prompts."
            icon={<Bot className="h-4 w-4" />}
          />
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {prompts.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-2 rounded-xl border border-[#E1E5F5] px-3 py-2.5 text-xs">
                <div className="min-w-0">
                  <p className="font-bold text-[#111B55] truncate">{p.name}</p>
                  <p className="text-[11px] text-[#68739B] truncate">{p.feature} · {p.model}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {p.isCustomized && <Badge tone="purple">Customized</Badge>}
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setEditingPrompt(p);
                      setPromptDraft(p.prompt);
                    }}
                  >
                    {p.isEditable ? "Edit" : "View"}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* AI Traces, Question Analytics & Error Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card padding="md" className="lg:col-span-7 space-y-3">
          <CardHeader
            title="AI & Voice Telemetry Traces"
            subtitle={
              traceSummary
                ? `${traceSummary.total} total · ${traceSummary.succeeded} OK · ${traceSummary.failed} failed · avg ${traceSummary.avgDurationMs ?? 0}ms`
                : "Recent live execution telemetry"
            }
            icon={<Activity className="h-4 w-4" />}
          />
          <div className="space-y-1.5 max-h-60 overflow-y-auto">
            {traces.length === 0 ? (
              <p className="text-xs text-[#68739B] py-4 text-center">No AI traces recorded yet.</p>
            ) : (
              traces.map((t) => (
                <div key={t.id} className="flex items-center justify-between rounded-xl border border-[#E1E5F5] px-3 py-2 text-xs">
                  <span className="font-semibold text-[#111B55]">{t.feature} · {t.operation}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-[#68739B] tabular-nums">{t.durationMs ?? 0}ms</span>
                    <Badge tone={t.finalStatus === "SUCCESS" ? "success" : "warning"}>{t.finalStatus}</Badge>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card padding="md" className="lg:col-span-5 space-y-3">
          <CardHeader
            title="Runtime Error Logs"
            subtitle="Bounded in-memory server error buffer."
            icon={<AlertOctagon className="h-4 w-4" />}
            action={
              errorLogs.length > 0 ? (
                <Button size="sm" variant="danger" onClick={handleClearErrorLogs}>
                  Clear
                </Button>
              ) : undefined
            }
          />
          <div className="space-y-1.5 max-h-60 overflow-y-auto">
            {errorLogs.length === 0 ? (
              <p className="text-xs text-[#16B981] font-semibold py-6 text-center">Zero runtime errors in buffer.</p>
            ) : (
              errorLogs.map((log, i) => (
                <div key={String(log.id ?? i)} className="rounded-xl bg-[#EF476F]/10 p-2.5 text-xs text-[#111B55]">
                  <p className="font-bold">{log.category || "Server"}</p>
                  <p className="text-[#68739B] line-clamp-2">{log.message}</p>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      {questionAnalytics.length > 0 && (
        <Card padding="md" className="space-y-3">
          <CardHeader title="Assessment Question Difficulty Analytics" subtitle="Observed accuracy & volume across live attempts." />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {questionAnalytics.map((qa) => (
              <div key={qa.id} className="rounded-xl border border-[#E1E5F5] p-3 text-xs space-y-1">
                <p className="font-bold text-[#111B55] truncate">{qa.question}</p>
                <div className="flex items-center justify-between text-[#68739B]">
                  <span>{qa.topic} · {qa.difficulty}</span>
                  <Badge tone={qa.accuracy >= 65 ? "success" : "warning"}>{qa.accuracy}% ({qa.attempts}x)</Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Modal
        open={Boolean(editingPrompt)}
        onClose={() => setEditingPrompt(null)}
        title={editingPrompt?.name || "Prompt Inspector"}
        maxWidth="max-w-2xl"
      >
        {editingPrompt && (
          <form onSubmit={handleSavePrompt} className="space-y-3">
            <p className="text-xs text-[#68739B]">
              Required placeholders: {editingPrompt.requiredVariables.join(", ") || "None"}
            </p>
            <textarea
              rows={10}
              value={promptDraft}
              onChange={(e) => setPromptDraft(e.target.value)}
              disabled={!editingPrompt.isEditable}
              className="w-full rounded-xl border border-[#E1E5F5] bg-white p-3 font-sans text-xs text-[#111B55] focus:border-[#3185F6]/50 focus:outline-none focus:ring-2 focus:ring-[#3185F6]/20"
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setEditingPrompt(null)}>Close</Button>
              {editingPrompt.isEditable && (
                <Button type="submit" loading={savingPrompt}>Save Prompt</Button>
              )}
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

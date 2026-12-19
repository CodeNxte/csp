"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  FileCheck2,
  FileUp,
  History,
  Sparkles,
  Target,
  Wand2,
} from "lucide-react";
import toast from "react-hot-toast";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { Tabs } from "@/components/ui/Tabs";
import { Dropdown } from "@/components/ui/Dropdown";
import { Modal } from "@/components/ui/Modal";
import { CircularProgress, LinearProgress } from "@/components/ui/Progress";
import { GradientBanner } from "@/components/ui/GradientBanner";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { apiFetch, apiUpload } from "@/lib/http";

interface SavedResume {
  id: number;
  title: string;
  atsScore: number | null;
  updatedAt: string;
}

interface AtsResult {
  id: number;
  type: "general" | "role_based";
  fileName: string;
  targetRole?: string | null;
  score: number;
  keywordScore?: number;
  formattingScore?: number;
  impactScore?: number;
  matchedKeywords?: string[];
  missingKeywords?: string[];
  strengths?: string[];
  improvements?: string[];
  suggestions?: string[];
  createdAt: string;
}

interface PreviewTextPayload {
  fileName: string;
  characters: number;
  wordCount: number;
  lineCount: number;
  text: string;
  status?: string;
  jobId?: string;
}

export function AtsCheckContainer() {
  const [mode, setMode] = useState<"general" | "role_based">("general");
  const [resumes, setResumes] = useState<SavedResume[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState<string>("");
  const [file, setFile] = useState<File | null>(null);
  const [resumeText, setResumeText] = useState("");
  const [targetRole, setTargetRole] = useState("Full Stack Developer");
  const [jobDescription, setJobDescription] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [previewModal, setPreviewModal] = useState<PreviewTextPayload | null>(null);
  const [result, setResult] = useState<AtsResult | null>(null);
  const [history, setHistory] = useState<AtsResult[]>([]);

  const loadMeta = async () => {
    try {
      const [rRes, hRes] = await Promise.all([
        apiFetch<{ resumes?: SavedResume[] }>("/api/resume/ats/user-resumes").catch(() => ({ resumes: [] })),
        apiFetch<{ items?: AtsResult[] }>("/api/resume/ats/history?limit=15").catch(() => ({ items: [] })),
      ]);
      const list = Array.isArray(rRes) ? (rRes as SavedResume[]) : rRes.resumes || [];
      setResumes(list);
      if (list.length > 0 && !selectedResumeId) setSelectedResumeId(String(list[0].id));
      const hItems = hRes.items || [];
      setHistory(hItems);
      if (hItems.length > 0 && !result) setResult(hItems[0]);
    } catch {
      /* optional initial hydration */
    }
  };

  useEffect(() => {
    queueMicrotask(() => {
      void loadMeta();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pollOcrJob = async (jobId: string): Promise<string> => {
    for (let i = 0; i < 15; i++) {
      await new Promise((r) => setTimeout(r, 1500));
      const job = await apiFetch<{ status: string; result?: { text?: string }; error?: string }>(
        `/api/documents/jobs/${jobId}`,
      );
      if (job.status === "done" && job.result?.text) return job.result.text;
      if (job.status === "error") throw new Error(job.error || "OCR processing failed");
    }
    throw new Error("Document OCR timed out. Please paste resume text directly.");
  };

  const handlePreviewText = async () => {
    setPreviewing(true);
    try {
      let data: PreviewTextPayload;
      if (file) {
        const fd = new FormData();
        fd.append("file", file);
        data = await apiUpload<PreviewTextPayload>("/api/resume/ats/preview", fd);
        if (data.status === "processing" && data.jobId) {
          const recovered = await pollOcrJob(data.jobId);
          data = {
            fileName: file.name,
            characters: recovered.length,
            wordCount: recovered.trim().split(/\s+/).length,
            lineCount: recovered.split(/\r?\n/).length,
            text: recovered,
          };
        }
      } else if (selectedResumeId) {
        data = await apiFetch<PreviewTextPayload>("/api/resume/ats/preview", {
          method: "POST",
          body: JSON.stringify({ resumeId: Number(selectedResumeId) }),
        });
      } else {
        toast.error("Select a saved resume or upload a file to preview.");
        return;
      }
      setPreviewModal(data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not preview extracted text.");
    } finally {
      setPreviewing(false);
    }
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setAnalyzing(true);
    try {
      const endpoint =
        mode === "general" ? "/api/resume/ats/general" : "/api/resume/ats/role-based";

      let res: AtsResult & { status?: string; jobId?: string };
      if (file) {
        const fd = new FormData();
        fd.append("resume", file);
        if (mode === "role_based") {
          fd.append("targetRole", targetRole);
          fd.append("jobDescription", jobDescription);
        }
        res = await apiUpload<AtsResult & { status?: string; jobId?: string }>(endpoint, fd);
        if (res.status === "processing" && res.jobId) {
          const recovered = await pollOcrJob(res.jobId);
          res = await apiFetch<AtsResult>(endpoint, {
            method: "POST",
            body: JSON.stringify({
              resumeText: recovered,
              fileName: file.name,
              targetRole: mode === "role_based" ? targetRole : undefined,
              jobDescription: mode === "role_based" ? jobDescription : undefined,
            }),
          });
        }
      } else {
        res = await apiFetch<AtsResult>(endpoint, {
          method: "POST",
          body: JSON.stringify({
            resumeId: selectedResumeId ? Number(selectedResumeId) : undefined,
            resumeText: resumeText.trim() || undefined,
            targetRole: mode === "role_based" ? targetRole : undefined,
            jobDescription: mode === "role_based" ? jobDescription : undefined,
          }),
        });
      }

      setResult(res);
      toast.success(`ATS Score: ${res.score}%`);
      await loadMeta();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not analyze resume.");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleInspectHistory = async (id: number) => {
    try {
      const rec = await apiFetch<AtsResult>(`/api/resume/ats/history/${id}`);
      setResult(rec);
      toast.success(`Loaded scan report: ${rec.fileName}`);
    } catch {
      toast.error("Could not load historical ATS report.");
    }
  };

  const historyCols: ColumnDef<AtsResult>[] = [
    {
      key: "fileName",
      header: "Document",
      render: (r) => (
        <div>
          <p className="font-bold text-[#111B55]">{r.fileName || "Resume Scan"}</p>
          <p className="text-xs text-[#68739B]">{r.targetRole || "General Benchmark"}</p>
        </div>
      ),
    },
    {
      key: "type",
      header: "Mode",
      render: (r) => (
        <Badge tone={r.type === "role_based" ? "purple" : "blue"}>
          {r.type === "role_based" ? "Role JD" : "General"}
        </Badge>
      ),
    },
    {
      key: "score",
      header: "ATS Score",
      align: "right",
      render: (r) => <Badge tone={r.score >= 75 ? "success" : "warning"}>{r.score}%</Badge>,
    },
    {
      key: "createdAt",
      header: "Scanned",
      align: "right",
      render: (r) => (
        <span className="text-xs text-[#68739B]">
          {r.createdAt ? new Date(r.createdAt).toLocaleDateString() : "Recent"}
        </span>
      ),
    },
    {
      key: "inspect",
      header: "",
      align: "right",
      render: (r) => (
        <Button size="sm" variant="soft" onClick={() => handleInspectHistory(r.id)}>
          <Eye className="h-3.5 w-3.5" /> Inspect
        </Button>
      ),
    },
  ];

  const matched = result?.matchedKeywords || [];
  const missing = result?.missingKeywords || [];
  const strengths = result?.strengths || [];
  const feedback = result?.improvements || result?.suggestions || [];

  return (
    <PageWrapper
      title="AI ATS Resume Analyzer"
      subtitle="Upload your PDF/DOCX, inspect extracted parser text, and benchmark keyword & formatting alignment."
      icon={<FileCheck2 className="h-5 w-5" />}
      actions={
        <div className="flex flex-wrap items-center gap-2.5">
          <Tabs
            tabs={[
              { id: "general", label: "General Audit" },
              { id: "role_based", label: "Role & JD Match" },
            ]}
            activeId={mode}
            onChange={(id) => setMode(id as "general" | "role_based")}
          />
          <Link
            href="/resume"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E1E5F5] bg-white px-4 h-9 text-xs font-semibold text-[#111B55] hover:border-[#3185F6]/50 whitespace-nowrap"
          >
            <Wand2 className="h-3.5 w-3.5 text-[#7138E8]" />
            <span>Fix in Resume Builder</span>
          </Link>
        </div>
      }
    >
      <GradientBanner
        imageSrc="/illustrations/ats-scanner-banner.jpg"
        imageAlt="Resume scanned by magnifying glass with emerald checkmark shield"
        eyebrow={<Badge tone="blue">Dual-Mode ATS Diagnostics</Badge>}
        title="Audit formatting & close job-description keyword gaps"
        description="Upload PDF or DOCX resumes up to 10 MB with OCR extraction, instant keyword matching, and direct links to rewrite bullets in the Resume Builder."
        className="py-5 sm:py-6"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5" padding="md">
          <CardHeader
            title={mode === "general" ? "General ATS Readiness Scan" : "Target Role & JD Benchmark"}
            subtitle="Choose a saved resume, upload PDF/DOCX, or paste text."
          />

          <form onSubmit={handleAnalyze} className="space-y-4">
            {resumes.length > 0 && (
              <Dropdown
                label="Saved Resume"
                value={selectedResumeId}
                onChange={setSelectedResumeId}
                options={resumes.map((r) => ({
                  value: String(r.id),
                  label: r.title,
                  sublabel: r.atsScore ? `Last score: ${r.atsScore}%` : "Saved draft",
                }))}
              />
            )}

            <div>
              <label className="block text-xs font-semibold text-[#111B55] mb-1.5">
                Upload PDF, DOCX, or TXT (Optional)
              </label>
              <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#E1E5F5] bg-[#F5F6FF]/70 p-5 text-center cursor-pointer hover:border-[#3185F6] transition-colors">
                <FileUp className="h-6 w-6 text-[#3185F6] mb-2" />
                <span className="text-xs font-bold text-[#111B55]">
                  {file ? file.name : "Click to choose a file or leave empty to scan selected resume"}
                </span>
                <span className="text-[11px] text-[#68739B] mt-0.5">Up to 10 MB · Auto OCR supported</span>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.txt"
                  className="sr-only"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>

            {mode === "role_based" && (
              <>
                <Input
                  label="Target Role"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  placeholder="e.g. Full Stack Developer"
                />
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#111B55]">
                    Job Description (Optional)
                  </label>
                  <textarea
                    rows={4}
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    placeholder="Paste target job description keywords and requirements..."
                    className="w-full rounded-xl border border-[#E1E5F5] bg-white p-3 text-sm text-[#111B55] focus:outline-none focus:ring-2 focus:ring-[#3185F6]/25"
                  />
                </div>
              </>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#111B55]">
                Or Paste Resume Text
              </label>
              <textarea
                rows={3}
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="Paste plain resume content to override saved draft..."
                className="w-full rounded-xl border border-[#E1E5F5] bg-white p-3 text-sm text-[#111B55] focus:outline-none focus:ring-2 focus:ring-[#3185F6]/25"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Button type="button" variant="outline" loading={previewing} onClick={handlePreviewText}>
                <Eye className="h-4 w-4" />
                <span>Preview Extracted</span>
              </Button>
              <Button type="submit" loading={analyzing}>
                <Sparkles className="h-4 w-4" />
                <span>Run ATS Scan</span>
              </Button>
            </div>
          </form>
        </Card>

        <Card className="lg:col-span-7 space-y-6" padding="md">
          {!result ? (
            <div className="py-16 text-center space-y-2">
              <Target className="h-10 w-10 text-[#3185F6] mx-auto" />
              <h3 className="text-base font-bold text-[#111B55]">Ready to audit your resume</h3>
              <p className="text-sm text-[#68739B] max-w-md mx-auto">
                Run a scan on the left to compute keyword coverage, formatting parser health, and prioritized fixes.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 border-b border-[#E1E5F5] pb-5">
                <div className="flex items-center gap-5">
                  <CircularProgress value={result.score} size={116} strokeWidth={10} label={`${result.score}%`} sublabel="ATS Score" />
                  <div>
                    <Badge tone={result.score >= 75 ? "success" : "warning"}>
                      {result.score >= 75 ? "Strong Parser Fit" : "Needs Keyword Boost"}
                    </Badge>
                    <h3 className="text-lg font-extrabold text-[#111B55] mt-2">{result.fileName}</h3>
                    {result.targetRole && (
                      <p className="text-xs font-semibold text-[#3185F6] mt-0.5">Target: {result.targetRole}</p>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-[#EAF3FF] px-3 py-2">
                    <p className="text-[11px] font-semibold text-[#68739B]">Keywords</p>
                    <p className="text-base font-extrabold text-[#111B55] tabular-nums">{result.keywordScore ?? result.score}%</p>
                  </div>
                  <div className="rounded-xl bg-[#F0EBFF] px-3 py-2">
                    <p className="text-[11px] font-semibold text-[#68739B]">Format</p>
                    <p className="text-base font-extrabold text-[#111B55] tabular-nums">{result.formattingScore ?? 88}%</p>
                  </div>
                  <div className="rounded-xl bg-[#FBEAFF] px-3 py-2">
                    <p className="text-[11px] font-semibold text-[#68739B]">Impact</p>
                    <p className="text-base font-extrabold text-[#111B55] tabular-nums">{result.impactScore ?? 78}%</p>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-[#111B55]">Overall Compatibility</span>
                  <span className="text-[#3185F6] tabular-nums">{result.score}%</span>
                </div>
                <LinearProgress value={result.score} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-[#16B981]/20 bg-[#16B981]/8 p-4 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#0F8C61] flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Matched Keywords ({matched.length})</span>
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {matched.length === 0 ? (
                      <span className="text-xs text-[#68739B]">Run a JD scan to highlight keyword hits.</span>
                    ) : (
                      matched.slice(0, 12).map((kw) => <Badge key={kw} tone="success">{kw}</Badge>)
                    )}
                  </div>
                </div>

                <div className="rounded-2xl border border-[#F59E0B]/25 bg-[#F59E0B]/8 p-4 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#B45309] flex items-center gap-1.5">
                    <AlertCircle className="h-3.5 w-3.5" />
                    <span>Missing Keywords ({missing.length})</span>
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {missing.length === 0 ? (
                      <span className="text-xs text-[#0F8C61]">Great keyword coverage!</span>
                    ) : (
                      missing.slice(0, 12).map((kw) => <Badge key={kw} tone="warning">{kw}</Badge>)
                    )}
                  </div>
                </div>
              </div>

              {strengths.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#0F8C61]">Key Strengths</p>
                  <ul className="space-y-1.5">
                    {strengths.map((s, idx) => (
                      <li key={idx} className="rounded-xl border border-[#16B981]/20 bg-[#16B981]/8 px-3.5 py-2 text-xs text-[#111B55]">
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {feedback.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#68739B]">
                    Actionable Improvements
                  </p>
                  <ul className="space-y-2">
                    {feedback.map((item, idx) => (
                      <li
                        key={idx}
                        className="rounded-xl border border-[#E1E5F5] bg-[#F5F6FF]/70 px-3.5 py-2.5 text-xs sm:text-sm text-[#111B55]"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </Card>
      </div>

      <Card padding="md">
        <CardHeader title="Recent ATS Scans" subtitle="Click Inspect to reload any previous scan report" icon={<History className="h-4 w-4" />} />
        <DataTable
          columns={historyCols}
          rows={history}
          keyExtractor={(r) => r.id}
          emptyMessage="No ATS scans recorded yet."
        />
      </Card>

      <Modal
        open={Boolean(previewModal)}
        onClose={() => setPreviewModal(null)}
        title={`Parsed ATS Text — ${previewModal?.fileName || ""}`}
        subtitle={
          previewModal
            ? `${previewModal.wordCount} words · ${previewModal.lineCount} lines · ${previewModal.characters} characters`
            : ""
        }
        maxWidth="max-w-2xl"
      >
        {previewModal && (
          <div className="space-y-4">
            <pre className="whitespace-pre-wrap rounded-2xl border border-[#E1E5F5] bg-[#F5F6FF]/75 p-4 text-xs text-[#111B55] max-h-[55vh] overflow-y-auto">
              {previewModal.text}
            </pre>
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setResumeText(previewModal.text);
                  setPreviewModal(null);
                  toast.success("Copied extracted text into editor field.");
                }}
              >
                Use Extracted Text
              </Button>
              <Button onClick={() => setPreviewModal(null)}>Close</Button>
            </div>
          </div>
        )}
      </Modal>
    </PageWrapper>
  );
}

export default AtsCheckContainer;

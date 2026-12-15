"use client";

import { useMemo, useState } from "react";
import { History, Info, ShieldCheck, Target, UploadCloud } from "lucide-react";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Button } from "@/components/ui/Button";
import { resumeService } from "@/services/resume.service";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { DASHBOARD_PERFORMANCE_KEY } from "@/features/workspace/Dashboard/components/dashboardQueryKeys";
import { useTabQuery } from "@/hooks/useTabQuery";
import toast from "react-hot-toast";

import type {
  GeneralReportData,
  HistoryItem,
  Mode,
  PreviewData,
  ResumeSource,
  RoleReportData,
  SavedResumeOption,
} from "../types";
import { AtsUploadZone } from "./AtsUploadZone";
import { AtsGeneralReport } from "./AtsGeneralReport";
import { AtsRoleReport } from "./AtsRoleReport";
import { AtsHistoryView } from "./AtsHistoryView";
import { AtsPreviewModal } from "./AtsPreviewModal";

export function AtsCheckContainer({ embedded = false }: { embedded?: boolean } = {}) {
  const queryClient = useQueryClient();

  // Navigation & Mode (Synced with URL ?tab=general|role_based|history)
  const [mode, setMode] = useTabQuery<Mode>({
    defaultTab: "general",
    validTabs: ["general", "role_based", "history"] as const,
    aliasMap: {
      role: "role_based",
      role_based: "role_based",
      "role-based": "role_based",
      rolebased: "role_based",
      histories: "history",
    },
    storageKey: "careersphere.ats.mode",
  });

  // Resume Selection
  const [resumeSource, setResumeSource] = useState<ResumeSource>("upload");
  const [selectedResumeId, setSelectedResumeId] = useState<number | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);

  // Role-Based Inputs
  const [targetRole, setTargetRole] = useState("Frontend Developer");
  const [experienceLevel, setExperienceLevel] = useState("Experienced");
  const [targetCompany, setTargetCompany] = useState("");
  const [jobDescription, setJobDescription] = useState("");

  // Processing & Results
  const [analyzing, setAnalyzing] = useState(false);
  const [generalReport, setGeneralReport] = useState<GeneralReportData | null>(null);
  const [roleReport, setRoleReport] = useState<RoleReportData | null>(null);

  // History Filter
  const [historyFilter, setHistoryFilter] = useState<"all" | "general" | "role_based">("all");

  // Extracted Text Preview Modal state
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewData, setPreviewData] = useState<PreviewData | null>(null);

  // Load user's saved resumes with React Query (shared cache, deduplicated)
  const resumesQuery = useQuery<SavedResumeOption[]>({
    queryKey: ['user-resumes-selection'],
    queryFn: async () => {
      const res = await resumeService.getUserResumesForSelection();
      const list = (res.data?.data ?? res.data ?? res) as SavedResumeOption[];
      return Array.isArray(list) ? list : [];
    },
    staleTime: 60_000,
  });
  const savedResumes = useMemo(() => resumesQuery.data ?? [], [resumesQuery.data]);
  const effectiveResumeId = selectedResumeId ?? (savedResumes.length > 0 ? savedResumes[0].id : null);

  // Load history with React Query (deduplicated, enabled only on history tab)
  const historyQuery = useQuery<HistoryItem[]>({
    queryKey: ['ats-history', historyFilter],
    queryFn: async () => {
      const res = await resumeService.getAtsHistory(historyFilter, 1, 20);
      const data = (res.data?.data ?? res.data ?? res) as { items: HistoryItem[] };
      return Array.isArray(data?.items) ? data.items : [];
    },
    enabled: mode === "history",
    staleTime: 60_000,
  });
  const historyItems = historyQuery.data ?? [];
  const historyLoading = historyQuery.isLoading;

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const droppedFile = e.dataTransfer.files?.[0];
    validateAndSetFile(droppedFile);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    validateAndSetFile(selected);
  };

  const validateAndSetFile = (f?: File) => {
    if (!f) return;
    if (f.size > 10 * 1024 * 1024) {
      toast.error("File exceeds 10MB limit");
      return;
    }
    const name = f.name.toLowerCase();
    if (!name.endsWith(".pdf") && !name.endsWith(".docx") && !name.endsWith(".txt")) {
      toast.error("Only PDF, DOCX, and TXT files are supported");
      return;
    }
    setFile(f);
    setResumeSource("upload");
  };

  const handleClearFile = (e: React.MouseEvent) => {
    e.stopPropagation();
    setFile(null);
    setPreviewData(null);
  };

  const handleOpenPreview = async (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (resumeSource === "upload" && !file) {
      toast.error("Please upload a resume file first");
      return;
    }
    if (resumeSource === "saved" && !effectiveResumeId) {
      toast.error("Please select a saved resume first");
      return;
    }

    setPreviewLoading(true);
    try {
      const res = await resumeService.previewExtractedText({
        file: resumeSource === "upload" ? (file || undefined) : undefined,
        resumeId: resumeSource === "saved" ? (effectiveResumeId || undefined) : undefined,
      });
      const data = (res.data?.data ?? res.data ?? res) as PreviewData;
      setPreviewData(data);
      setPreviewOpen(true);
    } catch (err) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Could not extract text from document. Ensure it is not a scanned image PDF.";
      toast.error(msg);
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleRunGeneralAts = async () => {
    const resumeIdToUse = resumeSource === "saved" ? (effectiveResumeId || undefined) : undefined;
    if (resumeSource === "upload" && !file) {
      toast.error("Please upload a resume file (PDF or DOCX)");
      return;
    }
    if (resumeSource === "saved" && !resumeIdToUse) {
      toast.error("Please select a saved resume or upload a file");
      return;
    }

    setAnalyzing(true);
    try {
      const res = await resumeService.runGeneralAts({
        file: resumeSource === "upload" ? (file || undefined) : undefined,
        resumeId: resumeIdToUse,
      });

      const data = (res.data?.data ?? res.data ?? res) as unknown as GeneralReportData;
      setGeneralReport(data);

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: DASHBOARD_PERFORMANCE_KEY }),
        queryClient.invalidateQueries({ queryKey: ['ats-history'] }),
      ]);
      toast.success(`General ATS Score: ${data.score}/100 - Career Score Updated!`);
    } catch (err) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "General ATS analysis failed. Please try again.";
      toast.error(msg);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleRunRoleBasedAts = async () => {
    const resumeIdToUse = resumeSource === "saved" ? (effectiveResumeId || undefined) : undefined;
    if (resumeSource === "upload" && !file) {
      toast.error("Please upload a resume file (PDF or DOCX)");
      return;
    }
    if (resumeSource === "saved" && !resumeIdToUse) {
      toast.error("Please select a saved resume or upload a file");
      return;
    }
    if (!targetRole.trim()) {
      toast.error("Please specify a target role");
      return;
    }

    setAnalyzing(true);
    try {
      const res = await resumeService.runRoleBasedAts({
        file: resumeSource === "upload" ? (file || undefined) : undefined,
        resumeId: resumeIdToUse,
        targetRole: targetRole.trim(),
        experienceLevel,
        targetCompany: targetCompany.trim(),
        jobDescription: jobDescription.trim(),
      });

      const data = (res.data?.data ?? res.data ?? res) as unknown as RoleReportData;
      setRoleReport(data);

      await queryClient.invalidateQueries({ queryKey: ['ats-history'] });
      toast.success(`Role-Based ATS Score: ${data.score}/100 for ${targetRole}`);
    } catch (err) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Role-Based ATS analysis failed. Please try again.";
      toast.error(msg);
    } finally {
      setAnalyzing(false);
    }
  };

  const loadPastAnalysis = async (id: number) => {
    try {
      const res = await resumeService.getAtsHistoryById(id);
      const data = (res.data?.data ?? res.data ?? res) as unknown as GeneralReportData | RoleReportData;
      if (data.analysisType === "general") {
        setGeneralReport(data as GeneralReportData);
        setMode("general");
      } else {
        setRoleReport(data as RoleReportData);
        setMode("role_based");
      }
      toast.success("Loaded historical ATS analysis");
    } catch {
      toast.error("Could not load analysis details");
    }
  };

  const body = (
    <>
      <div className="w-full space-y-6">
        {/* Mode Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap items-center gap-1 rounded-full border border-indigo-100/80 bg-white/85 backdrop-blur-md p-1.5 shadow-xs">
            <button
              type="button"
              onClick={() => setMode("general")}
              className={`flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
                mode === "general"
                  ? "bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white shadow-sm"
                  : "text-[#475569] hover:text-indigo-700 hover:bg-indigo-50/60"
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>General ATS Test</span>
            </button>
            <button
              type="button"
              onClick={() => setMode("role_based")}
              className={`flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
                mode === "role_based"
                  ? "bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white shadow-sm"
                  : "text-[#475569] hover:text-indigo-700 hover:bg-indigo-50/60"
              }`}
            >
              <Target className="w-4 h-4" />
              <span>Role-Based ATS Check</span>
            </button>
            <button
              type="button"
              onClick={() => setMode("history")}
              className={`flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
                mode === "history"
                  ? "bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white shadow-sm"
                  : "text-[#475569] hover:text-indigo-700 hover:bg-indigo-50/60"
              }`}
            >
              <History className="w-4 h-4" />
              <span>Analysis History</span>
            </button>
          </div>

          <div className="text-xs text-indigo-700 font-medium flex items-center gap-1.5 bg-indigo-50/85 border border-indigo-100/80 px-3.5 py-1.5 rounded-full shadow-2xs">
            <Info className="w-3.5 h-3.5 text-[#4F46E5] shrink-0" />
            <span>General ATS syncs with Career Score &bull; Role tests are independent benchmarks</span>
          </div>
        </div>

        {/* Upload and Configuration Section */}
        {mode !== "history" && (
          <AtsUploadZone
            mode={mode}
            resumeSource={resumeSource}
            setResumeSource={setResumeSource}
            savedResumes={savedResumes}
            selectedResumeId={effectiveResumeId}
            setSelectedResumeId={setSelectedResumeId}
            file={file}
            dragActive={dragActive}
            handleDrag={handleDrag}
            handleDrop={handleDrop}
            handleFileInput={handleFileInput}
            handleClearFile={handleClearFile}
            handleOpenPreview={handleOpenPreview}
            previewLoading={previewLoading}
            targetRole={targetRole}
            setTargetRole={setTargetRole}
            experienceLevel={experienceLevel}
            setExperienceLevel={setExperienceLevel}
            targetCompany={targetCompany}
            setTargetCompany={setTargetCompany}
            jobDescription={jobDescription}
            setJobDescription={setJobDescription}
            analyzing={analyzing}
            onRunGeneralAts={handleRunGeneralAts}
            onRunRoleBasedAts={handleRunRoleBasedAts}
          />
        )}

        {/* General Report */}
        {mode === "general" && generalReport && (
          <AtsGeneralReport
            report={generalReport}
            analyzing={analyzing}
            onRerun={handleRunGeneralAts}
          />
        )}

        {/* Role-Based Report */}
        {mode === "role_based" && roleReport && (
          <AtsRoleReport
            report={roleReport}
            analyzing={analyzing}
            onReanalyze={handleRunRoleBasedAts}
          />
        )}

        {/* Analysis History */}
        {mode === "history" && (
          <AtsHistoryView
            historyItems={historyItems}
            historyLoading={historyLoading}
            historyFilter={historyFilter}
            setHistoryFilter={setHistoryFilter}
            onRefresh={() => historyQuery.refetch()}
            onSelectReport={loadPastAnalysis}
            onSwitchMode={setMode}
          />
        )}
      </div>

      {/* Extracted Text Preview Modal */}
      {previewOpen && previewData && (
        <AtsPreviewModal data={previewData} onClose={() => setPreviewOpen(false)} />
      )}
    </>
  );

  if (embedded) return body;

  return (
    <PageWrapper
      title={
        <span className="inline-flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white shadow-md shadow-indigo-500/25">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <span>Resume ATS Analyzer</span>
        </span>
      }
      subtitle="Comprehensive parser compatibility scoring, keyword gap diagnostics, and role alignment benchmarking."
      breadcrumbs={[
        { label: "Resume & Jobs", href: "/resume" },
        { label: "Resume ATS Analyzer", onClick: () => setMode("general") },
        ...(mode !== "general" ? [{ label: mode === "role_based" ? "Role JD Check" : "Analysis History" }] : []),
      ]}
      backToOverview={
        mode !== "general"
          ? { label: "Back to ATS Analyzer", onClick: () => setMode("general") }
          : null
      }
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setMode("history")}
          >
            <History className="w-4 h-4" />
            History
          </Button>
          <Button
            size="sm"
            variant="gradient"
            onClick={() => {
              if (mode === "history") setMode("general");
              setResumeSource("upload");
              setTimeout(() => {
                document.getElementById("ats-resume-upload-input")?.click();
              }, 50);
            }}
          >
            <UploadCloud className="w-4 h-4" />
            Upload New Resume
          </Button>
        </div>
      }
    >
      {body}
    </PageWrapper>
  );
}

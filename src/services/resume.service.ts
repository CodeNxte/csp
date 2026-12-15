"use client";

import api from "@/services/api";
import { uploadWithOcrRecovery } from "@/services/document-jobs.service";
import type {
  AtsReport,
  ResumeAiActionInput,
  ResumeAiActionResult,
  ResumeDownloadParams,
  ResumeDuplicateInput,
  ResumeItem,
} from "@/types";

/**
 * NOTE on dropped options
 * -----------------------
 * The original service passed axios-only per-request options to the compat
 * adapter (`@/services/api`), which forwards only `params`:
 *   - `{ timeout: … }` on the AI/import endpoints  → never had any effect
 *   - `{ responseType: 'blob' }` on the download endpoints → response is still
 *     parsed as JSON, so the download bodies are not blobs
 *   - `{ headers: { 'Content-Type': 'multipart/form-data' } }` on FormData
 *     uploads → correctly ignored, because the transport sets the multipart
 *     boundary itself; re-adding it would break the upload
 * They are omitted rather than "fixed" here, so behaviour is unchanged. Adding
 * real timeout/blob support belongs in the transport, not in these call sites.
 */

/** `response.data.data || response.data` preserved from the original. */
function bodyOf<T>(res: { data: { success: boolean; data: T } }): T {
  return (res?.data?.data ?? (res as unknown)) as T;
}

export const resumeService = {
  getAll: () => api.get<ResumeItem[]>("/api/resume"),
  getById: (id: number | string) => api.get<ResumeItem>(`/api/resume/${id}`),
  /** Resolved template definition + pin/update info for the builder preview. */
  getTemplateResolved: async (id: number | string) =>
    bodyOf(await api.get<Record<string, unknown>>(`/api/resume/${id}/template`)),
  create: (data: Record<string, unknown>) => api.post<ResumeItem>("/api/resume", data),
  update: (id: number | string, data: Record<string, unknown>) =>
    api.put<ResumeItem>(`/api/resume/${id}`, data),
  delete: (id: number | string) => api.delete<null>(`/api/resume/${id}`),
  getATSScore: (id: number | string) => api.get<AtsReport>(`/api/resume/${id}/ats`),

  /** Upload an existing resume file (PDF/DOCX/TXT) for grounded ATS analysis.
   * Scanned PDFs transparently poll the server OCR job and resubmit text. */
  analyzeUploadedResume: (file: File, jobDescription = "") => {
    const form = new FormData();
    form.append("resume", file);
    if (jobDescription) form.append("jobDescription", jobDescription);
    return uploadWithOcrRecovery<AtsReport>(form, (f) =>
      api.post<AtsReport>("/api/resume/ats/upload", f),
    );
  },

  /** Analyze pasted resume text (grounded in the actual text) */
  analyzeResumeText: (resumeText: string, jobDescription = "") =>
    api.post<AtsReport>("/api/resume/ats/analyze", { resumeText, jobDescription }),

  /** Run authoritative General ATS analysis (file or saved resumeId).
   * Scanned PDFs transparently poll the server OCR job and resubmit text. */
  runGeneralAts: (params: { file?: File; resumeId?: number; resumeText?: string }) => {
    if (params.file) {
      const form = new FormData();
      form.append("resume", params.file);
      if (params.resumeId) form.append("resumeId", String(params.resumeId));
      return uploadWithOcrRecovery<Record<string, unknown>>(form, (f) =>
        api.post<Record<string, unknown>>("/api/resume/ats/general", f),
      );
    }
    return api.post<Record<string, unknown>>("/api/resume/ats/general", {
      resumeId: params.resumeId,
      resumeText: params.resumeText,
    });
  },

  /** Run independent Role-Based ATS analysis (file or saved resumeId).
   * Scanned PDFs transparently poll the server OCR job and resubmit text. */
  runRoleBasedAts: (params: {
    file?: File;
    resumeId?: number;
    resumeText?: string;
    targetRole: string;
    experienceLevel?: string;
    jobDescription?: string;
    targetCompany?: string;
  }) => {
    if (params.file) {
      const form = new FormData();
      form.append("resume", params.file);
      if (params.resumeId) form.append("resumeId", String(params.resumeId));
      form.append("targetRole", params.targetRole);
      if (params.experienceLevel) form.append("experienceLevel", params.experienceLevel);
      if (params.jobDescription) form.append("jobDescription", params.jobDescription);
      if (params.targetCompany) form.append("targetCompany", params.targetCompany);
      return uploadWithOcrRecovery<Record<string, unknown>>(form, (f) =>
        api.post<Record<string, unknown>>("/api/resume/ats/role-based", f),
      );
    }
    return api.post<Record<string, unknown>>("/api/resume/ats/role-based", {
      resumeId: params.resumeId,
      resumeText: params.resumeText,
      targetRole: params.targetRole,
      experienceLevel: params.experienceLevel,
      jobDescription: params.jobDescription,
      targetCompany: params.targetCompany,
    });
  },

  /** Fetch paginated ATS history */
  getAtsHistory: (type: "general" | "role_based" | "all" = "all", page = 1, limit = 10) =>
    api.get<Record<string, unknown>>(`/api/resume/ats/history?type=${type}&page=${page}&limit=${limit}`),

  /** Fetch single ATS history item by ID */
  getAtsHistoryById: (id: number | string) =>
    api.get<Record<string, unknown>>(`/api/resume/ats/history/${id}`),

  /** List user's saved resumes for the selector dropdown */
  getUserResumesForSelection: () =>
    api.get<Array<{ id: number; title: string; atsScore: number | null; updatedAt: string; versionLabel?: string; textPreview: string }>>("/api/resume/ats/user-resumes"),

  /** Preview parsed plain text from an uploaded file or saved resume.
   * Scanned PDFs transparently poll the server OCR job and resubmit text. */
  previewExtractedText: (params: { file?: File; resumeId?: number }) => {
    if (params.file) {
      const form = new FormData();
      form.append("file", params.file);
      return uploadWithOcrRecovery<{
        fileName: string;
        characters: number;
        wordCount: number;
        lineCount: number;
        text: string;
      }>(form, (f) => api.post("/api/resume/ats/preview", f));
    }
    return api.post<{ fileName: string; characters: number; wordCount: number; lineCount: number; text: string }>("/api/resume/ats/preview", {
      resumeId: params.resumeId,
    });
  },

  improveWithAI: (id: number | string, section: string) =>
    api.post<{ improved: string; currentText: string }>(`/api/resume/${id}/improve`, { section }),

  /** 8 field-level AI actions: returns { suggestion, changes[], engine } (never auto-applies) */
  aiAction: (id: number | string, { action, fieldPath, currentText, jobDescription }: ResumeAiActionInput) =>
    api.post<ResumeAiActionResult>(`/api/resume/${id}/ai-action`, {
      action,
      fieldPath,
      currentText,
      jobDescription,
    }),

  /** Attach a JD + re-run ATS with matching */
  attachJd: (id: number | string, jobDescription: string) =>
    api.post<AtsReport>(`/api/resume/${id}/ats/jd`, { jobDescription }),

  /** Parse an uploaded file into canonical sections (review-only, nothing written) */
  importFile: (id: number | string, file: File) => {
    const form = new FormData();
    form.append("resume", file);
    return api.post<Record<string, unknown>>(`/api/resume/${id}/import`, form);
  },

  /** Clone a resume for job-specific tailoring */
  duplicate: (id: number | string, { title, versionLabel, jobDescription }: ResumeDuplicateInput) =>
    api.post<ResumeItem>(`/api/resume/${id}/duplicate`, { title, versionLabel, jobDescription }),

  /** Tailored versions of a resume */
  getVersions: (id: number | string) => api.get<ResumeItem[]>(`/api/resume/${id}/versions`),

  /** Snapshot history */
  getSnapshots: (id: number | string) => api.get<Record<string, unknown>[]>(`/api/resume/${id}/snapshots`),
  createSnapshot: (id: number | string, label: string) =>
    api.post<Record<string, unknown>>(`/api/resume/${id}/snapshots`, { label }),
  restoreSnapshot: (id: number | string, snapId: number | string) =>
    api.post<null>(`/api/resume/${id}/snapshots/${snapId}/restore`),

  /**
   * Whole-document optimization plan. Persists nothing except a job description
   * the user explicitly attached: a missing key, quota, timeout or malformed
   * model output degrades to the deterministic plan and is reported through
   * `degraded`, so the caller can label the engine instead of failing.
   */
  optimizeResume: async (id: number | string, body: { jobDescription?: string }) =>
    bodyOf(await api.post<Record<string, unknown>>(`/api/resume/${id}/optimize`, body)),

  /**
   * Write exactly the items the user chose - accepted as shown, or after their
   * own edit. Nothing outside the sent items is touched.
   */
  applyOptimization: async (
    id: number | string,
    items: Array<{ sectionKey: string; entryId?: string; bulletIndex?: number; text: string }>,
  ) => bodyOf(await api.post<Record<string, unknown>>(`/api/resume/${id}/optimize/apply`, { items })),
  // `responseType: 'blob'` was ignored by the adapter; see the note above.
  exportJson: (id: number | string) => api.get<unknown>(`/api/resume/${id}/export/json`),
  downloadPDF: (id: number | string, params: ResumeDownloadParams = {}) =>
    api.get<unknown>(`/api/resume/${id}/download/pdf`, { params }),
  downloadDOCX: (id: number | string, params: ResumeDownloadParams = {}) =>
    api.get<unknown>(`/api/resume/${id}/download/docx`, { params }),

  share: (id: number | string) => api.post<null>(`/api/resume/${id}/share`),
};

export type ResumeService = typeof resumeService;
export default resumeService;

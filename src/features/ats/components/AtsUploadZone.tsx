"use client";

import { Eye, FileText, Flame, RefreshCw, RotateCcw, ShieldCheck, Sliders, Target, UploadCloud, FileCheck } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardTitle } from "@/components/ui/Card";
import { Dropdown } from "@/components/ui/Dropdown";
import type { Mode, ResumeSource, SavedResumeOption } from "../types";

export interface AtsUploadZoneProps {
  mode: Mode;
  resumeSource: ResumeSource;
  setResumeSource: (source: ResumeSource) => void;
  savedResumes: SavedResumeOption[];
  selectedResumeId: number | null;
  setSelectedResumeId: (id: number | null) => void;
  file: File | null;
  dragActive: boolean;
  handleDrag: (e: React.DragEvent) => void;
  handleDrop: (e: React.DragEvent) => void;
  handleFileInput: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleClearFile: (e: React.MouseEvent) => void;
  handleOpenPreview: (e?: React.MouseEvent) => void;
  previewLoading: boolean;
  targetRole: string;
  setTargetRole: (r: string) => void;
  experienceLevel: string;
  setExperienceLevel: (l: string) => void;
  targetCompany: string;
  setTargetCompany: (c: string) => void;
  jobDescription: string;
  setJobDescription: (jd: string) => void;
  analyzing: boolean;
  onRunGeneralAts: () => void;
  onRunRoleBasedAts: () => void;
}

export function AtsUploadZone({
  mode,
  resumeSource,
  setResumeSource,
  savedResumes,
  selectedResumeId,
  setSelectedResumeId,
  file,
  dragActive,
  handleDrag,
  handleDrop,
  handleFileInput,
  handleClearFile,
  handleOpenPreview,
  previewLoading,
  targetRole,
  setTargetRole,
  experienceLevel,
  setExperienceLevel,
  targetCompany,
  setTargetCompany,
  jobDescription,
  setJobDescription,
  analyzing,
  onRunGeneralAts,
  onRunRoleBasedAts,
}: AtsUploadZoneProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left 2 Cols: Resume Selection & Native Upload Dropzone */}
      <Card className="lg:col-span-2 rounded-[20px] bg-white/90 backdrop-blur-md border border-indigo-100/80 p-5 sm:p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)] min-w-0">
        <CardTitle className="text-sm font-bold text-[#0F172A] flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-indigo-100/70">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white flex items-center justify-center shrink-0 shadow-sm shadow-indigo-500/25">
              <UploadCloud className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-base font-extrabold text-[#0F172A] truncate block">Upload or Select Resume</span>
              <p className="text-xs font-normal text-[#64748B] break-words">Supported formats: Native PDF, Word (.docx), and plain text (.txt)</p>
            </div>
          </div>
          {savedResumes.length > 0 && (
            <div className="flex flex-wrap items-center gap-1 p-1 bg-indigo-50/75 rounded-full border border-indigo-100">
              <button
                type="button"
                onClick={() => setResumeSource("upload")}
                className={`px-3.5 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  resumeSource === "upload"
                    ? "bg-gradient-to-r from-[#2563EB] to-[#6366F1] text-white shadow-xs"
                    : "text-[#475569] hover:text-indigo-700"
                }`}
              >
                Upload File
              </button>
              <button
                type="button"
                onClick={() => setResumeSource("saved")}
                className={`px-3.5 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  resumeSource === "saved"
                    ? "bg-gradient-to-r from-[#2563EB] to-[#6366F1] text-white shadow-xs"
                    : "text-[#475569] hover:text-indigo-700"
                }`}
              >
                Saved Resumes ({savedResumes.length})
              </button>
            </div>
          )}
        </CardTitle>

        <CardContent className="mt-5 space-y-4 p-0">
          {resumeSource === "upload" ? (
            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrop}
              onDrop={handleDrop}
              className={`rounded-2xl border-2 border-dashed p-6 sm:p-8 text-center transition-all ${
                dragActive
                  ? "border-[#4F46E5] bg-indigo-50/75 scale-[1.008]"
                  : file
                  ? "border-emerald-300 bg-emerald-50/40"
                  : "border-indigo-200 hover:border-indigo-400 bg-indigo-50/40"
              }`}
            >
              <input
                type="file"
                id="ats-resume-upload-input"
                accept=".pdf,.docx,.txt"
                onChange={handleFileInput}
                className="hidden"
              />
              <label
                htmlFor="ats-resume-upload-input"
                className="flex flex-col items-center justify-center cursor-pointer"
              >
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white flex items-center justify-center mb-3 shadow-md shadow-indigo-500/25">
                  {file ? <FileCheck className="w-7 h-7" /> : <FileText className="w-7 h-7" />}
                </div>
                {file ? (
                  <div className="space-y-2 max-w-full min-w-0">
                    <p className="text-sm font-extrabold text-[#0F172A] break-all">{file.name}</p>
                    <p className="text-xs text-[#64748B]">
                      {(file.size / 1024).toFixed(1)} KB &bull; Verified format ({file.name.split(".").pop()?.toUpperCase()})
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                      <span className="inline-flex items-center px-3 py-0.5 rounded-full text-xs font-semibold bg-emerald-100/80 text-emerald-700">
                        Ready for Parsing
                      </span>
                      <Button
                        type="button"
                        variant="ai"
                        size="xs"
                        onClick={handleOpenPreview}
                        disabled={previewLoading}
                      >
                        <Eye className="w-3.5 h-3.5" />
                        {previewLoading ? "Extracting..." : "Preview Parsed Text"}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onClick={handleClearFile}
                        className="text-[#64748B] hover:text-rose-600"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Replace File
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <p className="text-sm font-extrabold text-[#0F172A]">
                      Click to browse or drag &amp; drop your resume file here
                    </p>
                    <p className="text-xs text-[#475569]">
                      Supports Native PDF, Word (.docx), and plain text (.txt) up to 10MB
                    </p>
                    <div className="flex items-center justify-center gap-2 pt-1">
                      <span className="px-2.5 py-0.5 rounded-full bg-white/90 text-indigo-700 border border-indigo-100 text-[11px] font-semibold">.PDF</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-white/90 text-indigo-700 border border-indigo-100 text-[11px] font-semibold">.DOCX</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-white/90 text-indigo-700 border border-indigo-100 text-[11px] font-semibold">.TXT</span>
                    </div>
                  </div>
                )}
              </label>
            </div>
          ) : (
            <div className="space-y-3">
              <label className="text-xs font-bold text-[#0F172A] block">Choose from your saved resumes:</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-48 overflow-y-auto pr-1">
                {savedResumes.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedResumeId(r.id)}
                    className={`flex items-start gap-3 p-3.5 text-left rounded-2xl border transition-all cursor-pointer ${
                      selectedResumeId === r.id
                        ? "border-indigo-400 bg-indigo-50/75 shadow-xs"
                        : "border-indigo-100/80 hover:border-indigo-200 bg-white/90"
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${selectedResumeId === r.id ? "bg-gradient-to-br from-[#2563EB] to-[#A855F7] text-white" : "bg-indigo-100/75 text-indigo-600"}`}>
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-[#0F172A] truncate">{r.title}</p>
                      <p className="text-[11px] text-[#64748B] mt-0.5">
                        {r.atsScore ? `ATS Score: ${r.atsScore}%` : "Not evaluated yet"}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
              {selectedResumeId && (
                <div className="flex items-center justify-end pt-1">
                  <Button
                    type="button"
                    variant="ai"
                    size="xs"
                    onClick={handleOpenPreview}
                    disabled={previewLoading}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    {previewLoading ? "Extracting..." : "Preview Selected Resume Text"}
                  </Button>
                </div>
              )}
            </div>
          )}

          <div className="flex items-center gap-3 text-xs text-[#475569] bg-gradient-to-r from-indigo-50/75 via-purple-50/60 to-white/90 p-3.5 rounded-2xl border border-indigo-100/80">
            <ShieldCheck className="h-5 w-5 text-[#4F46E5] shrink-0" />
            <span>
              Secure in-memory parsing: Document text is parsed safely in memory and analyzed against our role competencies database (Must-Have, Core Topics, Good-To-Have).
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Right Col: Mode Specific Config & Trigger Card */}
      <Card className="rounded-[20px] bg-white/90 backdrop-blur-md border border-indigo-100/80 p-5 sm:p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)] flex flex-col justify-between min-w-0">
        <div>
          <CardTitle className="text-sm font-extrabold text-[#0F172A] flex items-center gap-2.5 pb-4 border-b border-indigo-100/70">
            {mode === "general" ? (
              <>
                <div className="w-9 h-9 rounded-full bg-indigo-100/80 text-[#4F46E5] flex items-center justify-center shrink-0">
                  <Sliders className="w-4 h-4" />
                </div>
                <span>General ATS Configuration</span>
              </>
            ) : (
              <>
                <div className="w-9 h-9 rounded-full bg-purple-100/80 text-purple-600 flex items-center justify-center shrink-0">
                  <Target className="w-4 h-4" />
                </div>
                <span>Target Role Benchmark</span>
              </>
            )}
          </CardTitle>

          <CardContent className="mt-4 space-y-3.5 p-0">
            {mode === "general" ? (
              <div className="space-y-3">
                <p className="text-xs text-[#475569] leading-relaxed">
                  Evaluates formatting compliance, section hierarchy, quantifiable impact, keyword density, and contact details.
                </p>
                <div className="p-3.5 bg-gradient-to-br from-indigo-50/90 via-purple-50/75 to-white/90 border border-indigo-100/80 rounded-2xl space-y-1.5">
                  <p className="text-xs font-bold text-[#4F46E5] flex items-center gap-1.5">
                    <Flame className="w-3.5 h-3.5 text-[#4F46E5]" /> Career Score Synchronization
                  </p>
                  <p className="text-[11px] text-[#475569]">
                    Running this test updates your authoritative General ATS benchmark and recalculates your overall Career Score on your dashboard.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-bold text-[#0F172A] block mb-1">
                    Target Role <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    placeholder="e.g. Frontend Developer, Full Stack Engineer..."
                    className="w-full max-w-full min-w-0 box-border px-3.5 py-2 text-xs border border-indigo-100 rounded-xl bg-white/90 text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 shadow-2xs"
                  />
                  <p className="text-[11px] text-[#64748B] mt-1">Evaluates Must-Have, Core Topics, and Good-To-Have skills for this role.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <Dropdown
                      label="Experience Level"
                      fullWidth
                      value={experienceLevel}
                      onChange={setExperienceLevel}
                      options={[
                        { value: "Fresher", label: "Fresher / Graduate" },
                        { value: "0-1 Year", label: "0-1 Year Experience" },
                        { value: "Experienced", label: "Experienced (2+ Yrs)" },
                      ]}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-[#0F172A] block mb-1">Target Company (Optional)</label>
                    <input
                      type="text"
                      value={targetCompany}
                      onChange={(e) => setTargetCompany(e.target.value)}
                      placeholder="e.g. Google, Stripe"
                      className="w-full max-w-full min-w-0 box-border px-3.5 py-2 text-xs border border-indigo-100 rounded-xl bg-white/90 text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 shadow-2xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-[#0F172A] block mb-1">
                    Job Description (Optional)
                  </label>
                  <textarea
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    placeholder="Paste job description requirements for precision keyword matching..."
                    className="w-full max-w-full min-w-0 box-border h-20 p-3 text-xs border border-indigo-100 rounded-xl bg-white/90 text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 resize-none font-sans shadow-2xs"
                  />
                </div>
              </div>
            )}
          </CardContent>
        </div>

        <CardContent className="pt-5 border-t border-indigo-100/70 p-0 mt-4">
          <Button
            variant="gradient"
            onClick={mode === "general" ? onRunGeneralAts : onRunRoleBasedAts}
            disabled={analyzing || (resumeSource === "upload" && !file) || (resumeSource === "saved" && !selectedResumeId)}
            className="w-full"
          >
            {analyzing ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-white" />
                <span>Analyzing Resume Content...</span>
              </>
            ) : mode === "general" ? (
              <>
                <ShieldCheck className="w-4 h-4" />
                <span>Run General ATS Test</span>
              </>
            ) : (
              <>
                <Target className="w-4 h-4" />
                <span>Run Role-Based ATS Check</span>
              </>
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

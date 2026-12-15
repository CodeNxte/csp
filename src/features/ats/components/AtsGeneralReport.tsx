"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  FileText,
  Info,
  Layers,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardTitle } from "@/components/ui/Card";
import { CircularProgress, ProgressBar } from "@/components/ui/Progress";
import { useUIStore } from "@/stores/ui-store";
import toast from "react-hot-toast";
import type { GeneralReportData } from "../types";
import { copyToClipboard } from "@/lib/clipboard";

export interface AtsGeneralReportProps {
  report: GeneralReportData;
  analyzing: boolean;
  onRerun: () => void;
}

export function AtsGeneralReport({ report, analyzing, onRerun }: AtsGeneralReportProps) {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [expandedIssue, setExpandedIssue] = useState<number | null>(0);

  const copyText = async (text: string, index: number) => {
    const ok = await copyToClipboard(text);
    if (!ok) {
      toast.error("Could not copy - please copy the text manually.");
      return;
    }
    setCopiedIndex(index);
    toast.success("Suggested text copied to clipboard");
    setTimeout(() => setCopiedIndex(null), 2500);
  };

  return (
    <div className="space-y-6 pt-2 animate-fade-in">
      {/* ATS Score Hero Row (Exact CareerScore Pattern) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Radial ATS Gauge + Watermark */}
        <Card className="lg:col-span-5 relative overflow-hidden rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)] p-6">
          <svg
            aria-hidden="true"
            viewBox="0 0 112 64"
            className="pointer-events-none absolute -bottom-1 right-2 h-20 w-32 text-indigo-500/[0.08]"
            fill="currentColor"
          >
            <rect x="10" y="38" width="14" height="26" rx="4" />
            <rect x="32" y="28" width="14" height="36" rx="4" />
            <rect x="54" y="18" width="14" height="46" rx="4" />
            <rect x="76" y="6" width="14" height="58" rx="4" />
          </svg>
          <CardContent className="p-0 relative flex flex-col sm:flex-row items-center gap-5">
            <div className="shrink-0">
              <CircularProgress value={report.score} size={132} strokeWidth={12} label="ATS" />
            </div>
            <div className="min-w-0 text-center sm:text-left space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">General ATS Score</p>
              <div className="flex items-baseline justify-center sm:justify-start gap-1">
                <span className="text-4xl font-extrabold text-[#0F172A] tabular-nums">{report.score}</span>
                <span className="text-base font-bold text-[#64748B]">/100</span>
              </div>
              <span
                className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${
                  report.score >= 75
                    ? "bg-emerald-100/80 text-emerald-700"
                    : report.score >= 50
                    ? "bg-indigo-50 text-indigo-600"
                    : "bg-rose-100/80 text-rose-600"
                }`}
              >
                {report.score >= 75 ? "Strong · ATS Ready" : report.score >= 50 ? "Moderate Fit" : "Needs Focus"}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Right: Diagnostic Summary Card */}
        <Card className="lg:col-span-7 rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)] p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-full bg-gradient-to-br from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white flex items-center justify-center shadow-sm">
                  <FileText className="w-4 h-4" />
                </span>
                <h2 className="text-base font-extrabold text-[#0F172A]">Diagnostic Summary</h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="gradient"
                  size="sm"
                  onClick={() => useUIStore.getState().setAiMentorOpen(true)}
                >
                  <Sparkles className="w-3.5 h-3.5" /> Fix with Rose AI
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={onRerun}
                  disabled={analyzing}
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Rerun Test
                </Button>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-[#475569] leading-relaxed break-words">
              {report.summary}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-3 border-t border-indigo-100/70">
            <div className="flex items-center gap-2 text-xs text-[#475569]">
              <Layers className="w-4 h-4 text-[#4F46E5] shrink-0" />
              <span className="truncate font-semibold">Engine: {report.engine}</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#475569]">
              <Sparkles className="w-4 h-4 text-purple-600 shrink-0" />
              <span className="truncate font-semibold">{report.recommendations.length} Improvements</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#475569]">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="truncate font-semibold">Synced to CareerScore</span>
            </div>
          </div>
        </Card>
      </div>

      {/* ATS Scoring Methodology & Advisory Disclaimer */}
      <div className="p-4 bg-gradient-to-r from-indigo-50/85 via-purple-50/70 to-white/90 border border-indigo-100/80 rounded-2xl text-xs flex items-start gap-3">
        <Info className="w-4 h-4 text-[#4F46E5] shrink-0 mt-0.5" />
        <div>
          <p className="font-bold text-[#0F172A]">ATS Compatibility Estimate &amp; Disclaimer</p>
          <p className="mt-0.5 leading-relaxed text-[#475569] text-[11px]">
            This score is an internal compatibility estimate calibrated against industry-standard ATS parsers. Individual employers configure custom parsing rules, weighting thresholds, and keyword filters. Use these recommendations to optimize clarity, section structure, and measurable impact.
          </p>
        </div>
      </div>

      {/* Category Breakdown Grid */}
      <div>
        <h3 className="text-sm font-extrabold text-[#0F172A] mb-3 flex items-center gap-2">
          <Layers className="w-4 h-4 text-[#4F46E5]" /> Evaluation Rubric Breakdown
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Object.entries(report.categoryScores).map(([key, cat]) => (
            <Card key={key} className="rounded-2xl border border-indigo-100/80 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)] p-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-7 h-7 rounded-full bg-indigo-100/80 text-indigo-600 flex items-center justify-center shrink-0">
                    <FileText className="w-3.5 h-3.5" />
                  </span>
                  <span className="font-bold text-[#0F172A] truncate">{cat.label}</span>
                </div>
                <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] text-indigo-600 font-semibold shrink-0">{cat.weight}%</span>
              </div>
              <div className="mt-3 flex items-baseline justify-between">
                <div>
                  <span className="text-2xl font-extrabold text-[#0F172A] tabular-nums">{cat.score}</span>
                  <span className="text-xs text-[#64748B] ml-0.5">/ 100</span>
                </div>
                <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${cat.score >= 70 ? "bg-emerald-100/80 text-emerald-700" : cat.score >= 45 ? "bg-indigo-50 text-indigo-600" : "bg-rose-100/80 text-rose-600"}`}>
                  {cat.score >= 70 ? "Strong" : cat.score >= 45 ? "Fair" : "Low"}
                </span>
              </div>
              <ProgressBar
                value={cat.score}
                color="accent"
                size="sm"
                className="mt-2.5"
              />
              <p className="text-[11px] text-[#64748B] mt-2 line-clamp-2">
                {cat.explanation}
              </p>
            </Card>
          ))}
        </div>
      </div>

      {/* Strengths & Critical Issues Row (Exact CareerScore 2-Column Split) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Strengths */}
        <Card className="rounded-[20px] border border-emerald-200/80 bg-white/90 backdrop-blur-md p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
          <CardTitle className="text-xs font-extrabold text-[#0F172A] flex items-center justify-between gap-2 pb-3 border-b border-emerald-100/70">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Verified Strengths ({report.strengths.length})</span>
            </span>
            <span className="rounded-full bg-emerald-100/80 text-emerald-700 px-2.5 py-0.5 text-[10px] font-semibold">Strong</span>
          </CardTitle>
          <CardContent className="mt-3.5 space-y-2.5 p-0">
            {report.strengths.map((str, idx) => (
              <div key={idx} className="flex items-start gap-2.5 text-xs text-[#1E293B]">
                <span className="w-5 h-5 rounded-full bg-emerald-100/80 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="w-3 h-3" />
                </span>
                <span className="leading-relaxed">{str}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Critical Issues & Formatting Hazards */}
        <Card className="rounded-[20px] border border-rose-200/80 bg-white/90 backdrop-blur-md p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
          <CardTitle className="text-xs font-extrabold text-[#0F172A] flex items-center justify-between gap-2 pb-3 border-b border-rose-100/70">
            <span className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-500" />
              <span>Priority Fixes &amp; Formatting Risks</span>
            </span>
            <span className="rounded-full bg-rose-100/80 text-rose-600 px-2.5 py-0.5 text-[10px] font-semibold">Needs Focus</span>
          </CardTitle>
          <CardContent className="mt-3.5 space-y-2.5 p-0">
            {report.criticalIssues.length > 0 || report.formattingIssues.length > 0 ? (
              <>
                {report.criticalIssues.map((iss, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 text-xs text-[#1E293B]">
                    <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{iss}</span>
                  </div>
                ))}
                {report.formattingIssues.map((fmt, idx) => (
                  <div key={`fmt-${idx}`} className="flex items-start gap-2.5 text-xs text-indigo-700">
                    <Info className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{fmt}</span>
                  </div>
                ))}
              </>
            ) : (
              <p className="text-xs text-[#64748B] italic">No high-severity structural bottlenecks detected.</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Detailed Structured AI Recommendations */}
      {report.recommendations.length > 0 && (
        <Card className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
          <CardTitle className="text-sm font-extrabold text-[#0F172A] flex items-center gap-2 pb-4 border-b border-indigo-100/70 p-5">
            <Sparkles className="w-4 h-4 text-[#4F46E5]" />
            <span>Detailed Resume Improvements ({report.recommendations.length})</span>
          </CardTitle>
          <CardContent className="p-5 pt-3 space-y-3">
            {report.recommendations.map((rec, idx) => {
              const isExpanded = expandedIssue === idx;
              return (
                <div
                  key={idx}
                  className="border border-indigo-100/80 rounded-2xl bg-white/85 hover:bg-indigo-50/25 transition-all overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedIssue(isExpanded ? null : idx)}
                    className="w-full flex items-center justify-between p-3.5 text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          rec.severity === "critical"
                            ? "bg-rose-100/80 text-rose-600"
                            : rec.severity === "high"
                            ? "bg-indigo-50 text-indigo-600"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {rec.severity}
                      </span>
                      <span className="text-xs font-bold text-[#0F172A] truncate">{rec.title}</span>
                      <span className="text-[11px] text-[#64748B] hidden sm:inline">&bull; {rec.section}</span>
                    </div>
                    <div className="flex items-center gap-2 text-[#64748B]">
                      <span className="text-[10px] font-semibold bg-indigo-50 px-2.5 py-0.5 rounded-full text-indigo-600">
                        Priority {rec.priority}
                      </span>
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="p-4 pt-2 border-t border-indigo-100/70 space-y-3 text-xs bg-white/95">
                      <div>
                        <p className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">Original Context / Evidence</p>
                        <p className="mt-1 font-mono text-[11px] bg-indigo-50/50 p-2.5 rounded-xl border border-indigo-100/70 text-[#0F172A]">
                          &ldquo;{rec.evidence}&rdquo;
                        </p>
                      </div>

                      <div>
                        <p className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">Why It Matters</p>
                        <p className="mt-0.5 text-[#475569] leading-relaxed">{rec.explanation}</p>
                      </div>

                      <div>
                        <p className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">Recommended Correction</p>
                        <p className="mt-0.5 text-[#475569] leading-relaxed">{rec.correction}</p>
                      </div>

                      {rec.replacementText && (
                        <div className="p-3.5 bg-gradient-to-br from-indigo-50/85 via-purple-50/65 to-white border border-indigo-100 rounded-xl space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold text-[#4F46E5]">Suggested Replacement Text</span>
                            <button
                              type="button"
                              onClick={() => copyText(rec.replacementText || "", idx)}
                              className="flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] text-indigo-600 font-semibold hover:bg-indigo-100 cursor-pointer"
                            >
                              {copiedIndex === idx ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                              <span>{copiedIndex === idx ? "Copied" : "Copy Text"}</span>
                            </button>
                          </div>
                          <p className="text-xs text-[#0F172A] font-medium leading-relaxed italic">
                            &ldquo;{rec.replacementText}&rdquo;
                          </p>
                        </div>
                      )}

                      <div className="flex items-center justify-between text-[11px] text-[#64748B] pt-2 border-t border-indigo-100/70">
                        <span>Expected Benefit: <strong className="text-[#0F172A]">{rec.expectedBenefit}</strong></span>
                        {rec.verificationRequired && (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-50 text-indigo-600">
                            Requires Fact Verification
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* Bullet Point Rewrites Before & After */}
      {report.bulletRewrites.length > 0 && (
        <Card className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
          <CardTitle className="text-sm font-extrabold text-[#0F172A] flex items-center gap-2 pb-4 border-b border-indigo-100/70 p-5">
            <FileText className="w-4 h-4 text-[#4F46E5]" />
            <span>Bullet Point Upgrades (Before vs After)</span>
          </CardTitle>
          <CardContent className="p-5 pt-3 space-y-3">
            {report.bulletRewrites.map((b, idx) => (
              <div key={idx} className="p-4 border border-indigo-100/80 rounded-2xl bg-white/90 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#0F172A]">{b.section || "Work Experience"}</span>
                  <span className="text-[11px] text-[#64748B]">{b.reason}</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-rose-50/50 border border-rose-200/70">
                    <span className="text-[10px] font-bold text-rose-600 uppercase block mb-1">Before (Weak / Passive)</span>
                    <p className="text-[#475569] leading-relaxed">&ldquo;{b.original}&rdquo;</p>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-200/70">
                    <span className="text-[10px] font-bold text-emerald-700 uppercase block mb-1">After (Active / Quantified)</span>
                    <p className="text-[#0F172A] font-medium leading-relaxed">&ldquo;{b.suggested}&rdquo;</p>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Prioritized Action Plan */}
      {report.actionPlan.length > 0 && (
        <Card className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)] p-6">
          <CardTitle className="text-sm font-extrabold text-[#0F172A] flex items-center gap-2 pb-4 border-b border-indigo-100/70">
            <CheckCircle2 className="w-4 h-4 text-[#4F46E5]" />
            <span>Prioritized Action Plan</span>
          </CardTitle>
          <div className="mt-4 space-y-3">
            {report.actionPlan.map((step) => (
              <div key={step.step} className="flex items-start gap-3.5 p-3.5 rounded-2xl border border-indigo-100/75 bg-white/85">
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#2563EB] to-[#A855F7] text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-xs">
                  {step.step}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#0F172A]">{step.title}</p>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${
                        step.impact === "High"
                          ? "bg-rose-100/80 text-rose-600"
                          : "bg-indigo-50 text-indigo-600"
                      }`}
                    >
                      {step.impact} Impact
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B] mt-0.5 leading-relaxed">{step.description}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Layers,
  RefreshCw,
  Sparkles,
  BookOpen,
  Award,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardTitle } from "@/components/ui/Card";
import { CircularProgress, ProgressBar } from "@/components/ui/Progress";
import { useUIStore } from "@/stores/ui-store";
import type { RoleReportData } from "../types";

export interface AtsRoleReportProps {
  report: RoleReportData;
  analyzing: boolean;
  onReanalyze: () => void;
}

export function AtsRoleReport({ report, analyzing, onReanalyze }: AtsRoleReportProps) {
  const breakdown = report.breakdown || {
    mustHave: {
      matched: report.matchedSkills.slice(0, Math.ceil(report.matchedSkills.length * 0.6)),
      missing: report.missingSkills.slice(0, Math.ceil(report.missingSkills.length * 0.6)),
    },
    coreTopics: {
      matched: report.matchedSkills.slice(Math.ceil(report.matchedSkills.length * 0.6)),
      missing: report.missingSkills.slice(Math.ceil(report.missingSkills.length * 0.6)),
    },
    goodToHave: {
      matched: report.preferredSkillsMatched || [],
      missing: report.preferredSkillsMissing || [],
    },
  };

  const totalMustHave = breakdown.mustHave.matched.length + breakdown.mustHave.missing.length;
  const totalCoreTopics = breakdown.coreTopics.matched.length + breakdown.coreTopics.missing.length;
  const totalGoodToHave = breakdown.goodToHave.matched.length + breakdown.goodToHave.missing.length;

  return (
    <div className="space-y-6 pt-2 animate-fade-in">
      {/* 1. Header Hero Score Overview (Exact CareerScore Pattern) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-5 relative overflow-hidden rounded-[20px] bg-white/90 backdrop-blur-md border border-indigo-100/80 p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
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
              <CircularProgress
                value={report.score}
                size={132}
                strokeWidth={12}
                color="accent"
                label="MATCH"
              />
            </div>
            <div className="min-w-0 text-center sm:text-left space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">Role Alignment</p>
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
                {report.score >= 75 ? "Strong Role Fit" : report.score >= 50 ? "Moderate Alignment" : "Needs Focus"}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7 rounded-[20px] bg-white/90 backdrop-blur-md border border-indigo-100/80 p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)] flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-full bg-gradient-to-br from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white flex items-center justify-center shrink-0 shadow-sm">
                  <Award className="w-4 h-4" />
                </span>
                <h2 className="text-base font-extrabold text-[#0F172A] truncate">
                  Diagnostic Summary · {report.targetRole}
                </h2>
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
                  onClick={onReanalyze}
                  disabled={analyzing}
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Re-analyze Role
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
              <span className="truncate font-semibold">Level: {report.experienceLevel}</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#475569]">
              <BookOpen className="w-4 h-4 text-purple-600 shrink-0" />
              <span className="truncate font-semibold">
                {report.hasJobDescription ? "Custom JD Analyzed" : "Role Blueprint"}
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#475569]">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="truncate font-semibold">
                {breakdown.mustHave.matched.length}/{totalMustHave || 1} Must-Have Fit
              </span>
            </div>
          </div>
        </Card>
      </div>

      {/* 2. Keyword Matching Breakdown: Must-Have, Core Topics, Good-To-Have */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-[#0F172A] flex items-center gap-2">
            <Award className="h-5 w-5 text-[#4F46E5]" />
            <span>Keyword Matching Breakdown</span>
          </h3>
          <span className="text-xs text-[#64748B] font-medium">
            Analyzed against verified role requirements
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Must-Have Skills */}
          <Card className="rounded-2xl bg-white/90 backdrop-blur-md border border-indigo-100/80 p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)] flex flex-col justify-between">
            <div>
              <CardTitle className="text-xs font-extrabold text-[#0F172A] flex items-center justify-between pb-3 border-b border-indigo-100/70">
                <span className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-full bg-emerald-100/80 text-emerald-600 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </span>
                  <span>Must-Have Skills</span>
                </span>
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-600">
                  {breakdown.mustHave.matched.length}/{totalMustHave || 1} matched
                </span>
              </CardTitle>
              <CardContent className="mt-3.5 space-y-3 p-0">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 mb-1.5">
                    Matched Keywords ({breakdown.mustHave.matched.length})
                  </p>
                  {breakdown.mustHave.matched.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {breakdown.mustHave.matched.map((s, idx) => (
                        <span key={idx} className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100/80 text-emerald-700">
                          {s}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-[#64748B] italic">No must-have skills detected.</p>
                  )}
                </div>

                {breakdown.mustHave.missing.length > 0 && (
                  <div className="pt-2.5 border-t border-indigo-100/70">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-rose-600 mb-1.5">
                      Missing Keywords ({breakdown.mustHave.missing.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {breakdown.mustHave.missing.map((s, idx) => (
                        <span key={idx} className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-100/80 text-rose-600">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </div>
          </Card>

          {/* Core Topics */}
          <Card className="rounded-2xl bg-white/90 backdrop-blur-md border border-indigo-100/80 p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)] flex flex-col justify-between">
            <div>
              <CardTitle className="text-xs font-extrabold text-[#0F172A] flex items-center justify-between pb-3 border-b border-indigo-100/70">
                <span className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-full bg-blue-100/80 text-blue-600 flex items-center justify-center shrink-0">
                    <BookOpen className="w-3.5 h-3.5" />
                  </span>
                  <span>Core Topics</span>
                </span>
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-600">
                  {breakdown.coreTopics.matched.length}/{totalCoreTopics || 1} matched
                </span>
              </CardTitle>
              <CardContent className="mt-3.5 space-y-3 p-0">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 mb-1.5">
                    Matched Topics ({breakdown.coreTopics.matched.length})
                  </p>
                  {breakdown.coreTopics.matched.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {breakdown.coreTopics.matched.map((s, idx) => (
                        <span key={idx} className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100/80 text-emerald-700">
                          {s}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-[#64748B] italic">No core topics evidenced.</p>
                  )}
                </div>

                {breakdown.coreTopics.missing.length > 0 && (
                  <div className="pt-2.5 border-t border-indigo-100/70">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-rose-600 mb-1.5">
                      Missing Topics ({breakdown.coreTopics.missing.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {breakdown.coreTopics.missing.map((s, idx) => (
                        <span key={idx} className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-100/80 text-rose-600">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </div>
          </Card>

          {/* Good-To-Have Skills */}
          <Card className="rounded-2xl bg-white/90 backdrop-blur-md border border-indigo-100/80 p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)] flex flex-col justify-between">
            <div>
              <CardTitle className="text-xs font-extrabold text-[#0F172A] flex items-center justify-between pb-3 border-b border-indigo-100/70">
                <span className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-full bg-purple-100/80 text-purple-600 flex items-center justify-center shrink-0">
                    <Sparkles className="w-3.5 h-3.5" />
                  </span>
                  <span>Good-To-Have Skills</span>
                </span>
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-600">
                  {breakdown.goodToHave.matched.length}/{totalGoodToHave || 1} matched
                </span>
              </CardTitle>
              <CardContent className="mt-3.5 space-y-3 p-0">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 mb-1.5">
                    Matched Bonus ({breakdown.goodToHave.matched.length})
                  </p>
                  {breakdown.goodToHave.matched.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {breakdown.goodToHave.matched.map((s, idx) => (
                        <span key={idx} className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100/80 text-emerald-700">
                          {s}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-[#64748B] italic">No secondary skills found.</p>
                  )}
                </div>

                {breakdown.goodToHave.missing.length > 0 && (
                  <div className="pt-2.5 border-t border-indigo-100/70">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] mb-1.5">
                      Optional Gaps ({breakdown.goodToHave.missing.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {breakdown.goodToHave.missing.map((s, idx) => (
                        <span key={idx} className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-600">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </div>
          </Card>
        </div>
      </div>

      {/* 3. Role Evaluation Rubric */}
      <div>
        <h3 className="text-sm font-extrabold text-[#0F172A] mb-3 flex items-center gap-2">
          <Layers className="h-5 w-5 text-[#4F46E5]" />
          <span>Role Evaluation Rubric</span>
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Object.entries(report.categoryScores).map(([key, cat]) => (
            <Card key={key} className="rounded-2xl bg-white/90 backdrop-blur-md border border-indigo-100/80 p-4 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[#0F172A] truncate">{cat.label}</span>
                <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-600 shrink-0">{cat.weight}%</span>
              </div>
              <div className="mt-2.5 flex items-baseline justify-between">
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
              <p className="text-[11px] text-[#64748B] mt-2 line-clamp-2">{cat.explanation}</p>
            </Card>
          ))}
        </div>
      </div>

      {/* 4. Missing Core Skills & Recommendations */}
      {report.recommendations.length > 0 && (
        <Card className="rounded-[20px] bg-white/90 backdrop-blur-md border border-indigo-100/80 p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
          <CardTitle className="text-sm font-extrabold text-[#0F172A] flex items-center gap-2 pb-4 border-b border-indigo-100/70">
            <Sparkles className="h-5 w-5 text-[#4F46E5]" />
            <span>Missing Core Skills &amp; Role-Targeted Recommendations</span>
          </CardTitle>
          <div className="mt-4 space-y-3">
            {report.recommendations.map((rec, idx) => (
              <div
                key={idx}
                className="p-4 border border-indigo-100/80 rounded-2xl bg-white/85 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0F172A] flex items-center gap-1.5">
                    {rec.severity === "critical" ? (
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5 text-[#4F46E5]" />
                    )}
                    {rec.title}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                      rec.severity === "critical"
                        ? "bg-rose-100/80 text-rose-600"
                        : "bg-indigo-50 text-indigo-600"
                    }`}
                  >
                    {rec.severity.toUpperCase()}
                  </span>
                </div>
                <p className="text-xs text-[#475569] leading-relaxed">{rec.explanation}</p>
                <div className="p-3 bg-indigo-50/55 border border-indigo-100 rounded-xl text-xs font-medium text-[#0F172A]">
                  <strong className="text-[#4F46E5]">Actionable Correction:</strong> {rec.correction}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* 5. Role Readiness Action Plan */}
      {report.actionPlan.length > 0 && (
        <Card className="rounded-[20px] bg-white/90 backdrop-blur-md border border-indigo-100/80 p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
          <CardTitle className="text-sm font-extrabold text-[#0F172A] flex items-center gap-2 pb-4 border-b border-indigo-100/70">
            <CheckCircle2 className="h-5 w-5 text-[#4F46E5]" />
            <span>Role Readiness Action Plan</span>
          </CardTitle>
          <div className="mt-4 space-y-3">
            {report.actionPlan.map((step) => (
              <div
                key={step.step}
                className="flex items-start gap-3.5 p-3.5 rounded-2xl border border-indigo-100/75 bg-white/85"
              >
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#2563EB] to-[#A855F7] text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-xs">
                  {step.step}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-[#0F172A]">{step.title}</p>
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

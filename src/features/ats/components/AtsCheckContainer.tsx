"use client";

import { useState } from "react";
import {
  CheckCircle2,
  FileCheck2,
  FileText,
  Sparkles,
  Upload,
  AlertCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Button } from "@/components/ui/Button";
import { ProgressRing } from "@/components/ui/ProgressRing";
import { RisingBarsWatermark } from "@/components/ui/ReferenceIllustrations";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { cn } from "@/lib/cn";

export function AtsCheckContainer() {
  const user = useWorkspaceStore((s) => s.user);
  const atsHistory = useWorkspaceStore((s) => s.atsHistory);
  const addAtsScan = useWorkspaceStore((s) => s.addAtsScan);

  const [mode, setMode] = useState<"General" | "Role-Based">("Role-Based");
  const [resumeText, setResumeText] = useState(
    "Full Stack Developer experienced with React, Next.js, TypeScript, Node.js, PostgreSQL, REST APIs, and Tailwind CSS. Built scalable SaaS dashboards serving 12K+ users with 40% faster page loads.",
  );
  const [jdText, setJdText] = useState(
    "Looking for a Full Stack Developer skilled in React, Next.js, TypeScript, PostgreSQL, Redis Caching, Docker, and CI/CD Pipelines.",
  );
  const [selectedScanId, setSelectedScanId] = useState<string>(atsHistory[0]?.id ?? "");

  const latestScan =
    atsHistory.find((s) => s.id === selectedScanId) ?? atsHistory[0];

  const handleAnalyze = () => {
    const lower = resumeText.toLowerCase();
    const keywords = [
      "React",
      "Next.js",
      "TypeScript",
      "Node.js",
      "PostgreSQL",
      "Tailwind CSS",
      "REST API",
      "Redis Caching",
      "Docker",
      "CI/CD",
    ];
    const matched = keywords.filter((k) => lower.includes(k.toLowerCase().split(" ")[0]));
    const missing = keywords.filter((k) => !matched.includes(k));
    const score = Math.min(98, Math.max(58, Math.round((matched.length / keywords.length) * 100) + 18));

    const nextScan = {
      id: `ats-${Date.now()}`,
      fileName: `${user.name}_Resume_${new Date().getFullYear()}.pdf`,
      mode,
      targetRole: user.targetRole,
      score,
      matchedKeywords: matched,
      missingKeywords: missing,
      createdAt: "Just now",
    };
    addAtsScan(nextScan);
    setSelectedScanId(nextScan.id);
    toast.success(`ATS Diagnostic complete: ${score}/100!`);
  };

  return (
    <PageWrapper
      breadcrumbs={[
        { label: "Resume & Jobs", href: "/resume" },
        { label: "Resume ATS Analyzer" },
      ]}
      title={
        <span className="inline-flex items-center gap-2.5">
          <FileCheck2 className="h-7 w-7 text-[#4F46E5]" />
          <span>AI ATS Resume Analyzer</span>
        </span>
      }
      subtitle="Dual-Mode parser compatibility scoring, keyword gap diagnostics, and role alignment benchmarking."
      actions={
        <div className="inline-flex rounded-full border border-white/95 bg-white/90 p-1 shadow-xs">
          {(["General", "Role-Based"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={cn(
                "rounded-full px-4 py-1.5 text-xs font-bold transition",
                mode === m
                  ? "bg-gradient-to-r from-[#3B82F6] via-[#6366F1] to-[#A855F7] text-white"
                  : "text-[#4B5578]",
              )}
            >
              {m} Check
            </button>
          ))}
        </div>
      }
    >
      {/* Top 2-Card Score & Diagnostic Hero */}
      {latestScan && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <section className="cs-hero-card relative overflow-hidden lg:col-span-5 flex items-center gap-6 p-6">
            <RisingBarsWatermark className="absolute right-3 bottom-2 h-24 w-32" />
            <ProgressRing
              value={latestScan.score}
              size={130}
              strokeWidth={11}
              openBottom
              label={`${latestScan.score}%`}
              valueClassName="text-[28px]"
            />
            <div className="z-10">
              <p className="text-xs font-bold uppercase tracking-wider text-[#6D28D9]">
                {latestScan.mode} ATS Score
              </p>
              <p className="mt-1 text-lg font-extrabold text-[#11183F]">{latestScan.fileName}</p>
              <span
                className={cn(
                  "mt-2 inline-flex rounded-full px-3 py-0.5 text-xs font-bold",
                  latestScan.score >= 75
                    ? "bg-[#E6F9F0] text-[#059669]"
                    : "bg-[#FEECEF] text-[#E11D48]",
                )}
              >
                {latestScan.score >= 75 ? "Strong Parser Fit" : "Needs Optimization"}
              </span>
            </div>
          </section>

          <section className="cs-frosted-card lg:col-span-7 p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <h3 className="flex items-center gap-1.5 text-xs font-extrabold text-[#059669] mb-2.5">
                <CheckCircle2 className="h-4 w-4" />
                <span>Matched Keywords ({latestScan.matchedKeywords.length})</span>
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {latestScan.matchedKeywords.map((kw) => (
                  <span
                    key={kw}
                    className="rounded-full bg-[#E6F9F0] px-3 py-1 text-[11px] font-bold text-[#059669]"
                  >
                    {kw}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h3 className="flex items-center gap-1.5 text-xs font-extrabold text-[#E11D48] mb-2.5">
                <AlertCircle className="h-4 w-4" />
                <span>Missing Priority Terms ({latestScan.missingKeywords.length})</span>
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {latestScan.missingKeywords.map((kw) => (
                  <span
                    key={kw}
                    className="rounded-full bg-[#FEECEF] px-3 py-1 text-[11px] font-bold text-[#E11D48]"
                  >
                    {kw}
                  </span>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Upload / Paste Scanner Workbench */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="cs-frosted-card lg:col-span-8 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-[15.5px] font-extrabold text-[#11183F]">
              <Upload className="h-4 w-4 text-[#4F46E5]" />
              <span>Run Fresh ATS Scan (PDF · DOCX · TXT ≤ 10 MB)</span>
            </h2>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#4B5578] mb-1.5">
              Extracted / Pasted Resume Text
            </label>
            <textarea
              rows={4}
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              className="w-full rounded-2xl border border-[#E4E9F7] bg-[#FAFBFF] p-3.5 text-xs font-medium text-[#11183F] focus:border-[#6366F1] focus:outline-none"
            />
          </div>

          {mode === "Role-Based" && (
            <div>
              <label className="block text-xs font-bold text-[#4B5578] mb-1.5">
                Target Job Description (JD)
              </label>
              <textarea
                rows={3}
                value={jdText}
                onChange={(e) => setJdText(e.target.value)}
                className="w-full rounded-2xl border border-[#E4E9F7] bg-[#FAFBFF] p-3.5 text-xs font-medium text-[#11183F] focus:border-[#6366F1] focus:outline-none"
              />
            </div>
          )}

          <div className="flex justify-end">
            <Button variant="gradient" onClick={handleAnalyze}>
              <Sparkles className="h-4 w-4" />
              <span>Run {mode} ATS Diagnostic</span>
            </Button>
          </div>
        </section>

        <section className="cs-frosted-card lg:col-span-4 p-5 space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#11183F]">
            <FileText className="h-4 w-4 text-[#6366F1]" />
            <span>Recent Scan History</span>
          </h3>
          <div className="space-y-2">
            {atsHistory.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedScanId(item.id)}
                className={cn(
                  "flex w-full items-center justify-between rounded-2xl border p-3 text-left transition",
                  latestScan?.id === item.id
                    ? "border-[#B794F6] bg-[#F5F0FF]"
                    : "border-[#E8ECFA] bg-white hover:bg-[#F7F9FF]",
                )}
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[#11183F]">{item.fileName}</p>
                  <p className="text-[11px] font-medium text-[#6B7599]">
                    {item.mode} · {item.createdAt}
                  </p>
                </div>
                <span className="cs-tabular rounded-full bg-[#EEF4FF] px-2.5 py-1 text-xs font-extrabold text-[#4F46E5]">
                  {item.score}%
                </span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </PageWrapper>
  );
}

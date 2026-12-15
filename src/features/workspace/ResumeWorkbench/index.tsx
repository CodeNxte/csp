"use client";

import { useState } from "react";
import { ShieldCheck, PenTool, Video, FileText, Sparkles } from "lucide-react";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { AtsCheckContainer } from "@/features/ats/components/AtsCheckContainer";
import ContentStudio from "@/features/builds/ContentStudio/index";
import ResumeInterviewContent from "@/features/workspace/InterviewStudio/components/ResumeInterviewContent";
import { cn } from "@/lib/cn";

type ResumeTab = "ats" | "content" | "interview";

const RESUME_TABS: Array<{
  id: ResumeTab;
  label: string;
  desc: string;
  icon: typeof ShieldCheck;
}> = [
  { id: "ats", label: "ATS Resume Scanner", desc: "General & Role-Based fit", icon: ShieldCheck },
  { id: "content", label: "AI Content Studio", desc: "Metric bullets & cover letters", icon: PenTool },
  { id: "interview", label: "Resume Interview Prep", desc: "CV-grounded voice mock", icon: Video },
];

export default function ResumeWorkbench() {
  const [activeTab, setActiveTab] = useState<ResumeTab>("ats");

  return (
    <PageWrapper
      title={
        <span className="inline-flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white shadow-md shadow-indigo-500/25">
            <FileText className="h-5 w-5" />
          </span>
          <span>Resume Workbench</span>
        </span>
      }
      subtitle="Scan resumes directly against ATS parsers, draft quantified bullets, or rehearse resume-grounded interviews—all in one place."
      breadcrumbs={[
        { label: "Resume & Jobs", href: "/ats-check" },
        { label: "Resume Workbench" },
      ]}
      actions={
        <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-100 bg-indigo-50/85 px-3.5 py-1.5 text-xs font-bold text-indigo-700 shadow-2xs">
          <Sparkles className="h-3.5 w-3.5 text-[#6366F1]" aria-hidden />
          Unified Resume Suite
        </span>
      }
      tabs={
        <div
          className="inline-flex flex-wrap items-center gap-1 rounded-full border border-indigo-100/80 bg-white/85 backdrop-blur-md p-1.5 shadow-xs"
          role="tablist"
          aria-label="Resume workbench tools"
        >
          {RESUME_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-all cursor-pointer",
                  active
                    ? "bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white shadow-sm"
                    : "text-[#475569] hover:bg-indigo-50/70 hover:text-indigo-700",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      }
    >
      {activeTab === "ats" && <AtsCheckContainer embedded />}
      {activeTab === "content" && <ContentStudio embedded />}
      {activeTab === "interview" && <ResumeInterviewContent />}
    </PageWrapper>
  );
}

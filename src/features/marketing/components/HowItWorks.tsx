import React from "react";
import { FileCheck2, Gauge, Video } from "lucide-react";
import { BENTO_CARD_CLASS } from "@/features/marketing/data/site";

const STEPS = [
  {
    step: "Stage 01",
    title: "Baseline Diagnostic",
    detail: "Scan your resume against ATS rules, benchmark quantitative/logical aptitude, and establish your starting CareerScore.",
    icon: FileCheck2,
  },
  {
    step: "Stage 02",
    title: "Targeted AI Drills",
    detail: "Complete 30-mark Skill Engine assessments, Practice Speaking Mocks, and refine weak resume bullets inside the workbench.",
    icon: Video,
  },
  {
    step: "Stage 03",
    title: "Interview-Ready Telemetry",
    detail: "Pass 50-mark Final Role Exams, rehearse live AI mock interviews, and share a verified CareerScore readiness card.",
    icon: Gauge,
  },
];

export function HowItWorks() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {STEPS.map((s) => {
        const Icon = s.icon;
        return (
          <div key={s.step} className={BENTO_CARD_CLASS}>
            <div className="flex items-center justify-between mb-4">
              <span className="rounded-full bg-[#EAF3FF] px-3 py-1 text-xs font-bold text-[#3185F6]">
                {s.step}
              </span>
              <div className="h-10 w-10 rounded-xl bg-[#F0EBFF] text-[#7138E8] flex items-center justify-center">
                <Icon className="h-5 w-5" />
              </div>
            </div>
            <h3 className="text-lg font-extrabold text-[#111B55]">{s.title}</h3>
            <p className="mt-2 text-sm text-[#68739B] leading-relaxed">{s.detail}</p>
          </div>
        );
      })}
    </div>
  );
}

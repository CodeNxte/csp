"use client";

import { useState } from "react";
import { Copy, Sparkles } from "lucide-react";
import toast from "react-hot-toast";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Button } from "@/components/ui/Button";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { cn } from "@/lib/cn";

export default function ContentStudio() {
  const user = useWorkspaceStore((s) => s.user);
  const [docType, setDocType] = useState<"Cover Letter" | "Resume Bullets" | "LinkedIn Pitch">(
    "Cover Letter",
  );
  const [company, setCompany] = useState("CodeNxte Engineering");
  const [output, setOutput] = useState(
    `Dear Hiring Team at CodeNxte Engineering,\n\nAs a ${user.targetRole} specializing in React, Next.js, TypeScript, and PostgreSQL, I build production web applications focused on reliability and measurable user impact. I would love to bring my full-stack engineering background to your product team.\n\nBest regards,\n${user.fullName}`,
  );

  const generateDraft = () => {
    if (docType === "Resume Bullets") {
      setOutput(
        `• Architected full-stack ${user.targetRole} workflows for ${company} using TypeScript and Next.js, reducing P95 load latency by 38%.\n• Automated end-to-end ATS validation and CI/CD pipelines across 20+ production routes.\n• Collaborated across design and backend teams to ship accessible frosted Bento interfaces.`,
      );
    } else if (docType === "LinkedIn Pitch") {
      setOutput(
        `Hi! I'm ${user.fullName}, a ${user.targetRole} with verified skills in ${user.skills
          .slice(0, 4)
          .map((s) => s.name)
          .join(", ")}. I'm excited about the engineering work at ${company} and would love to connect about upcoming opportunities.`,
      );
    } else {
      setOutput(
        `Dear ${company} Team,\n\nI am writing to apply for the ${user.targetRole} opening. Over recent projects I have delivered full-stack TypeScript and PostgreSQL systems, achieved an 88% ATS readiness score, and built measurable product improvements. I look forward to discussing how I can contribute.\n\nWarm regards,\n${user.fullName}`,
      );
    }
    toast.success(`Generated ${docType} for ${company}`);
  };

  return (
    <PageWrapper
      breadcrumbs={[
        { label: "Resume & Jobs", href: "/resume" },
        { label: "AI Content Studio" },
      ]}
      title={
        <span className="inline-flex items-center gap-2.5">
          <Sparkles className="h-7 w-7 text-[#7C3AED]" />
          <span>AI Content Studio</span>
        </span>
      }
      subtitle="Generate metric-driven resume bullets, tailored cover letters, and recruiter outreach."
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="cs-frosted-card lg:col-span-5 p-6 space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {(["Cover Letter", "Resume Bullets", "LinkedIn Pitch"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setDocType(t)}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-xs font-bold transition",
                  docType === t
                    ? "bg-gradient-to-r from-[#3B82F6] via-[#6366F1] to-[#A855F7] text-white"
                    : "bg-[#F3EEFF] text-[#5B21B6]",
                )}
              >
                {t}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-bold text-[#4B5578] mb-1">Target Company</label>
            <input
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="w-full rounded-xl border border-[#E4E9F7] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#11183F] focus:border-[#6366F1] focus:outline-none"
            />
          </div>

          <Button variant="gradient" className="w-full" onClick={generateDraft}>
            <Sparkles className="h-4 w-4" />
            <span>Generate {docType}</span>
          </Button>
        </section>

        <section className="cs-frosted-card lg:col-span-7 p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-[#11183F]">Generated Output</h2>
            <Button
              variant="secondary"
              size="sm"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(output);
                } catch {}
                toast.success("Copied to clipboard!");
              }}
            >
              <Copy className="h-3.5 w-3.5" />
              <span>Copy</span>
            </Button>
          </div>
          <textarea
            rows={9}
            value={output}
            onChange={(e) => setOutput(e.target.value)}
            className="w-full rounded-2xl border border-[#E4E9F7] bg-[#FAFBFF] p-4 text-xs font-medium leading-relaxed text-[#11183F] focus:border-[#6366F1] focus:outline-none"
          />
        </section>
      </div>
    </PageWrapper>
  );
}

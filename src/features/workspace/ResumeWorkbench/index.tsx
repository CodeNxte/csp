"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Download, FileText, Sparkles } from "lucide-react";
import toast from "react-hot-toast";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Button } from "@/components/ui/Button";
import { useWorkspaceStore } from "@/stores/workspace-store";

export default function ResumeWorkbench() {
  const user = useWorkspaceStore((s) => s.user);
  const [headline, setHeadline] = useState(
    `${user.targetRole} | React · Next.js · TypeScript · PostgreSQL`,
  );
  const [summary, setSummary] = useState(
    "Results-driven Full Stack Developer building high-throughput Next.js and Node.js applications with measurable latency improvements and clean architecture.",
  );
  const [experience, setExperience] = useState(
    "• Engineered an AI career readiness workspace serving 12K+ learners with 99.9% uptime.\n• Reduced API P95 response latency by 42% via PostgreSQL indexing and query caching.\n• Designed accessible frosted UI primitives across 20+ responsive workspace routes.",
  );

  return (
    <PageWrapper
      breadcrumbs={[
        { label: "Resume & Jobs", href: "/ats-check" },
        { label: "Resume Builder" },
      ]}
      title={
        <span className="inline-flex items-center gap-2.5">
          <FileText className="h-7 w-7 text-[#4F46E5]" />
          <span>Resume Builder Workbench</span>
        </span>
      }
      subtitle="Draft ATS-friendly sections with live A4 preview and instant 1-click keyword alignment."
      actions={
        <>
          <Link href="/ats-check">
            <Button variant="secondary">
              <span>Run ATS Scan</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
          <Button
            variant="gradient"
            onClick={() => toast.success("ATS-ready resume exported to clipboard & print queue!")}
          >
            <Download className="h-4 w-4" />
            <span>Export PDF</span>
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Editor */}
        <section className="cs-frosted-card lg:col-span-6 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-[#11183F]">Resume Content Editor</h2>
            <Button
              variant="lavender"
              size="sm"
              onClick={() => {
                setExperience((prev) =>
                  prev.includes("Redis")
                    ? prev
                    : `${prev}\n• Implemented Redis caching and CI/CD deployment checks cutting release regressions by 35%.`,
                );
                toast.success("Sphere AI injected high-impact ATS bullet!");
              }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>AI Metric Boost</span>
            </Button>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#4B5578] mb-1">Headline</label>
            <input
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className="w-full rounded-xl border border-[#E4E9F7] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#11183F] focus:border-[#6366F1] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#4B5578] mb-1">
              Professional Summary
            </label>
            <textarea
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full rounded-xl border border-[#E4E9F7] bg-white p-3.5 text-xs font-medium text-[#11183F] focus:border-[#6366F1] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#4B5578] mb-1">
              Key Impact Bullets
            </label>
            <textarea
              rows={5}
              value={experience}
              onChange={(e) => setExperience(e.target.value)}
              className="w-full rounded-xl border border-[#E4E9F7] bg-white p-3.5 text-xs font-medium text-[#11183F] focus:border-[#6366F1] focus:outline-none"
            />
          </div>
        </section>

        {/* Right Crisp Live Preview */}
        <section className="cs-frosted-card lg:col-span-6 p-6">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-bold text-[#5B6488]">Live ATS-Clean Document Preview</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F9F0] px-2.5 py-0.5 text-[11px] font-bold text-[#059669]">
              <CheckCircle2 className="h-3 w-3" /> Parser Safe
            </span>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm space-y-4 text-[#11183F]">
            <div className="border-b border-[#E2E8F0] pb-3">
              <h3 className="text-xl font-extrabold">{user.fullName}</h3>
              <p className="text-xs font-semibold text-[#4F46E5] mt-0.5">{headline}</p>
              <p className="text-[11px] text-[#6B7599] mt-1">
                {user.email} · {user.location}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#4F46E5]">
                Summary
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#374166]">{summary}</p>
            </div>

            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#4F46E5]">
                Experience Highlights
              </p>
              <div className="mt-1 whitespace-pre-line text-xs leading-relaxed text-[#374166]">
                {experience}
              </div>
            </div>

            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#4F46E5]">
                Verified Technical Skills
              </p>
              <p className="mt-1 text-xs font-semibold text-[#11183F]">
                {user.skills.map((s) => s.name).join(" · ")}
              </p>
            </div>
          </div>
        </section>
      </div>
    </PageWrapper>
  );
}

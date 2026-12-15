import type { Metadata } from "next";
import Link from "next/link";
import { Compass, ShieldCheck } from "lucide-react";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { RoleExplorer } from "@/features/explorers/components/role-explorer";

export const metadata: Metadata = {
  title: "Role & Job Matching - CareerSphereAI",
  description:
    "Explore career roles, view real-time skill match scores against your assessments, and uncover required competencies.",
};

export default function RoleExplorerPage() {
  return (
    <PageWrapper
      title={
        <span className="inline-flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white shadow-md shadow-indigo-500/25">
            <Compass className="h-5 w-5" />
          </span>
          <span>Role &amp; Job Matching</span>
        </span>
      }
      subtitle="Explore verified career roles, evaluate real-time skill fit scores, and benchmark resume readiness."
      breadcrumbs={[
        { label: "Resume & Jobs", href: "/resume" },
        { label: "Role & Job Matching" },
      ]}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/ats-check?tab=role_based"
            className="inline-flex items-center gap-1.5 rounded-full bg-white/90 border border-indigo-100 px-4 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50/70 shadow-xs transition-all"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#4F46E5]" />
            Role ATS Benchmark
          </Link>
        </div>
      }
    >
      <div className="w-full space-y-6">
        <RoleExplorer />
      </div>
    </PageWrapper>
  );
}

"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Compass, Layers, ShieldCheck } from "lucide-react";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Tabs } from "@/components/ui/Tabs";
import { RoleExplorer } from "@/features/explorers/components/role-explorer";
import { SkillExplorer } from "@/features/explorers/components/skill-explorer";

export function ExplorersContainer() {
  const [tab, setTab] = useState("roles");

  return (
    <PageWrapper
      title="Role & Skill Matching"
      subtitle="Explore IT career roles with real-time skill overlap scores, plus inspect prerequisites across the full skills directory."
      icon={<Compass className="h-5 w-5" />}
      breadcrumbs={[
        { label: "Resume & Jobs", href: "/resume" },
        { label: "Role & Job Matching" },
      ]}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Tabs
            tabs={[
              { id: "roles", label: "IT Role Matcher", icon: <Compass className="h-3.5 w-3.5" /> },
              { id: "skills", label: "Skills Explorer", icon: <Layers className="h-3.5 w-3.5" /> },
            ]}
            activeId={tab}
            onChange={setTab}
          />
          <Link
            href="/ats-check?tab=role_based"
            className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#E1E5F5] px-4 h-9 text-xs font-semibold text-[#3185F6] hover:bg-[#EAF3FF]/60 transition-all whitespace-nowrap"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Role ATS Benchmark</span>
          </Link>
        </div>
      }
    >
      {tab === "roles" ? <RoleExplorer /> : <SkillExplorer />}
    </PageWrapper>
  );
}

export default ExplorersContainer;

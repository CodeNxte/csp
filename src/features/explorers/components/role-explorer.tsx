"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Bookmark, CheckCircle2, Search } from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/Button";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { cn } from "@/lib/cn";

const ROLE_CATALOG = [
  {
    title: "Full Stack Developer",
    category: "Engineering",
    match: 88,
    salary: "₹10L – ₹24L / yr",
    skills: ["React", "Next.js", "TypeScript", "Node.js", "PostgreSQL"],
  },
  {
    title: "Frontend Developer",
    category: "Engineering",
    match: 92,
    salary: "₹8L – ₹20L / yr",
    skills: ["React", "TypeScript", "Tailwind CSS", "Web Performance"],
  },
  {
    title: "Backend Developer",
    category: "Engineering",
    match: 76,
    salary: "₹10L – ₹25L / yr",
    skills: ["Node.js", "PostgreSQL", "Redis", "API Security", "Docker"],
  },
  {
    title: "AI / ML Engineer",
    category: "Applied AI",
    match: 68,
    salary: "₹14L – ₹32L / yr",
    skills: ["Python", "RAG", "LLM APIs", "Vector Search", "Evaluation"],
  },
  {
    title: "Data Analyst",
    category: "Data",
    match: 71,
    salary: "₹7L – ₹16L / yr",
    skills: ["SQL", "Python", "Statistics", "Power BI", "Data Modeling"],
  },
  {
    title: "Cloud Engineer",
    category: "Infrastructure",
    match: 64,
    salary: "₹11L – ₹26L / yr",
    skills: ["AWS", "Docker", "Kubernetes", "Terraform", "CI/CD"],
  },
];

export function RoleExplorer() {
  const savedRoles = useWorkspaceStore((s) => s.savedRoles);
  const toggleSavedRole = useWorkspaceStore((s) => s.toggleSavedRole);
  const updateProfile = useWorkspaceStore((s) => s.updateProfile);

  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<"all" | "best" | "saved">("all");

  const filtered = ROLE_CATALOG.filter((r) => {
    if (tab === "best" && r.match < 80) return false;
    if (tab === "saved" && !savedRoles.includes(r.title)) return false;
    if (
      query.trim() &&
      !r.title.toLowerCase().includes(query.toLowerCase()) &&
      !r.skills.some((s) => s.toLowerCase().includes(query.toLowerCase()))
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-full border border-white/95 bg-white/88 p-1 shadow-xs">
          {(
            [
              { id: "all", label: "All Roles" },
              { id: "best", label: "Best Matches (80%+)" },
              { id: "saved", label: `Saved (${savedRoles.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                "rounded-full px-4 py-1.5 text-xs font-bold transition",
                tab === t.id
                  ? "bg-gradient-to-r from-[#3B82F6] via-[#6366F1] to-[#A855F7] text-white"
                  : "text-[#4B5578]",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex h-10 w-full sm:w-72 items-center gap-2 rounded-full border border-white/95 bg-white/90 px-4 shadow-xs">
          <Search className="h-4 w-4 text-[#6B7599]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter roles or skills..."
            aria-label="Filter roles or skills"
            className="w-full bg-transparent text-xs font-medium text-[#11183F] placeholder:text-[#7C86A8] focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((role) => {
          const isSaved = savedRoles.includes(role.title);
          return (
            <div key={role.title} className="cs-frosted-card flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-bold text-[#6D28D9]">{role.category}</span>
                    <h3 className="text-[16px] font-extrabold text-[#11183F]">{role.title}</h3>
                  </div>
                  <span className="cs-tabular rounded-full bg-gradient-to-r from-[#3B82F6] to-[#A855F7] px-3 py-1 text-xs font-extrabold text-white">
                    {role.match}% Fit
                  </span>
                </div>

                <p className="mt-1 text-xs font-semibold text-[#059669]">{role.salary}</p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {role.skills.map((s) => (
                    <span
                      key={s}
                      className="rounded-full bg-[#F3F6FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#374166]"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex items-center gap-2">
                <Button
                  variant="gradient"
                  size="sm"
                  className="flex-1"
                  onClick={() => {
                    updateProfile({ targetRole: role.title });
                    toast.success(`Target role set to ${role.title}`);
                  }}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Set Target Role</span>
                </Button>
                <button
                  type="button"
                  aria-label={`Save ${role.title}`}
                  onClick={() => toggleSavedRole(role.title)}
                  className={cn(
                    "inline-flex h-9 w-9 items-center justify-center rounded-full border transition",
                    isSaved
                      ? "border-[#C4B5FD] bg-[#F3EEFF] text-[#6D28D9]"
                      : "border-[#E4E9F7] bg-white text-[#5B6488]",
                  )}
                >
                  <Bookmark className={cn("h-4 w-4", isSaved && "fill-current")} />
                </button>
                <Link
                  href="/ats-check"
                  aria-label={`Benchmark ${role.title} ATS`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E4E9F7] bg-white text-[#4F46E5] hover:bg-[#F3F6FF]"
                >
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

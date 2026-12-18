"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Compass, Search, Sparkles } from "lucide-react";
import toast from "react-hot-toast";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { LinearProgress } from "@/components/ui/Progress";
import { Modal } from "@/components/ui/Modal";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { apiFetch } from "@/lib/http";
import { skillService } from "@/services/api";

interface MatchedRole {
  id: number;
  title: string;
  category: string;
  description: string;
  experienceLevel: string;
  fitScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  essentialSkills: string[];
  isTargetRole?: boolean;
}

export function RoleExplorer() {
  const [roles, setRoles] = useState<MatchedRole[]>([]);
  const [targetRole, setTargetRole] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [selected, setSelected] = useState<MatchedRole | null>(null);
  const [switching, setSwitching] = useState(false);

  useEffect(() => {
    let active = true;
    apiFetch<{ targetRole?: string; roles: MatchedRole[] }>("/api/roles/match")
      .then((res) => {
        if (!active) return;
        const list = res.roles || [];
        setRoles(list);
        const activeTarget = res.targetRole || list.find((r) => r.isTargetRole)?.title || "";
        setTargetRole(activeTarget);
      })
      .catch(() => {
        toast.error("Could not load career role matches.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>(["All"]);
    roles.forEach((r) => {
      if (r.category) set.add(r.category);
    });
    return Array.from(set);
  }, [roles]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return roles.filter((r) => {
      const catOk = category === "All" || r.category === category;
      const qOk =
        !q ||
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.essentialSkills.some((s) => s.toLowerCase().includes(q));
      return catOk && qOk;
    });
  }, [roles, query, category]);

  const handleSetTargetRole = async (roleTitle: string) => {
    setSwitching(true);
    try {
      await skillService.setTargetRole(roleTitle);
      setTargetRole(roleTitle);
      toast.success(`Target role set to ${roleTitle}`);
      setSelected(null);
    } catch {
      toast.error("Could not update target role.");
    } finally {
      setSwitching(false);
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        <LoadingSkeleton className="h-56" />
        <LoadingSkeleton className="h-56" />
        <LoadingSkeleton className="h-56" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filter Toolbar */}
      <Card padding="md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="w-full md:max-w-sm">
            <Input
              placeholder="Search roles or skills (e.g. React, Cloud, AI)..."
              icon={<Search className="h-4 w-4" />}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {categories.slice(0, 6).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  category === cat
                    ? "bg-brand-gradient text-white shadow-sm"
                    : "bg-[#F5F6FF] text-[#68739B] hover:text-[#111B55] border border-[#E1E5F5]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Role Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((role) => {
          const isCurrent = targetRole.toLowerCase() === role.title.toLowerCase();
          return (
            <Card key={role.id} interactive className="flex flex-col justify-between" padding="md">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <Badge tone="blue">{role.category}</Badge>
                  <Badge tone={role.fitScore >= 70 ? "success" : role.fitScore >= 40 ? "purple" : "neutral"}>
                    {role.fitScore}% Fit
                  </Badge>
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-extrabold text-[#111B55]">{role.title}</h3>
                    {isCurrent && <Badge tone="pink">Active Target</Badge>}
                  </div>
                  <p className="text-xs text-[#68739B] mt-1 line-clamp-2">{role.description}</p>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#68739B]">Skill Overlap</span>
                    <span className="font-bold text-[#111B55] tabular-nums">
                      {role.matchedSkills.length}/{role.matchedSkills.length + role.missingSkills.length}
                    </span>
                  </div>
                  <LinearProgress value={role.fitScore} />
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {role.essentialSkills.slice(0, 4).map((sk) => (
                    <span
                      key={sk}
                      className="rounded-full bg-[#F5F6FF] border border-[#E1E5F5] px-2.5 py-0.5 text-[11px] font-semibold text-[#111B55]"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-[#E1E5F5] flex items-center justify-between gap-2">
                <Button size="sm" variant="outline" onClick={() => setSelected(role)}>
                  <Compass className="h-3.5 w-3.5" />
                  <span>Inspect Fit</span>
                </Button>
                <Link
                  href="/skills"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#3185F6] hover:underline whitespace-nowrap"
                >
                  <span>Roadmap</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Role Fit Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.title}
        subtitle={selected?.category}
        maxWidth="max-w-xl"
      >
        {selected && (
          <div className="space-y-5">
            <p className="text-sm text-[#68739B] leading-relaxed">{selected.description}</p>

            <div className="rounded-2xl bg-[#EAF3FF]/80 border border-[#3185F6]/20 p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-[#68739B]">Current Role Match</p>
                <p className="text-2xl font-extrabold text-[#111B55] tabular-nums">{selected.fitScore}%</p>
              </div>
              <Badge tone="blue">{selected.experienceLevel}</Badge>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0F8C61]">
                Matched Skills ({selected.matchedSkills.length})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {selected.matchedSkills.length === 0 ? (
                  <span className="text-xs text-[#68739B]">No verified matches yet.</span>
                ) : (
                  selected.matchedSkills.map((s) => (
                    <Badge key={s} tone="success">
                      <CheckCircle2 className="h-3 w-3" />
                      <span>{s}</span>
                    </Badge>
                  ))
                )}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#B45309]">
                Skills to Close ({selected.missingSkills.length})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {selected.missingSkills.slice(0, 10).map((s) => (
                  <Badge key={s} tone="warning">
                    {s}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#E1E5F5]">
              <Button variant="outline" onClick={() => setSelected(null)}>
                Close
              </Button>
              <Button loading={switching} onClick={() => handleSetTargetRole(selected.title)}>
                <Sparkles className="h-4 w-4" />
                <span>Set as Target Role</span>
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default RoleExplorer;

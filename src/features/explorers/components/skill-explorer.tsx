"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Compass, Layers, Search, Sparkles } from "lucide-react";
import toast from "react-hot-toast";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { apiFetch } from "@/lib/http";

interface ExplorerSkill {
  id: number;
  name: string;
  category: string;
  description: string;
  relatedRoles: string[];
  dependsOn: string[];
  questionTarget: number;
}

interface SkillDetailPayload {
  description?: string;
  levels?: Record<string, string[]>;
  prerequisites?: string[];
  resources?: Record<string, string> | null;
}

export function SkillExplorer() {
  const [skills, setSkills] = useState<ExplorerSkill[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [selected, setSelected] = useState<ExplorerSkill | null>(null);
  const [detail, setDetail] = useState<SkillDetailPayload | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  useEffect(() => {
    let active = true;
    apiFetch<{ skills: ExplorerSkill[]; categories: string[] }>("/api/explorers/skills")
      .then((res) => {
        if (!active) return;
        setSkills(res.skills || []);
        setCategories(res.categories || []);
      })
      .catch(() => {
        toast.error("Could not load skills catalog.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return skills.filter((s) => {
      const catOk = category === "all" || s.category.toLowerCase() === category.toLowerCase();
      const qOk =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.relatedRoles.some((r) => r.toLowerCase().includes(q));
      return catOk && qOk;
    });
  }, [skills, query, category]);

  const handleInspect = async (skill: ExplorerSkill) => {
    setSelected(skill);
    setDetail(null);
    setLoadingDetail(true);
    try {
      const res = await apiFetch<SkillDetailPayload>(
        `/api/data/skills/detail/${encodeURIComponent(skill.category)}/${encodeURIComponent(skill.name)}`,
      );
      setDetail(res);
    } catch {
      setDetail(null);
    } finally {
      setLoadingDetail(false);
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        <LoadingSkeleton className="h-44" />
        <LoadingSkeleton className="h-44" />
        <LoadingSkeleton className="h-44" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card padding="md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="w-full md:max-w-sm">
            <Input
              placeholder="Search skills or roles (e.g. TypeScript, SQL, Docker)..."
              icon={<Search className="h-4 w-4" />}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCategory("all")}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                category === "all"
                  ? "bg-brand-gradient text-white shadow-sm"
                  : "bg-[#F5F6FF] text-[#68739B] hover:text-[#111B55] border border-[#E1E5F5]"
              }`}
            >
              All ({skills.length})
            </button>
            {categories.slice(0, 6).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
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

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((skill) => (
          <Card key={skill.id} interactive className="flex flex-col justify-between" padding="md">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <Badge tone="purple">{skill.category}</Badge>
                <span className="text-[11px] font-bold text-[#68739B]">
                  {skill.questionTarget || 50}+ Questions
                </span>
              </div>
              <div>
                <h3 className="text-base font-extrabold text-[#111B55]">{skill.name}</h3>
                <p className="text-xs text-[#68739B] mt-1 line-clamp-2">
                  {skill.description || `Master ${skill.name} concepts, patterns, and interview scenarios.`}
                </p>
              </div>
              {skill.relatedRoles.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {skill.relatedRoles.slice(0, 3).map((r) => (
                    <span
                      key={r}
                      className="rounded-full bg-[#F5F6FF] border border-[#E1E5F5] px-2.5 py-0.5 text-[11px] font-semibold text-[#111B55]"
                    >
                      {r}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-5 pt-3 border-t border-[#E1E5F5] flex items-center justify-between gap-2">
              <Button size="sm" variant="outline" onClick={() => handleInspect(skill)}>
                <BookOpen className="h-3.5 w-3.5" />
                <span>Syllabus &amp; Prereqs</span>
              </Button>
              <Link
                href="/skills"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#3185F6] hover:underline whitespace-nowrap"
              >
                <span>Practice</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </Card>
        ))}
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.name}
        subtitle={selected?.category}
        maxWidth="max-w-xl"
      >
        {selected && (
          <div className="space-y-4">
            <p className="text-sm text-[#68739B] leading-relaxed">
              {detail?.description || selected.description || `Core competency guide for ${selected.name}.`}
            </p>

            {loadingDetail ? (
              <LoadingSkeleton className="h-28" />
            ) : (
              <>
                {(detail?.prerequisites?.length || selected.dependsOn.length) > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#68739B]">Prerequisites</p>
                    <div className="flex flex-wrap gap-1.5">
                      {(detail?.prerequisites?.length ? detail.prerequisites : selected.dependsOn).map((p) => (
                        <Badge key={p} tone="blue">{p}</Badge>
                      ))}
                    </div>
                  </div>
                )}

                {detail?.levels && Object.keys(detail.levels).length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#68739B]">Learning Topics</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {Object.entries(detail.levels).map(([lvl, topics]) => (
                        <div key={lvl} className="rounded-xl border border-[#E1E5F5] bg-[#F5F6FF]/65 p-3">
                          <p className="text-xs font-bold text-[#111B55] capitalize">{lvl}</p>
                          <p className="text-xs text-[#68739B] mt-1">{Array.isArray(topics) ? topics.join(", ") : ""}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selected.relatedRoles.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#68739B]">Target Career Roles</p>
                    <div className="flex flex-wrap gap-1.5">
                      {selected.relatedRoles.map((r) => (
                        <Badge key={r} tone="purple"><Compass className="h-3 w-3" /> {r}</Badge>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

            <div className="flex justify-end gap-2 pt-3 border-t border-[#E1E5F5]">
              <Button variant="outline" onClick={() => setSelected(null)}>Close</Button>
              <Link
                href="/skills"
                className="inline-flex items-center gap-1.5 rounded-full bg-brand-gradient px-4 py-2 text-xs font-semibold text-white"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Assess in Skill Engine</span>
              </Link>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default SkillExplorer;

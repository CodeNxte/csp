"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  Briefcase,
  CheckCircle2,
  Compass,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
} from "lucide-react";
import { GlobalLoader } from "@/components/shared/GlobalLoader";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { ProgressBar } from "@/components/ui/Progress";
import { skillEngineService } from "@/services/skillEngine.service";
import type { RoleMatchRecord } from "@/types";
import { EnhancedSearchBar } from "@/modules/explorers/EnhancedSearchBar";

type Role = {
  role: string;
  category: string;
  description: string | null;
  experience_level: string | null;
  normal_skills: string[];
  essential_skills: string[];
  advanced_skills: string[];
  recommended_stack: string[];
  tools: string[];
  core_topics: string[];
  languages: string[];
  frameworks_and_libraries: string[];
  certifications: string[];
};

type MatchTab = "all" | "matched" | "saved";

const SAVED_ROLES_KEY = "careersphere.savedRoles.v1";

function readSavedRoles(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(SAVED_ROLES_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function RoleExplorer({ onCount }: { onCount?: (n: number) => void }) {
  const [roles, setRoles] = useState<Role[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [category, setCategory] = useState("all");
  const [expFilter, setExpFilter] = useState("all");
  const [scoreFilter, setScoreFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [activeTab, setActiveTab] = useState<MatchTab>("all");
  const [savedRoles, setSavedRoles] = useState<string[]>(() => readSavedRoles());
  const [detailRole, setDetailRole] = useState<Role | null>(null);
  const [matchMap, setMatchMap] = useState<Record<string, RoleMatchRecord>>({});
  const [syncingMatches, setSyncingMatches] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchMatches = useCallback(async () => {
    const res = await skillEngineService.getRoleMatches();
    const map: Record<string, RoleMatchRecord> = {};
    for (const m of res?.roles ?? []) {
      map[m.title.toLowerCase()] = m;
    }
    return map;
  }, []);

  const handleRefreshMatches = useCallback(async () => {
    setSyncingMatches(true);
    try {
      setMatchMap(await fetchMatches());
    } catch {
      // Unauthenticated or empty skill evidence: keep catalog browsing uninterrupted
    } finally {
      setSyncingMatches(false);
    }
  }, [fetchMatches]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/explorers/roles");
        const body = await res.json();
        if (!active) return;
        setRoles(body.data?.roles || []);
        setCategories(body.data?.categories || []);
        onCount?.(body.data?.count ?? 0);
      } finally {
        if (active) setLoading(false);
      }
      try {
        const map = await fetchMatches();
        if (active) setMatchMap(map);
      } catch {
        // Ignore if empty skill evidence or unauthenticated
      }
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleSaveRole = (roleTitle: string) => {
    setSavedRoles((prev) => {
      const next = prev.includes(roleTitle)
        ? prev.filter((r) => r !== roleTitle)
        : [...prev, roleTitle];
      try {
        localStorage.setItem(SAVED_ROLES_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const experienceLevels = useMemo(
    () => Array.from(new Set(roles.map((r) => r.experience_level).filter((x): x is string => Boolean(x)))).sort(),
    [roles],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = roles.filter((r) => {
      const roleName = (r.role || (r as unknown as { title?: string }).title || "").toLowerCase();
      const match = matchMap[roleName];
      const score = match?.matchScore ?? 0;

      if (activeTab === "matched" && (!match || (score === 0 && !match.isTargetRole))) return false;
      if (activeTab === "saved" && !savedRoles.includes(r.role)) return false;
      if (category !== "all" && r.category !== category) return false;
      if (expFilter !== "all" && r.experience_level !== expFilter) return false;
      if (scoreFilter === "70+" && score < 70) return false;
      if (scoreFilter === "40+" && score < 40) return false;

      if (!q) return true;
      return (
        roleName.includes(q) ||
        (r.description || "").toLowerCase().includes(q) ||
        [
          ...(r.essential_skills || []),
          ...(r.normal_skills || []),
          ...(r.advanced_skills || []),
          ...(r.recommended_stack || []),
          ...(r.core_topics || []),
        ].some((s) => s.toLowerCase().includes(q))
      );
    });

    if (Object.keys(matchMap).length > 0) {
      return [...list].sort((a, b) => {
        const ma = matchMap[(a.role || "").toLowerCase()];
        const mb = matchMap[(b.role || "").toLowerCase()];
        if (ma?.isTargetRole && !mb?.isTargetRole) return -1;
        if (!ma?.isTargetRole && mb?.isTargetRole) return 1;
        return (mb?.matchScore ?? -1) - (ma?.matchScore ?? -1);
      });
    }
    return list;
  }, [roles, matchMap, activeTab, savedRoles, category, expFilter, scoreFilter, query]);

  if (loading) return <GlobalLoader variant="section" label="Loading roles & matches…" />;

  const detailMatch = detailRole ? matchMap[detailRole.role.toLowerCase()] : undefined;

  return (
    <div className="space-y-5">
      {/* Search, Segmented Tabs & Dropdown Filter Container */}
      <div className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap items-center gap-1 rounded-full border border-indigo-100 bg-indigo-50/75 p-1">
            {[
              { id: "all", label: `All Roles (${roles.length})` },
              { id: "matched", label: `Best Matches (${Object.keys(matchMap).length})` },
              { id: "saved", label: `Saved (${savedRoles.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as MatchTab)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                  activeTab === tab.id
                    ? "bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white shadow-xs"
                    : "text-[#475569] hover:text-indigo-700 hover:bg-white/70"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <Button
            type="button"
            size="sm"
            variant="gradient"
            onClick={() => void handleRefreshMatches()}
            disabled={syncingMatches}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncingMatches ? "animate-spin" : ""}`} />
            {syncingMatches ? "Syncing Matches..." : "Refresh Matches"}
          </Button>
        </div>

        <EnhancedSearchBar
          value={query}
          onChange={setQuery}
          placeholder="Search roles, descriptions, or technical competencies…"
          ariaLabel="Search roles"
          selects={[
            {
              value: category,
              onChange: setCategory,
              ariaLabel: "Filter by category",
              options: [{ value: "all", label: "All Categories" }, ...categories.map((c) => ({ value: c, label: c }))],
            },
            ...(experienceLevels.length > 0
              ? [
                  {
                    value: expFilter,
                    onChange: setExpFilter,
                    ariaLabel: "Filter by experience level",
                    options: [
                      { value: "all", label: "All Experience" },
                      ...experienceLevels.map((lvl) => ({ value: lvl, label: lvl })),
                    ],
                  },
                ]
              : []),
            {
              value: scoreFilter,
              onChange: setScoreFilter,
              ariaLabel: "Filter by match score",
              options: [
                { value: "all", label: "Any Match Score" },
                { value: "70+", label: "70%+ Match" },
                { value: "40+", label: "40%+ Match" },
              ],
            },
          ]}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title={activeTab === "saved" ? "No saved roles yet" : "No matching roles found"}
          description={
            activeTab === "saved"
              ? "Bookmark any role card to track its skill blueprint and ATS alignment here."
              : query || category !== "all" || expFilter !== "all" || scoreFilter !== "all"
              ? "Try clearing or adjusting your search query or dropdown filters."
              : "No roles are published yet."
          }
          action={
            (query || category !== "all" || expFilter !== "all" || scoreFilter !== "all" || activeTab !== "all") ? (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setQuery("");
                  setCategory("all");
                  setExpFilter("all");
                  setScoreFilter("all");
                  setActiveTab("all");
                }}
              >
                Reset Filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((r) => {
            const match = matchMap[r.role.toLowerCase()];
            const isSaved = savedRoles.includes(r.role);
            const matchPct = match?.matchScore ?? 0;

            return (
              <div
                key={r.role}
                className="rounded-2xl border border-indigo-100/80 bg-white/90 backdrop-blur-md p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)] transition-all hover:border-indigo-200 hover:shadow-[0_12px_32px_rgba(99,102,241,0.10)] flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  {/* Top Header Row: Circular Pastel Icon + Title + Match Score Pill */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="w-10 h-10 rounded-full bg-indigo-100/80 text-indigo-600 flex items-center justify-center shrink-0">
                        <Briefcase className="w-5 h-5" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-sm font-extrabold text-[#0F172A] leading-snug break-words">{r.role}</h3>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-semibold text-indigo-600">
                            {r.category}
                          </span>
                          {r.experience_level && (
                            <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-semibold text-[#2563EB]">
                              {r.experience_level}
                            </span>
                          )}
                          {match?.isTargetRole && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100/80 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                              <Target className="w-2.5 h-2.5" /> Target Role
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {match ? (
                      <span className="rounded-full bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] px-3 py-1 text-[11px] font-bold text-white shadow-xs shrink-0 tabular-nums">
                        {matchPct}% Match
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => toggleSaveRole(r.role)}
                        aria-label={isSaved ? "Remove bookmark" : "Save role"}
                        className={`w-8 h-8 rounded-full flex items-center justify-center border transition-colors cursor-pointer shrink-0 ${
                          isSaved
                            ? "border-indigo-300 bg-indigo-50 text-indigo-600"
                            : "border-indigo-100 bg-white text-slate-400 hover:text-indigo-600"
                        }`}
                      >
                        <Bookmark className={`w-3.5 h-3.5 ${isSaved ? "fill-current" : ""}`} />
                      </button>
                    )}
                  </div>

                  <p className="line-clamp-2 text-xs text-[#475569] leading-relaxed">
                    {r.description || "Comprehensive technical competency blueprint."}
                  </p>

                  {/* Fit Score Bar when match data exists */}
                  {match && (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-semibold">
                        <span className="text-[#64748B]">Skill Alignment</span>
                        <span className="text-indigo-700 tabular-nums">
                          {match.matchedEssentialCount}/{match.essentialCount || 1} core skills verified
                        </span>
                      </div>
                      <ProgressBar value={matchPct} size="sm" color="accent" />
                    </div>
                  )}

                  {/* Skill Match Pastel Pills */}
                  <div className="flex flex-wrap gap-1.5">
                    {match && match.matchedSkills.length > 0
                      ? match.matchedSkills.slice(0, 4).map((ms) => (
                          <span
                            key={ms.skill}
                            className="inline-flex items-center gap-1 rounded-full bg-emerald-100/80 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700"
                          >
                            <CheckCircle2 className="w-3 h-3" /> {ms.skill}
                          </span>
                        ))
                      : [...r.essential_skills, ...r.normal_skills].slice(0, 4).map((s) => (
                          <span
                            key={s}
                            className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-medium text-indigo-600"
                          >
                            {s}
                          </span>
                        ))}
                  </div>
                </div>

                {/* Bottom Action Pills */}
                <div className="flex items-center gap-2 pt-3 border-t border-indigo-100/70">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => setDetailRole(r)}
                    className="flex-1"
                  >
                    View Details
                  </Button>
                  <Link
                    href="/ats-check?tab=role_based"
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] px-3.5 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-500/20 hover:opacity-95 transition-opacity"
                  >
                    Tailor Resume →
                  </Link>
                  {match && (
                    <button
                      type="button"
                      onClick={() => toggleSaveRole(r.role)}
                      aria-label={isSaved ? "Remove bookmark" : "Save role"}
                      className={`w-8 h-8 rounded-full flex items-center justify-center border transition-colors cursor-pointer shrink-0 ${
                        isSaved
                          ? "border-indigo-300 bg-indigo-50 text-indigo-600"
                          : "border-indigo-100 bg-white text-slate-400 hover:text-indigo-600"
                      }`}
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${isSaved ? "fill-current" : ""}`} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Role Detail Blueprint Modal */}
      <Modal
        open={detailRole !== null}
        onClose={() => setDetailRole(null)}
        title={detailRole ? `${detailRole.role} — Skill Blueprint` : "Role Details"}
        size="xl"
      >
        {detailRole && (
          <div className="p-6 space-y-5">
            <div className="rounded-2xl border border-indigo-100/80 bg-gradient-to-br from-indigo-50/85 via-purple-50/70 to-white p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="w-11 h-11 rounded-full bg-gradient-to-br from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white flex items-center justify-center shadow-sm">
                    <Compass className="w-5 h-5" />
                  </span>
                  <div>
                    <h3 className="text-lg font-extrabold text-[#0F172A]">{detailRole.role}</h3>
                    <div className="flex flex-wrap items-center gap-2 mt-0.5">
                      <span className="rounded-full bg-indigo-100/80 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                        {detailRole.category}
                      </span>
                      {detailRole.experience_level && (
                        <span className="rounded-full bg-blue-100/80 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
                          {detailRole.experience_level}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {detailMatch && (
                  <span className="rounded-full bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] px-3.5 py-1 text-xs font-bold text-white shadow-xs tabular-nums">
                    {detailMatch.matchScore}% Profile Fit
                  </span>
                )}
              </div>

              <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                {detailRole.description || "Comprehensive technical competency blueprint."}
              </p>

              {detailMatch && detailMatch.matchedSkills.length > 0 && (
                <div className="pt-2 border-t border-indigo-100/70 space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" /> Verified Skills Matched From Assessments
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {detailMatch.matchedSkills.map((ms) => (
                      <span
                        key={ms.skill}
                        className="inline-flex items-center gap-1 rounded-full bg-emerald-100/80 px-3 py-1 text-xs font-semibold text-emerald-700"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> {ms.skill} ({ms.evidenceScore}%)
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[380px] overflow-y-auto pr-1">
              {[
                ["Essential Skills", detailRole.essential_skills],
                ["Normal Skills", detailRole.normal_skills],
                ["Advanced Skills", detailRole.advanced_skills],
                ["Recommended Stack", detailRole.recommended_stack],
                ["Tools", detailRole.tools],
                ["Core Topics", detailRole.core_topics],
                ["Languages", detailRole.languages],
                ["Frameworks", detailRole.frameworks_and_libraries],
                ["Certifications", detailRole.certifications],
              ].map(([title, items]) => (
                <div key={title as string} className="rounded-2xl bg-white/95 border border-indigo-100/80 p-3.5 shadow-2xs space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-extrabold text-[#0F172A]">{title as string}</p>
                    <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-600">
                      {(items as string[]).length}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(items as string[]).length > 0 ? (
                      (items as string[]).slice(0, 12).map((item) => (
                        <span
                          key={item}
                          className="rounded-full bg-indigo-50/75 px-2.5 py-0.5 text-[11px] font-medium text-[#475569]"
                        >
                          {item}
                        </span>
                      ))
                    ) : (
                      <span className="text-[11px] text-[#94A3B8]">Not specified</span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-indigo-100/70">
              <Button variant="secondary" size="sm" onClick={() => setDetailRole(null)}>
                Close
              </Button>
              <Link
                href="/ats-check?tab=role_based"
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] px-5 py-2 text-xs font-semibold text-white shadow-md shadow-indigo-500/25 hover:opacity-95 transition-opacity"
              >
                <ShieldCheck className="w-4 h-4" /> Check ATS Fit for This Role →
              </Link>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

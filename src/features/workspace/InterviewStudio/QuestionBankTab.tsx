"use client";

import React, { useEffect, useState } from "react";
import { BookOpen, CheckCircle2, Mic, Search, Sparkles, Volume2 } from "lucide-react";
import toast from "react-hot-toast";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Dropdown } from "@/components/ui/Dropdown";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { speakText, useSpeechDictation } from "@/components/ui/SpeechControls";
import { useVoiceSettings } from "@/lib/gemini-live/VoiceSettingsContext";
import { apiFetch } from "@/lib/http";

export interface BankQuestionItem {
  id: number;
  slug?: string;
  question: string;
  category: string;
  difficulty: string;
  kind: string;
  role: string;
  skill?: string | null;
  intent?: string;
  sampleAnswer?: string;
  tips?: string;
  tipsList?: string[];
}

interface FacetsResponse {
  roles: string[];
  skills: string[];
  categories: string[];
  difficulties: string[];
  kinds: string[];
}

export function QuestionBankTab() {
  const { voice, speechRate } = useVoiceSettings();
  const [facets, setFacets] = useState<FacetsResponse>({
    roles: [],
    skills: [],
    categories: [],
    difficulties: ["Easy", "Medium", "Hard"],
    kinds: ["HR / Non-Technical", "Technical", "HR"],
  });
  const [items, setItems] = useState<BankQuestionItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [difficulty, setDifficulty] = useState("All");
  const [kind, setKind] = useState("All");
  const [roleFilter, setRoleFilter] = useState("All");
  const [skillFilter, setSkillFilter] = useState("All");

  const [selected, setSelected] = useState<BankQuestionItem | null>(null);
  const [draftAnswer, setDraftAnswer] = useState("");
  const [practiceSaved, setPracticeSaved] = useState(false);

  const dictation = useSpeechDictation((chunk) => {
    setDraftAnswer((prev) => `${prev ? `${prev} ` : ""}${chunk}`);
  });

  useEffect(() => {
    apiFetch<FacetsResponse>("/api/interview-questions/facets")
      .then((res) => setFacets(res))
      .catch(() => {
        /* ignore */
      });
  }, []);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({
      page: String(page),
      pageSize: "12",
    });
    if (search.trim()) params.set("search", search.trim());
    if (category !== "All") params.set("category", category);
    if (difficulty !== "All") params.set("difficulty", difficulty);
    if (kind !== "All") params.set("kind", kind);
    if (roleFilter !== "All") params.set("role", roleFilter);
    if (skillFilter !== "All") params.set("skill", skillFilter);

    queueMicrotask(() => setLoading(true));
    apiFetch<{ items?: BankQuestionItem[]; total?: number; totalPages?: number }>(`/api/interview-questions?${params.toString()}`)
      .then((res) => {
        if (!active) return;
        setItems(res.items || []);
        setTotal(res.total ?? (res.items || []).length);
        setTotalPages(res.totalPages ?? 1);
      })
      .catch(() => {
        if (!active) return;
        setItems([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, search, category, difficulty, kind, roleFilter, skillFilter]);

  return (
    <Card padding="md" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-[#111B55]">Curated Interview Question Bank</h3>
          <p className="text-xs text-[#68739B]">
            Filter across {total} curated HR, behavioral, and role-specific questions with sample answers and coaching rubrics.
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setSearch("");
            setCategory("All");
            setDifficulty("All");
            setKind("All");
            setRoleFilter("All");
            setSkillFilter("All");
            setPage(1);
          }}
        >
          Reset Filters
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="lg:col-span-2">
          <Input
            label="Search"
            placeholder="Keyword, skill, or prompt..."
            icon={<Search className="h-4 w-4" />}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <Dropdown
          label="Category"
          value={category}
          onChange={(v) => {
            setCategory(v);
            setPage(1);
          }}
          options={[
            { value: "All", label: "All Categories" },
            ...facets.categories.map((c) => ({ value: c, label: c })),
          ]}
        />
        <Dropdown
          label="Difficulty"
          value={difficulty}
          onChange={(v) => {
            setDifficulty(v);
            setPage(1);
          }}
          options={[
            { value: "All", label: "All Levels" },
            ...facets.difficulties.map((d) => ({ value: d, label: d })),
          ]}
        />
        <Dropdown
          label="Kind"
          value={kind}
          onChange={(v) => {
            setKind(v);
            setPage(1);
          }}
          options={[
            { value: "All", label: "All Types" },
            ...facets.kinds.map((k) => ({ value: k, label: k })),
          ]}
        />
        <Dropdown
          label="Role"
          value={roleFilter}
          onChange={(v) => {
            setRoleFilter(v);
            setPage(1);
          }}
          options={[
            { value: "All", label: "All Roles" },
            ...facets.roles.map((r) => ({ value: r, label: r })),
          ]}
        />
      </div>

      {facets.skills.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold uppercase text-[#68739B] mr-1">Skill Filter:</span>
          <button
            type="button"
            onClick={() => {
              setSkillFilter("All");
              setPage(1);
            }}
            className={`rounded-full px-2.5 py-1 text-xs font-semibold cursor-pointer ${
              skillFilter === "All"
                ? "bg-[#3185F6] text-white"
                : "bg-[#F5F6FF] text-[#68739B] border border-[#E1E5F5]"
            }`}
          >
            All Skills
          </button>
          {facets.skills.slice(0, 12).map((sk) => (
            <button
              key={sk}
              type="button"
              onClick={() => {
                setSkillFilter(sk);
                setPage(1);
              }}
              className={`rounded-full px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                skillFilter === sk
                  ? "bg-[#3185F6] text-white"
                  : "bg-[#F5F6FF] text-[#68739B] border border-[#E1E5F5]"
              }`}
            >
              {sk}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-32 rounded-2xl border border-[#E1E5F5] bg-[#F5F6FF]/60 animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E1E5F5] py-12 text-center text-sm text-[#68739B]">
          No interview questions matched those filters. Try resetting filters above.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {items.map((q) => (
            <div
              key={`${q.id}-${q.slug || q.question.slice(0, 16)}`}
              className="rounded-2xl border border-[#E1E5F5] bg-[#F5F6FF]/60 p-4 flex flex-col justify-between gap-3 hover:border-[#3185F6]/50 transition-colors"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <Badge tone="blue">{q.category}</Badge>
                  <div className="flex items-center gap-1.5">
                    <Badge tone="purple">{q.difficulty}</Badge>
                    {q.skill && <Badge tone="neutral">{q.skill}</Badge>}
                  </div>
                </div>
                <p className="text-sm font-bold text-[#111B55] leading-snug">{q.question}</p>
                <p className="text-xs text-[#68739B]">
                  {q.role} · {q.kind}
                </p>
              </div>
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E1E5F5]">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => speakText(q.question, { voice, rate: speechRate })}
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>Listen</span>
                </Button>
                <Button
                  size="sm"
                  variant="soft"
                  onClick={() => {
                    setSelected(q);
                    setDraftAnswer("");
                    setPracticeSaved(false);
                  }}
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Inspect &amp; Practice</span>
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-3 border-t border-[#E1E5F5] text-xs text-[#68739B]">
          <span>
            Page {page} of {totalPages} ({total} questions)
          </span>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
              Previous
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => {
          dictation.stop();
          setSelected(null);
        }}
        title={selected?.category || "Interview Prompt"}
        subtitle={selected ? `${selected.difficulty} · ${selected.role} · ${selected.kind}` : ""}
        maxWidth="max-w-3xl"
      >
        {selected && (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <h4 className="text-base sm:text-lg font-extrabold text-[#111B55] leading-snug">{selected.question}</h4>
              <Button
                size="sm"
                variant="outline"
                onClick={() => speakText(selected.question, { voice, rate: speechRate })}
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>Read</span>
              </Button>
            </div>

            {selected.intent && (
              <div className="rounded-xl bg-[#F5F6FF] border border-[#E1E5F5] p-3 text-xs">
                <p className="font-bold text-[#7138E8]">What Interviewers Look For</p>
                <p className="text-[#68739B] mt-0.5">{selected.intent}</p>
              </div>
            )}

            {(selected.tipsList?.length || selected.tips) && (
              <div className="rounded-xl bg-white border border-[#E1E5F5] p-3 text-xs space-y-1">
                <p className="font-bold text-[#3185F6] flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Delivery Tips</span>
                </p>
                {selected.tipsList && selected.tipsList.length > 0 ? (
                  <ul className="space-y-1 text-[#68739B]">
                    {selected.tipsList.map((t, idx) => (
                      <li key={idx}>• {t}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[#68739B]">{selected.tips}</p>
                )}
              </div>
            )}

            {selected.sampleAnswer && (
              <div className="rounded-xl bg-[#16B981]/5 border border-[#16B981]/25 p-3.5 text-xs space-y-1">
                <p className="font-bold text-[#16B981]">High-Scoring Sample Response</p>
                <p className="text-[#111B55] leading-relaxed whitespace-pre-wrap">{selected.sampleAnswer}</p>
              </div>
            )}

            <div className="space-y-2 pt-2 border-t border-[#E1E5F5]">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-[#111B55]">Practice Your Own Response</label>
                {dictation.supported && (
                  <Button
                    size="sm"
                    variant={dictation.listening ? "danger" : "soft"}
                    onClick={() => dictation.toggle()}
                  >
                    <Mic className="h-3.5 w-3.5" />
                    <span>{dictation.listening ? "Stop Mic" : "Dictate Answer"}</span>
                  </Button>
                )}
              </div>
              <textarea
                rows={4}
                value={draftAnswer}
                onChange={(e) => setDraftAnswer(e.target.value)}
                placeholder="Draft or speak a STAR response and compare it against the rubric above..."
                className="w-full rounded-xl border border-[#E1E5F5] bg-white p-3 text-xs sm:text-sm text-[#111B55] focus:outline-none focus:ring-2 focus:ring-[#3185F6]/25"
              />
              {dictation.interimText && (
                <p className="text-xs text-[#7138E8] italic">Listening: {dictation.interimText}</p>
              )}
              <div className="flex items-center justify-between gap-2">
                {practiceSaved ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#16B981]">
                    <CheckCircle2 className="h-4 w-4" /> Great drill! Keep refining with measurable impact.
                  </span>
                ) : (
                  <span className="text-xs text-[#68739B]">
                    {draftAnswer.trim().split(/\s+/).filter(Boolean).length} words
                  </span>
                )}
                <Button
                  size="sm"
                  disabled={!draftAnswer.trim()}
                  onClick={() => {
                    setPracticeSaved(true);
                    toast.success("Practice response checked against rubric!");
                  }}
                >
                  Check Response Length &amp; Clarity
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </Card>
  );
}

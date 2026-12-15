"use client";

import { useMemo, useState } from "react";
import { Check, Search, Shuffle } from "lucide-react";
import { cn } from "@/lib/cn";
import type { AptitudePracticeCategory } from "@/types";

interface IndividualTopicSelectorProps {
  category: AptitudePracticeCategory | null;
  selectedTopics: string[];
  onTopicsChange: (topics: string[]) => void;
  /** Optional refinement: subtopics drawn from the selected topics. */
  selectedSubtopics: string[];
  onSubtopicsChange: (subtopics: string[]) => void;
  selectAll: boolean;
  onSelectAllChange: (selected: boolean) => void;
}

interface TopicItem {
  id: number;
  name: string;
  subtopics: string[];
}

/** Extract topics from the selected category. */
function getCategoryTopics(category: AptitudePracticeCategory | null): TopicItem[] {
  if (!category) return [];
  return category.topics.map((t) => ({ id: t.id, name: t.name, subtopics: t.subtopics }));
}

export default function IndividualTopicSelector({
  category,
  selectedTopics,
  onTopicsChange,
  selectedSubtopics,
  onSubtopicsChange,
  selectAll,
  onSelectAllChange,
}: IndividualTopicSelectorProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const allTopics = useMemo(() => getCategoryTopics(category), [category]);

  const filteredTopics = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return allTopics;
    return allTopics.filter((t) => t.name.toLowerCase().includes(query));
  }, [allTopics, searchQuery]);

  const allSelected =
    selectAll || (allTopics.length > 0 && allTopics.every((t) => selectedTopics.includes(t.name)));
  const someSelected = selectedTopics.length > 0 && !allSelected;

  const toggleTopic = (name: string) => {
    if (selectAll) {
      onSelectAllChange(false);
      onTopicsChange([name]);
      return;
    }
    if (selectedTopics.includes(name)) {
      onTopicsChange(selectedTopics.filter((t) => t !== name));
    } else {
      onTopicsChange([...selectedTopics, name]);
    }
  };

  const handleSelectAllChange = (checked: boolean) => {
    onSelectAllChange(checked);
    if (checked) {
      onTopicsChange(allTopics.map((t) => t.name));
    } else {
      onTopicsChange([]);
    }
  };

  const toggleSubtopic = (subtopic: string) => {
    if (selectedSubtopics.includes(subtopic)) {
      onSubtopicsChange(selectedSubtopics.filter((s) => s !== subtopic));
    } else {
      onSubtopicsChange([...selectedSubtopics, subtopic]);
    }
  };

  if (allTopics.length === 0) {
    return (
      <div className="rounded-2xl border border-[#E2E8F0] bg-slate-50/50 p-6 text-center">
        <p className="text-sm font-medium text-slate-500">No topics available for this category.</p>
      </div>
    );
  }

  // The topics that can refine their questions via subtopics: the selected
  // ones, or every topic in the category when "select all" is active.
  const subtopicSource =
    allSelected || selectedTopics.length === 0 ? allTopics : allTopics.filter((t) => selectedTopics.includes(t.name));
  const subtopicGroups = subtopicSource.filter((t) => t.subtopics.length > 0);

  return (
    <div className="space-y-4">
      {/* Select All toggle & count */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-indigo-50/60 rounded-2xl p-3.5 border border-indigo-100/80">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            role="checkbox"
            aria-checked={allSelected}
            onClick={() => handleSelectAllChange(!allSelected)}
            className={cn(
              "relative w-5 h-5 rounded-md border transition-colors flex items-center justify-center shrink-0 cursor-pointer",
              allSelected
                ? "bg-gradient-to-r from-[#2563EB] to-[#A855F7] border-transparent text-white shadow-xs"
                : "border-indigo-200 bg-white hover:border-indigo-400",
            )}
          >
            {allSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
          </button>
          <span
            className={cn(
              "text-sm font-bold",
              allSelected ? "text-indigo-700" : "text-[#0F172A]",
            )}
          >
            Select All Topics
          </span>
          <span className="inline-flex items-center rounded-full bg-white/90 border border-indigo-100 px-2.5 py-0.5 text-[11px] font-bold text-indigo-600">
            {allTopics.length} topics
          </span>
        </div>
        <p className="text-xs text-[#64748B]">
          {allSelected
            ? `All ${allTopics.length} topics included · 30 questions evenly distributed.`
            : someSelected
              ? `${selectedTopics.length} of ${allTopics.length} topics selected`
              : "No topics selected · all topics in this category will be used."}
        </p>
      </div>

      {/* Search Bar */}
      <div className="relative w-full sm:w-72">
        <Search className="w-4 h-4 text-indigo-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          placeholder="Search topics…"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full text-xs pl-9 pr-4 py-2 rounded-full border border-indigo-100 bg-white/90 text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 transition-colors shadow-xs"
        />
      </div>

      {/* Topic grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 max-h-72 overflow-y-auto pr-1">
        {filteredTopics.map((t) => {
          const isSelected = selectedTopics.includes(t.name);
          const active = isSelected || allSelected;
          return (
            <button
              key={t.id}
              type="button"
              role="checkbox"
              aria-checked={isSelected}
              onClick={() => toggleTopic(t.name)}
              title={t.subtopics.length > 0 ? `Subtopics: ${t.subtopics.join(', ')}` : undefined}
              className={cn(
                "flex items-center justify-between p-3 rounded-2xl border text-left text-xs transition-all duration-150 group cursor-pointer",
                active
                  ? "border-indigo-400 bg-indigo-50/75 text-indigo-700 font-bold shadow-xs"
                  : "border-indigo-100/80 bg-white/85 text-[#475569] hover:border-indigo-200 hover:bg-indigo-50/35 font-medium",
              )}
            >
              <span className="truncate mr-2 leading-snug">{t.name}</span>
              <div className="flex items-center gap-1.5 shrink-0">
                {active ? (
                  <div className="w-4 h-4 rounded-full bg-gradient-to-r from-[#2563EB] to-[#A855F7] text-white flex items-center justify-center">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </div>
                ) : (
                  <span className="w-4 h-4 rounded-full border border-indigo-200 bg-white group-hover:border-indigo-300" />
                )}
              </div>
            </button>
          );
        })}
        {filteredTopics.length === 0 && (
          <p className="text-xs text-[#64748B] col-span-full py-6 text-center">
            No topics matching &quot;{searchQuery}&quot; found.
          </p>
        )}
      </div>

      {/* Subtopic refinement (optional): available whenever a selected topic
          carries subtopics, so the drawn 30 questions can be narrowed further. */}
      {subtopicGroups.length > 0 && (
        <div className="rounded-2xl border border-indigo-100/80 bg-indigo-50/50 p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Shuffle className="w-4 h-4 text-[#4F46E5]" />
            <span className="text-xs font-bold text-[#0F172A]">Narrow by subtopic</span>
            <span className="text-[11px] font-semibold text-[#64748B]">optional</span>
          </div>
          {subtopicGroups.map((t) => (
            <div key={t.id} className="flex flex-col sm:flex-row sm:items-start gap-1.5 sm:gap-3">
              <span className="w-full sm:w-44 shrink-0 text-[11px] font-bold text-[#0F172A] sm:pt-1.5 sm:truncate">
                {t.name}
              </span>
              <div className="flex flex-wrap gap-1.5 min-w-0">
                {t.subtopics.map((st) => {
                  const active = selectedSubtopics.includes(st);
                  return (
                    <button
                      key={st}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleSubtopic(st)}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors cursor-pointer",
                        active
                          ? "border-indigo-400 bg-indigo-100/80 text-indigo-700"
                          : "border-indigo-100 bg-white text-[#475569] hover:border-indigo-300",
                      )}
                    >
                      {active && <Check className="w-3 h-3 stroke-[3]" />}
                      <span className="max-w-[180px] truncate">{st}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          <p className="text-[11px] text-[#64748B] font-medium leading-relaxed">
            {selectedSubtopics.length > 0
              ? `${selectedSubtopics.length} subtopic${selectedSubtopics.length === 1 ? "" : "s"} selected · questions will match your selections.`
              : "Leave unselected to draw from the entire topic pool."}
          </p>
        </div>
      )}
    </div>
  );
}

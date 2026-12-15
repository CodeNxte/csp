"use client";

import { useEffect, useState } from "react";
import { ChevronDown, BookOpen } from "lucide-react";
import { GlobalLoader } from "@/components/shared/GlobalLoader";
import { cn } from "@/lib/cn";

/** Strict display order for the three aptitude categories. */
const CATEGORY_ORDER: Array<{ id: string; name: string; badge: string; color: string }> = [
  {
    id: "quantitative_aptitude",
    name: "Quantitative Aptitude",
    badge: "bg-blue-100/80 text-blue-700 border-blue-200/70",
    color: "from-blue-50/85 via-indigo-50/70 to-white/95",
  },
  {
    id: "logical_reasoning",
    name: "Logical Reasoning",
    badge: "bg-indigo-100/80 text-indigo-700 border-indigo-200/70",
    color: "from-indigo-50/85 via-purple-50/70 to-white/95",
  },
  {
    id: "verbal_ability",
    name: "Verbal Ability",
    badge: "bg-purple-100/80 text-purple-700 border-purple-200/70",
    color: "from-purple-50/85 via-indigo-50/70 to-white/95",
  },
];

type TopicLevels = Record<string, string[]>;
type TopicEntry = { levels: TopicLevels };

/** API response shape: { categoryName: { topics: { topicName: { levels } } } } */
type TopicsTree = Record<string, { topics: Record<string, TopicEntry> }>;

interface TopicItem {
  name: string;
  levels: TopicLevels;
  totalConcepts: number;
}

export default function TopicsView() {
  const [tree, setTree] = useState<TopicsTree>({});
  const [openTopics, setOpenTopics] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/data/aptitude-topics");
        const body = await res.json();
        const data = (body?.data || {}) as TopicsTree;
        setTree(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load topics");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  /** Get topics for a category in the order they appear in the data. */
  const getCategoryTopics = (categoryId: string): TopicItem[] => {
    const catData = tree[categoryId];
    if (!catData?.topics) return [];
    return Object.entries(catData.topics).map(([name, entry]) => {
      const levels = entry.levels || {};
      const totalConcepts = Object.values(levels).reduce(
        (sum, items) => sum + (items?.length || 0),
        0,
      );
      return { name, levels, totalConcepts };
    });
  };

  const isOpen = (categoryId: string, topicName: string) =>
    openTopics.has(`${categoryId}:${topicName}`);

  const toggleTopic = (categoryId: string, topicName: string) => {
    const key = `${categoryId}:${topicName}`;
    setOpenTopics((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  if (loading) return <GlobalLoader variant="section" label="Loading aptitude topics…" />;

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-16 px-4 rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
        <BookOpen className="w-10 h-10 text-indigo-400" />
        <h3 className="mt-4 text-base font-extrabold text-[#0F172A]">Unable to load topics</h3>
        <p className="mt-1 text-xs text-[#64748B] text-center max-w-xs">{error}</p>
      </div>
    );
  }

  const hasAnyData = CATEGORY_ORDER.some((c) => getCategoryTopics(c.id).length > 0);

  if (!hasAnyData) {
    return (
      <div className="flex flex-col items-center justify-center py-16 px-4 rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
        <BookOpen className="w-10 h-10 text-indigo-400" />
        <h3 className="mt-4 text-base font-extrabold text-[#0F172A]">No aptitude topics found</h3>
        <p className="mt-1 text-xs text-[#64748B] text-center max-w-xs leading-relaxed">
          The topic catalog is currently empty. Please ask an administrator to feed aptitude topics.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8 fade-in">
      {CATEGORY_ORDER.map((category) => {
        const topics = getCategoryTopics(category.id);
        return (
          <section key={category.id} className="space-y-4">
            {/* Category Header Box */}
            <div className={cn(
              "rounded-[20px] border border-indigo-100/80 bg-gradient-to-r px-5 py-4 flex items-center justify-between shadow-[0_8px_30px_rgba(99,102,241,0.05)]",
              category.color,
            )}>
              <div className="flex items-center gap-2.5">
                <span className={cn("inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold shadow-xs", category.badge)}>
                  {category.name}
                </span>
              </div>
              <span className="rounded-full bg-white/85 border border-indigo-100 px-3 py-0.5 text-xs font-bold text-[#475569] tabular-nums">
                {topics.length} topic{topics.length !== 1 ? "s" : ""}
              </span>
            </div>

            {/* Topics Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {topics.map((topic) => {
                const expanded = isOpen(category.id, topic.name);
                return (
                  <div
                    key={topic.name}
                    className={cn(
                      "group relative overflow-hidden rounded-2xl border transition-all duration-200 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.05)]",
                      expanded
                        ? "border-indigo-400 shadow-sm"
                        : "border-indigo-100/80 hover:border-indigo-200",
                    )}
                  >
                    {/* Topic header / clickable */}
                    <button
                      type="button"
                      onClick={() => toggleTopic(category.id, topic.name)}
                      aria-expanded={expanded}
                      className={cn(
                        "flex w-full items-center justify-between gap-3 px-5 py-4 text-left focus:outline-none transition-colors cursor-pointer",
                        expanded ? "bg-indigo-50/50" : "hover:bg-indigo-50/30",
                      )}
                    >
                      <div className="flex-1 min-w-0 pr-2">
                        <h4 className="text-sm font-extrabold text-[#0F172A] truncate group-hover:text-indigo-700 transition-colors">
                          {topic.name}
                        </h4>
                        <span className="text-[11px] font-semibold text-[#64748B]">
                          {topic.totalConcepts} concept{topic.totalConcepts !== 1 ? "s" : ""}
                        </span>
                      </div>
                      <span className={cn(
                        "w-8 h-8 rounded-full border border-indigo-100 bg-white flex items-center justify-center shrink-0 text-indigo-600 transition-transform duration-200 shadow-xs",
                        expanded ? "rotate-180 bg-indigo-50 border-indigo-200" : "",
                      )}>
                        <ChevronDown className="w-4 h-4" />
                      </span>
                    </button>

                    {/* Expanded concepts panel */}
                    {expanded && (
                      <div className="border-t border-indigo-100/70 bg-indigo-50/30 p-4 space-y-3.5">
                        {Object.entries(topic.levels).map(([levelName, items]) => (
                          <div key={levelName} className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold shadow-xs", category.badge)}>
                                {levelName}
                              </span>
                              <span className="text-[10px] font-semibold text-[#64748B]">
                                {items.length} subtopic{items.length !== 1 ? "s" : ""}
                              </span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {items.map((item, idx) => (
                                <div
                                  key={idx}
                                  className="flex items-center gap-2 rounded-xl border border-indigo-100/70 bg-white/95 px-3 py-2 text-xs text-[#1E293B] font-medium shadow-2xs"
                                >
                                  <span className="w-1.5 h-1.5 rounded-full bg-gradient-to-r from-[#2563EB] to-[#A855F7] shrink-0" />
                                  <span className="truncate leading-none">{item}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import { BookOpen, Play, Search } from "lucide-react";
import toast from "react-hot-toast";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { apiFetch } from "@/lib/http";

type TopicTree = Record<
  string,
  {
    topics: Record<string, { levels: Record<string, string[]> }>;
  }
>;

interface Props {
  onPracticeTopic: (category: string, topic: string) => void;
}

export function AptitudeTopicsTab({ onPracticeTopic }: Props) {
  const [tree, setTree] = useState<TopicTree | null>(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [selectedCat, setSelectedCat] = useState("all");

  useEffect(() => {
    let active = true;
    apiFetch<TopicTree>("/api/aptitude-topics")
      .then((res) => {
        if (active) setTree(res);
      })
      .catch(() => {
        toast.error("Could not load aptitude topics directory.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <LoadingSkeleton className="h-44" />
        <LoadingSkeleton className="h-44" />
        <LoadingSkeleton className="h-44" />
      </div>
    );
  }

  const categories = Object.keys(tree || {});
  const q = query.trim().toLowerCase();

  const entries: Array<{ category: string; topic: string; levels: Record<string, string[]> }> = [];
  for (const cat of categories) {
    if (selectedCat !== "all" && cat !== selectedCat) continue;
    const topics = tree?.[cat]?.topics || {};
    for (const [topicName, data] of Object.entries(topics)) {
      const flatSubs = Object.values(data.levels || {}).flat();
      if (
        !q ||
        topicName.toLowerCase().includes(q) ||
        cat.toLowerCase().includes(q) ||
        flatSubs.some((s) => s.toLowerCase().includes(q))
      ) {
        entries.push({ category: cat, topic: topicName, levels: data.levels || {} });
      }
    }
  }

  const formatCat = (c: string) =>
    c.replace(/_/g, " ").replace(/\b\w/g, (ch) => ch.toUpperCase());

  const mapToCategoryName = (catKey: string) => {
    const low = catKey.toLowerCase();
    if (low.includes("quant")) return "Quantitative Aptitude";
    if (low.includes("logic")) return "Logical Reasoning";
    return "Verbal Ability";
  };

  return (
    <div className="space-y-6">
      <Card padding="md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="w-full md:max-w-sm">
            <Input
              placeholder="Search topics or subtopics..."
              icon={<Search className="h-4 w-4" />}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedCat("all")}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-all ${
                selectedCat === "all"
                  ? "bg-brand-gradient text-white shadow-sm"
                  : "bg-[#F5F6FF] text-[#68739B] border border-[#E1E5F5]"
              }`}
            >
              All Topics
            </button>
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setSelectedCat(c)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-all ${
                  selectedCat === c
                    ? "bg-brand-gradient text-white shadow-sm"
                    : "bg-[#F5F6FF] text-[#68739B] border border-[#E1E5F5]"
                }`}
              >
                {formatCat(c)}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {entries.length === 0 ? (
        <Card padding="lg">
          <p className="text-sm text-[#68739B] text-center">No aptitude topics match your filter.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {entries.map((item) => (
            <Card key={`${item.category}-${item.topic}`} interactive className="flex flex-col justify-between" padding="md">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="blue">{formatCat(item.category)}</Badge>
                  <BookOpen className="h-4 w-4 text-[#68739B]" />
                </div>
                <h3 className="text-base font-extrabold text-[#111B55]">{item.topic}</h3>
                <div className="space-y-1.5">
                  {Object.entries(item.levels).map(([lvl, subs]) => (
                    <div key={lvl} className="text-xs">
                      <span className="font-bold text-[#7138E8] capitalize">{lvl}: </span>
                      <span className="text-[#68739B]">{Array.isArray(subs) ? subs.slice(0, 4).join(", ") : ""}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-[#E1E5F5] flex justify-end">
                <Button
                  size="sm"
                  onClick={() => onPracticeTopic(mapToCategoryName(item.category), item.topic)}
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Practice Topic</span>
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

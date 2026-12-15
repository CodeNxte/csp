"use client";

import { useMemo, useState } from "react";
import {
  Search,
  RotateCcw,
  Video,
  ChevronDown,
  ChevronUp,
  Sparkles,
  HelpCircle,
  Lightbulb,
  CheckCircle2,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Dropdown } from "@/components/ui/Dropdown";
import interviewService from "@/services/interview.service";
import { GlobalLoader } from "@/components/shared/GlobalLoader";
import {
  COMMON_INTERVIEW_QUESTIONS,
  INTERVIEW_QUESTION_CATEGORIES,
  queryInterviewQuestions,
} from "@/data/common-interview-questions";
import type { ContentQueryParams } from "@/types";

export type BankFacets = {
  roles?: string[];
  skills?: string[];
  categories?: string[];
  difficulties?: string[];
  kinds?: string[];
};

export interface BankQuestion {
  id: number | string;
  slug?: string;
  question: string;
  category: string;
  difficulty: "Easy" | "Medium" | "Hard" | string;
  kind?: string;
  role?: string;
  skill?: string;
  intent?: string;
  sampleAnswer?: string;
  tips?: string;
  tipsList?: string[];
  isBuiltIn?: boolean;
}

interface BankQuestionsResponse {
  items: BankQuestion[];
  total: number;
  totalPages?: number;
}

export interface QuestionBankProps {
  onPractice?: () => void;
  external?: { facets?: BankFacets | null } | null;
}

export default function QuestionBank({ onPractice }: QuestionBankProps) {
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>("All");
  const [expandedAnswers, setExpandedAnswers] = useState<Record<string, boolean>>({});

  const pageSize = 20;

  const toggleAnswer = (id: string | number) => {
    const key = String(id);
    setExpandedAnswers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // React Query fetcher with built-in instant fallback
  const { data, isLoading } = useQuery<BankQuestionsResponse>({
    queryKey: ["interview-questions", selectedCategory, selectedDifficulty, search, page],
    queryFn: async () => {
      const params: ContentQueryParams = {
        page,
        pageSize,
        status: "active",
      };
      if (search.trim()) params.search = search.trim();
      if (selectedCategory && selectedCategory !== "All") params.category = selectedCategory;
      if (selectedDifficulty && selectedDifficulty !== "All") params.difficulty = selectedDifficulty;

      try {
        const res = (await interviewService.getBankQuestions(params)) as unknown as BankQuestionsResponse;
        if (res?.items && res.items.length > 0) return res;
      } catch {
        // Fallback to local query on network/API failure
      }

      const local = queryInterviewQuestions({
        category: selectedCategory !== "All" ? selectedCategory : null,
        difficulty: selectedDifficulty !== "All" ? selectedDifficulty : null,
        search: search.trim() || null,
        page,
        pageSize,
      });

      return {
        items: local.items.map((q) => ({
          id: q.id,
          slug: q.id,
          question: q.question,
          category: q.category,
          difficulty: q.difficulty,
          kind: "HR / Non-Technical",
          intent: q.intent,
          sampleAnswer: q.sampleAnswer,
          tips: q.tips.join(" • "),
          tipsList: q.tips,
          isBuiltIn: true,
        })),
        total: local.total,
        totalPages: local.totalPages,
      };
    },
    staleTime: 60_000,
  });

  // Initial fast data while query hydrates
  const fallbackData = useMemo(() => {
    const local = queryInterviewQuestions({
      category: selectedCategory !== "All" ? selectedCategory : null,
      difficulty: selectedDifficulty !== "All" ? selectedDifficulty : null,
      search: search.trim() || null,
      page,
      pageSize,
    });
    return {
      items: local.items.map((q) => ({
        id: q.id,
        slug: q.id,
        question: q.question,
        category: q.category,
        difficulty: q.difficulty,
        kind: "HR / Non-Technical",
        intent: q.intent,
        sampleAnswer: q.sampleAnswer,
        tips: q.tips.join(" • "),
        tipsList: q.tips,
        isBuiltIn: true,
      })),
      total: local.total,
      totalPages: local.totalPages,
    };
  }, [selectedCategory, selectedDifficulty, search, page]);

  const items = data?.items ?? fallbackData.items;
  const total = data?.total ?? fallbackData.total;

  const handleCategoryChange = (cat: string) => {
    setSelectedCategory(cat);
    setPage(1);
  };

  const handleDifficultyChange = (diff: string) => {
    setSelectedDifficulty(diff);
    setPage(1);
  };

  const handleSearch = () => {
    setSearch(searchInput.trim());
    setPage(1);
  };

  const handleReset = () => {
    setSearchInput("");
    setSearch("");
    setSelectedCategory("All");
    setSelectedDifficulty("All");
    setPage(1);
  };

  const pages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-5 fade-in">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-[20px] border border-indigo-100/80 bg-gradient-to-br from-indigo-50/90 via-purple-50/75 to-white/95 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/90 text-[#4F46E5] border border-indigo-100 shadow-2xs">
              <Sparkles className="w-3.5 h-3.5 text-[#8B5CF6]" />
              <span>Direct Question Bank · Verified Curriculum</span>
            </div>
            <h2 className="text-xl font-extrabold text-[#0F172A]">
              Common Non-Technical Interview Bank
            </h2>
            <p className="text-xs text-[#475569] max-w-2xl leading-relaxed">
              Curated HR, Behavioral, Situational, and Culture-Fit prompts. Each question pairs interviewer intent, model STAR answers, and delivery tips.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="rounded-full bg-indigo-50 border border-indigo-100 px-3.5 py-1.5 text-xs font-bold text-[#4F46E5]">
              {total} Authoritative Questions
            </span>
          </div>
        </div>
      </div>

      {/* Controls Toolbar: Search, Category Dropdown & Difficulty Dropdown */}
      <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-4 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#64748B]" />
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            placeholder="Search question phrasing, model answer, intent, or tips…"
            className="w-full h-10 pl-10 pr-4 rounded-full border border-indigo-100 bg-white/90 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-[#2563EB] transition-all"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Dropdown
            value={selectedCategory}
            onChange={handleCategoryChange}
            ariaLabel="Filter by category"
            searchable
            options={[
              { value: "All", label: `All Categories (${COMMON_INTERVIEW_QUESTIONS.length})` },
              ...INTERVIEW_QUESTION_CATEGORIES.map((cat) => {
                const count = COMMON_INTERVIEW_QUESTIONS.filter((q) => q.category === cat).length;
                return { value: cat, label: `${cat} (${count})` };
              }),
            ]}
          />

          <Dropdown
            value={selectedDifficulty}
            onChange={handleDifficultyChange}
            ariaLabel="Filter by difficulty"
            options={[
              { value: "All", label: "All Difficulties" },
              { value: "Easy", label: "Easy" },
              { value: "Medium", label: "Medium" },
              { value: "Hard", label: "Hard" },
            ]}
          />

          <Button size="sm" variant="gradient" pill onClick={handleSearch}>
            Search
          </Button>
          <Button size="sm" variant="secondary" pill onClick={handleReset} title="Reset filters">
            <RotateCcw className="w-4 h-4 text-[#475569]" />
          </Button>
        </div>
      </div>

      {isLoading && <GlobalLoader variant="section" label="Filtering questions…" />}

      {!isLoading && items.length === 0 && (
        <div className="rounded-2xl border border-indigo-100/70 bg-indigo-50/50 text-center py-12 px-6 space-y-2">
          <p className="font-bold text-[#0F172A] text-sm">No questions match your current filters</p>
          <p className="text-xs text-[#64748B]">
            Try switching category or clearing the search box to browse all questions.
          </p>
          <Button size="sm" variant="secondary" pill onClick={handleReset} className="mt-2">
            Clear All Filters
          </Button>
        </div>
      )}

      {/* Question Cards List */}
      <div className="space-y-4">
        {items.map((q, idx) => {
          const itemKey = String(q.slug || q.id || idx);
          const isExpanded = !!expandedAnswers[itemKey];

          return (
            <Card
              key={itemKey}
              className="rounded-2xl border border-white/90 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)] hover:shadow-[0_12px_32px_rgba(99,102,241,0.1)] transition-all duration-200 overflow-hidden"
            >
              <CardContent className="p-5 space-y-3.5">
                {/* Header Row: Badges and Practice Button */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge color="blue" size="xs">
                      {q.category}
                    </Badge>
                    <Badge
                      color={
                        q.difficulty === "Hard"
                          ? "red"
                          : q.difficulty === "Medium"
                          ? "yellow"
                          : "green"
                      }
                      size="xs"
                    >
                      {q.difficulty}
                    </Badge>
                    {q.kind && q.kind !== "Technical" && (
                      <Badge color="purple" size="xs">
                        {q.kind}
                      </Badge>
                    )}
                  </div>

                  {onPractice && (
                    <Button
                      variant="ai"
                      size="xs"
                      pill
                      icon={Video}
                      onClick={onPractice}
                    >
                      Practice Live
                    </Button>
                  )}
                </div>

                {/* Question Text */}
                <h3 className="text-base font-bold text-[#0F172A] leading-snug">
                  {q.question}
                </h3>

                {/* Interviewer Intent */}
                {q.intent && (
                  <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-indigo-50/45 border border-indigo-100/70 text-xs text-[#475569]">
                    <HelpCircle className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-[#0F172A]">Interviewer Intent: </span>
                      {q.intent}
                    </div>
                  </div>
                )}

                {/* Actionable Delivery Tips */}
                {((q.tipsList && q.tipsList.length > 0) || q.tips) && (
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#2563EB]">
                      <Lightbulb className="w-3.5 h-3.5" /> Delivery Tips &amp; Best Practices
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                      {(q.tipsList && q.tipsList.length > 0
                        ? q.tipsList
                        : (q.tips || "").split(" • ")
                      ).map((tip, tipIdx) => (
                        <div
                          key={tipIdx}
                          className="flex items-start gap-1.5 p-2.5 rounded-xl bg-white/85 border border-indigo-100/70 text-[11px] text-[#475569] leading-relaxed"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#2563EB] shrink-0 mt-0.5" />
                          <span>{tip}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Model Answer Accordion */}
                {q.sampleAnswer && (
                  <div className="pt-2.5 border-t border-indigo-100/70">
                    <button
                      type="button"
                      onClick={() => toggleAnswer(itemKey)}
                      className="flex items-center justify-between w-full text-xs font-bold text-[#0F172A] hover:text-[#2563EB] transition-colors py-1 cursor-pointer"
                    >
                      <span className="flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-[#6D28D9]" />
                        {isExpanded ? "Hide Model Answer (STAR Method)" : "View Recommended Model Answer"}
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4 text-[#64748B]" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-[#64748B]" />
                      )}
                    </button>

                    {isExpanded && (
                      <div className="mt-2.5 p-4 rounded-2xl bg-indigo-50/50 border border-indigo-100 text-xs text-[#1E293B] leading-relaxed whitespace-pre-line animate-in fade-in duration-200">
                        {q.sampleAnswer}
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Pagination Controls */}
      {pages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/90 bg-white/85 backdrop-blur-md px-5 py-3 shadow-xs">
          <p className="text-xs text-[#475569] font-medium">
            Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total} questions
          </p>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              pill
              disabled={page <= 1}
              onClick={() => {
                setPage((prev) => Math.max(1, prev - 1));
              }}
            >
              Previous
            </Button>
            <span className="text-xs text-[#0F172A] font-bold px-2">
              Page {page} of {pages}
            </span>
            <Button
              size="sm"
              variant="secondary"
              pill
              disabled={page >= pages}
              onClick={() => {
                setPage((prev) => Math.min(pages, prev + 1));
              }}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
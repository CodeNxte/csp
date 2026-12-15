"use client";

import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { skillEngineService } from '@/services/skillEngine.service';
import {
  History,
  Search,
  Award,
  TrendingUp,
  FileCheck,
  Calendar,
  FileText,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { AdSlot } from '@/components/ads/AdSlot';
import { GlobalLoader } from '@/components/shared/GlobalLoader';
import { cn } from '@/lib/cn';
import type { SkillTestHistoryEntry, SkillTestReviewItem } from '@/types';

interface SessionDetailReport {
  sessionId: number;
  status: string;
  skill?: string | null;
  role?: string | null;
  difficulty?: string;
  totalQuestions?: number;
  score?: number;
  correct?: number;
  wrong?: number;
  unanswered?: number;
  timeSpent?: number | null;
  xpEarned?: number;
  submittedAt?: string | null;
  testType?: string;
  marksObtained?: string;
  passStatus?: string;
  weakTopicsIdentified?: string[];
  review?: SkillTestReviewItem[];
}

export interface TestHistoryLedgerProps {
  history?: SkillTestHistoryEntry[];
  isLoading?: boolean;
}

export default function TestHistoryLedger({ history: initialHistory, isLoading: initialLoading }: TestHistoryLedgerProps = {}) {
  const historyQuery = useQuery({
    queryKey: ['skill-engine-test-history', 50],
    queryFn: () => skillEngineService.getTestHistory(50),
    enabled: initialHistory === undefined,
    staleTime: 1000 * 60 * 3,
  });

  const history = useMemo(
    () => initialHistory ?? (historyQuery.data as SkillTestHistoryEntry[] | undefined) ?? [],
    [initialHistory, historyQuery.data]
  );
  const isLoading = initialLoading ?? (initialHistory === undefined ? historyQuery.isLoading : false);

  const [filterType, setFilterType] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedSessionId, setSelectedSessionId] = useState<number | null>(null);

  // Metrics computation for the top banner
  const metrics = useMemo(() => {
    const total = history.length;
    const finalTests = history.filter(
      (h) =>
        h.testType?.includes('Final') ||
        h.totalQuestions === 50 ||
        h.skill?.toLowerCase().includes('final')
    );
    const finalCount = finalTests.length;
    const avgFinalScore =
      finalCount > 0
        ? Math.round(finalTests.reduce((sum, t) => sum + (Number(t.score) || 0), 0) / finalCount)
        : total > 0
        ? Math.round(history.reduce((sum, t) => sum + (Number(t.score) || 0), 0) / total)
        : 0;
    const passedCount = history.filter((h) => (Number(h.score) || 0) >= 80).length;
    const passRate = total > 0 ? Math.round((passedCount / total) * 100) : 0;

    return { total, finalCount, avgFinalScore, passRate };
  }, [history]);

  // Filtering
  const filteredHistory = useMemo(() => {
    return history.filter((entry) => {
      const type = (entry.testType || '').toLowerCase();
      const skill = (entry.skillName || entry.skill || '').toLowerCase();

      const matchesSearch = !searchQuery || skill.includes(searchQuery.toLowerCase());

      let matchesType = true;
      if (filterType === 'final') matchesType = type.includes('final') || entry.totalQuestions === 50;
      else if (filterType === 'gap') matchesType = type.includes('gap') || type.includes('regenerated');
      else if (filterType === 'custom') matchesType = type.includes('custom');
      else if (filterType === 'roadmap') matchesType = type.includes('roadmap') || type.includes('sequential');

      return matchesSearch && matchesType;
    });
  }, [history, filterType, searchQuery]);

  const formatDate = (dateString?: string | null) => {
    if (!dateString) return '-';
    try {
      const d = new Date(dateString);
      return Number.isNaN(d.getTime())
        ? '-'
        : d.toLocaleString(undefined, {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          });
    } catch {
      return '-';
    }
  };

  const formatDuration = (seconds?: number | null) => {
    if (!seconds || seconds <= 0) return '-';
    const m = Math.floor(seconds / 60);
    const s = Math.round(seconds % 60);
    if (m === 0) return `${s}s`;
    return `${m}m ${s > 0 ? `${s}s` : ''}`.trim();
  };

  const getBadgeColor = (type?: string): 'blue' | 'purple' | 'green' | 'yellow' | 'gray' => {
    const t = (type || '').toLowerCase();
    if (t.includes('final')) return 'purple';
    if (t.includes('gap') || t.includes('regenerated')) return 'yellow';
    if (t.includes('custom')) return 'blue';
    if (t.includes('roadmap')) return 'green';
    return 'gray';
  };

  // Detailed Report Query for the selected session
  const selectedReportQuery = useQuery({
    queryKey: ['skill-test-session-report', selectedSessionId],
    queryFn: () => skillEngineService.getSession(selectedSessionId!),
    enabled: selectedSessionId !== null,
    staleTime: 1000 * 60 * 10,
  });

  const sessionDetail = (selectedReportQuery.data?.session ?? null) as SessionDetailReport | null;
  const questionsReview = Array.isArray(sessionDetail?.review) ? sessionDetail.review : [];

  return (
    <div className="space-y-6 fade-in">
      {/* ── Summary Metrics Bar ── */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-indigo-100/80 bg-white/90 backdrop-blur-md p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#64748B]">Total Tests Taken</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100/80 text-blue-600">
              <History className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0F172A] tabular-nums">{metrics.total}</p>
          <p className="mt-0.5 text-[11px] text-[#64748B]">All historical evaluations</p>
        </div>

        <div className="rounded-2xl border border-indigo-100/80 bg-white/90 backdrop-blur-md p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#64748B]">50-Mark Final Tests</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-purple-100/80 text-purple-600">
              <Award className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0F172A] tabular-nums">{metrics.finalCount}</p>
          <p className="mt-0.5 text-[11px] text-indigo-600 font-semibold">Authoritative benchmark</p>
        </div>

        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#2563EB] via-[#6D28D9] to-[#C026D3] p-5 text-white shadow-[0_10px_30px_rgba(79,70,229,0.22)]">
          <div className="flex items-center justify-between relative z-10">
            <span className="text-xs font-semibold text-white/85">Avg Final Score</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums relative z-10">{metrics.avgFinalScore}%</p>
          <p className="mt-0.5 text-[11px] text-white/80 relative z-10">Feeds master Skill Score</p>
        </div>

        <div className="rounded-2xl border border-indigo-100/80 bg-white/90 backdrop-blur-md p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#64748B]">Mastery Pass Rate (≥80%)</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100/80 text-emerald-600">
              <FileCheck className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0F172A] tabular-nums">{metrics.passRate}%</p>
          <p className="mt-0.5 text-[11px] text-[#64748B]">Across all completed tests</p>
        </div>
      </div>

      {/* ── Inline Ad Strip (permitted on History view per ad placement rules) ── */}
      <AdSlot variant="inline-strip" slotId="history-inline-strip" />

      {/* ── Filters & Search ── */}
      <div className="rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)] space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          {/* Filter Pills */}
          <div className="inline-flex flex-wrap gap-1.5 rounded-2xl bg-indigo-50/75 p-1.5 border border-indigo-100/80">
            {[
              { id: 'all', label: 'All Tests' },
              { id: 'final', label: '50-Mark Final Tests' },
              { id: 'gap', label: 'Regenerated Gap Tests' },
              { id: 'roadmap', label: 'Roadmap Curriculum' },
              { id: 'custom', label: 'Custom User Tests' },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setFilterType(pill.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  filterType === pill.id
                    ? 'bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white shadow-sm'
                    : 'text-[#475569] hover:text-indigo-700 hover:bg-white/70'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative w-full md:w-64">
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-indigo-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search skill (e.g. React, SQL)..."
              className="w-full rounded-full border border-indigo-100 bg-white/90 py-2 pl-9 pr-4 text-xs text-[#0F172A] placeholder-[#94A3B8] focus:border-indigo-400 focus:outline-none shadow-xs"
            />
          </div>
        </div>

        {/* ── Universal Clean History List ("Summary Row + View Report") ── */}
        {isLoading ? (
          <div className="py-12 text-center text-xs text-[#64748B]">Loading complete test history...</div>
        ) : filteredHistory.length === 0 ? (
          <div className="py-12 text-center text-xs text-[#64748B]">
            No test attempts match the selected criteria.
          </div>
        ) : (
          <div className="space-y-2.5 pt-2">
            {filteredHistory.map((item) => {
              const sessionId = Number(item.sessionId || item.testId);
              const isPassed = (Number(item.score) || 0) >= 80;
              const skillTitle = item.skillName || item.skill || 'Skill Assessment';
              const dateText = formatDate(item.completedAt || item.submittedAt);

              return (
                <div
                  key={sessionId}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border border-indigo-100/80 bg-white/95 hover:border-indigo-200 hover:bg-indigo-50/30 transition-all shadow-xs"
                >
                  {/* 1. What test/session attended & 2. Date */}
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-indigo-100/75 text-indigo-600 flex items-center justify-center shrink-0 font-bold">
                      <BookOpen className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-[#0F172A] text-sm truncate">{skillTitle}</p>
                        <Badge color={getBadgeColor(item.testType)} size="xs">
                          {item.testType || 'Skill Test'}
                        </Badge>
                      </div>
                      <p className="text-xs text-[#64748B] mt-1 flex items-center gap-1.5 font-medium">
                        <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                        <span>{dateText}</span>
                      </p>
                    </div>
                  </div>

                  {/* 3. Quick Score / Status Badge & 4. "View Report" Action Button */}
                  <div className="flex items-center gap-3 self-end sm:self-center shrink-0">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full px-3 py-1 text-xs font-bold",
                        isPassed
                          ? "bg-emerald-100/80 text-emerald-700"
                          : "bg-indigo-50 text-indigo-600"
                      )}
                    >
                      {item.score ?? 0}%
                    </span>

                    <Button
                      size="sm"
                      variant="ai"
                      onClick={() => setSelectedSessionId(sessionId)}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      View Report
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Detailed "View Report" Modal ── */}
      <Modal
        open={selectedSessionId !== null}
        onClose={() => setSelectedSessionId(null)}
        title={sessionDetail?.skill ? `${sessionDetail.skill} Assessment Report` : 'Assessment Report'}
        size="xl"
      >
        <div className="p-6 space-y-6">
          {selectedReportQuery.isLoading ? (
            <div className="py-12">
              <GlobalLoader variant="section" label="Loading detailed test report…" />
            </div>
          ) : sessionDetail ? (
            <div className="space-y-6">
              {/* Report Header Snapshot */}
              <div className="rounded-2xl border border-[#E2E8F0] bg-gradient-to-br from-blue-50/50 via-white to-[#F3E8FF]/30 p-5 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-lg font-bold text-slate-900">
                        {sessionDetail.skill} Report
                      </h3>
                      <Badge color={getBadgeColor(sessionDetail.testType)} size="xs">
                        {sessionDetail.testType || 'Standard'}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-500">
                      Conducted on {formatDate(sessionDetail.submittedAt)} • {sessionDetail.totalQuestions} questions evaluated
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="text-3xl font-extrabold text-[#2563EB]">
                      {sessionDetail.score}%
                    </span>
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Final Score
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-4 border-t border-slate-100 text-center">
                  <div className="rounded-xl border border-slate-100 bg-white p-2.5">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Marks</span>
                    <span className="text-sm font-extrabold text-slate-900">{sessionDetail.marksObtained}</span>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-white p-2.5">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Correct</span>
                    <span className="text-sm font-extrabold text-[#2563EB]">{sessionDetail.correct ?? 0}</span>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-white p-2.5">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Mistakes</span>
                    <span className="text-sm font-extrabold text-red-500">{sessionDetail.wrong ?? 0}</span>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-white p-2.5">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Time Spent</span>
                    <span className="text-sm font-extrabold text-slate-800">{formatDuration(sessionDetail.timeSpent)}</span>
                  </div>
                </div>
              </div>

              {/* Weak Topics Section if present */}
              {Array.isArray(sessionDetail.weakTopicsIdentified) && sessionDetail.weakTopicsIdentified.length > 0 && (
                <div className="rounded-2xl border border-[#BFDBFE]/80 bg-[#EFF6FF]/30 p-4 space-y-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#2563EB]" />
                    <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Identified Weak Topics</h4>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {sessionDetail.weakTopicsIdentified.map((topic: string) => (
                      <span
                        key={topic}
                        className="rounded-lg border border-[#BFDBFE] bg-white px-2.5 py-1 text-xs font-semibold text-[#1D4ED8] shadow-2xs"
                      >
                        {topic}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Question-by-Question Breakdown */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Question-by-Question Review ({questionsReview.length})
                  </h4>
                  <span className="text-xs font-semibold text-slate-400">
                    {sessionDetail.correct} of {questionsReview.length} correct
                  </span>
                </div>

                <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                  {questionsReview.map((q: SkillTestReviewItem, idx: number) => {
                    const isCorrect = Boolean(q.isCorrect);
                    const questionText = String(q.question || `Question #${idx + 1}`);
                    const userAnswer = String(q.selectedText || 'Unanswered');
                    const correctAnswer = String(q.correctAnswer || '-');
                    const explanation = q.explanation ? String(q.explanation) : null;
                    const topic = q.topic ? String(q.topic) : null;

                    return (
                      <div
                        key={idx}
                        className={cn(
                          "rounded-2xl border p-4 transition-all shadow-xs space-y-2.5",
                          isCorrect ? "border-[#BFDBFE]/80 bg-[#EFF6FF]/20" : "border-red-200/80 bg-red-50/20"
                        )}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-2.5 min-w-0">
                            <span className={cn(
                              "flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs font-bold mt-0.5",
                              isCorrect ? "bg-[#EFF6FF] text-[#1D4ED8]" : "bg-red-100 text-red-700"
                            )}>
                              {idx + 1}
                            </span>
                            <div>
                              <p className="text-xs font-bold text-slate-900 leading-snug">{questionText}</p>
                              {topic && (
                                <span className="inline-block mt-1 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                                  Topic: {topic}
                                </span>
                              )}
                            </div>
                          </div>

                          <Badge color={isCorrect ? "green" : "red"} size="xs" className="shrink-0 font-bold">
                            {isCorrect ? "Correct" : "Mistake"}
                          </Badge>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
                          <div className="rounded-xl border border-[#E2E8F0] bg-white p-2.5">
                            <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Your Answer</span>
                            <span className={cn("font-semibold", isCorrect ? "text-[#1D4ED8]" : "text-red-600")}>
                              {userAnswer}
                            </span>
                          </div>

                          {!isCorrect && (
                            <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF]/60 p-2.5">
                              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#1D4ED8]">Correct Answer</span>
                              <span className="font-semibold text-emerald-900">{correctAnswer}</span>
                            </div>
                          )}
                        </div>

                        {explanation && (
                          <div className="rounded-xl border border-slate-200/60 bg-white/80 p-2.5 text-[11px] text-slate-600 leading-relaxed">
                            <span className="font-bold text-slate-800">Explanation: </span>
                            {explanation}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {questionsReview.length === 0 && (
                    <div className="py-8 text-center text-xs text-slate-400">
                      No question-level review was saved for this legacy attempt.
                    </div>
                  )}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex justify-end pt-3 border-t border-indigo-100/70">
                <Button
                  variant="gradient"
                  onClick={() => setSelectedSessionId(null)}
                  className="text-xs font-bold px-5"
                >
                  Close Report
                </Button>
              </div>
            </div>
          ) : (
            <div className="py-8 text-center text-xs text-slate-400">
              Could not load the requested report details.
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}

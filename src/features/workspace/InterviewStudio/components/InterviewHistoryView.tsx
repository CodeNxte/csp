"use client";
/**
 * Dedicated AI Interview History page (“History” tab).
 *
 * Shows ONLY interview session records, merged from the two AI Interview
 * engines:
 *  - Configurable AI Mock Interviews  (GET /api/mock-interview)
 *  - Resume-Grounded Interview        (GET /api/interview)
 *
 * Both list endpoints already return the full completed report payload
 * (scores, feedback, questions, answers), so “View Full Report” renders from
 * row data with no extra fetch. No other module's records are mixed in.
 */
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Briefcase,
  Calendar,
  FileSearch,
  Video,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { ProgressBar } from '@/components/ui/Progress';
import { EmptyState } from '@/components/ui/EmptyState';
import { DataState } from '@/components/shared/DataState';
import { AdSlot } from '@/components/ads/AdSlot';
import interviewService from '@/services/interview.service';
import MockReport, { type MockReportData } from '@/features/workspace/InterviewStudio/components/mock/MockReport';
import ReportView, { type ConsolidatedInterviewReport } from '@/features/workspace/InterviewStudio/components/resume/ReportView';
import { cn } from '@/lib/cn';

/** Row returned by GET /api/mock-interview (stored mock session → report). */
interface MockListReport {
  id: number;
  interviewType?: string;
  role?: string;
  difficulty?: string;
  tone?: string;
  durationSec?: number;
  questions?: unknown[];
  answers?: unknown[];
  scores?: MockReportData['scores'];
  strengths?: string[];
  improvements?: string[];
  recommendations?: string[];
  summary?: string | null;
  date?: string;
  completedAt?: string | null;
}

/** Row returned by GET /api/interview (stored resume interview session). */
interface ResumeListReport {
  id: number;
  targetRole?: string;
  resumeData?: unknown;
  questions?: unknown[];
  answers?: unknown[];
  scores?: ConsolidatedInterviewReport['scores'];
  feedback?: ConsolidatedInterviewReport['feedback'];
  date?: string;
  completedAt?: string | null;
}

/** Normalised shape for one merged timeline row. */
type MergedReport =
  | ({ kind: 'mock'; sortAt: string } & MockListReport)
  | ({ kind: 'resume'; sortAt: string } & ResumeListReport);

function asRecord(v: unknown): Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

function stringOr(value: unknown, fallback = ''): string {
  const s = typeof value === 'string' ? value : value == null ? '' : String(value);
  return s || fallback;
}

function formatRowDate(value?: string | null): string {
  if (!value) return '-';
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? '-'
    : d.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
}

interface StoredQuestion {
  question: string;
  category?: string;
}

function normalizeQuestions(raw: unknown): StoredQuestion[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((q) => {
      if (typeof q === 'string') return { question: q };
      const rec = asRecord(q);
      return { question: stringOr(rec.question), category: typeof rec.category === 'string' ? rec.category : undefined };
    })
    .filter((q) => q.question);
}

/** Stored answers arrive unordered; per-question scoring is indexed. */
function answersByIndexOrdered(raw: unknown): Array<{ answer: string }> {
  if (!Array.isArray(raw)) return [];
  const rows = raw
    .map((a) => {
      const rec = asRecord(a);
      return { index: Number(rec.index) || 0, answer: stringOr(rec.answer), text: rec };
    })
    .sort((a, b) => a.index - b.index);
  const ordered: Array<{ answer: string }> = [];
  const seen = new Set<number>();
  for (const row of rows) {
    if (seen.has(row.index)) {
      const slot = ordered[row.index];
      if (slot && !slot.answer && row.answer) slot.answer = row.answer;
      continue;
    }
    seen.add(row.index);
    ordered.push({ answer: row.answer });
  }
  return ordered;
}

/** Normalise one raw list row into the mock timeline shape (id required). */
function mergeMock(row: unknown): MergedReport | null {
  const rec = asRecord(row);
  if (typeof rec.id !== 'number') return null;
  const completedAt = typeof rec.completedAt === 'string' ? rec.completedAt : null;
  const date = typeof rec.date === 'string' ? rec.date : undefined;
  return {
    kind: 'mock',
    sortAt: completedAt || date || '',
    id: rec.id,
    interviewType: stringOr(rec.interviewType) || undefined,
    role: stringOr(rec.role) || undefined,
    difficulty: stringOr(rec.difficulty) || undefined,
    tone: stringOr(rec.tone) || undefined,
    durationSec: typeof rec.durationSec === 'number' ? rec.durationSec : undefined,
    questions: Array.isArray(rec.questions) ? rec.questions : [],
    answers: Array.isArray(rec.answers) ? rec.answers : [],
    scores: rec.scores as MockListReport['scores'],
    strengths: Array.isArray(rec.strengths) ? rec.strengths.map(String) : [],
    improvements: Array.isArray(rec.improvements) ? rec.improvements.map(String) : [],
    recommendations: Array.isArray(rec.recommendations) ? rec.recommendations.map(String) : [],
    summary: typeof rec.summary === 'string' ? rec.summary : null,
    date,
    completedAt,
  };
}

/** Normalise one raw list row into the resume timeline shape (id required). */
function mergeResume(row: unknown): MergedReport | null {
  const rec = asRecord(row);
  if (typeof rec.id !== 'number') return null;
  const completedAt = typeof rec.completedAt === 'string' ? rec.completedAt : null;
  const date = typeof rec.date === 'string' ? rec.date : undefined;
  return {
    kind: 'resume',
    sortAt: completedAt || date || '',
    id: rec.id,
    targetRole: stringOr(rec.targetRole) || undefined,
    resumeData: rec.resumeData ?? null,
    questions: Array.isArray(rec.questions) ? rec.questions : [],
    answers: Array.isArray(rec.answers) ? rec.answers : [],
    scores: rec.scores as ConsolidatedInterviewReport['scores'],
    feedback: rec.feedback as ConsolidatedInterviewReport['feedback'],
    date,
    completedAt,
  };
}

function toMockForReport(row: MockListReport) {
  return {
    config: { interviewType: row.interviewType, role: row.role, difficulty: row.difficulty, tone: row.tone },
    report: {
      scores: row.scores,
      strengths: row.strengths ?? [],
      improvements: row.improvements ?? [],
      recommendations: row.recommendations ?? [],
      summary: row.summary ?? '',
    } satisfies MockReportData,
    answers: answersByIndexOrdered(row.answers),
    questions: normalizeQuestions(row.questions),
  };
}

function toResumeForReport(row: ResumeListReport) {
  const resumeData = asRecord(row.resumeData);
  const fileName = stringOr(resumeData.name ?? resumeData.fileName) || null;
  return {
    resumeName: fileName,
    report: { scores: row.scores ?? null, feedback: row.feedback ?? null } satisfies ConsolidatedInterviewReport,
    answers: answersByIndexOrdered(row.answers),
    questions: normalizeQuestions(row.questions),
  };
}


export default function InterviewHistoryView() {
  const mockQuery = useQuery({
    queryKey: ['interview-studio-history', 'mock'],
    queryFn: () => interviewService.getMockReports(),
    staleTime: 1000 * 60 * 3,
    gcTime: 1000 * 60 * 15,
    retry: 1,
  });

  const resumeQuery = useQuery({
    queryKey: ['interview-studio-history', 'resume'],
    queryFn: () => interviewService.getReports(),
    staleTime: 1000 * 60 * 3,
    gcTime: 1000 * 60 * 15,
    retry: 1,
  });

  const [selectedReport, setSelectedReport] = useState<MergedReport | null>(null);

  const reports = useMemo<MergedReport[]>(() => {
    const mockRows: unknown[] = Array.isArray(mockQuery.data) ? mockQuery.data : [];
    const resumeRows: unknown[] = Array.isArray(resumeQuery.data) ? resumeQuery.data : [];
    const mock = mockRows.map(mergeMock).filter((r): r is MergedReport => r !== null && r.kind === 'mock');
    const resume = resumeRows.map(mergeResume).filter((r): r is MergedReport => r !== null && r.kind === 'resume');
    return [...mock, ...resume].sort(
      (a, b) => new Date(b.sortAt).getTime() - new Date(a.sortAt).getTime(),
    );
  }, [mockQuery.data, resumeQuery.data]);

  const mockCount = reports.filter((r) => r.kind === 'mock').length;
  const resumeCount = reports.length - mockCount;

  const overallOf = (row: MergedReport): number =>
    Math.max(0, Math.round(Number(row.scores?.overall) || 0));

  return (
    <div className="space-y-5 fade-in">
      <div className="rounded-[20px] border border-indigo-100/80 bg-gradient-to-br from-indigo-50/90 via-purple-50/75 to-white/95 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] to-[#6D28D9] text-white shadow-sm">
                <Briefcase className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-[#0F172A]">AI Interview History</h2>
                <p className="text-xs text-[#475569]">
                  Every completed mock or resume interview with its consolidated evaluation report.
                </p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Badge color="blue" size="sm"><Video className="w-3.5 h-3.5 mr-1 inline" />{mockCount} Mock</Badge>
            <Badge color="purple" size="sm"><FileSearch className="w-3.5 h-3.5 mr-1 inline" />{resumeCount} Resume</Badge>
          </div>
        </div>
      </div>

      {/* ── Inline Ad Strip ── */}
      <AdSlot variant="inline-strip" slotId="history-inline-strip" />

      <DataState
        isLoading={mockQuery.isLoading || resumeQuery.isLoading}
        isError={mockQuery.isError || resumeQuery.isError}
        onRetry={() => {
          if (mockQuery.isError) void mockQuery.refetch();
          if (resumeQuery.isError) void resumeQuery.refetch();
        }}
        errorTitle="Could not load interview history"
        isEmpty={reports.length === 0}
        empty={(
          <EmptyState
            icon={Video}
            title="No interview reports yet"
            description="Run a mock or resume interview from the first two tabs — completed sessions appear here with full consolidated reports."
          />
        )}
      >
        {() => (
          <div className="overflow-hidden rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
            {/* Table Header (Leaderboard pattern on sm+) */}
            <div className="hidden sm:grid sm:grid-cols-12 items-center gap-4 border-b border-indigo-100/70 bg-indigo-50/45 px-5 py-3 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
              <div className="col-span-5">Session / Target Role</div>
              <div className="col-span-2">Track</div>
              <div className="col-span-3">Performance Score</div>
              <div className="col-span-2 text-right">Report</div>
            </div>

            <div className="divide-y divide-indigo-100/60">
              {reports.map((row) => {
                const isMock = row.kind === 'mock';
                const Icon = isMock ? Video : FileSearch;
                const title = isMock ? stringOr(row.role, 'Mock Interview') : stringOr(row.targetRole, 'Resume Interview');
                const overall = overallOf(row);
                const dateText = formatRowDate(row.sortAt);
                const strong = overall >= 70;

                return (
                  <div
                    key={`${row.kind}-${row.id}`}
                    className="grid grid-cols-1 sm:grid-cols-12 items-center gap-3 sm:gap-4 px-5 py-4 hover:bg-indigo-50/35 transition-colors"
                  >
                    {/* Role & Date */}
                    <div className="sm:col-span-5 flex items-center gap-3.5 min-w-0">
                      <div
                        className={cn(
                          "w-10 h-10 rounded-full flex items-center justify-center shrink-0",
                          isMock
                            ? "bg-blue-100/80 text-[#2563EB]"
                            : "bg-purple-100/80 text-[#6D28D9]"
                        )}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-[#0F172A] text-sm truncate">{title}</p>
                        <p className="text-xs text-[#64748B] mt-0.5 flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-[#94A3B8]" />
                          <span>{dateText}</span>
                        </p>
                      </div>
                    </div>

                    {/* Track Badges */}
                    <div className="sm:col-span-2 flex flex-wrap items-center gap-1.5">
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                          isMock ? "bg-indigo-50 text-[#2563EB]" : "bg-purple-100/80 text-[#6D28D9]"
                        )}
                      >
                        {isMock ? "Mock" : "Resume"}
                      </span>
                      {isMock && row.interviewType && (
                        <span className="rounded-full bg-indigo-50/70 px-2.5 py-0.5 text-[11px] font-medium text-[#475569]">
                          {row.interviewType}
                        </span>
                      )}
                    </div>

                    {/* Progress Score */}
                    <div className="sm:col-span-3 flex items-center gap-3">
                      <div className="flex-1 min-w-0">
                        <ProgressBar value={overall} size="sm" color="accent" />
                      </div>
                      <span
                        className={cn(
                          "shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums",
                          overall === 0
                            ? "bg-indigo-50 text-indigo-600"
                            : strong
                            ? "bg-emerald-100/80 text-emerald-700"
                            : "bg-rose-100/80 text-rose-600"
                        )}
                      >
                        {overall > 0 ? `${overall}%` : "Done"}
                      </span>
                    </div>

                    {/* Action Pill */}
                    <div className="sm:col-span-2 flex justify-end">
                      <Button
                        size="sm"
                        variant="ai"
                        pill
                        onClick={() => setSelectedReport(row)}
                      >
                        View Report <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </DataState>

      {/* ── Detailed "View Report" Modal ── */}
      <Modal
        open={selectedReport !== null}
        onClose={() => setSelectedReport(null)}
        title={
          selectedReport
            ? selectedReport.kind === 'mock'
              ? `Mock Interview Report · ${stringOr(selectedReport.role, 'Assessment')}`
              : `Resume Interview Report · ${stringOr(selectedReport.targetRole, 'Assessment')}`
            : 'Interview Report'
        }
        size="xl"
      >
        <div className="p-4 sm:p-6 space-y-6">
          {selectedReport && (() => {
            const resumeLocal = selectedReport.kind === 'resume' ? toResumeForReport(selectedReport) : null;
            const mockLocal = selectedReport.kind === 'mock' ? toMockForReport(selectedReport) : null;

            if (selectedReport.kind === 'mock' && mockLocal) {
              return (
                <MockReport
                  config={mockLocal.config}
                  report={mockLocal.report}
                  answers={mockLocal.answers}
                  questions={mockLocal.questions}
                  compact
                  onRetry={() => setSelectedReport(null)}
                />
              );
            }
            if (resumeLocal) {
              return (
                <ReportView
                  resumeName={resumeLocal.resumeName}
                  report={resumeLocal.report}
                  answers={resumeLocal.answers}
                  questions={resumeLocal.questions}
                  compact
                  onRetry={() => setSelectedReport(null)}
                />
              );
            }
            return null;
          })()}
        </div>
      </Modal>
    </div>
  );
}

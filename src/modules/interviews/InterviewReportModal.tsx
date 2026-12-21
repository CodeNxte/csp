"use client";

import React from "react";
import { AlertCircle, CheckCircle2, Sparkles, Target } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { LinearProgress } from "@/components/ui/Progress";

export interface DetailedInterviewReport {
  id?: number;
  kind?: "mock" | "resume";
  role?: string;
  targetRole?: string;
  interviewType?: string;
  difficulty?: string;
  summary?: string;
  xpEarned?: number;
  date?: string;
  scores?: {
    overall?: number;
    overallScore?: number;
    technical?: number;
    communication?: number;
    structure?: number;
    answerQuality?: number;
    perQuestion?: Array<{
      index: number;
      score: number;
      feedback?: string;
      comment?: string;
      question?: string;
    }>;
  };
  feedback?: {
    summary?: string;
    strengths?: string[];
    improvements?: string[];
    weaknesses?: string[];
    missingConcepts?: string[];
    grammarExamples?: Array<{ original?: string; corrected?: string; explanation?: string }>;
    suggestedAnswers?: Array<{ question?: string; suggested?: string }>;
    nextTopics?: string[];
  };
  strengths?: string[];
  improvements?: string[];
  recommendations?: string[];
  questions?: Array<{ question?: string; category?: string }>;
  answers?: Array<{ index?: number; question?: string; answer?: string; followUp?: string }>;
}

interface InterviewReportModalProps {
  open: boolean;
  onClose: () => void;
  report: DetailedInterviewReport | null;
}

export function InterviewReportModal({ open, onClose, report }: InterviewReportModalProps) {
  if (!report) return null;

  const overall = report.scores?.overall ?? report.scores?.overallScore ?? 74;
  const technical = report.scores?.technical ?? overall;
  const communication = report.scores?.communication ?? overall;
  const structure = report.scores?.structure ?? report.scores?.answerQuality ?? overall;

  const summary = report.feedback?.summary || report.summary || "Detailed AI evaluation completed.";
  const strengths = report.feedback?.strengths || report.strengths || [];
  const improvements = report.feedback?.improvements || report.improvements || [];
  const recommendations = report.recommendations || report.feedback?.nextTopics || [];
  const missingConcepts = report.feedback?.missingConcepts || [];
  const grammarExamples = report.feedback?.grammarExamples || [];
  const suggestedAnswers = report.feedback?.suggestedAnswers || [];
  const perQuestion = report.scores?.perQuestion || [];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`${report.role || report.targetRole || "Interview"} Evaluation Report`}
      subtitle={
        report.date
          ? `Completed ${new Date(report.date).toLocaleDateString()} · ${report.interviewType || (report.kind === "resume" ? "Resume-Grounded" : "Mock Panel")}`
          : report.interviewType || "Structured AI Panel Diagnostic"
      }
      maxWidth="max-w-3xl"
    >
      <div className="space-y-5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl border border-[#E1E5F5] bg-[#F5F6FF]/80 p-3.5 text-center">
            <p className="text-[11px] font-bold uppercase text-[#68739B]">Overall</p>
            <p className="text-2xl font-extrabold text-[#111B55] tabular-nums mt-0.5">{overall}%</p>
          </div>
          <div className="rounded-2xl border border-[#E1E5F5] bg-[#F5F6FF]/80 p-3.5 text-center">
            <p className="text-[11px] font-bold uppercase text-[#68739B]">Technical</p>
            <p className="text-2xl font-extrabold text-[#3185F6] tabular-nums mt-0.5">{technical}%</p>
          </div>
          <div className="rounded-2xl border border-[#E1E5F5] bg-[#F5F6FF]/80 p-3.5 text-center">
            <p className="text-[11px] font-bold uppercase text-[#68739B]">Communication</p>
            <p className="text-2xl font-extrabold text-[#7138E8] tabular-nums mt-0.5">{communication}%</p>
          </div>
          <div className="rounded-2xl border border-[#E1E5F5] bg-[#F5F6FF]/80 p-3.5 text-center">
            <p className="text-[11px] font-bold uppercase text-[#68739B]">Structure</p>
            <p className="text-2xl font-extrabold text-[#16B981] tabular-nums mt-0.5">{structure}%</p>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E1E5F5] bg-[#F5F6FF]/60 p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-[#111B55]">Executive Summary</span>
            {typeof report.xpEarned === "number" && report.xpEarned > 0 && (
              <Badge tone="success">+{report.xpEarned} XP</Badge>
            )}
          </div>
          <p className="text-xs sm:text-sm text-[#68739B] leading-relaxed">{summary}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-[#16B981]/25 bg-[#16B981]/5 p-4 space-y-2">
            <p className="text-xs font-extrabold text-[#111B55] flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-[#16B981]" />
              <span>Key Strengths</span>
            </p>
            {strengths.length === 0 ? (
              <p className="text-xs text-[#68739B]">Steady engagement across the panel.</p>
            ) : (
              <ul className="space-y-1.5 text-xs text-[#111B55]">
                {strengths.map((s, idx) => (
                  <li key={idx} className="leading-relaxed">• {s}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-2xl border border-[#F59E0B]/25 bg-[#F59E0B]/5 p-4 space-y-2">
            <p className="text-xs font-extrabold text-[#111B55] flex items-center gap-1.5">
              <AlertCircle className="h-4 w-4 text-[#F59E0B]" />
              <span>Priority Improvements</span>
            </p>
            {improvements.length === 0 ? (
              <p className="text-xs text-[#68739B]">Continue quantifying project results.</p>
            ) : (
              <ul className="space-y-1.5 text-xs text-[#111B55]">
                {improvements.map((s, idx) => (
                  <li key={idx} className="leading-relaxed">• {s}</li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {missingConcepts.length > 0 && (
          <div className="rounded-2xl border border-[#E1E5F5] bg-white p-4 space-y-2">
            <p className="text-xs font-extrabold text-[#111B55] flex items-center gap-1.5">
              <Target className="h-4 w-4 text-[#7138E8]" />
              <span>Missing Technical Concepts</span>
            </p>
            <div className="flex flex-wrap gap-1.5">
              {missingConcepts.map((c, idx) => (
                <Badge key={idx} tone="purple">{c}</Badge>
              ))}
            </div>
          </div>
        )}

        {grammarExamples.length > 0 && (
          <div className="rounded-2xl border border-[#E1E5F5] bg-white p-4 space-y-2">
            <p className="text-xs font-extrabold text-[#111B55]">Spoken Grammar Refinements</p>
            <div className="space-y-2">
              {grammarExamples.slice(0, 4).map((g, idx) => (
                <div key={idx} className="rounded-xl bg-[#F5F6FF]/70 p-2.5 text-xs space-y-1">
                  {g.original && <p className="text-[#EF4444] line-through">{g.original}</p>}
                  {g.corrected && <p className="text-[#16B981] font-semibold">{g.corrected}</p>}
                  {g.explanation && <p className="text-[#68739B]">{g.explanation}</p>}
                </div>
              ))}
            </div>
          </div>
        )}

        {recommendations.length > 0 && (
          <div className="rounded-2xl border border-[#E1E5F5] bg-[#F5F6FF]/60 p-4 space-y-1.5">
            <p className="text-xs font-extrabold text-[#111B55] flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-[#3185F6]" />
              <span>Next Study Focus</span>
            </p>
            <ul className="space-y-1 text-xs text-[#68739B]">
              {recommendations.map((r, idx) => (
                <li key={idx}>• {r}</li>
              ))}
            </ul>
          </div>
        )}

        {perQuestion.length > 0 && (
          <div className="space-y-2.5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#68739B]">
              Per-Question Evaluation ({perQuestion.length})
            </p>
            {perQuestion.map((pq, idx) => {
              const qText =
                pq.question ||
                report.questions?.[pq.index ?? idx]?.question ||
                report.answers?.[idx]?.question ||
                `Question ${(pq.index ?? idx) + 1}`;
              const aText = report.answers?.find((a) => a.index === (pq.index ?? idx))?.answer || report.answers?.[idx]?.answer;
              return (
                <div key={idx} className="rounded-2xl border border-[#E1E5F5] bg-white p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-xs sm:text-sm font-bold text-[#111B55]">{qText}</p>
                    <Badge tone={pq.score >= 70 ? "success" : pq.score >= 50 ? "blue" : "warning"}>
                      {pq.score}%
                    </Badge>
                  </div>
                  <LinearProgress value={pq.score} height="sm" />
                  {(pq.feedback || pq.comment) && (
                    <p className="text-xs text-[#3185F6] font-medium">{pq.feedback || pq.comment}</p>
                  )}
                  {aText && (
                    <p className="text-xs text-[#68739B] bg-[#F5F6FF] rounded-xl p-2.5">
                      <span className="font-semibold text-[#111B55]">Your Answer: </span>
                      {aText}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {suggestedAnswers.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#68739B]">Model Answer Benchmarks</p>
            {suggestedAnswers.slice(0, 3).map((sa, idx) => (
              <div key={idx} className="rounded-xl border border-[#E1E5F5] bg-white p-3 text-xs space-y-1">
                {sa.question && <p className="font-bold text-[#111B55]">{sa.question}</p>}
                {sa.suggested && <p className="text-[#68739B] leading-relaxed">{sa.suggested}</p>}
              </div>
            ))}
          </div>
        )}

        <div className="flex justify-end pt-2 border-t border-[#E1E5F5]">
          <Button variant="outline" onClick={onClose}>
            Close Report
          </Button>
        </div>
      </div>
    </Modal>
  );
}

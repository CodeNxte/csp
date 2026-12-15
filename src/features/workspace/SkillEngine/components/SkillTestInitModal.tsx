"use client";

import { CheckCircle2, Loader2, AlertCircle, RefreshCw, X, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/cn";

export type InitStage = 1 | 2 | 3 | 4;

export interface SkillTestInitModalProps {
  isOpen: boolean;
  stage: InitStage;
  skillName: string;
  error?: string | null;
  onRetry?: () => void;
  onCancel?: () => void;
}

const STAGES = [
  {
    step: 1,
    title: "Initializing your assessment...",
    description: "Verifying roadmap curriculum and configuring test parameters.",
  },
  {
    step: 2,
    title: "Preparing skill questions...",
    description: "Retrieving verified questions and arranging difficulty tiers.",
  },
  {
    step: 3,
    title: "Validating your test session...",
    description: "Allocating unique session token and setting assessment timer.",
  },
  {
    step: 4,
    title: "Loading your assessment...",
    description: "Hydrating question cards and launching test environment.",
  },
];

export function SkillTestInitModal({
  isOpen,
  stage,
  skillName,
  error,
  onRetry,
  onCancel,
}: SkillTestInitModalProps) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="init-modal-title"
      className="fixed inset-0 z-[9998] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div className="w-full max-w-md rounded-[20px] bg-white/95 backdrop-blur-md border border-indigo-100/90 p-6 sm:p-7 shadow-[0_20px_50px_rgba(30,41,59,0.18)] space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-indigo-100/70 pb-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-0.5 text-[11px] font-semibold text-indigo-600">
              Step {stage} of 4
            </div>
            <h2 id="init-modal-title" className="text-lg font-extrabold text-[#0F172A]">
              {error ? "Test Initialization Halted" : "Preparing Your Assessment"}
            </h2>
            <p className="text-xs text-[#64748B]">
              Skill: <span className="font-bold text-[#0F172A]">{skillName}</span>
            </p>
          </div>

          {!error && (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] to-[#A855F7] text-white shadow-sm shadow-indigo-500/25">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          )}

          {error && onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-full p-1.5 text-slate-400 hover:bg-indigo-50 hover:text-indigo-700 transition"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Diagnostic Error Banner if failed */}
        {error ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50/75 p-4 space-y-2">
            <div className="flex items-center gap-2 text-rose-700 font-semibold text-xs">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>Could not complete initialization</span>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed break-words">{error}</p>
          </div>
        ) : null}

        {/* 4 Measurable Initialization Stages */}
        <div className="space-y-3">
          {STAGES.map((s) => {
            const isCompleted = !error && stage > s.step;
            const isCurrent = !error && stage === s.step;
            const isFailedStage = Boolean(error && stage === s.step);

            return (
              <div
                key={s.step}
                className={cn(
                  "flex items-start gap-3.5 rounded-2xl p-3.5 border transition-all",
                  isCurrent
                    ? "border-indigo-300 bg-indigo-50/70 shadow-xs"
                    : isCompleted
                    ? "border-emerald-200 bg-emerald-50/50"
                    : isFailedStage
                    ? "border-rose-300 bg-rose-50/50"
                    : "border-slate-200/70 bg-white/60 opacity-65",
                )}
              >
                {/* Step Icon Indicator */}
                <div className="mt-0.5 shrink-0">
                  {isCompleted ? (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-white shadow-xs">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    </span>
                  ) : isCurrent ? (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-r from-[#2563EB] to-[#A855F7] text-white shadow-xs">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    </span>
                  ) : isFailedStage ? (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-rose-600 text-white shadow-xs">
                      <AlertCircle className="h-3.5 w-3.5" />
                    </span>
                  ) : (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full border border-indigo-200 bg-white text-xs font-semibold text-[#64748B]">
                      {s.step}
                    </span>
                  )}
                </div>

                {/* Step Details */}
                <div className="min-w-0 space-y-0.5">
                  <p
                    className={cn(
                      "text-xs font-semibold leading-snug",
                      isCurrent
                        ? "text-[#2563EB]"
                        : isCompleted
                        ? "text-emerald-700"
                        : isFailedStage
                        ? "text-rose-700"
                        : "text-[#475569]",
                    )}
                  >
                    {s.title}
                  </p>
                  <p className="text-[11px] text-[#64748B] leading-normal">{s.description}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Actions */}
        {error ? (
          <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-2.5 pt-2 border-t border-indigo-100/70">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="w-full sm:w-auto rounded-full border border-indigo-100 bg-white px-5 py-2.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-50 cursor-pointer"
              >
                Cancel
              </button>
            )}
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="w-full sm:w-auto rounded-full bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] px-5 py-2.5 text-xs font-semibold text-white shadow-md shadow-indigo-500/25 transition hover:opacity-95 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Retry Initialization</span>
              </button>
            )}
          </div>
        ) : (
          <p className="text-[11px] text-[#64748B] text-center border-t border-indigo-100/70 pt-3">
            Please wait while your assessment session is authenticated and initialized.
          </p>
        )}
      </div>
    </div>
  );
}

export default SkillTestInitModal;


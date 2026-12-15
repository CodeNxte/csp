"use client";

import { AlertTriangle, Loader2 } from "lucide-react";
import { useActiveSessionStore, type PendingNavigation } from "@/stores/active-session-store";
import { useRouter } from "next/navigation";

export interface ActiveSessionGuardModalProps {
  onCustomNavigate?: (nav: PendingNavigation) => void;
}

export function ActiveSessionGuardModal({ onCustomNavigate }: ActiveSessionGuardModalProps) {
  const router = useRouter();
  const showGuardModal = useActiveSessionStore((s) => s.showGuardModal);
  const isTerminating = useActiveSessionStore((s) => s.isTerminating);
  const title = useActiveSessionStore((s) => s.title);
  const sessionType = useActiveSessionStore((s) => s.sessionType);
  const cancelLeave = useActiveSessionStore((s) => s.cancelLeave);
  const confirmEndSessionAndLeave = useActiveSessionStore((s) => s.confirmEndSessionAndLeave);

  if (!showGuardModal) return null;

  const handleEndAndLeave = async () => {
    await confirmEndSessionAndLeave((nav) => {
      if (onCustomNavigate) {
        onCustomNavigate(nav);
      } else if (nav.type === "url" && nav.targetUrl) {
        router.push(nav.targetUrl);
      } else if (nav.type === "popstate") {
        window.history.back();
      }
    });
  };

  const formattedType =
    sessionType === "skill_test"
      ? "Skill Assessment"
      : sessionType === "interview"
      ? "AI Mock Interview"
      : sessionType === "live_call"
      ? "Live Call Session"
      : sessionType === "voice_practice"
      ? "Voice Practice"
      : sessionType === "document_processing"
      ? "Document Processing"
      : "Active Session";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="guard-modal-title"
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-[#11183F]/40 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div className="w-full max-w-md rounded-[20px] bg-white/95 backdrop-blur-md border border-white/90 p-6 shadow-[0_20px_56px_rgba(99,102,241,0.18)] space-y-4">
        {/* Warning Icon & Header */}
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-100/80 text-amber-600">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h2 id="guard-modal-title" className="text-base font-extrabold text-[#0F172A] leading-snug">
              Are you sure you want to end this session?
            </h2>
            <p className="text-xs text-[#475569] leading-relaxed">
              You have an active session. Leaving this page will end your current session and any ongoing operations. Do you want to continue?
            </p>
          </div>
        </div>

        {/* Session Details Card */}
        <div className="rounded-2xl border border-indigo-100/70 bg-indigo-50/45 p-3.5 text-xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-bold text-[#64748B] uppercase tracking-wider text-[10px]">Session Type</span>
            <span className="font-bold text-[#2563EB]">{formattedType}</span>
          </div>
          {title && (
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#64748B] uppercase tracking-wider text-[10px]">Activity</span>
              <span className="font-semibold text-[#0F172A] truncate max-w-[220px]">{title}</span>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-2.5 pt-2 border-t border-indigo-100/70">
          <button
            type="button"
            disabled={isTerminating}
            onClick={handleEndAndLeave}
            className="w-full sm:w-auto rounded-full border border-rose-200 bg-rose-100/85 px-5 py-2.5 text-xs font-bold text-rose-700 transition hover:bg-rose-200/85 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {isTerminating ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Ending session...</span>
              </>
            ) : (
              "End Session & Leave"
            )}
          </button>

          <button
            type="button"
            disabled={isTerminating}
            onClick={cancelLeave}
            className="w-full sm:w-auto rounded-full bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-500/20 transition hover:brightness-105 disabled:opacity-50 cursor-pointer"
          >
            Continue Session
          </button>
        </div>
      </div>
    </div>
  );
}

export default ActiveSessionGuardModal;


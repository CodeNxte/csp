"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, X, ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useAuthStore } from "@/stores/auth-store";

const DISMISS_KEY = "careersphere-profile-nudge-dismissed";

/**
 * First-time profile prompt. Shows only when the server says the profile is
 * incomplete; never blocks the dashboard. Dismissal is per-device.
 */
export function ProfileNudge() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(DISMISS_KEY) === "true";
    } catch {
      return false;
    }
  });

  const isComplete = Boolean(
    user?.onboarded ||
    user?.isProfileComplete ||
    user?.is_profile_complete ||
    (user?.profileCompletion !== undefined && Number(user.profileCompletion) >= 100),
  );

  if (dismissed || !user || isComplete) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, "true");
    } catch {
      /* noop */
    }
    setDismissed(true);
  };

  return (
    <div className="flex-none">
      <Card variant="ai" className="p-4 sm:p-5">
        <div className="flex items-start gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white shadow-sm">
            <Sparkles className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-extrabold text-[#0F172A]">Complete Your Career Profile Setup</p>
            <p className="mt-0.5 text-xs text-[#475569] leading-relaxed">
              Add your target job role and current skills to calibrate roadmaps and ATS keyword benchmarks.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button pill size="sm" variant="gradient" onClick={() => router.push("/settings?tab=profile")}>
                Complete Profile <ArrowRight className="h-3.5 w-3.5" />
              </Button>
              <Button pill size="sm" variant="ghost" onClick={dismiss}>
                Dismiss
              </Button>
            </div>
          </div>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Dismiss profile prompt"
            className="rounded-[8px] p-1 text-[#64748B] hover:bg-white hover:text-[#11183F] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </Card>
    </div>
  );
}

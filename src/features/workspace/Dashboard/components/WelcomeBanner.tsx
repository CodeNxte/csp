"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useWorkingTime } from "@/hooks/useWorkingTime";
import { Button } from "@/components/ui/Button";
import { ArrowRight, Clock, Flame, Hand, Rocket, Zap, CheckCircle2, Target } from "lucide-react";
import {
  DASHBOARD_PERFORMANCE_KEY,
  fetchPerformanceOverview,
} from "@/features/workspace/Dashboard/components/dashboardQueryKeys";
import { ProgressBar } from "@/components/ui/Progress";

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export interface WelcomeBannerProps {
  perfData?: Record<string, unknown> | null;
}

export function WelcomeBanner({ perfData: propPerfData }: WelcomeBannerProps = {}) {
  const { user } = useAuth();
  const router = useRouter();
  const [greeting] = useState(getGreeting);

  const { localElapsed, requirementSeconds: hookRequirement, progressPercent: hookProgress } =
    useWorkingTime();

  const { data: fetchedPerfData } = useQuery({
    queryKey: DASHBOARD_PERFORMANCE_KEY,
    queryFn: fetchPerformanceOverview,
    enabled: !propPerfData,
    staleTime: 60_000,
  });
  const perfData = propPerfData ?? fetchedPerfData;
  const perf = (perfData ?? {}) as Record<string, number | undefined>;
  const score = Math.round(perf?.overallScore || perf?.careerScore || 0);

  const requirementSeconds = hookRequirement ?? 1800;
  const dailyWorkingTime = localElapsed;
  const dailyCompleted = dailyWorkingTime >= requirementSeconds;
  const progressPercent =
    hookProgress ?? Math.min(100, Math.round((dailyWorkingTime / requirementSeconds) * 100));

  const firstName = user?.name?.trim().split(/\s+/)[0] || "Student";
  const targetRole =
    (user?.target_role as string | undefined)?.trim() ||
    (user?.targetRole as string | undefined)?.trim() ||
    null;

  return (
    <section
      className="relative overflow-hidden rounded-[20px] border border-[#C7D9FF] bg-gradient-to-br from-white via-[#FAFBFF] to-[#EFF6FF]/70 p-5 sm:p-6 lg:p-7 shadow-card transition-all hover:shadow-card-hover"
      role="banner"
      aria-label="Dashboard welcome banner"
    >
      <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-xl min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C7D9FF] bg-[#EFF6FF] px-3 py-0.5 text-[11px] font-bold text-[#2563EB]">
              <Target className="h-3 w-3" aria-hidden />
              {targetRole ?? "Target Role Not Set"}
            </span>
            <span className="inline-flex items-center rounded-full border border-[#DDD0FF] bg-[#F5F0FF] px-3 py-0.5 text-[11px] font-bold text-[#6D28D9]">
              CareerScore™ {score}/100
            </span>
          </div>

          <h2 className="flex flex-wrap items-center gap-2 text-xl sm:text-2xl lg:text-3xl font-extrabold tracking-tight text-[#11183F] break-words">
            <span>
              {greeting}, {firstName}
            </span>
            <Hand className="h-6 w-6 text-[#2563EB] animate-wave shrink-0" aria-hidden="true" />
          </h2>

          <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#64748B]">
            Focus on your highest-leverage gap today across roadmaps, ATS tailoring, and mock drills.
          </p>

          <div className="mt-4 flex flex-col sm:flex-row flex-wrap gap-2.5">
            <Button
              size="sm"
              variant="primary"
              onClick={() => router.push("/skills")}
              aria-label="Continue skill roadmap"
              icon={Zap}
            >
              Continue Skill Roadmap
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => router.push("/career-score")}
              aria-label="View CareerScore diagnostics"
            >
              CareerScore™ Diagnostics <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>

        {/* Right Daily Activity Telemetry Box */}
        <div className="flex w-full items-center rounded-[16px] border border-[#E2E8F0] bg-white p-4 sm:p-5 lg:w-auto lg:min-w-[270px] shadow-card">
          <div className="w-full space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                Today&apos;s Focus Goal
              </span>
              <span className="text-xs font-bold text-[#2563EB]">{progressPercent}%</span>
            </div>

            <ProgressBar value={progressPercent} color={dailyCompleted ? "success" : "accent"} size="xs" />

            <div className="pt-1 space-y-1.5 text-xs">
              <div className="flex items-center justify-between text-[#64748B] font-medium">
                <span className="flex items-center gap-1.5">
                  <Flame className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" /> Time Active
                </span>
                <span className="font-bold text-[#11183F]">
                  {Math.floor(dailyWorkingTime / 60)}m / {Math.floor(requirementSeconds / 60)}m
                </span>
              </div>

              {dailyCompleted ? (
                <p className="flex items-center gap-1.5 text-[#16A34A] font-semibold text-xs">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> Daily goal completed
                </p>
              ) : (
                <div className="flex items-center justify-between text-[#64748B] text-[11px]">
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" /> Remaining
                  </span>
                  <span>
                    {Math.max(0, Math.ceil((requirementSeconds - dailyWorkingTime) / 60))} min to goal
                  </span>
                </div>
              )}

              <div className="pt-2 border-t border-[#E2E8F0] flex items-center justify-between text-[11px]">
                <span className="flex items-center gap-1 text-[#64748B]">
                  <Rocket className="h-3.5 w-3.5 text-[#8B5CF6]" aria-hidden="true" /> Total XP
                </span>
                <span className="font-bold text-[#6D28D9]">{user?.xp ?? 0} XP</span>
              </div>

              <div className="flex items-center justify-between text-[11px]">
                <span className="flex items-center gap-1 text-[#64748B]">
                  <Flame className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" /> Streak
                </span>
                <span className="font-bold text-[#D97706]">{user?.streak ?? 0} Days</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

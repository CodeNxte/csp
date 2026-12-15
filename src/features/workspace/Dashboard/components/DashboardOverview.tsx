"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  BarChart3,
  Bot,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  Code2,
  Crown,
  Flame,
  GraduationCap,
  Play,
  Sparkles,
  Star,
  TrendingUp,
  Trophy,
  UserCircle2,
} from "lucide-react";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { ProgressRing } from "@/components/ui/ProgressRing";
import { Dropdown } from "@/components/ui/Dropdown";
import { ShieldMedalIcon } from "@/components/ui/ReferenceIllustrations";
import { cn } from "@/lib/cn";

const RECOMMENDED_TRACKS = [
  {
    id: "fs-react",
    title: "Full Stack Web Development with React",
    rating: "4.8",
    learners: "12.5K learners",
    href: "/skills",
    tag: "</>",
    accent: "from-[#1E2952] via-[#2B3B78] to-[#4338CA]",
  },
  {
    id: "ai-interview",
    title: "System Design & AI Interview Mastery",
    rating: "4.9",
    learners: "8.4K learners",
    href: "/studio",
    tag: "AI",
    accent: "from-[#312E81] via-[#5B21B6] to-[#9333EA]",
  },
  {
    id: "ats-pro",
    title: "Executive ATS Resume & Role Blueprint",
    rating: "4.8",
    learners: "9.1K learners",
    href: "/ats-check",
    tag: "ATS",
    accent: "from-[#1D4ED8] via-[#4F46E5] to-[#7C3AED]",
  },
];

const STATS_BY_PERIOD: Record<
  string,
  { courses: number; practice: number; achievements: number; studyTime: string }
> = {
  month: { courses: 12, practice: 32, achievements: 5, studyTime: "24h" },
  week: { courses: 4, practice: 11, achievements: 2, studyTime: "6.5h" },
  all: { courses: 28, practice: 94, achievements: 14, studyTime: "78h" },
};

export default function DashboardOverview() {
  const user = useWorkspaceStore((s) => s.user);
  const overviewCareerScore = useWorkspaceStore((s) => s.overviewCareerScore);
  const activities = useWorkspaceStore((s) => s.activities);

  const [period, setPeriod] = useState("month");
  const [progressView, setProgressView] = useState("all");
  const [recIdx, setRecIdx] = useState(0);

  const activeStats = STATS_BY_PERIOD[period] ?? STATS_BY_PERIOD.month;
  const activeRec = RECOMMENDED_TRACKS[recIdx % RECOMMENDED_TRACKS.length];

  const learningRings =
    progressView === "core"
      ? [
          { label: "Courses", value: 78, colors: ["#38BDF8", "#3B82F6", "#6366F1"] as [string, string, string] },
          { label: "Skills", value: 62, colors: ["#3B82F6", "#6366F1", "#8B5CF6"] as [string, string, string] },
          { label: "Aptitude", value: 45, colors: ["#6366F1", "#8B5CF6", "#A855F7"] as [string, string, string] },
          { label: "Interview", value: 70, colors: ["#38BDF8", "#6366F1", "#D946EF"] as [string, string, string] },
        ]
      : [
          { label: "Courses", value: 78, colors: ["#38BDF8", "#3B82F6", "#6366F1"] as [string, string, string] },
          { label: "Skills", value: 62, colors: ["#3B82F6", "#6366F1", "#8B5CF6"] as [string, string, string] },
          { label: "Aptitude", value: 45, colors: ["#6366F1", "#8B5CF6", "#A855F7"] as [string, string, string] },
          { label: "Interview", value: 70, colors: ["#38BDF8", "#6366F1", "#D946EF"] as [string, string, string] },
        ];

  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 pt-3 pb-6 sm:px-6 lg:px-7 space-y-4">
      {/* Row 1: Top 4 Quick-Nav Pill Buttons matching exact reference */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href="/career-score"
          className="group flex h-[54px] items-center justify-between rounded-full bg-gradient-to-r from-[#3B82F6] via-[#6366F1] to-[#C026D3] px-5 text-white shadow-[0_10px_24px_rgba(99,102,241,0.28)] transition hover:-translate-y-0.5 hover:brightness-105"
        >
          <span className="flex items-center gap-3 text-[14px] font-bold">
            <BarChart3 className="h-5 w-5 shrink-0" />
            <span>Analytical Dashboard</span>
          </span>
          <ArrowRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
        </Link>

        <Link
          href="/skills"
          className="group flex h-[54px] items-center justify-between rounded-full border border-white/95 bg-white/90 px-5 text-[#11183F] shadow-[0_6px_22px_rgba(99,102,241,0.07)] backdrop-blur-md transition hover:-translate-y-0.5 hover:bg-white"
        >
          <span className="flex items-center gap-3 text-[14px] font-bold">
            <GraduationCap className="h-5 w-5 shrink-0 text-[#3B82F6]" />
            <span>Courses</span>
          </span>
          <ArrowRight className="h-4 w-4 shrink-0 text-[#4B5578] transition-transform group-hover:translate-x-0.5" />
        </Link>

        <Link
          href="/mentor"
          className="group flex h-[54px] items-center justify-between rounded-full border border-white/95 bg-gradient-to-r from-[#F3EDFF]/95 to-[#FCEEFF]/95 px-5 text-[#11183F] shadow-[0_6px_22px_rgba(139,92,246,0.09)] backdrop-blur-md transition hover:-translate-y-0.5"
        >
          <span className="flex items-center gap-3 text-[14px] font-bold">
            <Bot className="h-5 w-5 shrink-0 text-[#7C3AED]" />
            <span>AI Mentor</span>
          </span>
          <ArrowRight className="h-4 w-4 shrink-0 text-[#6D28D9] transition-transform group-hover:translate-x-0.5" />
        </Link>

        <Link
          href="/settings?tab=profile"
          className="group flex h-[54px] items-center justify-between rounded-full border border-white/95 bg-white/90 px-5 text-[#11183F] shadow-[0_6px_22px_rgba(99,102,241,0.07)] backdrop-blur-md transition hover:-translate-y-0.5 hover:bg-white"
        >
          <span className="flex items-center gap-3 text-[14px] font-bold">
            <UserCircle2 className="h-5 w-5 shrink-0 text-[#3B82F6]" />
            <span>Profile</span>
          </span>
          <ArrowRight className="h-4 w-4 shrink-0 text-[#4B5578] transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>

      {/* Row 2: Hero Banner (8 cols) + Your Career Score Ring Card (4 cols) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-stretch">
        {/* Hero Card */}
        <section className="cs-hero-card relative overflow-hidden lg:col-span-8 flex flex-col justify-between p-6 sm:p-8 min-h-[250px]">
          {/* Soft blended student artwork on the right */}
          <div className="pointer-events-none hidden sm:block absolute inset-y-0 right-0 w-[52%] overflow-hidden">
            <Image
              src="/illustrations/hero-student.jpg"
              alt="Learner holding notebooks"
              fill
              sizes="(max-width: 1024px) 50vw, 480px"
              className="object-cover object-right opacity-95"
              style={{
                maskImage: "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.65) 26%, black 55%)",
                WebkitMaskImage:
                  "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.65) 26%, black 55%)",
              }}
              priority
            />
          </div>

          <div className="relative z-10 max-w-[430px]">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3.5 py-1 text-xs font-bold text-[#6D28D9] shadow-xs border border-white">
              Welcome Back, {user.name}! 👋
            </span>

            <h1 className="mt-3.5 text-[26px] sm:text-[36px] font-extrabold tracking-tight text-[#11183F] leading-[1.14]">
              <span className="whitespace-nowrap">Learn · Grow</span>{" "}
              <span className="whitespace-nowrap">· Achieve</span>
            </h1>

            <p className="mt-2.5 text-[14.5px] font-medium leading-relaxed text-[#374166]">
              Your AI-powered learning partner for a brighter career future.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/skills"
                className="cs-btn-gradient inline-flex h-11 items-center gap-2 px-6 text-[13.5px] font-bold whitespace-nowrap"
              >
                <span>Continue Learning</span>
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                href="/career-score"
                className="cs-btn-white inline-flex h-11 items-center gap-2 px-5 text-[13.5px] font-bold whitespace-nowrap"
              >
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#4F46E5] text-white">
                  <Play className="h-2.5 w-2.5 fill-current ml-0.5" />
                </span>
                <span>View Progress</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Your Career Score Card */}
        <section className="cs-frosted-card lg:col-span-4 flex flex-col items-center justify-between p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-[#F59E0B]" />
            <h2 className="text-[16px] font-extrabold text-[#11183F]">Your Career Score</h2>
          </div>

          <div className="my-2">
            <ProgressRing
              value={overviewCareerScore}
              size={134}
              strokeWidth={11}
              openBottom
              label={`${overviewCareerScore}`}
              sublabel="/100"
              valueClassName="text-[32px] leading-none"
              gradientColors={["#38BDF8", "#6366F1", "#EC4899"]}
            />
          </div>

          <div className="flex w-full flex-col items-center gap-2.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F9F0] px-3 py-1 text-xs font-bold text-[#059669]">
              <TrendingUp className="h-3.5 w-3.5" />
              +8 this month
            </span>

            <Link
              href="/leaderboard"
              className="flex w-full items-center justify-center gap-1.5 rounded-full bg-[#F3EEFF] px-4 py-2 text-xs font-bold text-[#6D28D9] transition hover:bg-[#EAE0FF]"
            >
              <Star className="h-3.5 w-3.5 fill-[#7C3AED] text-[#7C3AED]" />
              <span>Top 10% in Learners</span>
            </Link>
          </div>
        </section>
      </div>

      {/* Row 3: Learning Progress (5 cols) + Your Stats (4 cols) + Upgrade to Pro Plan (3 cols) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-stretch">
        {/* Learning Progress */}
        <section className="cs-frosted-card lg:col-span-5 flex flex-col justify-between p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[#4F46E5]" />
              <h2 className="text-[15.5px] font-extrabold text-[#11183F]">Learning Progress</h2>
            </div>
            <Dropdown
              value={progressView}
              onChange={setProgressView}
              ariaLabel="Learning progress view"
              options={[
                { value: "all", label: "View Details" },
                { value: "core", label: "Core Pillars" },
              ]}
            />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {learningRings.map((ring) => (
              <Link
                key={ring.label}
                href={
                  ring.label === "Courses"
                    ? "/skills"
                    : ring.label === "Skills"
                      ? "/skills"
                      : ring.label === "Aptitude"
                        ? "/aptitude"
                        : "/studio"
                }
                className="group flex flex-col items-center gap-2 rounded-2xl p-1.5 transition hover:bg-[#F5F7FF]/80"
              >
                <ProgressRing
                  value={ring.value}
                  size={84}
                  strokeWidth={7}
                  label={`${ring.value}%`}
                  valueClassName="text-[16px]"
                  gradientColors={ring.colors}
                />
                <span className="text-[12.5px] font-bold text-[#11183F] group-hover:text-[#4F46E5]">
                  {ring.label}
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Your Stats */}
        <section className="cs-frosted-card lg:col-span-4 flex flex-col justify-between p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Star className="h-4 w-4 fill-[#7C3AED] text-[#7C3AED]" />
              <h2 className="text-[15.5px] font-extrabold text-[#11183F]">Your Stats</h2>
            </div>
            <Dropdown
              value={period}
              onChange={setPeriod}
              ariaLabel="Stats timeframe"
              options={[
                { value: "month", label: "This Month" },
                { value: "week", label: "This Week" },
                { value: "all", label: "All Time" },
              ]}
            />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {[
              {
                label: "Courses",
                value: activeStats.courses,
                bg: "bg-[#EFF5FF]",
                iconBg: "text-[#2563EB]",
                icon: BookOpen,
              },
              {
                label: "Practice",
                value: activeStats.practice,
                bg: "bg-[#F4F0FF]",
                iconBg: "text-[#7C3AED]",
                icon: CheckCircle2,
              },
              {
                label: "Achievements",
                value: activeStats.achievements,
                bg: "bg-[#ECFDF5]",
                iconBg: "text-[#10B981]",
                icon: Trophy,
              },
              {
                label: "Study Time",
                value: activeStats.studyTime,
                bg: "bg-[#FFF7ED]",
                iconBg: "text-[#F97316]",
                icon: Flame,
              },
            ].map((tile) => (
              <div
                key={tile.label}
                className={cn(
                  "flex flex-col items-center justify-center rounded-2xl px-2 py-3.5 text-center",
                  tile.bg,
                )}
              >
                <tile.icon className={cn("h-5 w-5 mb-2", tile.iconBg)} />
                <span className="cs-tabular text-[19px] font-extrabold text-[#11183F] leading-none">
                  {tile.value}
                </span>
                <span className="mt-1.5 text-[11px] font-semibold text-[#4B5578] whitespace-nowrap">
                  {tile.label}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Upgrade to Pro Plan Card */}
        <section className="cs-spotlight-card relative overflow-hidden lg:col-span-3 flex flex-col justify-between p-5 text-white">
          <div className="pointer-events-none absolute -right-4 -bottom-4 h-36 w-36 overflow-hidden rounded-full opacity-90">
            <Image
              src="/illustrations/upgrade-rocket.jpg"
              alt="Upgrade rocket"
              fill
              sizes="150px"
              className="object-cover mix-blend-lighten"
            />
          </div>

          <div className="relative z-10 max-w-[175px]">
            <div className="flex items-center gap-1.5">
              <Crown className="h-5 w-5 fill-[#FDE047] text-[#FDE047] shrink-0" />
              <h2 className="text-[16px] font-extrabold text-white leading-tight">
                Upgrade to Pro Plan
              </h2>
            </div>
            <p className="mt-2 text-xs font-medium leading-relaxed text-white/90">
              Unlock more features and accelerate your career.
            </p>
          </div>

          <div className="relative z-10 mt-4">
            <Link
              href="/pricing"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-extrabold text-[#11183F] shadow-sm transition hover:-translate-y-0.5 hover:bg-[#F8FAFF]"
            >
              <span>Upgrade Now</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#4F46E5]" />
            </Link>
          </div>
        </section>
      </div>

      {/* Row 4: Recommended for You (4 cols) + Recent Activities (4 cols) + Achievements (4 cols) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-stretch">
        {/* Recommended for You */}
        <section className="cs-frosted-card lg:col-span-4 flex flex-col justify-between p-5">
          <div className="flex items-center justify-between gap-2 mb-3.5">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#7C3AED]" />
              <h2 className="text-[15.5px] font-extrabold text-[#11183F]">Recommended for You</h2>
            </div>
            <Link
              href="/explorers"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#4F46E5] hover:underline whitespace-nowrap"
            >
              <span>View All</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="relative flex items-center gap-3 rounded-2xl border border-[#E8ECFA] bg-[#FAFBFF] p-3">
            <div
              className={cn(
                "flex h-[96px] w-[92px] shrink-0 flex-col items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-sm",
                activeRec.accent,
              )}
            >
              <Code2 className="h-7 w-7 text-sky-300" />
              <span className="mt-1.5 font-mono text-[11px] font-bold tracking-wider text-white/90">
                {activeRec.tag}
              </span>
            </div>

            <div className="min-w-0 flex-1 pr-7">
              <p className="text-[13px] font-extrabold leading-snug text-[#11183F]">
                {activeRec.title}
              </p>
              <p className="mt-1 flex items-center gap-1 text-[11.5px] font-semibold text-[#5B6488]">
                <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                <span className="font-bold text-[#11183F]">{activeRec.rating}</span>
                <span>({activeRec.learners})</span>
              </p>
              <Link
                href={activeRec.href}
                className="cs-btn-gradient mt-3 inline-flex h-8 items-center gap-1.5 px-4 text-xs font-bold"
              >
                <span>Enroll Now</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <button
              type="button"
              onClick={() => setRecIdx((i) => (i + 1) % RECOMMENDED_TRACKS.length)}
              aria-label="Next recommended course"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E4E9F7] bg-white text-[#11183F] shadow-sm transition hover:border-[#C7D4FF] hover:bg-[#F5F7FF]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </section>

        {/* Recent Activities */}
        <section className="cs-frosted-card lg:col-span-4 flex flex-col justify-between p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#4F46E5]" />
              <h2 className="text-[15.5px] font-extrabold text-[#11183F]">Recent Activities</h2>
            </div>
            <Link
              href="/notifications"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#4F46E5] hover:underline whitespace-nowrap"
            >
              <span>View All</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <ul className="divide-y divide-[#EEF1FA]">
            {activities.slice(0, 3).map((act) => (
              <li key={act.id}>
                <Link
                  href={act.href}
                  className="flex items-center justify-between gap-3 py-2.5 transition hover:opacity-85"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {act.type === "completed" ? (
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E6F9F0] text-[#10B981]">
                        <CheckCircle2 className="h-4 w-4" />
                      </span>
                    ) : act.type === "started" ? (
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#EEF2FF] text-[#4F46E5]">
                        <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
                      </span>
                    ) : (
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#FFF7E6] text-[#F59E0B]">
                        <Trophy className="h-4 w-4" />
                      </span>
                    )}
                    <span className="truncate text-[13px] font-semibold text-[#11183F]">
                      {act.title}
                    </span>
                  </div>
                  <span className="shrink-0 text-[11.5px] font-semibold text-[#6B7599]">
                    {act.timeAgo}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Achievements */}
        <section className="cs-frosted-card lg:col-span-4 flex flex-col justify-between p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-[#F59E0B]" />
              <h2 className="text-[15.5px] font-extrabold text-[#11183F]">Achievements</h2>
            </div>
            <Link
              href="/achievements"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#4F46E5] hover:underline whitespace-nowrap"
            >
              <span>View All</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {[
              { title: "Quick Learner", xp: "+100 XP", color: "purple" as const, symbol: "★" },
              { title: "Top Performer", xp: "+500 XP", color: "amber" as const, symbol: "♛" },
              { title: "Skill Master", xp: "+300 XP", color: "blue" as const, symbol: "❖" },
            ].map((badge) => (
              <Link
                key={badge.title}
                href="/achievements"
                className="flex flex-col items-center rounded-2xl border border-[#EEF1FA] bg-[#F8F9FF] px-2 py-3 text-center transition hover:-translate-y-0.5 hover:border-[#D8D4FF] hover:bg-white"
              >
                <ShieldMedalIcon color={badge.color} symbol={badge.symbol} size="sm" />
                <span className="mt-2 text-[11.5px] font-extrabold text-[#11183F] leading-tight">
                  {badge.title}
                </span>
                <span className="mt-0.5 text-[11px] font-bold text-[#4F46E5] cs-tabular">
                  {badge.xp}
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

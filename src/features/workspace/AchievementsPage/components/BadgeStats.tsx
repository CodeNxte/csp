"use client";

import { Trophy, Target, Lock, Sparkles } from "lucide-react";

export interface BadgeStatsProps {
  earned: number;
  inProgress: number;
  locked: number;
  totalXP?: number;
}

export function BadgeStats({ earned, inProgress, locked, totalXP = 0 }: BadgeStatsProps) {
  const total = earned + inProgress + locked;
  const earnedPercent = total > 0 ? Math.round((earned / total) * 100) : 0;

  const stats = [
    {
      label: "Credentials Earned",
      value: earned,
      sub: `${earnedPercent}% of total credentials unlocked`,
      icon: Trophy,
      iconColor: "text-[#2563EB]",
      iconBg: "bg-[#2563EB]/10 border-[#2563EB]/20",
    },
    {
      label: "In-Progress Milestones",
      value: inProgress,
      sub: "Active assessments & speech tracks",
      icon: Target,
      iconColor: "text-[#2563EB]",
      iconBg: "bg-[#2563EB]/10 border-[#2563EB]/20",
    },
    {
      label: "Locked Achievements",
      value: locked,
      sub: "Complete simulations to unlock",
      icon: Lock,
      iconColor: "text-slate-400",
      iconBg: "bg-slate-100 border-slate-200",
    },
    {
      label: "Achievement XP",
      value: totalXP.toLocaleString(),
      sub: "Earned from verified credentials",
      icon: Sparkles,
      iconColor: "text-[#2563EB]",
      iconBg: "bg-gradient-to-br from-[#2563EB]/10 to-[#2563EB]/15 border-[#2563EB]/25",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] p-6 shadow-xs flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {stat.label}
            </span>
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl border ${stat.iconBg}`}
            >
              <stat.icon className={`h-5 w-5 ${stat.iconColor}`} />
            </div>
          </div>

          <div className="mt-3">
            <p className="text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
              {stat.value}
            </p>
            <p className="mt-1 text-xs text-slate-500 leading-snug font-medium">
              {stat.sub}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

export default BadgeStats;

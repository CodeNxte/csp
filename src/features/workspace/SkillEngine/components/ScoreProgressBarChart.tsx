"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { BarChart3 } from "lucide-react";
import { cn } from "@/lib/cn";

export interface StageProgressData {
  stage: string;
  score: number;
  completed: boolean;
}

interface ScoreProgressBarChartProps {
  data: StageProgressData[];
  className?: string;
}

export default function ScoreProgressBarChart({ data, className }: ScoreProgressBarChartProps) {
  if (!data.length) {
    return (
      <div
        className={cn(
          "rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)]",
          className,
        )}
      >
        <div className="flex items-center gap-2.5 pb-3 border-b border-indigo-100/70">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] to-[#6366F1] text-white shadow-2xs">
            <BarChart3 className="w-4 h-4" aria-hidden />
          </div>
          <h3 className="text-base font-extrabold text-[#0F172A]">Score Progress</h3>
        </div>
        <div className="mt-5 rounded-2xl border border-indigo-100/70 bg-indigo-50/50 text-center py-10 px-4">
          <p className="text-xs font-medium text-[#64748B]">
            Complete skill tests to visualize your stage-by-stage progression.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "rounded-[20px] border border-indigo-100/80 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)]",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-indigo-100/70">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] to-[#6366F1] text-white shadow-2xs">
            <BarChart3 className="w-4 h-4" aria-hidden />
          </div>
          <h3 className="text-base font-extrabold text-[#0F172A]">Score Progress</h3>
        </div>
        <span className="rounded-full bg-indigo-50 px-3 py-0.5 text-[11px] font-semibold text-indigo-600">
          50% Final + 50% Avg Tests
        </span>
      </div>
      <div className="mt-5" style={{ height: 280 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical">
            <defs>
              <linearGradient id="skillStageBarGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#2563EB" />
                <stop offset="55%" stopColor="#6366F1" />
                <stop offset="100%" stopColor="#A855F7" />
              </linearGradient>
              <linearGradient id="skillStageBarMuted" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#C7D9FF" />
                <stop offset="100%" stopColor="#DDD0FF" />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,102,241,0.12)" vertical={false} />
            <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10, fill: "#64748B" }} allowDecimals={false} />
            <YAxis dataKey="stage" type="category" tick={{ fontSize: 11, fill: "#0F172A" }} width={84} />
            <Tooltip
              contentStyle={{
                background: "rgba(255,255,255,0.95)",
                borderRadius: 12,
                fontSize: 12,
                border: "1px solid #E0E7FF",
                boxShadow: "0 8px 24px rgba(99,102,241,0.12)",
              }}
              formatter={(value: unknown) => [`${Number(value) || 0}%`, "Score"]}
            />
            <Bar dataKey="score" radius={[0, 8, 8, 0]} maxBarSize={30}>
              {data.map((entry, i) => (
                <Cell
                  key={i}
                  fill={entry.completed ? "url(#skillStageBarGrad)" : "url(#skillStageBarMuted)"}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-4 flex items-center gap-4 text-[11px] font-medium text-[#64748B]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-3 rounded-full bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7]" />
          Completed Stage
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-3 rounded-full bg-indigo-200" />
          Upcoming Stage
        </span>
      </div>
    </div>
  );
}
"use client";
import {
  AreaChart,
  Area,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

import { CHART_COLORS, accuracyColor } from "@/lib/chart-palette";

export const RANGE_SLICE: Record<string, number> = { today: 1, "7d": 7, "30d": 30, "90d": 30, custom: 30 };

const TOOLTIP_STYLE = { background: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: 10, fontSize: 12, boxShadow: "0 4px 16px rgba(30, 64, 175, 0.08)" };

type SignupPoint = { day: string; signups: number };
type AttemptPoint = { day: string; aptitude: number; skill: number };
type ScoreBucket = { range: string; users: number };
type ContentBucket = { label: string; count: number };
type AccuracyRow = { id: number | string; accuracy: number };

export function RegistrationsChart({
  data,
  range,
  RANGE_SLICE,
}: {
  data: SignupPoint[];
  range: string;
  RANGE_SLICE: Record<string, number>;
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data.slice(-RANGE_SLICE[range])}>
        <defs>
          <linearGradient id="gSign" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={CHART_COLORS[0]} stopOpacity={0.35} />
            <stop offset="100%" stopColor={CHART_COLORS[0]} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.15)" />
        <XAxis dataKey="day" tick={{ fontSize: 10 }} />
        <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
        <Tooltip contentStyle={TOOLTIP_STYLE} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
        <Area type="monotone" dataKey="signups" stroke={CHART_COLORS[0]} fill="url(#gSign)" name="Signups" />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function AttemptsChart({
  data,
  range,
  RANGE_SLICE,
}: {
  data: AttemptPoint[];
  range: string;
  RANGE_SLICE: Record<string, number>;
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data.slice(-Math.min(RANGE_SLICE[range], 30))}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.15)" />
        <XAxis dataKey="day" tick={{ fontSize: 10 }} />
        <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
        <Tooltip contentStyle={TOOLTIP_STYLE} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
        <Line type="monotone" dataKey="aptitude" stroke={CHART_COLORS[0]} strokeWidth={2.5} dot={false} />
        <Line type="monotone" dataKey="skill" stroke={CHART_COLORS[1]} strokeWidth={2.5} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function ScoreDistributionChart({ data }: { data: ScoreBucket[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.15)" />
        <XAxis dataKey="range" tick={{ fontSize: 10 }} />
        <YAxis tick={{ fontSize: 10 }} />
        <Tooltip contentStyle={TOOLTIP_STYLE} />
        <Bar dataKey="users" radius={[6, 6, 0, 0]}>
          {data.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function ContentDistributionChart({ data }: { data: ContentBucket[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie data={data} dataKey="count" nameKey="label" innerRadius={45} outerRadius={80} paddingAngle={3}>
          {data.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
        </Pie>
        <Tooltip contentStyle={TOOLTIP_STYLE} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function AccuracyBarChart({ data }: { data: AccuracyRow[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data.slice(0, 12)}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.15)" />
        <XAxis dataKey="id" tick={{ fontSize: 10 }} />
        <YAxis tick={{ fontSize: 10 }} domain={[0, 100]} />
        <Tooltip contentStyle={TOOLTIP_STYLE} />
        <Bar dataKey="accuracy" radius={[6, 6, 0, 0]}>
          {data.slice(0, 12).map((q, i) => <Cell key={i} fill={accuracyColor(q.accuracy)} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function UserPerformanceTrendChart({ data }: { data?: Array<Record<string, unknown>> }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data || []}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.15)" />
        <XAxis dataKey="day" tick={{ fontSize: 10 }} />
        <YAxis tick={{ fontSize: 10 }} domain={[0, 100]} />
        <Tooltip contentStyle={TOOLTIP_STYLE} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
        <Area type="monotone" dataKey="aptitude" stroke={CHART_COLORS[0]} fill={`${CHART_COLORS[0]}22`} strokeWidth={2} />
        <Area type="monotone" dataKey="skill" stroke={CHART_COLORS[1]} fill={`${CHART_COLORS[1]}22`} strokeWidth={2} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

"use client";

import React from "react";
import { CheckCircle2, Layers, Play, Sparkles, Target } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";

export interface RoleDetailGap {
  role?: string;
  experience_level?: string;
  skillRequirements?: {
    mustHave?: string[];
    goodToHave?: string[];
    coreTopics?: string[];
    bonusAdvanced?: string[];
  };
  tools?: string[];
}

export interface SkillSessionRow {
  id: number;
  skill: string;
  difficulty?: string;
  score: number | null;
  status: string;
  totalQuestions?: number;
  submittedAt?: string | null;
}

interface Props {
  roleDetail: RoleDetailGap | null;
  passedSkillNames: Set<string>;
  recentSessions: SkillSessionRow[];
  startingSkill: string | null;
  onStartTest: (skill: string) => void;
}

export function GapAnalysisAndTrends({
  roleDetail,
  passedSkillNames,
  recentSessions,
  startingSkill,
  onStartTest,
}: Props) {
  const mustHave = roleDetail?.skillRequirements?.mustHave || [];
  const goodToHave = roleDetail?.skillRequirements?.goodToHave || [];
  const coreTopics = roleDetail?.skillRequirements?.coreTopics || [];

  const completedSessions = recentSessions.filter((s) => s.status === "completed" && s.score != null);
  const chartData = [...completedSessions]
    .slice(0, 8)
    .reverse()
    .map((s) => ({
      name: s.skill.length > 12 ? `${s.skill.slice(0, 12)}…` : s.skill,
      score: Number(s.score ?? 0),
    }));

  const cols: ColumnDef<SkillSessionRow>[] = [
    {
      key: "skill",
      header: "Skill / Track",
      render: (r) => (
        <div>
          <p className="font-bold text-[#111B55]">{r.skill}</p>
          <p className="text-[11px] text-[#68739B]">{r.difficulty || "Medium"}</p>
        </div>
      ),
    },
    {
      key: "score",
      header: "Score",
      align: "center",
      render: (r) => (
        <Badge tone={(r.score ?? 0) >= 60 ? "success" : "warning"}>
          {r.score != null ? `${r.score}%` : r.status}
        </Badge>
      ),
    },
    {
      key: "submittedAt",
      header: "Date",
      align: "right",
      render: (r) => (
        <span className="text-xs text-[#68739B]">
          {r.submittedAt ? new Date(r.submittedAt).toLocaleDateString() : "In progress"}
        </span>
      ),
    },
    {
      key: "action",
      header: "",
      align: "right",
      render: (r) => (
        <Button
          size="sm"
          variant="soft"
          loading={startingSkill === r.skill}
          onClick={() => onStartTest(r.skill)}
        >
          <Play className="h-3 w-3" />
          <span>Retake</span>
        </Button>
      ),
    },
  ];

  const renderGroup = (label: string, items: string[], tone: "blue" | "purple" | "neutral") => {
    if (items.length === 0) return null;
    return (
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-[#68739B]">{label}</p>
        <div className="flex flex-wrap gap-2">
          {items.map((sk) => {
            const cleared = passedSkillNames.has(sk.toLowerCase());
            return (
              <button
                key={sk}
                type="button"
                onClick={() => onStartTest(sk)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  cleared
                    ? "border-[#16B981]/30 bg-[#16B981]/10 text-[#0F8C61]"
                    : tone === "blue"
                      ? "border-[#3185F6]/25 bg-[#EAF3FF]/60 text-[#111B55] hover:border-[#3185F6]"
                      : "border-[#E1E5F5] bg-[#F5F6FF] text-[#111B55] hover:border-[#7138E8]"
                }`}
              >
                {cleared ? <CheckCircle2 className="h-3.5 w-3.5 text-[#16B981]" /> : <Sparkles className="h-3 w-3 text-[#3185F6]" />}
                <span>{sk}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-x-4 gap-y-5 items-stretch">
        <Card className="lg:col-span-7 h-full flex flex-col justify-between space-y-4" padding="md">
          <CardHeader
            title="Target-Role Skill Gap Matrix"
            subtitle="Click any skill chip below to launch a quick diagnostic check."
            icon={<Target className="h-4 w-4" />}
          />
          {mustHave.length === 0 && goodToHave.length === 0 && coreTopics.length === 0 ? (
            <p className="text-xs text-[#68739B] py-4">Role gap curriculum is synced with your active roadmap stages above.</p>
          ) : (
            <div className="space-y-4">
              {renderGroup("Must-Have Competencies", mustHave, "blue")}
              {renderGroup("Good-to-Have Stack", goodToHave, "purple")}
              {renderGroup("Core Architecture & Topics", coreTopics, "neutral")}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-5 h-full flex flex-col justify-between" padding="md">
          <CardHeader
            title="Recent Score Trend"
            subtitle="Your last 8 completed skill checks"
            icon={<Layers className="h-4 w-4" />}
          />
          {chartData.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-10">
              <p className="text-xs text-[#68739B] text-center">Complete a skill assessment to see score trends.</p>
            </div>
          ) : (
            <div className="flex-1 min-h-[224px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E1E5F5" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#68739B" }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "#68739B" }} />
                  <Tooltip />
                  <Bar dataKey="score" fill="#7138E8" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      <Card padding="md">
        <CardHeader title="Skill Assessment Ledger" subtitle="Server-graded history with instant retake" />
        <DataTable
          columns={cols}
          rows={recentSessions}
          keyExtractor={(r) => r.id}
          emptyMessage="No skill assessment sessions logged yet."
        />
      </Card>
    </div>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import { Award, Crown, Flame, Medal, Share2, Trophy, Zap } from "lucide-react";
import toast from "react-hot-toast";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { ShareCardModal } from "@/components/ui/ShareCardModal";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { useAuthStore } from "@/stores/auth-store";
import { gamifyService } from "@/services/api";

interface LeaderRow {
  rank: number;
  id?: number;
  userId?: number;
  name: string;
  username?: string | null;
  targetRole?: string | null;
  xp: number;
  streak: number;
  careerScore: number;
  level: number | string;
  isMe?: boolean;
}

export function Leaderboard() {
  const { user } = useAuthStore();
  const [rows, setRows] = useState<LeaderRow[]>([]);
  const [me, setMe] = useState<LeaderRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    gamifyService
      .getLeaderboard(1, 30)
      .then((res) => {
        setRows((res.leaderboard || []) as unknown as LeaderRow[]);
        setMe((res.me || null) as unknown as LeaderRow | null);
      })
      .catch(() => {
        toast.error("Could not load cohort leaderboard.");
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <PageWrapper title="Cohort Leaderboard" subtitle="Loading live XP and CareerScore rankings...">
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <LoadingSkeleton className="h-36" />
            <LoadingSkeleton className="h-36" />
            <LoadingSkeleton className="h-36" />
          </div>
          <LoadingSkeleton className="h-72" />
        </div>
      </PageWrapper>
    );
  }

  const top3 = rows.slice(0, 3);
  const columns: ColumnDef<LeaderRow>[] = [
    {
      key: "rank",
      header: "Rank",
      render: (r) => (
        <span className="font-extrabold text-[#111B55] tabular-nums">#{r.rank}</span>
      ),
    },
    {
      key: "name",
      header: "Candidate",
      render: (r) => (
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-full bg-brand-gradient text-white text-xs font-bold flex items-center justify-center shrink-0">
            {r.name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-[#111B55] truncate">{r.name}</span>
              {r.isMe && <Badge tone="blue">You</Badge>}
            </div>
            <p className="text-xs text-[#68739B] truncate">
              {r.targetRole || "Candidate"} {r.username ? `· @${r.username}` : ""}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "careerScore",
      header: "CareerScore",
      align: "center",
      render: (r) => <Badge tone={r.careerScore >= 80 ? "success" : "purple"}>{r.careerScore}%</Badge>,
    },
    {
      key: "streak",
      header: "Streak",
      align: "center",
      render: (r) => (
        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#111B55] tabular-nums">
          <Flame className="h-3.5 w-3.5 text-[#D94FEA]" />
          {r.streak}d
        </span>
      ),
    },
    {
      key: "xp",
      header: "Total XP",
      align: "right",
      render: (r) => <span className="font-extrabold text-[#3185F6] tabular-nums">{r.xp.toLocaleString()}</span>,
    },
  ];

  return (
    <PageWrapper
      title="Cohort Leaderboard"
      subtitle="See how your CareerScore, streak consistency, and XP rank across peers."
      icon={<Trophy className="h-5 w-5" />}
      actions={
        <Button size="sm" onClick={() => setShareOpen(true)}>
          <Share2 className="h-3.5 w-3.5" />
          <span>Share Rank Card</span>
        </Button>
      }
    >
      {/* Top 3 Podium Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {top3.map((leader, idx) => (
          <Card
            key={leader.userId ?? leader.id ?? leader.rank ?? idx}
            tint={idx === 0 ? "lavender" : idx === 1 ? "blue" : "glass"}
            className="relative overflow-hidden"
            padding="md"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <div
                  className={`h-11 w-11 rounded-2xl font-extrabold flex items-center justify-center shadow-soft ${
                    idx === 0
                      ? "bg-gradient-to-br from-[#FBBF24] to-[#D97706] text-white"
                      : idx === 1
                        ? "bg-gradient-to-br from-[#3185F6] to-[#4361EE] text-white"
                        : "bg-gradient-to-br from-[#7138E8] to-[#D94FEA] text-white"
                  }`}
                >
                  #{leader.rank}
                </div>
                <div>
                  <p className="text-base font-extrabold text-[#111B55]">{leader.name}</p>
                  <p className="text-xs text-[#68739B]">{leader.targetRole || "Candidate"}</p>
                </div>
              </div>
              {idx === 0 ? (
                <Crown className="h-5 w-5 text-[#F59E0B]" />
              ) : (
                <Medal className="h-5 w-5 text-[#7138E8]" />
              )}
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 pt-3 border-t border-[#E1E5F5] text-center text-xs">
              <div>
                <p className="text-[#68739B]">XP</p>
                <p className="font-extrabold text-[#111B55] tabular-nums">{leader.xp.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-[#68739B]">Score</p>
                <p className="font-extrabold text-[#3185F6] tabular-nums">{leader.careerScore}%</p>
              </div>
              <div>
                <p className="text-[#68739B]">Streak</p>
                <p className="font-extrabold text-[#7138E8] tabular-nums">{leader.streak}d</p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {me && (
        <Card tint="blue" padding="sm">
          <div className="flex flex-wrap items-center justify-between gap-3 px-2">
            <div className="flex items-center gap-3">
              <Award className="h-5 w-5 text-[#3185F6]" />
              <span className="text-sm font-bold text-[#111B55]">
                Your Cohort Position: Rank #{me.rank}
              </span>
            </div>
            <div className="flex items-center gap-4 text-xs font-bold text-[#111B55]">
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Zap className="h-3.5 w-3.5 text-[#3185F6]" />
                {me.xp.toLocaleString()} XP
              </span>
              <Badge tone="purple">Level {me.level}</Badge>
            </div>
          </div>
        </Card>
      )}

      <Card padding="md">
        <CardHeader title="Global Rankings" subtitle="Ranked by cumulative verified XP and readiness score" />
        <DataTable columns={columns} rows={rows} keyExtractor={(r, idx) => r.userId ?? r.id ?? r.rank ?? idx} />
      </Card>

      <ShareCardModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        name={user?.name || me?.name || "Aarav Sharma"}
        username={user?.username}
        careerScore={me?.careerScore ?? 76}
        xp={user?.xp ?? me?.xp ?? 0}
        streak={user?.streak ?? me?.streak ?? 0}
        targetRole={user?.target_role}
      />
    </PageWrapper>
  );
}

export default Leaderboard;

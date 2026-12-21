"use client";

import React, { useEffect, useState } from "react";
import { Award, Trophy } from "lucide-react";
import toast from "react-hot-toast";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { apiFetch } from "@/lib/http";

interface AptLeaderRow {
  rank: number;
  isCurrentUser: boolean;
  name: string;
  username?: string | null;
  xp: number;
}

export function AptitudeLeaderboardTab() {
  const [rows, setRows] = useState<AptLeaderRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiFetch<{ leaderboard: AptLeaderRow[] }>("/api/aptitude/leaderboard")
      .then((res) => {
        if (active) setRows(res.leaderboard || []);
      })
      .catch(() => {
        toast.error("Could not load aptitude leaderboard.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <LoadingSkeleton className="h-64" />;

  const cols: ColumnDef<AptLeaderRow>[] = [
    {
      key: "rank",
      header: "Rank",
      render: (r) => (
        <span className="inline-flex items-center gap-1.5 font-extrabold text-[#111B55] tabular-nums">
          {r.rank <= 3 && <Trophy className={`h-4 w-4 ${r.rank === 1 ? "text-[#F59E0B]" : r.rank === 2 ? "text-[#68739B]" : "text-[#B45309]"}`} />}
          #{r.rank}
        </span>
      ),
    },
    {
      key: "name",
      header: "Candidate",
      render: (r) => (
        <div className="flex items-center gap-2">
          <span className="font-bold text-[#111B55]">{r.name}</span>
          {r.isCurrentUser && <Badge tone="blue">You</Badge>}
        </div>
      ),
    },
    {
      key: "xp",
      header: "XP Earned",
      align: "right",
      render: (r) => <Badge tone="purple">{r.xp.toLocaleString()} XP</Badge>,
    },
  ];

  return (
    <Card padding="md">
      <CardHeader
        title="Top 20 Aptitude Cohort Performers"
        subtitle="Verified active learners ranked by cumulative platform XP"
        icon={<Award className="h-4 w-4" />}
      />
      <DataTable
        columns={cols}
        rows={rows}
        keyExtractor={(r) => `${r.rank}-${r.name}`}
        emptyMessage="No leaderboard rankings available yet."
      />
    </Card>
  );
}

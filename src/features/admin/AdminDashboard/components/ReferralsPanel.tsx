"use client";

import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Users, Gift, CheckCircle2, Sparkles } from "lucide-react";
import { Card, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { DataTable, type DataTableColumn } from "@/components/ui/DataTable";
import { Pagination, FilterSelect, SearchInput } from "@/features/admin/AdminDashboard/components/crmShared";
import { GlobalLoader } from "@/components/shared/GlobalLoader";
import type { AdminPanelProps } from "@/features/admin/AdminDashboard/components/crmData";
import { apiErrorMessage } from "@/lib/http";

const PAGE_SIZE = 12;

interface ReferralItem {
  id: number;
  code: string;
  status: string;
  rewardXp: number;
  rewardMonths: number;
  referrerId: number;
  referrerName: string;
  referrerEmail: string;
  refereeId: number | null;
  refereeName: string | null;
  refereeEmail: string | null;
  createdAt: string;
  updatedAt: string;
}

interface ReferralMetrics {
  totalReferrals: number;
  completedReferrals: number;
  pendingReferrals: number;
  conversionRate: number;
  totalXpAwarded: number;
}

export default function ReferralsPanel({ onSelectUser }: AdminPanelProps) {
  const [items, setItems] = useState<ReferralItem[]>([]);
  const [metrics, setMetrics] = useState<ReferralMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const api = (await import("@/services/api")).default;
        const res = await api.get<{ metrics: ReferralMetrics; items: ReferralItem[] }>("/api/admin/referrals");
        if (!active) return;
        const data = res.data?.data || res.data;
        setItems(data.items || []);
        setMetrics(data.metrics || null);
      } catch (err) {
        if (active) toast.error(apiErrorMessage(err, "Failed to load referrals"));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    let out = items.filter((r) =>
      [r.code, r.referrerName, r.referrerEmail, r.refereeName || "", r.refereeEmail || ""].some((f) =>
        f.toLowerCase().includes(search.toLowerCase())
      )
    );
    if (status) out = out.filter((r) => r.status === status);
    return out;
  }, [items, search, status]);

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns: DataTableColumn<ReferralItem>[] = [
    {
      key: "code",
      label: "Referral Code",
      render: (r) => <span className="font-mono font-bold text-[#2563EB]">{r.code}</span>,
    },
    {
      key: "referrer",
      label: "Referrer",
      render: (r) => (
        <div>
          <button
            onClick={() => onSelectUser?.(r.referrerId)}
            className="text-slate-900 font-medium hover:text-[#2563EB] text-left block"
          >
            {r.referrerName}
          </button>
          <span className="text-xs text-slate-500">{r.referrerEmail}</span>
        </div>
      ),
    },
    {
      key: "referee",
      label: "Referred Friend (Claimant)",
      render: (r) =>
        r.refereeId ? (
          <div>
            <button
              onClick={() => onSelectUser?.(r.refereeId!)}
              className="text-slate-900 font-medium hover:text-[#2563EB] text-left block"
            >
              {r.refereeName}
            </button>
            <span className="text-xs text-slate-500">{r.refereeEmail}</span>
          </div>
        ) : (
          <span className="text-xs text-slate-500 italic">Unclaimed</span>
        ),
    },
    {
      key: "rewardXp",
      label: "Reward",
      align: "right",
      render: (r) => <span className="text-xs font-semibold text-successHi">+{r.rewardXp} XP</span>,
    },
    {
      key: "status",
      label: "Status",
      render: (r) => (
        <Badge color={r.status === "completed" ? "green" : "yellow"} dot size="sm">
          {r.status === "completed" ? "Completed" : "Pending"}
        </Badge>
      ),
    },
    {
      key: "createdAt",
      label: "Created",
      render: (r) => <span className="text-xs text-slate-500">{new Date(r.createdAt).toLocaleDateString()}</span>,
    },
  ];

  if (loading) {
    return <GlobalLoader variant="section" label="Loading referral program data…" />;
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Referral Program Management"
        subtitle="Monitor referral codes, user invites, XP rewards, and conversion rates."
      />

      {/* KPI Cards */}
      {metrics && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Card>
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-500 block mb-0.5">Total Generated</span>
                <span className="text-2xl font-bold text-slate-900">{metrics.totalReferrals}</span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center text-[#2563EB]">
                <Gift className="w-5 h-5" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-500 block mb-0.5">Completed Claims</span>
                <span className="text-2xl font-bold text-successHi">{metrics.completedReferrals}</span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-successHi/10 flex items-center justify-center text-successHi">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-500 block mb-0.5">Conversion Rate</span>
                <span className="text-2xl font-bold text-accentHi">{metrics.conversionRate}%</span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-accentHi/10 flex items-center justify-center text-accentHi">
                <Users className="w-5 h-5" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-500 block mb-0.5">XP Awarded</span>
                <span className="text-2xl font-bold text-warningHi">+{metrics.totalXpAwarded}</span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-warningHi/10 flex items-center justify-center text-warningHi">
                <Sparkles className="w-5 h-5" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="flex flex-wrap gap-2">
        <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search referral code or user…" />
        <FilterSelect label="Status" value={status} onChange={(v) => { setStatus(v); setPage(1); }} options={["pending", "completed"]} />
      </div>

      <Card>
        <CardContent className="p-0">
          <DataTable
            columns={columns}
            rows={paged}
            minWidth="min-w-[800px]"
            empty={{
              icon: Gift,
              title: "No referral codes found",
              description: "No referral records matched your search filters.",
            }}
            footer={<Pagination page={page} pageSize={PAGE_SIZE} total={filtered.length} onPage={setPage} />}
          />
        </CardContent>
      </Card>
    </div>
  );
}

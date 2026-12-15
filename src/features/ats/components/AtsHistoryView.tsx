"use client";

import { Calendar, FileText, History, RefreshCw, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Dropdown } from "@/components/ui/Dropdown";
import { AdSlot } from "@/components/ads/AdSlot";
import { cn } from "@/lib/cn";
import type { HistoryItem, Mode } from "../types";

export interface AtsHistoryViewProps {
  historyItems: HistoryItem[];
  historyLoading: boolean;
  historyFilter: "all" | "general" | "role_based";
  setHistoryFilter: (f: "all" | "general" | "role_based") => void;
  onRefresh: () => void;
  onSelectReport: (id: number) => void;
  onSwitchMode: (mode: Mode) => void;
}

export function AtsHistoryView({
  historyItems,
  historyLoading,
  historyFilter,
  setHistoryFilter,
  onRefresh,
  onSelectReport,
  onSwitchMode,
}: AtsHistoryViewProps) {
  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Dropdown
          value={historyFilter}
          onChange={(v) => setHistoryFilter(v as "all" | "general" | "role_based")}
          ariaLabel="Filter analysis history"
          options={[
            { value: "all", label: "All Analyses" },
            { value: "general", label: "General ATS Only" },
            { value: "role_based", label: "Role-Based Only" },
          ]}
        />

        <Button
          size="sm"
          variant="secondary"
          onClick={onRefresh}
          disabled={historyLoading}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${historyLoading ? "animate-spin text-[#4F46E5]" : ""}`} /> Refresh
        </Button>
      </div>

      {historyLoading ? (
        <div className="text-center py-12 text-xs text-[#64748B]">Loading ATS analysis history...</div>
      ) : historyItems.length === 0 ? (
        <Card className="rounded-[20px] border border-indigo-100/80 bg-gradient-to-br from-indigo-50/60 via-purple-50/45 to-white/90 p-12 text-center shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
          <div className="w-14 h-14 rounded-full bg-indigo-100/80 text-indigo-600 flex items-center justify-center mx-auto mb-3">
            <History className="w-7 h-7" />
          </div>
          <p className="text-sm font-extrabold text-[#0F172A]">No analysis history recorded yet</p>
          <p className="text-xs text-[#64748B] mt-1 max-w-sm mx-auto">Run a General ATS Test or Role-Based Check to start tracking progress.</p>
          <Button
            size="sm"
            variant="gradient"
            onClick={() => onSwitchMode("general")}
            className="mt-5"
          >
            Run First General ATS Test
          </Button>
        </Card>
      ) : (
        <div className="space-y-4">
          <AdSlot variant="inline-strip" slotId="history-inline-strip" />
          <div className="space-y-2.5">
            {historyItems.map((item) => {
              const isGeneral = item.analysisType === "general";
              const title = isGeneral ? "General ATS Analysis" : `Role ATS Check: ${item.targetRole || "Target Role"}`;
              const dateText = new Date(item.createdAt).toLocaleString(undefined, {
                month: "short",
                day: "numeric",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              });

              return (
                <div
                  key={item.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border border-indigo-100/80 bg-white/90 backdrop-blur-md hover:border-indigo-200 hover:bg-indigo-50/25 transition-all shadow-[0_8px_30px_rgba(99,102,241,0.05)]"
                >
                  {/* 1. What test/session attended & 2. Date */}
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={cn(
                        "w-10 h-10 rounded-full flex items-center justify-center shrink-0 font-bold",
                        isGeneral
                          ? "bg-blue-100/80 text-blue-600"
                          : "bg-purple-100/80 text-purple-600"
                      )}
                    >
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-[#0F172A] text-sm truncate max-w-[280px] sm:max-w-md">
                          {title}
                        </p>
                        <Badge color={isGeneral ? "blue" : "purple"} size="xs">
                          {isGeneral ? "General ATS" : "Role-Based"}
                        </Badge>
                      </div>
                      <p className="text-xs text-[#64748B] mt-1 flex items-center gap-1.5 font-medium">
                        <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                        <span>{dateText}</span>
                        {item.fileName && (
                          <>
                            <span className="text-indigo-200">•</span>
                            <span className="truncate max-w-[180px]">{item.fileName}</span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  {/* 3. Quick Score / Status Badge & 4. "View Report" Action Button */}
                  <div className="flex items-center gap-3 self-end sm:self-center shrink-0">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full px-3 py-1 text-xs font-bold",
                        item.score >= 80
                          ? "bg-emerald-100/80 text-emerald-700"
                          : item.score >= 60
                          ? "bg-indigo-50 text-indigo-600"
                          : "bg-rose-100/80 text-rose-600"
                      )}
                    >
                      {item.score}%
                    </span>

                    <Button
                      size="sm"
                      variant="ai"
                      onClick={() => onSelectReport(item.id)}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      View Report
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

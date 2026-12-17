import React from "react";
import { cn } from "@/lib/cn";

export interface ColumnDef<T> {
  key: string;
  header: string;
  align?: "left" | "center" | "right";
  render: (row: T, index: number) => React.ReactNode;
}

export function DataTable<T>({
  columns,
  rows,
  keyExtractor,
  emptyMessage = "No records found.",
  className,
}: {
  columns: ColumnDef<T>[];
  rows: T[];
  keyExtractor: (row: T, index: number) => string | number;
  emptyMessage?: string;
  className?: string;
}) {
  return (
    <div className={cn("w-full overflow-x-auto rounded-[18px] border border-[#E1E5F5] bg-white", className)}>
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-[#E1E5F5] bg-[#F5F6FF]/80">
            {columns.map((col) => (
              <th
                key={col.key}
                className={cn(
                  "px-4 py-3 text-xs font-bold uppercase tracking-wider text-[#68739B] whitespace-nowrap",
                  col.align === "right" && "text-right",
                  col.align === "center" && "text-center",
                )}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E1E5F5]">
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-8 text-center text-sm text-[#68739B]">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            rows.map((row, idx) => (
              <tr key={keyExtractor(row, idx)} className="hover:bg-[#F5F6FF]/60 transition-colors">
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={cn(
                      "px-4 py-3 text-sm text-[#111B55]",
                      col.align === "right" && "text-right tabular-nums",
                      col.align === "center" && "text-center",
                    )}
                  >
                    {col.render(row, idx)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

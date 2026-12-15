"use client";
import { cn } from "@/lib/cn";
import { GlobalLoader } from "@/components/shared/GlobalLoader";
import { EmptyState } from "@/components/ui/EmptyState";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export type ColumnAlign = "left" | "center" | "right";
export type SortDir = "asc" | "desc";

export interface DataTableColumn<Row> {
  key: string;
  label: ReactNode;
  align?: ColumnAlign;
  sortKey?: string;
  render?: (row: Row) => ReactNode;
  cellClassName?: string;
}

export interface DataTableEmpty {
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  icon?: LucideIcon;
  text?: ReactNode;
}

export interface DataTableSort {
  key: string;
  dir: SortDir;
}

export interface DataTableProps<Row> {
  columns: DataTableColumn<Row>[];
  rows: Row[];
  rowKey?: string;
  loading?: boolean;
  empty?: DataTableEmpty;
  minWidth?: string;
  sort?: DataTableSort | null;
  onSort?: (key: string) => void;
  onRowClick?: (row: Row) => void;
  footer?: ReactNode;
  className?: string;
}

export function DataTable<Row>({
  columns,
  rows,
  rowKey = "id",
  loading = false,
  empty,
  minWidth,
  sort,
  onSort,
  onRowClick,
  footer,
  className,
}: DataTableProps<Row>) {
  const th = (col: DataTableColumn<Row>) => {
    const sortKey = col.sortKey || col.key;
    const isSortable = Boolean(sortKey) && typeof onSort === "function";
    return (
      <th
        key={col.key}
        className={cn(
          "py-3.5 px-4 text-[11px] font-bold uppercase tracking-wider text-[#64748B] whitespace-nowrap bg-[#FAFBFF]",
          col.align === "right" ? "text-right" : col.align === "center" ? "text-center" : "text-left",
          isSortable && "cursor-pointer select-none hover:text-[#2563EB]",
        )}
        onClick={() => isSortable && onSort(sortKey)}
      >
        {col.label}
        {sort?.key === sortKey && (sort?.dir === "desc" ? " ↓" : " ↑")}
      </th>
    );
  };

  return (
    <div className={cn("overflow-x-auto rounded-[14px] border border-[#E2E8F0] bg-white", className)}>
      <table className={cn("w-full border-collapse", minWidth)}>
        <thead>
          <tr className="border-b border-[#E2E8F0]">{columns.map(th)}</tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan={columns.length} className="px-6 py-6">
                <GlobalLoader variant="section" label="Loading data…" />
              </td>
            </tr>
          ) : rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length}>
                {empty?.title ? (
                  <EmptyState
                    icon={empty.icon}
                    title={empty.title}
                    description={empty.description}
                    action={empty.action}
                  />
                ) : (
                  <div className="py-10 text-center text-sm text-[#64748B]">{empty?.text || "No data available."}</div>
                )}
              </td>
            </tr>
          ) : (
            rows.map((row: Row) => (
              <tr
                key={String((row as Record<string, unknown>)[rowKey] ?? "")}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn(
                  "border-b border-[#EEF2FF] last:border-b-0 transition-colors duration-150",
                  onRowClick ? "cursor-pointer hover:bg-[#EFF6FF]/60" : "hover:bg-[#FAFBFF]",
                )}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={cn(
                      "py-3.5 px-4 text-sm text-[#1E293B]",
                      col.align === "right" ? "text-right" : col.align === "center" ? "text-center" : "text-left",
                      col.cellClassName,
                    )}
                  >
                    {col.render ? col.render(row) : String((row as Record<string, unknown>)[col.key] ?? "")}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
      {footer && <div className="border-t border-[#E2E8F0] bg-[#FAFBFF] px-4 py-3">{footer}</div>}
    </div>
  );
}

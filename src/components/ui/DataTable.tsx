import React from "react";
import { cn } from "@/lib/cn";
import { GlobalLoader } from "@/components/shared/GlobalLoader";
import { EmptyState } from "@/components/ui/EmptyState";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export type ColumnAlign = "left" | "center" | "right";
export type SortDir = "asc" | "desc";

export interface ColumnDef<T> {
  key: string;
  header: string;
  align?: "left" | "center" | "right";
  render: (row: T, index: number) => React.ReactNode;
}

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
  dir?: SortDir;
}

export interface DataTableProps<Row> {
  columns: Array<ColumnDef<Row> | DataTableColumn<Row>>;
  rows: Row[];
  keyExtractor?: (row: Row, index: number) => string | number;
  rowKey?: string;
  loading?: boolean;
  empty?: DataTableEmpty;
  emptyMessage?: string;
  minWidth?: string;
  sort?: DataTableSort | null;
  onSort?: (key: string) => void;
  onRowClick?: (row: Row) => void;
  footer?: ReactNode;
  className?: string;
}

type NormCol<Row> = {
  key: string;
  header: ReactNode;
  align?: string;
  sortKey?: string;
  cellClassName?: string;
  render: (row: Row, index: number) => ReactNode;
};

function normalizeColumns<Row>(
  columns: Array<ColumnDef<Row> | DataTableColumn<Row>>,
): NormCol<Row>[] {
  return columns.map((col) => {
    if ("header" in col && "render" in col) {
      // ColumnDef (new API)
      return {
        key: col.key,
        header: col.header,
        align: col.align,
        sortKey: undefined,
        cellClassName: undefined,
        render: (row: Row, index: number) => col.render(row, index),
      };
    }
    // DataTableColumn (legacy API)
    const c = col as DataTableColumn<Row>;
    return {
      key: c.key,
      header: c.label,
      align: c.align,
      sortKey: c.sortKey || c.key,
      cellClassName: c.cellClassName,
      render: (row: Row) =>
        c.render ? c.render(row) : String((row as Record<string, unknown>)[c.key] ?? ""),
    };
  });
}

export function DataTable<Row>({
  columns,
  rows,
  keyExtractor,
  rowKey = "id",
  loading = false,
  empty,
  emptyMessage = "No records found.",
  minWidth,
  sort,
  onSort,
  onRowClick,
  footer,
  className,
}: DataTableProps<Row>) {
  const norm = normalizeColumns<Row>(columns);
  const keyFn =
    keyExtractor ??
    ((row: Row, index: number) =>
      String((row as Record<string, unknown>)[rowKey] ?? index));

  return (
    <div className={cn("overflow-x-auto rounded-[14px] border border-[#E2E8F0] bg-white", className)}>
      <table className={cn("w-full border-collapse", minWidth)}>
        <thead>
          <tr className="border-b border-[#E2E8F0]">
            {norm.map((col) => {
              const isSortable = Boolean(col.sortKey) && typeof onSort === "function";
              return (
                <th
                  key={col.key}
                  className={cn(
                    "py-3.5 px-4 text-[11px] font-bold uppercase tracking-wider text-[#64748B] whitespace-nowrap bg-[#FAFBFF]",
                    col.align === "right" ? "text-right" : col.align === "center" ? "text-center" : "text-left",
                    isSortable && "cursor-pointer select-none hover:text-[#2563EB]",
                  )}
                  onClick={() => isSortable && onSort!(col.sortKey!)}
                >
                  {col.header}
                  {Boolean(sort?.key) && sort?.key === col.sortKey && (sort?.dir === "desc" ? "\u2193" : "\u2191")}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan={norm.length} className="px-6 py-6">
                <GlobalLoader variant="section" label="Loading data…" />
              </td>
            </tr>
          ) : rows.length === 0 ? (
            <tr>
              <td colSpan={norm.length}>
                {empty?.title ? (
                  <EmptyState
                    icon={empty.icon}
                    title={empty.title}
                    description={empty.description}
                    action={empty.action}
                  />
                ) : (
                  <div className="py-10 text-center text-sm text-[#64748B]">
                    {empty?.text || emptyMessage || "No data available."}
                  </div>
                )}
              </td>
            </tr>
          ) : (
            rows.map((row: Row, idx: number) => (
              <tr
                key={String(keyFn(row, idx))}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn(
                  "border-b border-[#EEF2FF] last:border-b-0 transition-colors duration-150",
                  onRowClick ? "cursor-pointer hover:bg-[#EFF6FF]/60" : "hover:bg-[#FAFBFF]",
                )}
              >
                {norm.map((col) => (
                  <td
                    key={col.key}
                    className={cn(
                      "py-3.5 px-4 text-sm text-[#1E293B]",
                      col.align === "right" ? "text-right" : col.align === "center" ? "text-center" : "text-left",
                      col.cellClassName,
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
      {footer && <div className="border-t border-[#E2E8F0] bg-[#FAFBFF] px-4 py-3">{footer}</div>}
    </div>
  );
}

import { Fragment, type ReactNode } from "react";
import { Check, Minus } from "lucide-react";
import { cn } from "@/lib/cn";

export interface TableColumn {
  key: string;
  label: string;
  align?: "left" | "center";
  featured?: boolean;
}

export interface TableRow {
  key: string;
  cells: Record<string, ReactNode | boolean>;
}

export interface TableGroup {
  label: string;
  rows: TableRow[];
}

interface ResponsiveTableProps {
  caption: string;
  columns: TableColumn[];
  groups: TableGroup[];
  className?: string;
}

function YesCell() {
  return (
    <span className="inline-flex items-center justify-center gap-1.5 font-semibold text-[#16A34A]">
      <Check className="h-4 w-4 shrink-0" aria-hidden />
      <span className="md:sr-only">Included</span>
    </span>
  );
}

function NoCell() {
  return (
    <span className="inline-flex items-center justify-center gap-1.5 text-[#94A3B8]">
      <Minus className="h-4 w-4 shrink-0" aria-hidden />
      <span className="sr-only">Not included</span>
    </span>
  );
}

export default function ResponsiveTable({ caption, columns, groups, className }: ResponsiveTableProps) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-[16px] border border-[#E2E8F0] bg-white shadow-card",
        className,
      )}
    >
      <table role="table" className="block w-full border-collapse text-left md:table">
        <caption className="sr-only">{caption}</caption>

        <thead role="rowgroup" className="hidden md:table-header-group">
          <tr role="row" className="border-b border-[#E2E8F0] bg-[#FAFBFF]">
            {columns.map((col, i) => (
              <th
                key={col.key}
                role="columnheader"
                scope="col"
                className={cn(
                  "px-4 py-4 text-xs font-extrabold uppercase tracking-wider sm:px-5",
                  i === 0
                    ? "w-[26%] text-[#11183F]"
                    : col.align === "left"
                      ? "text-[#64748B]"
                      : "text-center text-[#64748B]",
                  col.featured && "text-[#2563EB]",
                )}
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>

        <tbody role="rowgroup" className="block md:table-row-group">
          {groups.map((group) => (
            <Fragment key={group.label}>
              {group.label && (
                <tr role="row" className="block md:table-row">
                  <th
                    role="rowheader"
                    scope="rowgroup"
                    colSpan={columns.length}
                    className="block border-t border-[#E2E8F0] bg-[#EFF6FF]/65 px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-[#2563EB] sm:px-5 md:table-cell"
                  >
                    {group.label}
                  </th>
                </tr>
              )}

              {group.rows.map((row) => (
                <tr
                  key={row.key}
                  role="row"
                  className="block border-t border-[#EEF2FF] py-4 transition-colors hover:bg-[#FAFBFF] md:table-row md:py-0"
                >
                  {columns.map((col, i) => {
                    const value = row.cells[col.key];
                    const content =
                      value === true ? <YesCell /> : value === false ? <NoCell /> : (value ?? "—");

                    if (i === 0) {
                      return (
                        <th
                          key={col.key}
                          role="rowheader"
                          scope="row"
                          className="block px-4 font-bold text-[#11183F] sm:px-5 md:table-cell md:py-4"
                        >
                          {content}
                        </th>
                      );
                    }

                    return (
                      <td
                        key={col.key}
                        role="cell"
                        className={cn(
                          "block px-4 text-[#64748B] sm:px-5 md:table-cell md:py-4",
                          col.align === "left" ? "" : "md:text-center",
                          col.featured && "md:bg-[#EFF6FF]/45 font-medium text-[#1E293B]",
                        )}
                      >
                        <span className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#2563EB] md:hidden">
                          {col.label}
                        </span>
                        <span className="block text-sm leading-relaxed">{content}</span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}

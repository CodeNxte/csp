/**
 * Shared primitives and app-wide payload shapes.
 *
 * Database-shaped records reuse the generated Prisma types (`@prisma/client`)
 * instead of re-declaring columns, so schema and app types cannot drift.
 * Nothing here imports a component, hook or store, so it is safe to use from
 * both Server and Client Components.
 */

/** Rows the API may omit, or send as null, are modelled explicitly. */
export type Nullable<T> = T | null;

/** ISO-8601 timestamp string, as emitted by Prisma/JSON serialization. */
export type ISODateString = string;

/** Numeric primary keys (schema uses Int autoincrement everywhere). */
export type IntId = number;

// ─── API envelope ────────────────────────────────────────────────────────────

/** Pagination block returned by list endpoints. */
export interface Pagination {
  total: number | null;
  hasMore: boolean;
  limit?: number;
  offset?: number;
}

/** Standard list response body. */
export interface ListResponse<T> {
  items: T[];
  pagination: Pagination;
}

// ─── Notifications ───────────────────────────────────────────────────────────

export interface AppNotification {
  id: number;
  title: string;
  message: string;
  type: string;
  read: boolean;
  createdAt: ISODateString;
  [key: string]: unknown;
}

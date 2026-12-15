"use client";

import { ApiError, http } from "@/lib/http";

/**
 * Canonical client for the migrated domain services.
 *
 * Single transport: the native `fetch` client in `@/lib/http` (same-origin
 * base URL, `Authorization: Bearer` injection, transparent refresh-and-retry
 * on 401, `{ success, data }` envelope unwrapping). This module exposes it in
 * the axios-compatible shape the migrated services were written against:
 *
 *   - `api.get/post/put/patch/delete(url, body?, config?)` resolve to
 *     `{ data: { success: true, data } }` so `res.data?.data || res.data`
 *     keeps working unchanged.
 *   - Failures throw an `Error` carrying `response.data.message` and
 *     `response.status`, so existing `err.response?.data?.message` handling
 *     keeps working unchanged.
 *
 * New code should import `http` from `@/lib/http` directly; this adapter
 * exists only so the migrated services did not need behavior-risky rewrites.
 */

interface CompatConfig {
  params?: Record<string, string | number | boolean | null | undefined | Date>;
  /** Abort signal forwarded to the underlying fetch (per-request timeout). */
  signal?: AbortSignal;
}

export interface CompatResponse<T = unknown> {
  data: { success: boolean; data: T };
  status: number;
}

export interface CompatError extends Error {
  response?: {
    data?: { message?: string } & Record<string, unknown>;
    status?: number;
  };
  status?: number;
}

function ok<T>(payload: T): CompatResponse<T> {
  return { data: { success: true, data: payload }, status: 200 };
}

function fail(err: unknown): never {
  if (err instanceof ApiError) {
    const compat = new Error(err.message) as CompatError;
    compat.response = {
      data: { message: err.message, ...((err.payload ?? {}) as Record<string, unknown>) },
      status: err.status,
    };
    compat.status = err.status;
    throw compat;
  }
  throw err;
}

async function wrap<T>(promise: Promise<T>): Promise<CompatResponse<T>> {
  try {
    return ok(await promise);
  } catch (err) {
    return fail(err);
  }
}

export const api = {
  get: <T = unknown>(url: string, config?: CompatConfig) =>
    wrap<T>(http.get<T>(url, { params: config?.params, signal: config?.signal })),
  post: <T = unknown>(url: string, body?: unknown, config?: CompatConfig) =>
    wrap<T>(http.post<T>(url, body, { signal: config?.signal })),
  put: <T = unknown>(url: string, body?: unknown, config?: CompatConfig) =>
    wrap<T>(http.put<T>(url, body, { signal: config?.signal })),
  patch: <T = unknown>(url: string, body?: unknown, config?: CompatConfig) =>
    wrap<T>(http.patch<T>(url, body, { signal: config?.signal })),
  delete: <T = unknown>(url: string, config?: CompatConfig) =>
    wrap<T>(http.delete<T>(url, { params: config?.params, signal: config?.signal })),
  defaults: { baseURL: "" },
};

export default api;

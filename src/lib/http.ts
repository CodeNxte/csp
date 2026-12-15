"use client";

import { clearTokens } from "./auth-tokens";

/**
 * Typed `fetch` client for the application's own Route Handlers.
 *
 * Replaces the old axios instance. Behaviour the UI depends on is preserved:
 *  - same-origin base URL (the Express server is gone; `/api/*` is served by Next.js)
 *  - `Authorization: Bearer` header on every request
 *  - one transparent refresh-and-retry on 401, then hard sign-out + redirect
 *  - the `{ success, data, message }` envelope is unwrapped to `data`
 *  - failures throw a typed `ApiError` carrying the HTTP status and server message
 */

export interface ApiEnvelope<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: unknown;
  [key: string]: unknown;
}

export class ApiError extends Error {
  readonly status: number;
  readonly errors: unknown;
  readonly payload: ApiEnvelope<unknown> | null;

  constructor(message: string, status: number, payload: ApiEnvelope<unknown> | null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.payload = payload;
    this.errors = payload?.errors;
  }

  get errorCode(): number | undefined {
    const code = this.payload?.errorCode;
    return typeof code === "number" ? code : undefined;
  }
}

type QueryValue = string | number | boolean | null | undefined | Date;
type QueryParams = Record<string, QueryValue>;

export interface RequestOptions {
  params?: QueryParams;
  signal?: AbortSignal;
  /** Internal: prevents infinite refresh loops. */
  _retry?: boolean;
  /** Suppress the automatic sign-out + redirect (used by the auth screens). */
  skipAuthRedirect?: boolean;
}

const REFRESH_ENDPOINT = "/api/auth/refresh";

function buildUrl(path: string, params?: QueryParams): string {
  const url = path.startsWith("/") ? path : `/${path}`;
  if (!params) return url;
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(key, value instanceof Date ? value.toISOString() : String(value));
  }
  const qs = search.toString();
  return qs ? `${url}?${qs}` : url;
}

async function parseBody(res: Response): Promise<ApiEnvelope<unknown> | null> {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as ApiEnvelope<unknown>;
  } catch {
    return null;
  }
}

/**
 * Read a non-JSON body as the raw bytes so binary endpoints (DOCX, ...) reach
 * the caller intact instead of a parsed-then-null envelope. Prefers Blob and
 * falls back to ArrayBuffer when Blob is unavailable.
 */
async function readRawBody(res: Response): Promise<Blob | ArrayBuffer> {
  if (typeof Blob !== "undefined") {
    try {
      return await res.blob();
    } catch {
      // fall through to arrayBuffer
    }
  }
  return await res.arrayBuffer();
}

/**
 * Unwrap the `{ success, data }` envelope exactly as the UI expects. Extracted
 * so the success path is shared by JSON responses and the JSON-looking branch
 * of the content-type dispatch without duplicating (or changing) the logic.
 */
function unwrapEnvelope<T>(envelope: ApiEnvelope<unknown> | null, status: number): T {
  if (envelope && typeof envelope === "object" && "success" in envelope) {
    if (envelope.success === false) {
      throw new ApiError(messageFrom(envelope, "Request failed"), status || 500, envelope);
    }
    return (envelope.data ?? (envelope as unknown)) as T;
  }
  return envelope as T;
}

function messageFrom(envelope: ApiEnvelope<unknown> | null, fallback: string): string {
  if (envelope && typeof envelope.message === "string" && envelope.message) return envelope.message;
  return fallback;
}

/**
 * Ask the server to expire the httpOnly session cookies. Best effort: even if
 * the request cannot complete, the caller still clears client state and
 * redirects, so a stale cookie is not used for any further request.
 */
async function clearServerSession(): Promise<void> {
  try {
    await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "same-origin",
      keepalive: true,
    });
  } catch {
    /* best effort */
  }
}

/** Exchange the httpOnly refresh cookie for a fresh pair. Returns false when it cannot. */
async function refreshSession(): Promise<boolean> {
  try {
    // No body token: /api/auth/refresh falls back to the httpOnly cookie.
    // Never persist the response tokens - Set-Cookie carries the session.
    const res = await fetch(REFRESH_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
      credentials: "same-origin",
    });
    if (!res.ok) {
      // The refresh cookie is unusable: clear the real server session before
      // the hard sign-out redirect instead of leaving stale cookies behind.
      await clearServerSession();
      clearTokens();
      return false;
    }
    clearTokens();
    return true;
  } catch {
    await clearServerSession();
    clearTokens();
    return false;
  }
}

function hardSignOut() {
  clearTokens();
  if (typeof window === "undefined") return;
  // Path-only assignment: never interpolate an external origin (open-redirect guard).
  if (window.location.pathname !== "/login") {
    window.location.pathname = "/login";
  }
}

async function request<T>(
  method: string,
  path: string,
  body: BodyInit | Record<string, unknown> | null | undefined,
  options: RequestOptions = {},
): Promise<T> {
  const url = buildUrl(path, options.params);

  const headers: Record<string, string> = {};
  let payload: BodyInit | undefined;

  if (body instanceof FormData || body instanceof Blob || typeof body === "string") {
    payload = body as BodyInit;
  } else if (body !== undefined && body !== null) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }

  // Auth rides on the httpOnly session cookie (credentials: same-origin).
  // No Authorization header is ever built from JS-readable storage.
  const res = await fetch(url, {
    method,
    headers,
    body: payload,
    signal: options.signal,
    credentials: "same-origin",
  });

  if (res.status === 401 && !options._retry) {
    if (await refreshSession()) {
      return request<T>(method, path, body, { ...options, _retry: true });
    }
    if (!options.skipAuthRedirect) {
      // Stop here: the expired request already triggered the redirect, so
      // parsing its body afterwards would surface a stale 401 as an app error.
      hardSignOut();
      throw new ApiError("Your session has expired. Please log in again.", 401, null);
    }
  }

  // Binary downloads must reach the caller as raw bytes, not a parsed-then-null
  // envelope (the docx/pdf endpoints caused "[object Object]" files). Decided by
  // the response content-type: application/json (and a JSON-looking body with no
  // content-type) keep the exact parse/unwrap path below; anything else returns a
  // Blob (or ArrayBuffer when Blob is unavailable).
  const contentType = (res.headers.get("content-type") || "").toLowerCase();
  const isJson = contentType.includes("application/json");
  if (res.ok && !isJson) {
    if (contentType === "") {
      // No declared content-type: preserve the historical text-parse for
      // JSON-looking bodies; treat everything else as a binary payload.
      const text = await res.text();
      const trimmed = text.trimStart();
      if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
        let parsed: ApiEnvelope<unknown> | null = null;
        try {
          parsed = JSON.parse(text) as ApiEnvelope<unknown>;
        } catch {
          parsed = null;
        }
        return unwrapEnvelope<T>(parsed, res.status);
      }
      return (trimmed ? new Blob([text]) : null) as unknown as T;
    }
    return (await readRawBody(res)) as unknown as T;
  }

  const envelope = await parseBody(res);

  if (!res.ok) {
    throw new ApiError(
      messageFrom(envelope, `Request failed with status ${res.status}`),
      res.status,
      envelope,
    );
  }

  return unwrapEnvelope<T>(envelope, res.status);
}

export function apiErrorMessage(error: unknown, fallback = "Something went wrong"): string {
  // Network-level error (server not running, DNS failure, CORS block, etc.)
  if (error && typeof error === "object" && "name" in error && (error as { name: string }).name === "TypeError" && (error as { message?: string }).message?.includes("fetch")) {
    return "Unable to connect to the server. Please check your connection and try again.";
  }
  if (error instanceof ApiError) {
    const status = error.status;
    // Use the server-provided message when available, otherwise map by status.
    const serverMessage = error.message || (error.payload?.message as string) || "";
    if (status === 401) return "Your session has expired. Please log in again.";
    if (status === 403) return "You do not have permission to import data.";
    if (status === 404) return "Import service endpoint was not found.";
    if (status === 413) return "The uploaded file is too large.";
    if (status === 422) return serverMessage || "Validation error. Please check your data and try again.";
    if (status === 429) return "Too many requests. Please wait a moment and try again.";
    if (status >= 500) return "The server encountered an unexpected error while processing the import.";
    if (serverMessage) return serverMessage;
  }
  if (error instanceof Error && error.message) {
    // Network error (e.g., from fetch failing)
    if (error.message.includes("fetch") || error.message.includes("network") || error.message.includes("ECONNREFUSED")) {
      return "Unable to connect to the server. Please check your connection and try again.";
    }
    return error.message;
  }
  // Some call sites still surface an axios-shaped rejection; keep reading it so
  // the user sees the server's message rather than a generic label.
  const response = (error as { response?: { status?: number; data?: { message?: unknown } } } | null)?.response;
  const message = response?.data?.message;
  if (response?.status === 401) return "Your session has expired. Please log in again.";
  if (response?.status === 403) return "You do not have permission to import data.";
  if (response?.status === 404) return "Import service endpoint was not found.";
  if (response?.status === 413) return "The uploaded file is too large.";
  if (response?.status === 429) return "Too many requests. Please wait a moment and try again.";
  if (response?.status && response.status >= 500) return "The server encountered an unexpected error while processing the import.";
  return typeof message === "string" && message ? message : fallback;
}

export const http = {
  get: <T>(path: string, options?: RequestOptions) => request<T>("GET", path, null, options),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>("POST", path, (body ?? null) as Record<string, unknown> | null, options),
  put: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>("PUT", path, (body ?? null) as Record<string, unknown> | null, options),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>("PATCH", path, (body ?? null) as Record<string, unknown> | null, options),
  delete: <T>(path: string, options?: RequestOptions) => request<T>("DELETE", path, null, options),
};

export default http;

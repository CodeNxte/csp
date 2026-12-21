export class ApiError extends Error {
  status: number;
  details?: unknown;
  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

const DEMO_TOKEN_KEY = "cs_demo_access_token";
let memoryAuthToken: string | null = null;

export function setClientAuthToken(token: string | null) {
  memoryAuthToken = token;
  if (typeof window === "undefined") return;
  try {
    if (token) window.sessionStorage.setItem(DEMO_TOKEN_KEY, token);
    else window.sessionStorage.removeItem(DEMO_TOKEN_KEY);
  } catch {
    /* ignore storage errors in restricted iframes */
  }
}

export function getClientAuthToken(): string | null {
  if (memoryAuthToken) return memoryAuthToken;
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage.getItem(DEMO_TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function apiFetch<T = unknown>(
  url: string,
  init: RequestInit = {},
): Promise<T> {
  const isFormData = typeof FormData !== "undefined" && init.body instanceof FormData;
  const headers = new Headers(init.headers);
  if (!isFormData && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (!headers.has("Authorization")) {
    const token = getClientAuthToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(url, {
    credentials: "include",
    ...init,
    headers,
  });

  const text = await res.text();
  let json: Record<string, unknown> | null = null;
  if (text) {
    try {
      json = JSON.parse(text) as Record<string, unknown>;
    } catch {
      json = null;
    }
  }

  if (!res.ok) {
    const msg =
      (json && typeof json.error === "string" && json.error) ||
      (json && typeof json.message === "string" && json.message) ||
      `Request failed (${res.status})`;
    throw new ApiError(msg, res.status, json);
  }

  if (json && "data" in json && (json.ok === true || json.success === true)) {
    return json.data as T;
  }
  return (json ?? ({} as T)) as T;
}

export async function apiUpload<T = unknown>(
  url: string,
  formData: FormData,
  init: Omit<RequestInit, "body"> = {},
): Promise<T> {
  return apiFetch<T>(url, {
    method: "POST",
    ...init,
    body: formData,
  });
}

export async function apiDownload(url: string, fallbackFilename: string): Promise<void> {
  const headers = new Headers();
  const token = getClientAuthToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const res = await fetch(url, { credentials: "include", headers });
  if (!res.ok) {
    let msg = `Download failed (${res.status})`;
    try {
      const json = (await res.json()) as { error?: string; message?: string };
      if (json.error || json.message) msg = json.error || json.message || msg;
    } catch {
      /* non-json error */
    }
    throw new ApiError(msg, res.status);
  }
  const blob = await res.blob();
  const disp = res.headers.get("Content-Disposition") || "";
  const match = disp.match(/filename="?([^"]+)"?/i);
  const filename = match?.[1] || fallbackFilename;
  const objUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = objUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(objUrl), 1500);
}

export async function apiFetchText(url: string, init: RequestInit = {}): Promise<string> {
  const headers = new Headers(init.headers);
  if (!headers.has("Authorization")) {
    const token = getClientAuthToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }
  const res = await fetch(url, {
    credentials: "include",
    ...init,
    headers,
  });
  const text = await res.text();
  if (!res.ok) {
    throw new ApiError(`Request failed (${res.status})`, res.status);
  }
  return text;
}

export function apiErrorMessage(error: unknown, fallback = "Something went wrong"): string {
  if (error && typeof error === "object" && "name" in error && (error as { name: string }).name === "TypeError" && (error as { message?: string }).message?.includes("fetch")) {
    return "Unable to connect to the server. Please check your connection and try again.";
  }
  if (error instanceof ApiError) {
    const status = error.status;
    const serverMessage: string =
      (error.message as string) ||
      ((error.details as { message?: unknown } | undefined)?.message as string | undefined) ||
      "";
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
    if (error.message.includes("fetch") || error.message.includes("network") || error.message.includes("ECONNREFUSED")) {
      return "Unable to connect to the server. Please check your connection and try again.";
    }
    return error.message;
  }
  return fallback;
}



export interface RequestOptions {
  params?: Record<string, string | number | boolean | null | undefined | Date>;
  skipAuthRedirect?: boolean;
  signal?: AbortSignal;
}

function resolveUrl(path: string, params?: Record<string, string | number | boolean | null | undefined | Date>): string {
  if (!params || Object.keys(params).length === 0) return path;
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null) search.set(key, String(value));
  }
  const qs = search.toString();
  return qs ? `${path}${path.includes("?") ? "&" : "?"}${qs}` : path;
}

export const http = {
  get: async <T>(path: string, options?: RequestOptions) =>
    apiFetch<T>(resolveUrl(path, options?.params)),
  post: async <T>(path: string, body?: unknown, _options?: RequestOptions) =>
    apiFetch<T>(path, {
      method: "POST",
      body: body === undefined || body === null ? undefined : JSON.stringify(body),
    }),
  put: async <T>(path: string, body?: unknown, _options?: RequestOptions) =>
    apiFetch<T>(path, {
      method: "PUT",
      body: body === undefined || body === null ? undefined : JSON.stringify(body),
    }),
  patch: async <T>(path: string, body?: unknown, _options?: RequestOptions) =>
    apiFetch<T>(path, {
      method: "PATCH",
      body: body === undefined || body === null ? undefined : JSON.stringify(body),
    }),
  delete: async <T>(path: string, _options?: RequestOptions) =>
    apiFetch<T>(path, { method: "DELETE" }),
};
export default http;

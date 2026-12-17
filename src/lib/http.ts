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

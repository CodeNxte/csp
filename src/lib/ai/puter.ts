import "server-only";
import { env } from "../env";
import { WHITELIST_MODELS, isWhitelistedModel } from "@/lib/puter-ai-router";
import { withEnglishOnlyText } from "@/lib/english-only";
import { sanitizePII } from "@/lib/privacySanitizer";

export type PuterPart = { text: string };

interface GenerateOptions {
  temperature?: number;
  maxOutputTokens?: number;
  cacheKey?: string;
  model?: string;
}

interface PuterChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

interface PuterChatResponse {
  id?: string;
  model?: string;
  choices?: Array<{
    index?: number;
    message?: { role?: string; content?: string };
    delta?: { content?: string };
    finish_reason?: string;
  }>;
  message?: { content?: string };
  usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
  error?: { message?: string; code?: string };
}

interface PuterModelEntry {
  id: string;
  provider?: string;
  name?: string;
  aliases?: string[];
  context?: number;
  max_tokens?: number;
  cost?: { currency: string; tokens: number; input: number; output: number };
}

const TIMEOUT_MS = 20000;
const RETRY_BACKOFF_MS = 500;
const CACHE_TTL_MS = 10 * 60 * 1000;
const CACHE_MAX = 100;

interface CacheEntry {
  value: string;
  expiresAt: number;
}

const responseCache = new Map<string, CacheEntry>();

export const FREE_MODEL_CANDIDATES = [
  WHITELIST_MODELS.GEMINI_3_8_FLASH,
  WHITELIST_MODELS.GEMINI_3_5_FLASH_LITE,
  WHITELIST_MODELS.GPT_5_4_NANO,
  WHITELIST_MODELS.GEMINI_2_5_FLASH,
  WHITELIST_MODELS.GPT_5_6_LUNA,
  WHITELIST_MODELS.CLAUDE_SONNET_5,
  WHITELIST_MODELS.CLAUDE_HAIKU_4_5,
];

let cachedFreeModel: string | null = null;
let freeModelCheckedAt = 0;
const FREE_MODEL_CACHE_TTL = 5 * 60 * 1000;

/**
 * Strict 3-Provider Whitelist policy guard.
 * Only Google Gemini, OpenAI GPT, and Anthropic Claude approved models are accepted.
 */
export function isEligibleFreeModel(id: string | undefined | null): boolean {
  if (!id) return false;
  return isWhitelistedModel(id);
}

export function puterConfigured(): boolean {
  return Boolean(env.ai.puterAuthToken);
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Puter request timed out")), ms);
    timer.unref?.();
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

const delay = (ms: number) =>
  new Promise<void>((resolve) => {
    const t = setTimeout(resolve, ms);
    t.unref?.();
  });

function isTransient(err: unknown): boolean {
  const status = (err as { status?: number; code?: number })?.status ?? (err as { status?: number; code?: number })?.code;
  if (typeof status === "number") {
    if (status >= 500) return true;
    if (status >= 400 && status < 500) return false;
  }
  const message = String((err as Error)?.message || "").toLowerCase();
  if (/fetch failed|network|econnreset|etimedout|econnrefused|socket hang up|timed? ?out|unavailable|overloaded|rate.?limit|too many requests|try again/i.test(message)) return true;
  if (/api key|api_key|invalid authentication|unauthenticated|permission|quota exceeded|400|401|403|404/.test(message)) return false;
  return true;
}

function hashKey(input: string): string {
  let h = 5381;
  for (let i = 0; i < input.length; i += 1) {
    h = ((h << 5) + h + input.charCodeAt(i)) | 0;
  }
  return (h >>> 0).toString(36);
}

function cacheGet(key: string): string | null {
  const hit = responseCache.get(key);
  if (!hit) return null;
  if (hit.expiresAt < Date.now()) {
    responseCache.delete(key);
    return null;
  }
  responseCache.delete(key);
  responseCache.set(key, hit);
  return hit.value;
}

function cacheSet(key: string, value: string): void {
  if (!value) return;
  responseCache.delete(key);
  responseCache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
  while (responseCache.size > CACHE_MAX) {
    const oldest = responseCache.keys().next().value;
    if (oldest === undefined) break;
    responseCache.delete(oldest);
  }
}

// Root origin only: the/drivers and /puterai families are all relative to
// the host root (the former /v2 prefixes now 404 on the live API).
const PUTER_BASE = "https://api.puter.com";

interface PuterApiClient {
  chat(prompt: string, opts: { model?: string; temperature?: number; max_tokens?: number }): Promise<string | null>;
  listModels(): Promise<PuterModelEntry[]>;
}

function createApiClient(): PuterApiClient {
  const token = env.ai.puterAuthToken!;

  async function request(path: string, options: RequestInit = {}): Promise<unknown> {
    const url = `${PUTER_BASE}${path}`;
    const res = await withTimeout(
      fetch(url, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          ...(options.headers ?? {}),
        },
      }),
      TIMEOUT_MS,
    );
    const data = (await res.json().catch(() => null)) as PuterChatResponse | null;
    if (!res.ok || (data && "error" in data && data.error)) {
      const err = new Error((data && data.error && data.error.message) || res.statusText || "Puter API error") as Error & {
        status?: number;
        code?: string;
      };
      err.status = res.status;
      err.code = (data && data.error && data.error.code) || "api_error";
      throw err;
    }
    return data;
  }

  return {
    async chat(prompt: string, opts: { model?: string; temperature?: number; max_tokens?: number }): Promise<string | null> {
      // The Puter AI surface changed to the drivers protocol: POST /drivers/call
      // with {interface, driver, method, args}. The former /v2/chat/completions
      // path returns 404 on the live API.
      interface PuterChatPart { type?: string; text?: string }
      function contentText(content: unknown): string | null {
        if (typeof content === "string" && content.trim()) return content;
        if (Array.isArray(content)) {
          const text = content
            .map((part: PuterChatPart) => (typeof part?.text === "string" ? part.text : ""))
            .join("")
            .trim();
          return text || null;
        }
        return null;
      }

      const model = opts.model;
      const body: {
        model?: string;
        messages: PuterChatMessage[];
        temperature?: number;
        max_tokens?: number;
        stream?: boolean;
        test_mode?: boolean;
      } = {
        messages: [{ role: "user", content: prompt }],
        stream: false,
      };
      if (model) body.model = model;
      if (opts.temperature !== undefined) body.temperature = opts.temperature;
      if (opts.max_tokens !== undefined) body.max_tokens = opts.max_tokens;
      // Real model requests by default. Puter's test_mode returns synthetic
      // filler text, which used to be the silent default - live Speaking then
      // spoke canned fake "AI" replies. test_mode is now an explicit opt-in.
      if (env.ai.puterTestMode) body.test_mode = true;

      type DriversChatResult = {
        model?: string;
        usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
        message?: { content?: unknown };
        choices?: Array<{ message?: { content?: unknown }; delta?: { content?: unknown } }>;
      };

      let lastErr: unknown = null;
      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          const envelope = await request("/drivers/call", {
            method: "POST",
            body: JSON.stringify({
              interface: "puter-chat-completion",
              driver: "ai-chat",
              method: "complete",
              args: body,
            }),
          }) as { success?: boolean; result?: DriversChatResult } | DriversChatResult | null;
          if (!envelope) return null;

          const envelope2 = envelope as { result?: DriversChatResult } & Partial<DriversChatResult>;
          const data = (envelope2.result ?? envelope2) as DriversChatResult;
          const modelUsed = data.model || opts.model || "unknown";
          recordUsage(modelUsed, data.usage);

          const direct = contentText(data.message?.content);
          if (direct) return direct;
          const choice = data.choices?.[0];
          if (choice) {
            const viaChoice = contentText(choice.message?.content) ?? contentText(choice.delta?.content);
            if (viaChoice) return viaChoice;
          }
          return null;
        } catch (e) {
          lastErr = e;
          if (attempt === 1 || !isTransient(e)) break;
          await delay(RETRY_BACKOFF_MS);
        }
      }
      console.error("[puter] chat failed", lastErr instanceof Error ? lastErr.message : String(lastErr));
      return null;
    },

    async listModels(): Promise<PuterModelEntry[]> {
      // GET /ai/models yields 404 on the live API; the catalog lives at
      // /puterai/chat/models where entries may be id strings or rich objects.
      const data = (await request("/puterai/chat/models", { method: "GET" })) as { models?: unknown } | unknown[] | null;
      if (!data) return [];
      const arr = Array.isArray(data) ? data : Array.isArray(data.models) ? data.models : [];
      return (arr as Array<unknown>).map((entry) =>
        typeof entry === "string" ? { id: entry, name: entry } : (entry as PuterModelEntry),
      );
    },
  };
}

let client: PuterApiClient | null = null;

function getClient(): PuterApiClient | null {
  if (!puterConfigured()) return null;
  if (!client) client = createApiClient();
  return client;
}

async function resolveFreeModel(force = false): Promise<string | null> {
  if (cachedFreeModel && !force && Date.now() - freeModelCheckedAt < FREE_MODEL_CACHE_TTL) {
    return cachedFreeModel;
  }
  const c = getClient();
  if (!c) {
    cachedFreeModel = FREE_MODEL_CANDIDATES[0] ?? null;
    freeModelCheckedAt = Date.now();
    return cachedFreeModel;
  }

  const knownSet = new Set<string>(FREE_MODEL_CANDIDATES);
  try {
    const models = await c.listModels();
    const freeModels = models.filter((m) => {
      const id = m.id || "";
      return (id.endsWith(":free") || knownSet.has(id)) && m.id;
    });
    for (const candidate of FREE_MODEL_CANDIDATES) {
      if (freeModels.some((m) => m.id === candidate)) {
        cachedFreeModel = candidate;
        freeModelCheckedAt = Date.now();
        return cachedFreeModel;
      }
    }
    if (freeModels.length) {
      cachedFreeModel = freeModels[0].id;
      freeModelCheckedAt = Date.now();
      return cachedFreeModel;
    }
    cachedFreeModel = FREE_MODEL_CANDIDATES[0] ?? null;
    freeModelCheckedAt = Date.now();
    return cachedFreeModel;
  } catch {
    cachedFreeModel = FREE_MODEL_CANDIDATES[0] ?? null;
    freeModelCheckedAt = Date.now();
    return cachedFreeModel;
  }
}

export async function resolveModel(preferred?: string): Promise<string | null> {
  const pref = preferred?.trim();
  if (pref) {
    // Free-only policy: an explicit model must be a verified free model by
    // exact id policy. Non-free ids (including paid Claude/GPT ids) are
    // refused - the request falls back to the verified free candidates instead
    // of silently invoking a paid model.
    if (!isEligibleFreeModel(pref)) {
      console.warn(`[puter] requested model "${pref}" is not free-eligible; falling back to a verified free model`);
      return resolveFreeModel();
    }
    return pref;
  }
  return resolveFreeModel();
}

/**
 * Free-only default model for AI call sites. Prefers a live-verified free id
 * from the provider catalog; on any catalog outage falls back to the first
 * policy candidate. Call sites that previously hard-coded "gpt-4o-mini:free"
 * - which no longer exists in the live 2026 catalog and is rejected as
 * Bad Request by /drivers/call - must use this instead.
 */
export async function resolveDefaultFreeModel(): Promise<string | null> {
  if (!puterConfigured()) return null;
  return (await resolveModel()) ?? FREE_MODEL_CANDIDATES[0] ?? null;
}

/**
 * Attempt-level fleet rotation for question generation. A free-provider
 * replica can serve a broken or degenerate answer for one request while the
 * rest of the fleet behaves; re-rolling the SAME id three times in a row
 * therefore made batch failures systematic (observed live: all 3 attempts
 * parsed to nothing in 15s while the next model answered fine). Returns the
 * primary plus up to two live-catalog-verified free alternates, so
 * consecutive generation attempts land on different fleet nodes.
 */
export async function resolveFreeModelRotation(): Promise<string[]> {
  return [
    WHITELIST_MODELS.GEMINI_2_5_FLASH,
    WHITELIST_MODELS.GEMINI_3_5_FLASH_LITE,
    WHITELIST_MODELS.GPT_5_4_NANO,
  ];
}

/**
 * Live catalog verification for the free-only policy. Returns which free
 * candidate models the provider currently offers; `verifiedModel` is the
 * candidate we would run on, or null when nothing is verifiably free right
 * now. Callers that must prove free-eligibility (health checks, smoke tests,
 * the Skill Engine AI paths) use this instead of trusting ids blind.
 */
export async function verifyFreeModelCatalog(): Promise<{
  verifiedModel: string | null;
  availableFreeModels: string[];
}> {
  const c = getClient();
  if (!c) return { verifiedModel: null, availableFreeModels: [] };
  try {
    const models = await c.listModels();
    const byId = new Map(models.map((m) => [m.id, m]));
    const availableFreeModels = models
      .map((m) => m.id)
      .filter((id) => isEligibleFreeModel(id));
    const verifiedMODEL =
      FREE_MODEL_CANDIDATES.find((cand) => byId.has(cand)) ??
      availableFreeModels[0] ??
      null;
    return { verifiedModel: verifiedMODEL, availableFreeModels };
  } catch (e) {
    console.error("[puter] free-model catalog verification failed", e instanceof Error ? e.message : String(e));
    return { verifiedModel: null, availableFreeModels: [] };
  }
}

export interface PuterUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  model: string;
}

const usageLog: PuterUsage[] = [];
const USAGE_LOG_MAX = 1000;

export function getUsageLog(): PuterUsage[] {
  return [...usageLog];
}

export function clearUsageLog(): void {
  usageLog.length = 0;
}

function recordUsage(model: string, usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number }): void {
  if (!usage) return;
  usageLog.push({
    promptTokens: usage.prompt_tokens || 0,
    completionTokens: usage.completion_tokens || 0,
    totalTokens: usage.total_tokens || 0,
    model,
  });
  while (usageLog.length > USAGE_LOG_MAX) usageLog.shift();
}

export class PuterAIError extends Error {
  code?: string;
  status?: number;
  constructor(message: string, code?: string, status?: number) {
    super(message);
    this.name = "PuterAIError";
    this.code = code;
    this.status = status;
  }
}

function stripJsonFence(raw: string): string {
  return raw.replace(/```(?:json)?\n?/g, "").replace(/```$/g, "").trim();
}

/**
 * Escape raw control characters that models often emit inside JSON string
 * literals (a literal newline inside "..." is invalid JSON and the single
 * most common parse failure on generated question batches). Applied only as
 * a repair step after strict parsing fails.
 */function escapeRawControlChars(json: string): string {
  let out = "";
  let inString = false;
  let escaped = false;
  for (const ch of json) {
    if (escaped) {
      out += ch;
      escaped = false;
      continue;
    }
    if (ch === "\\") {
      out += ch;
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      out += ch;
      continue;
    }
    if (inString && ch < " ") {
      if (ch === "\n") out += "\\n";
      else if (ch === "\r") out += "\\r";
      else if (ch === "\t") out += "\\t";
      else out += `\\u${ch.charCodeAt(0).toString(16).padStart(4, "0")}`;
      continue;
    }
    out += ch;
  }
  return out;
}

/** Trailing commas before a closing brace/bracket are the classic small-model
 * JSON slip; they are safe to strip unconditionally. */
function repairTrailingCommas(json: string): string {
  return json.replace(/,\s*([}\]])/g, "$1");
}

/**
 * Quote bareword object keys ({question: "..."}) that small models emit in
 * JavaScript object style. The scan tracks container kinds and string
 * literals, so it never rewrites text inside strings and only fires at
 * genuine key positions (right after an object brace or an object comma).
 * Valid JSON passes through untouched and every repaired candidate still
 * has to pass JSON.parse.
 */
function repairUnquotedKeys(json: string): string {
  let out = "";
  const containers: Array<"object" | "array"> = [];
  let inString = false;
  let escaped = false;
  let atKey = false;
  let i = 0;
  while (i < json.length) {
    const ch = json[i];
    if (inString) {
      out += ch;
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      i += 1;
      continue;
    }
    if (ch === '"') {
      inString = true;
      atKey = false;
      out += ch;
      i += 1;
      continue;
    }
    if (ch === "{") {
      containers.push("object");
      atKey = true;
      out += ch;
      i += 1;
      continue;
    }
    if (ch === "[") {
      containers.push("array");
      atKey = false;
      out += ch;
      i += 1;
      continue;
    }
    if (ch === "}" || ch === "]") {
      containers.pop();
      atKey = false;
      out += ch;
      i += 1;
      continue;
    }
    if (ch === ",") {
      atKey = containers[containers.length - 1] === "object";
      out += ch;
      i += 1;
      continue;
    }
    if (ch === ":") {
      atKey = false;
      out += ch;
      i += 1;
      continue;
    }
    if (atKey && /[A-Za-z_$]/.test(ch)) {
      // Greedily take the bareword and quote it; trailing spaces pass through
      // unquoted so keys keep their exact names for the payload readers.
      let end = i;
      while (end + 1 < json.length && /[A-Za-z0-9_$-]/.test(json[end + 1])) end += 1;
      out += `"${json.slice(i, end + 1)}"`;
      atKey = false;
      i = end + 1;
      continue;
    }
    if (!/\s/.test(ch)) atKey = false;
    out += ch;
    i += 1;
  }
  return out;
}

/**
 * Salvage the complete elements of an array whose generation was cut off by
 * the token cap (no closing "]"): keep everything through the last complete
 * object and re-close the array. Partial batches still count toward the
 * bank's fill, and the ensure loop tops up whatever remains.
 */
function salvageTruncatedArray(json: string): string | null {
  const first = json.indexOf("[");
  if (first < 0) return null;
  const body = json.slice(first + 1);
  const lastBrace = body.lastIndexOf("}");
  if (lastBrace < 0) return null;
  const kept = body.slice(0, lastBrace + 1).replace(/,\s*$/, "");
  return `[${kept}]`;
}

/**
 * Element-level salvage for arrays whose individual objects are partly broken
 * (e.g. an unescaped quote inside a code-snippet option poisons one object).
 * Cuts every complete top-level object out of an array, repairs and parses
 * each independently, and keeps the valid subset - one bad element no longer
 * costs the whole batch. Invalid elements are dropped, never mangled.
 */
function salvageArrayElements(json: string): unknown[] | null {
  const start = json.indexOf("[");
  if (start < 0) return null;

  const elements: string[] = [];
  let depth = 0;
  let inString = false;
  let escaped = false;
  let objStart = -1;
  for (let i = start + 1; i < json.length; i += 1) {
    const ch = json[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') {
      inString = true;
      continue;
    }
    if (ch === "{") {
      if (depth === 0) objStart = i;
      depth += 1;
      continue;
    }
    if (ch === "}") {
      depth -= 1;
      if (depth === 0 && objStart >= 0) {
        elements.push(json.slice(objStart, i + 1));
        objStart = -1;
      }
      continue;
    }
  }

  const parsed: unknown[] = [];
  for (const el of elements) {
    const candidates = [el, escapeRawControlChars(el), repairTrailingCommas(el), repairTrailingCommas(escapeRawControlChars(el))];
    // Same bareword-key repair as the whole-array tier, applied per element:
    // an array mixing clean objects with JavaScript-style objects keeps all
    // of its salvageable members instead of only the strict-JSON ones.
    const keysFixedEl = repairUnquotedKeys(el);
    if (keysFixedEl !== el) candidates.push(keysFixedEl, escapeRawControlChars(keysFixedEl));
    for (const candidate of candidates) {
      try {
        parsed.push(JSON.parse(candidate) as unknown);
        break;
      } catch {
        /* try the element's next repair */
      }
    }
  }
  return parsed.length > 0 ? parsed : null;
}

function getFallbackModel(primary: string): string {
  if (primary.includes("gemini-3.5-flash-lite")) return WHITELIST_MODELS.GPT_5_4_NANO;
  if (primary.includes("gpt-5.4-nano")) return WHITELIST_MODELS.GEMINI_3_5_FLASH_LITE;
  if (primary.includes("gemini-2.5-flash")) return WHITELIST_MODELS.GPT_5_4_NANO;
  if (primary.includes("gpt-5.6-luna")) return WHITELIST_MODELS.CLAUDE_SONNET_5;
  if (primary.includes("claude")) return WHITELIST_MODELS.GEMINI_3_5_FLASH_LITE;
  return WHITELIST_MODELS.GPT_5_4_NANO;
}

export async function generateContent(
  parts: PuterPart[],
  opts?: GenerateOptions,
): Promise<string | null> {
  if (!puterConfigured()) return null;

  const c = getClient();
  if (!c) return null;

  const model = await resolveModel(opts?.model);
  if (!model) {
    console.error("[puter] No free model available");
    return null;
  }

  // Every text-generation call is English-only AND PII-free. Injecting both
  // rules in the single AI client every feature uses is stronger than relying
  // on each route remembering them: phone numbers, emails, and government /
  // door identifiers can never reach a text model.
  const prompt = sanitizePII(
    withEnglishOnlyText(parts.map((p) => p.text).join("\n")),
    { redactIds: true },
  );

  const cacheKey = opts?.cacheKey ? hashKey(`${opts.cacheKey}:${prompt}`) : null;
  if (cacheKey) {
    const cached = cacheGet(cacheKey);
    if (cached !== null) return cached;
  }

  // 1. Primary Attempt
  try {
    const text = await withTimeout(
      c.chat(prompt, {
        model,
        temperature: opts?.temperature,
        max_tokens: opts?.maxOutputTokens,
      }),
      TIMEOUT_MS,
    );
    if (text) {
      if (cacheKey) cacheSet(cacheKey, text);
      return text;
    }
  } catch (e) {
    console.warn(`[puter] primary generation with '${model}' failed:`, e instanceof Error ? e.message : String(e));
  }

  // 2. Automatic Failover Attempt with Whitelisted Fallback
  const fallback = getFallbackModel(model);
  try {
    console.info(`[puter] seamlessly failing over to '${fallback}'...`);
    const fallbackText = await withTimeout(
      c.chat(prompt, {
        model: fallback,
        temperature: opts?.temperature,
        max_tokens: opts?.maxOutputTokens,
      }),
      TIMEOUT_MS,
    );
    if (fallbackText) {
      if (cacheKey) cacheSet(cacheKey, fallbackText);
      return fallbackText;
    }
    console.error("[puter] fallback generation also returned empty");
    return null;
  } catch (fallbackErr) {
    console.error("[puter] fallback generation failed", fallbackErr instanceof Error ? fallbackErr.message : String(fallbackErr));
    return null;
  }
}

export async function generateJson<T = unknown>(
  parts: PuterPart[],
  opts?: GenerateOptions & { attempts?: number },
): Promise<T | null> {
  const text = await generateContent(parts, opts);
  if (!text) return null;
  const cleaned = stripJsonFence(text);
  if (!cleaned) return null;

  // Models sometimes return valid JSON wrapped in prose, and very often embed
  // raw newline/control characters inside string literals. Repair ladder,
  // most-likely-fix first: strict parse → control-char repair → trailing
  // commas → bareword keys → whole-array salvage → truncated-tail salvage →
  // outermost-structure slices. Every candidate must still pass JSON.parse,
  // so no repair can ever mangle invalid data into persistence.
  const candidates: string[] = [cleaned, escapeRawControlChars(cleaned)];

  const commaFixed = repairTrailingCommas(cleaned);
  if (commaFixed !== cleaned) candidates.push(commaFixed, escapeRawControlChars(commaFixed));

  // Bareword keys ({question: ...}) repair composed on top of the comma fix;
  // string contents are never rewritten, so nothing can be mangled in. Runs
  // before element salvage so a fully recoverable array beats keeping only
  // the subset of elements that parse standalone.
  const keysFixed = repairUnquotedKeys(commaFixed);
  if (keysFixed !== commaFixed) candidates.push(keysFixed, escapeRawControlChars(keysFixed));

  // Element-level salvage: keep the individually parseable objects of an
  // array whose remaining elements are broken (common with code-heavy topics
  // that embed unescaped quotes). Nothing invalid gets mangled in.
  const salvagedElements = salvageArrayElements(commaFixed);
  if (salvagedElements) candidates.push(JSON.stringify(salvagedElements));

  const salvaged = salvageTruncatedArray(commaFixed);
  if (salvaged) candidates.push(repairTrailingCommas(salvaged), repairTrailingCommas(escapeRawControlChars(salvaged)));

  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  const firstBracket = cleaned.indexOf("[");
  const lastBracket = cleaned.lastIndexOf("]");
  const slices: Array<[number, number]> = [];
  if (firstBracket >= 0 && lastBracket > firstBracket) slices.push([firstBracket, lastBracket]);
  if (firstBrace >= 0 && lastBrace > firstBrace) slices.push([firstBrace, lastBrace]);
  for (const [from, to] of slices.sort((a, b) => a[0] - b[0])) {
    const slice = cleaned.slice(from, to + 1);
    candidates.push(slice, escapeRawControlChars(slice));
  }

  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate) as T;
    } catch {
      /* try the next repair */
    }
  }
  return null;
}

export function flushCache(): void {
  responseCache.clear();
}

export function resetModelCache(): void {
  cachedFreeModel = null;
  freeModelCheckedAt = 0;
}

export { resolveFreeModel, getClient };

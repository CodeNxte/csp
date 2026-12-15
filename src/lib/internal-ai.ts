import "server-only";
import { randomBytes } from "node:crypto";

/**
 * Per-process secret that lets first-party server routes call each other's
 * AI endpoints without double-charging the user-facing AI rate-limit bucket.
 *
 * Example: POST /api/live-speaking/reply internally calls /api/ai/chat for
 * optional text-AI enrichment. Without this bypass every spoken turn burned
 * TWO AI-bucket hits (reply + internal chat), silently pushing live calls
 * into 429/canned-fallback territory after ~50 turns.
 *
 * The token never leaves the process: it is only accepted from requests that
 * already passed the caller route's own auth + rate limiting, and a forged
 * header from outside cannot guess a fresh process-random value.
 */
const INTERNAL_AI_TOKEN = randomBytes(24).toString("hex");
const INTERNAL_AI_HEADER = "x-internal-ai-token";

/** Headers to attach when a server route calls another AI route internally. */
export function internalAiHeaders(): Record<string, string> {
  return { [INTERNAL_AI_HEADER]: INTERNAL_AI_TOKEN };
}

/** True when the request carries this process's internal AI bypass token. */
export function isInternalAiCall(req: Request): boolean {
  return req.headers.get(INTERNAL_AI_HEADER) === INTERNAL_AI_TOKEN;
}

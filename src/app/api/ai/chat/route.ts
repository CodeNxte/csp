import { generateContent } from "@/lib/ai/puter";
import { isInternalAiCall } from "@/lib/internal-ai";
import {
  MODULE_ROUTING,
  isWhitelistedModel,
  type RouterModuleKey,
  WHITELIST_MODELS,
} from "@/lib/puter-ai-router";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

interface ChatRequestBody {
  prompt?: unknown;
  module?: unknown;
  model?: unknown;
  temperature?: unknown;
  maxTokens?: unknown;
  preferSecondary?: unknown;
}

/**
 * POST /api/ai/chat - Central authorized AI chat endpoint with strict rate limiting,
 * model whitelisting, timeout safety, and fallback handling.
 */
export async function POST(req: Request) {
  try {
    const session = await getSessionUser(req);
    const internal = isInternalAiCall(req);
    // Regular browser callers must be authenticated. First-party internal
    // calls (e.g. live-speaking reply enrichment) already passed the caller
    // route's own auth + rate limiting, so they bypass both this gate and the
    // user's AI bucket to avoid charging the same turn twice.
    if (!session && !internal) return unauthorized();
    const rl = internal ? { allowed: true, retryAfterSec: 0 } : rateLimit.ai(req, session?.id);
    if (!rl.allowed) {
      return fail("Too many requests. Try again later.", 429);
    }

    let body: ChatRequestBody;
    try {
      body = (await req.json()) as ChatRequestBody;
    } catch {
      return fail("Invalid request payload", 400);
    }

    const { prompt, module, model, temperature, maxTokens, preferSecondary } = body;

    if (typeof prompt !== "string" || !prompt.trim()) {
      return fail("Prompt is required", 400);
    }

    if (prompt.length > 10000) {
      return fail("Prompt exceeds maximum length of 10,000 characters", 400);
    }

    // Resolve model to use from approved 3-provider whitelist
    let targetModel: string;
    if (typeof model === "string" && isWhitelistedModel(model)) {
      targetModel = model.trim();
    } else if (typeof module === "string" && module in MODULE_ROUTING) {
      const routing = MODULE_ROUTING[module as RouterModuleKey];
      targetModel =
        preferSecondary && routing.secondaryPrimary
          ? routing.secondaryPrimary
          : routing.primary;
    } else {
      targetModel = WHITELIST_MODELS.GPT_5_4_NANO;
    }

    const tempNum = typeof temperature === "number" ? Math.max(0, Math.min(1.5, temperature)) : undefined;
    const maxTokensNum = typeof maxTokens === "number" ? Math.max(1, Math.min(4096, maxTokens)) : undefined;

    const text = await generateContent([{ text: prompt.trim() }], {
      model: targetModel,
      temperature: tempNum,
      maxOutputTokens: maxTokensNum,
    });

    if (!text) {
      return fail("AI service temporarily unavailable. Please try again shortly.", 503);
    }

    return ok({
      text: text.trim(),
      model: targetModel,
      userId: session?.id,
    });
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error("[api/ai/chat] Server generation error:", errorMsg);
    return fail("AI service temporarily unavailable", 500);
  }
}

import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { checkText } from "@/server/voice/grammar-engine.mjs";
import { startTrace, type AiTraceRecorder } from "@/lib/request-tracing";
import { generateContent } from "@/lib/ai/puter";
import { WHITELIST_MODELS } from "@/lib/puter-ai-router";

/**
 * POST /api/live-speaking/reply - conversational reply from session context.
 *
 * Fully local voice architecture: the always-available core is a deterministic
 * local dialogue engine (no network, no LLM). As an OPTIONAL enhancement the
 * turn context may be enriched through the app's existing free text-AI chat
 * path (/api/ai/chat, Puter) when VOICE_REPLY_ENRICHMENT is enabled - this is
 * text generation, not voice processing, and any failure/timeout silently
 * degrades to the local reply so a live call is never interrupted.
 */

const FALLBACK_REPLIES = [
  "Interesting - say a bit more about that?",
  "Got it - what else comes to mind on that?",
  "I see - can you give me an example?",
  "That makes sense. What happened next?",
];

interface TopicProbe {
  re: RegExp;
  replies: string[];
}

/** Topic-aware follow-ups keyed off the learner's last utterance. */
const TOPIC_PROBES: TopicProbe[] = [
  {
    re: /\b(work|job|company|office|colleague|manager|boss|team)\b/i,
    replies: [
      "Nice - what part of that work do you enjoy the most?",
      "That's a solid point. How did you handle it with your team?",
    ],
  },
  {
    re: /\b(study|studying|school|college|university|exam|course|degree)\b/i,
    replies: [
      "Good - what are you studying these days?",
      "Got it. How do you keep up with everything?",
    ],
  },
  {
    re: /\b(travel|trip|journey|flight|vacation|holiday|abroad)\b/i,
    replies: [
      "Sounds memorable. Where would you like to go next?",
      "Nice. What was the highlight of that trip?",
    ],
  },
  {
    re: /\b(project|product|launch|design|build|develop|code|feature)\b/i,
    replies: [
      "Interesting. What was the trickiest part to get right?",
      "I see. How did the users respond to it?",
    ],
  },
  {
    re: /\b(yesterday|last week|last month|ago|recently)\b/i,
    replies: [
      "That makes sense. What happened next?",
      "Good context. How did you feel about it?",
    ],
  },
  {
    re: /\b(future|plan|planning|goal|tomorrow|next year|someday)\b/i,
    replies: [
      "Great. What's your first step toward it?",
      "Nice goal. What could get in the way, and how would you handle it?",
    ],
  },
];

const CORRECTION_LEADS = [
  "Small tip first: ",
  "Quick note before I answer: ",
];

/**
 * Timeout wrapper for conversational LLM calls.
 * Allows 800ms for the cloud LLM to complete full sentences; if it fails or times out,
 * immediately resolves with the instant local rule-based conversational engine (<5ms).
 */
const ENRICHMENT_TIMEOUT_MS = Math.min(
  800,
  Number(process.env.VOICE_REPLY_ENRICHMENT_TIMEOUT_MS) || 800,
);

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: NodeJS.Timeout;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`enrichment-timeout-${ms}ms`)), ms);
    timer.unref?.();
  });
  return Promise.race([promise, timeoutPromise]).finally(() => {
    clearTimeout(timer);
  });
}

/**
 * Ensures generated text ends cleanly on a full sentence.
 * If the response was truncated mid-sentence without terminal punctuation (. ! ?),
 * trims back to the last complete sentence. If no terminal punctuation is found at all,
 * appends clean punctuation so TTS never reads an open or broken sentence.
 */
function ensureCompleteSentences(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return "";
  if (/[.?!]$/.test(trimmed)) return trimmed;

  const lastPunctIdx = Math.max(
    trimmed.lastIndexOf("."),
    trimmed.lastIndexOf("!"),
    trimmed.lastIndexOf("?")
  );

  if (lastPunctIdx > 15) {
    return trimmed.slice(0, lastPunctIdx + 1).trim();
  }

  return `${trimmed}.`;
}

/** Build a deterministic, topic-aware reply entirely offline. */
function buildLocalReply(turns: { role: string; text: string }[]): { reply: string; topic: string | null } {
  const lastUser = [...turns].reverse().find((t) => t.role === "user");
  const userText = lastUser?.text ?? "";
  const idx = Math.min(turns.length, FALLBACK_REPLIES.length - 1);
  let base = FALLBACK_REPLIES[idx] || FALLBACK_REPLIES[0];

  for (const probe of TOPIC_PROBES) {
    if (probe.re.test(userText)) {
      const hash = [...userText].reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) % 997, 0);
      base = probe.replies[hash % probe.replies.length];
      break;
    }
  }

  // Gentle correction note, same coaching style the text-AI path was prompted for.
  if (lastUser) {
    const { corrections } = checkText(userText);
    if (corrections.length > 0) {
      const c = corrections[0];
      const lead = CORRECTION_LEADS[turns.length % CORRECTION_LEADS.length];
      const note = `${lead}say "${c.replacement}" instead of "${c.original}". `;
      return { reply: `${note}${base}`, topic: null };
    }
  }
  return { reply: base, topic: null };
}

/**
 * Build the reply. Directly invokes the in-process AI generation service
 * (eliminating internal HTTP fetch hops), with 2.2s timeout, 130 token budget
 * for complete sentences, and automatic instantaneous local fallback (<5ms).
 */
export async function generateReply(
  turns: { role: string; text: string }[],
  _opts: { cookie?: string | null; origin?: string | null } = {}
): Promise<{
  reply: string;
  topic: string | null;
  aiGenerated: boolean;
  source: "local" | "text-ai";
  /** Why the enrichment path did not produce the reply (tracing only). */
  enrichmentError?: string;
}> {
  const local = buildLocalReply(turns);

  if (process.env.VOICE_REPLY_ENRICHMENT === "0") {
    return { ...local, aiGenerated: false, source: "local", enrichmentError: "enrichment-disabled" };
  }

  // Constrain context to last 2 turns to minimize token load and ensure sub-second response
  const convo = turns
    .slice(-2)
    .map((t) => `${t.role === "user" ? "Learner" : "Sphere"}: ${String(t.text || "").substring(0, 200)}`)
    .join("\n");

  const prompt =
    `You are Sphere, a warm, articulate English speaking partner on a LIVE voice call. ` +
    `Respond in 2 complete, natural conversational sentences plus an engaging follow-up question. ` +
    `If the learner made a grammar mistake in their last sentence, briefly and kindly point out the correction first. ` +
    `Be conversational, encouraging, and ensure every sentence is complete.\n\n` +
    `Recent conversation:\n${convo}\n\n` +
    `Return ONLY the spoken reply text (no quotes, no markdown, no JSON).`;

  let failureReason: string;
  try {
    // Direct in-process LLM call: zero HTTP hop overhead, 80 token cap, 800ms timeout
    const generatedText = await withTimeout(
      generateContent([{ text: prompt }], {
        model: WHITELIST_MODELS.GPT_5_4_NANO,
        temperature: 0.7,
        maxOutputTokens: 80,
      }),
      ENRICHMENT_TIMEOUT_MS,
    );

    let text = typeof generatedText === "string" ? generatedText.trim() : "";
    if (text) {
      text = ensureCompleteSentences(text);
      if (text) {
        return {
          reply: text.slice(0, 500),
          topic: null,
          aiGenerated: true,
          source: "text-ai",
        };
      }
    }
    failureReason = "enrichment-empty-response";
  } catch (err) {
    failureReason = err instanceof Error ? err.message : "enrichment-generation-failed";
  }

  return { ...local, aiGenerated: false, source: "local", enrichmentError: failureReason };
}

export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.ai(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const body = (await req.json().catch(() => null)) as { turns?: unknown; sessionKey?: unknown } | null;
  if (!Array.isArray(body?.turns) || body.turns.length === 0) {
    return fail("Conversation turns are required", 400);
  }
  const clean = (body.turns as { role?: unknown; text?: unknown }[])
    .filter((t) => t && (t.role === "user" || t.role === "ai") && String(t.text || "").trim())
    .slice(-4)
    .map((t) => ({ role: String(t.role), text: String(t.text).substring(0, 250) }));
  if (!clean.length) return fail("Conversation turns are required", 400);

  try {
    const trace: AiTraceRecorder = startTrace({
      feature: "LIVE_COMMUNICATION",
      operation: "AI_RESPONSE",
      userId: session.id,
      providerPrimary: "text-ai (/api/ai/chat enrichment)",
    });
    const result = await generateReply(clean, { cookie: req.headers.get("cookie"), origin: new URL(req.url).origin });
    // Enrichment failure silently degrades to the local deterministic reply;
    // the trace preserves the ORIGINAL failure reason either way.
    if (result.source === "local") {
      trace.markFallback(
        "local-deterministic-reply",
        result.enrichmentError ?? "text-AI enrichment unavailable; local reply used",
      );
    }
    await trace.finish(result.source === "local" ? "RECOVERED" : "SUCCESS", {
      providerSelected: result.source === "local" ? "local-deterministic-reply" : "text-ai (/api/ai/chat enrichment)",
      finalEvent: "FINAL_REQUEST_SUCCESS",
    });
    return ok({
      reply: result.reply,
      topic: result.topic,
      aiGenerated: result.aiGenerated,
      source: result.source,
      sessionKey: typeof body?.sessionKey === "string" ? body.sessionKey : null,
    });
  } catch (e) {
    // Never break a live call on any failure - fall back to an offline reply with 200.
    const local = buildLocalReply(clean);
    try {
      const trace = startTrace({
        feature: "LIVE_COMMUNICATION",
        operation: "AI_RESPONSE",
        userId: session.id,
        providerPrimary: "text-ai (/api/ai/chat enrichment)",
      });
      trace.markFallback("local-deterministic-reply", `reply generation failed: ${e instanceof Error ? e.message : "unknown"}`);
      await trace.finish("RECOVERED", {
        providerSelected: "local-deterministic-reply",
        errorCode: "AI_REPLY_FAILED",
        errorMessage: "reply generation failed; local reply used",
        finalEvent: "FINAL_REQUEST_SUCCESS",
      });
    } catch {
      /* tracing is best-effort */
    }
    return ok({ ...local, aiGenerated: false, source: "local", sessionKey: null });
  }
}

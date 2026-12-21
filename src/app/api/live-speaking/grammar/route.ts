import { getSessionUser } from "@/server/auth/auth";
import { ok, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { checkText } from "@/server/voice/grammar-engine.mjs";
import { sanitizePII } from "@/lib/privacySanitizer";
import { sanitizeEnglishText } from "@/lib/english-only";

/**
 * POST /api/live-speaking/grammar - per-turn grammar flags (never blocks the call).
 *
 * Fully local: the analysis runs the deterministic grammar engine in
 * server/grammar-engine.mjs (regex-based rules for tense, subject-verb
 * agreement, articles, prepositions, repeated words and uncountable nouns).
 * No LLM, no network calls, sub-millisecond latency - an outage is impossible.
 */

export interface GrammarFlag {
  original: string;
  corrected: string;
  errorType: string;
  explanation: string;
  mistake?: string;
  naturalAlternative?: string;
}

const FLAG_RANK: Record<string, number> = { tense: 0, agreement: 1, article: 2, preposition: 3, grammar: 4, structure: 5, clarity: 6 };

/** Map stable grammar-engine rule ids onto the API's errorType vocabulary. */
function errorTypeForRule(rule: string): string {
  if (rule.startsWith("article-")) return "article";
  if (rule.startsWith("subject-verb-")) return "agreement";
  if (rule.startsWith("preposition-")) return "preposition";
  if (rule === "did-base-form" || rule === "tense-past-marker" || rule === "was-continuous") return "tense";
  return "grammar";
}

/** Max flags per turn - matches the previous API contract. */
const MAX_FLAGS = 3;

export function heuristicTurnFlags(text: string, priorFlags: unknown[] = []): GrammarFlag[] {
  const prior = new Set((priorFlags || []).map(String));
  const { corrections } = checkText(String(text || ""));
  const flags: GrammarFlag[] = [];
  for (const c of corrections) {
    if (prior.has(c.original)) continue;
    const errorType = errorTypeForRule(c.rule);
    flags.push({
      original: c.original,
      corrected: c.replacement,
      errorType,
      explanation: c.explanation,
      mistake: c.explanation.replace(/\.$/, ""),
      naturalAlternative: c.replacement,
    });
    if (flags.length >= MAX_FLAGS) break;
  }
  flags.sort((a, b) => (FLAG_RANK[a.errorType] ?? 4) - (FLAG_RANK[b.errorType] ?? 4));
  return flags;
}

export async function analyzeTurnGrammar(text: string, priorFlags: unknown[] = []): Promise<{ flags: GrammarFlag[]; aiGenerated: boolean }> {
  return { flags: heuristicTurnFlags(text, priorFlags), aiGenerated: false };
}

export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  // The grammar engine is fully local (rules, no LLM) - it must NOT consume
  // the shared AI bucket, or live calls burn quota on every turn for nothing.
  rateLimit.general(req, session.id);

  const body = (await req.json().catch(() => null)) as { turnId?: unknown; text?: unknown; sentence?: unknown; priorFlags?: unknown } | null;
  const turnId = typeof body?.turnId === "string" || typeof body?.turnId === "number" ? body.turnId : null;
  const rawText = sanitizePII(sanitizeEnglishText(String(body?.text ?? body?.sentence ?? "").trim()));
  if (!rawText) return ok({ turnId, flags: [], feedback: null });
  try {
    const result = await analyzeTurnGrammar(rawText, Array.isArray(body?.priorFlags) ? body.priorFlags : []);
    let corrected = rawText;
    for (const f of result.flags) {
      if (f.original && f.corrected) {
        corrected = corrected.replace(f.original, f.corrected);
      }
    }
    const feedback = {
      originalText: rawText,
      correctedText: corrected,
      errors: result.flags.map((f) => ({
        original: f.original,
        category: f.errorType,
        explanation: f.explanation,
        correction: f.corrected,
        naturalAlternative: f.naturalAlternative,
      })),
      improvedVersion: result.flags[0]?.naturalAlternative || corrected,
      confidence: 0.85,
    };
    return ok({ turnId, ...result, feedback });
  } catch {
    return ok({ turnId, flags: [], failed: true });
  }
}

import { getSessionUser } from "@/server/auth/auth";
import { created, fail, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import {
  heuristicAnalyze,
  recordVoiceSession,
  type Scenario,
  type SpeakingAnalysis,
} from "@/app/api/speaking-mock/complete/route";
import { startTrace, type AiTraceRecorder } from "@/lib/request-tracing";
import { sanitizePII } from "@/lib/privacySanitizer";
import { sanitizeEnglishText } from "@/lib/english-only";

/**
 * POST /api/live-speaking/complete - end-of-call report + persist unified voice session.
 * Port of routes.live.js complete + services/liveSpeaking.service.js buildLiveReport.
 * Heuristic base always succeeds; AI Engine only enriches the reply path (offline-safe).
 */

interface LiveTurn {
  role?: string;
  text?: string;
  at?: string;
  pauseBeforeSec?: number;
}

interface LiveCorrection {
  original?: string;
  incorrectPhrase?: string;
  errorCategory?: string;
  explanation?: string;
  correctedSentence?: string;
  naturalAlternative?: string;
}

export async function buildLiveReport(opts: {
  turns: LiveTurn[];
  liveCorrections: LiveCorrection[];
  callSeconds: number;
  topicHint: string | null;
}): Promise<SpeakingAnalysis & { topic: string | null; turnCount: number; wordCount: number; transcriptTurns: { role: string; text: string }[]; fluencyBreakdown: { wpm: number; fillerRate: null; longPauses: number; restarts: number; longestPauseSec: number } }> {
  const { turns, liveCorrections, callSeconds, topicHint } = opts;
  const userTurns = (turns || []).filter((t) => t.role === "user" && String(t.text || "").trim());
  const transcript = userTurns.map((t) => sanitizePII(sanitizeEnglishText(String(t.text).trim()), { redactIds: true })).join(" ");
  const words = transcript ? transcript.split(/\s+/).length : 0;

  const pseudoScenario: Scenario = {
    id: "live-speaking",
    title: topicHint ? `Free conversation - ${topicHint}` : "Free conversation",
    category: "Live Speaking",
    difficulty: "Mixed",
    situation: "An open-ended live voice conversation with an AI speaking partner.",
    objective: "Speak freely and naturally on any topic.",
    instructions: [],
  };
  const base = heuristicAnalyze(pseudoScenario, transcript, callSeconds);

  const seen = new Set<string>();
  const merged: SpeakingAnalysis["grammarCorrections"] = [];
  for (const c of [...(liveCorrections || []), ...base.grammarCorrections]) {
    const key = String(c.original || "").toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    merged.push({
      original: String(c.original || ""),
      incorrectPhrase: String(c.incorrectPhrase || c.original || ""),
      errorCategory: String(c.errorCategory || "grammar"),
      explanation: String(c.explanation || ""),
      correctedSentence: String(c.correctedSentence || ""),
      naturalAlternative: String(c.naturalAlternative || c.correctedSentence || ""),
    });
    if (merged.length >= 10) break;
  }

  const pauses = userTurns.map((t) => Number(t.pauseBeforeSec) || 0).filter((p) => p > 0);
  const longPauses = pauses.filter((p) => p >= 3).length;
  const minutes = Math.max(callSeconds / 60, 1 / 60);
  const wpm = Math.round(words / minutes);
  const restarts = (transcript.match(/\b(i mean|sorry|let me (start|say)|actually,? (no|wait))\b/gi) || []).length;

  const summary =
    `You held a natural ${Math.round(callSeconds / 60) || 1}-minute conversation${topicHint ? ` mostly about ${topicHint}` : ""} across ${userTurns.length} turns (${words} words). ` +
    (longPauses > 2
      ? `Long pauses (${longPauses} over 3s) are the main fluency lever - shorter thinking pauses will make you sound more confident. `
      : `Your pacing held up well across the call. `) +
    (merged.length
      ? `Cleaning up the ${merged.length} flagged grammar pattern${merged.length > 1 ? "s" : ""} below is the fastest win for next time.`
      : `No recurring grammar patterns stood out - keep building vocabulary range.`);

  return {
    ...base,
    summary,
    grammarCorrections: merged,
    vocabularySuggestions: base.vocabularySuggestions,
    topic: topicHint || null,
    turnCount: userTurns.length,
    wordCount: words,
    transcriptTurns: (turns || [])
      .filter((t) => t && (t.role === "user" || t.role === "ai") && String(t.text || "").trim())
      .map((t) => ({ role: String(t.role), text: String(t.text).substring(0, 2000) })),
    fluencyBreakdown: {
      wpm,
      fillerRate: null,
      longPauses,
      restarts,
      longestPauseSec: pauses.length ? Math.round(Math.max(...pauses) * 10) / 10 : 0,
    },
  };
}

export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.ai(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const body = (await req.json().catch(() => null)) as {
    turns?: unknown; corrections?: unknown; callSeconds?: unknown;
    topicHint?: unknown; sessionKey?: unknown; completionKey?: unknown;
  } | null;
  const turns = Array.isArray(body?.turns) ? (body.turns as LiveTurn[]) : [];
  const userTurns = turns.filter((t) => t && t.role === "user" && String(t.text || "").trim());
  if (userTurns.length === 0) return fail("No speech captured in this call.", 400);

  const seconds = Math.max(0, Math.min(2700, Math.round(Number(body?.callSeconds) || 0)));
  const topicHint = typeof body?.topicHint === "string" && body.topicHint.trim() ? body.topicHint.slice(0, 80) : null;
  const completionKey = typeof body?.completionKey === "string" ? body.completionKey : null;
  const sessionKey = typeof body?.sessionKey === "string" ? body.sessionKey : null;

  try {
    const trace: AiTraceRecorder = startTrace({
      feature: "LIVE_COMMUNICATION",
      operation: "EVALUATION",
      userId: session.id,
      ...(sessionKey ? { sessionId: sessionKey.slice(0, 128) } : {}),
      providerPrimary: "heuristic-analyze",
    });
    const report = await buildLiveReport({
      turns,
      liveCorrections: Array.isArray(body?.corrections) ? (body.corrections as LiveCorrection[]) : [],
      callSeconds: seconds,
      topicHint,
    });
    const overall = report.overall ?? 0;
    const cleanTurns = turns
      .filter((t) => t && (t.role === "user" || t.role === "ai") && String(t.text || "").trim())
      .map((t) => ({ role: String(t.role), text: String(t.text).substring(0, 2000), ...(t.at ? { at: String(t.at) } : {}) }));

    const result = await recordVoiceSession(session.id, {
      type: "live_speaking",
      title: report.topic ? `Live Speaking - ${report.topic}`.slice(0, 200) : "Live Speaking Session",
      sourceId: report.topic,
      durationSeconds: seconds,
      transcript: cleanTurns,
      analysis: report,
      details: {
        topic: report.topic,
        grammarCorrections: report.grammarCorrections || [],
        vocabularySuggestions: report.vocabularySuggestions || [],
        strengths: report.strengths || [],
        improvements: report.improvements || [],
        fluencyBreakdown: report.fluencyBreakdown || null,
        summary: report.summary || null,
      },
      attempt: {
        type: "voice",
        name: report.topic ? `Live Speaking - ${report.topic}`.slice(0, 200) : "Live Speaking Session",
        topic: "Live Speaking",
        difficulty: "Mixed",
        score: overall,
        accuracy: overall,
        questions: userTurns.length,
        correct: userTurns.length,
        wrong: 0,
        durationMin: Math.max(1, Math.round(seconds / 60)),
        meta: {
          kind: "live-speaking",
          sessionKey,
          turns: cleanTurns,
          durationSeconds: seconds,
          topic: report.topic,
          analysis: report,
        },
      },
      xpType: "voice",
      activityType: "voice_attempt",
      idempotencyKey: completionKey ? `live:${session.id}:${completionKey}` : null,
    });

    await trace.finish("SUCCESS", {
      providerSelected: "heuristic-analyze",
      finalEvent: "EVALUATION_COMPLETED",
    });

    return created({
      attemptId: result.session.attemptId,
      sessionId: result.session.id,
      report,
      xpEarned: result.xpEarned,
      completedAt: result.session.completedAt,
      progress: result.progress,
    });
  } catch (e) {
    return prismaError(e, { route: "/api/live-speaking/complete", method: "POST", userId: session.id });
  }
}

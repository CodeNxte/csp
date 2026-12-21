import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { overallOf, unifyAnalysis } from "@/lib/voice-analysis";

/**
 * GET /api/voice-sessions/history - unified voice History.
 * Port of voice/routes.history.js + services/voiceSession.service.js
 * (getVoiceHistory + lazy backfill of legacy attempts).
 */

export const SESSION_TYPES = ["speaking_mock", "live_speaking"];

export interface VoiceRow {
  id: number; type: string; title: string; sourceId: string | null;
  startedAt: Date | null; completedAt: Date; durationSeconds: number; status: string;
  transcript: unknown; analysis: unknown; details: unknown; attemptId: number | null;
}

function asTranscriptArray(t: unknown): { role: string; text: string; at?: string }[] {
  if (Array.isArray(t)) {
    return (t as { role?: unknown; text?: unknown; at?: unknown }[])
      .filter((m) => m && (m.role === "user" || m.role === "ai") && String(m.text || "").trim())
      .map((m) => ({
        role: String(m.role),
        text: String(m.text).substring(0, 4000),
        ...(m.at ? { at: String(m.at) } : {}),
      }));
  }
  if (typeof t === "string" && t.trim()) return [{ role: "user", text: t.substring(0, 8000) }];
  return [];
}

function speakingAttemptToSession(a: { id: number; name: string; created_at: Date; meta: unknown }) {
  const meta = (a.meta && typeof a.meta === "object" ? a.meta : {}) as Record<string, unknown>;
  const scenario = (meta.scenario && typeof meta.scenario === "object" ? meta.scenario : {}) as Record<string, unknown>;
  const analysis = (meta.analysis && typeof meta.analysis === "object" ? meta.analysis : {}) as Record<string, unknown>;
  return {
    type: "speaking_mock",
    title: a.name,
    sourceId: (scenario.id as string) || (analysis.scenarioId as string) || null,
    startedAt: null as Date | null,
    completedAt: a.created_at,
    durationSeconds: Number(meta.durationSeconds) || 0,
    transcript: asTranscriptArray(meta.transcript || ""),
    analysis: unifyAnalysis((analysis.scores || analysis) as Record<string, unknown>),
    details: {
      scenario: Object.keys(scenario).length ? scenario : null,
      strengths: analysis.strengths || [],
      improvements: analysis.improvements || [],
      betterVersion: analysis.betterVersion || null,
      grammarCorrections: analysis.grammarCorrections || [],
      vocabularySuggestions: analysis.vocabularySuggestions || [],
      wordsToPractice: analysis.wordsToPractice || [],
      summary: analysis.summary || null,
      migratedFrom: a.id,
    },
    attemptId: a.id,
  };
}

function liveAttemptToSession(a: { id: number; name: string; created_at: Date; meta: unknown }) {
  const meta = (a.meta && typeof a.meta === "object" ? a.meta : {}) as Record<string, unknown>;
  const analysis = (meta.analysis && typeof meta.analysis === "object" ? meta.analysis : {}) as Record<string, unknown>;
  return {
    type: "live_speaking",
    title: a.name,
    sourceId: (meta.topic as string) || null,
    startedAt: null as Date | null,
    completedAt: a.created_at,
    durationSeconds: Number(meta.durationSeconds) || 0,
    transcript: asTranscriptArray(meta.turns || []),
    analysis: unifyAnalysis((analysis.scores || analysis) as Record<string, unknown>),
    details: {
      topic: meta.topic || null,
      grammarCorrections: analysis.grammarCorrections || [],
      vocabularySuggestions: analysis.vocabularySuggestions || [],
      strengths: analysis.strengths || [],
      improvements: analysis.improvements || [],
      fluencyBreakdown: analysis.fluencyBreakdown || null,
      summary: analysis.summary || null,
      migratedFrom: a.id,
    },
    attemptId: a.id,
  };
}

export async function ensureVoiceBackfill(userId: number): Promise<number> {
  const legacy = await prisma.assessmentAttempt.findMany({
    where: { userId, OR: [{ type: "speaking" }, { type: "voice", topic: "Live Speaking" }] },
    orderBy: { created_at: "asc" },
  });
  if (!legacy.length) return 0;
  const linked = await prisma.voiceSession.findMany({
    where: { userId, attemptId: { in: legacy.map((a) => a.id) } },
    select: { attemptId: true },
  });
  const linkedIds = new Set(linked.map((s) => s.attemptId));
  let migrated = 0;
  for (const a of legacy) {
    const meta = (a.meta && typeof a.meta === "object" ? a.meta : {}) as Record<string, unknown>;
    if (meta.migratedToSession || linkedIds.has(a.id)) continue;
    if (a.type === "voice" && meta.kind !== "live-speaking") continue;
    const payload = a.type === "speaking" ? speakingAttemptToSession(a) : liveAttemptToSession(a);
    try {
      const session = await prisma.voiceSession.create({
        data: {
          userId,
          type: payload.type,
          title: payload.title,
          sourceId: payload.sourceId,
          startedAt: payload.startedAt,
          completedAt: payload.completedAt,
          durationSeconds: payload.durationSeconds,
          status: "completed",
          transcript: payload.transcript as unknown as object,
          analysis: { ...payload.analysis, overall: overallOf(payload.analysis) } as unknown as object,
          details: payload.details as unknown as object,
          attemptId: a.id,
        },
      });
      await prisma.assessmentAttempt.updateMany({
        where: { id: a.id, userId },
        data: { meta: { ...meta, migratedToSession: session.id } },
      });
      migrated += 1;
    } catch {
      /* best-effort per row */
    }
  }
  return migrated;
}

export function toSessionCard(s: VoiceRow) {
  const analysis = (s.analysis && typeof s.analysis === "object" ? s.analysis : {}) as Record<string, unknown>;
  const details = (s.details && typeof s.details === "object" ? s.details : {}) as Record<string, unknown>;
  const metrics = unifyAnalysis((analysis.scores || analysis) as Record<string, unknown>);

  // Extract key corrections (grammar corrections + vocabulary suggestions)
  const rawCorrections = (
    Array.isArray(details.grammarCorrections)
      ? details.grammarCorrections
      : Array.isArray(analysis.grammarCorrections)
      ? analysis.grammarCorrections
      : []
  ) as Array<Record<string, unknown>>;

  const keyCorrections = rawCorrections.slice(0, 3).map((g) => ({
    original: String(g.original || g.mistake || ""),
    corrected: String(g.correctedSentence || g.corrected || g.natural || ""),
    explanation: String(g.explanation || g.why || ""),
    type: String(g.errorType || g.type || "grammar"),
  })).filter((c) => c.original && c.corrected);

  return {
    id: s.id,
    type: s.type,
    title: s.title,
    sourceId: s.sourceId,
    startedAt: s.startedAt,
    completedAt: s.completedAt,
    durationSeconds: s.durationSeconds,
    status: s.status,
    metrics,
    keyCorrections,
    overall: typeof analysis.overall === "number" ? analysis.overall : overallOf(metrics),
    turnCount: Array.isArray(s.transcript) ? s.transcript.length : 0,
    wordCount: Array.isArray(s.transcript)
      ? (s.transcript as { text?: string }[]).reduce(
          (sum, t) => sum + String(t?.text || "").trim().split(/\s+/).filter(Boolean).length,
          0,
        )
      : 0,
  };
}

export function sessionDetail(s: VoiceRow) {
  return {
    ...toSessionCard(s),
    transcript: Array.isArray(s.transcript) ? s.transcript : [],
    analysisFull: (s.analysis && typeof s.analysis === "object" ? s.analysis : {}) as Record<string, unknown>,
    details: (s.details && typeof s.details === "object" ? s.details : {}) as Record<string, unknown>,
  };
}

export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const q = new URL(req.url).searchParams;
  try {
    await ensureVoiceBackfill(session.id).catch(() => 0);
    const where: Record<string, unknown> = { userId: session.id };
    const type = q.get("type");
    if (type && SESSION_TYPES.includes(type)) where.type = type;
    const from = q.get("from");
    const to = q.get("to");
    if (from || to) {
      const completedAt: Record<string, Date> = {};
      if (from) completedAt.gte = new Date(from);
      if (to) completedAt.lte = new Date(to);
      where.completedAt = completedAt;
    }
    const take = Math.min(200, Math.max(1, Number(q.get("take")) || 200));
    const rows = await prisma.voiceSession.findMany({
      where: where as never,
      orderBy: { completedAt: "desc" },
      take,
    });
    let cards = rows.map((r) => toSessionCard(r as VoiceRow));
    const needle = String(q.get("q") || "").trim().toLowerCase();
    if (needle) {
      const withText = rows.map((r, i) => ({
        card: cards[i],
        hay: `${r.title} ${r.sourceId || ""} ${Array.isArray(r.transcript) ? (r.transcript as { text?: string }[]).map((t) => t.text || "").join(" ") : ""}`.toLowerCase(),
      }));
      cards = withText.filter((x) => x.hay.includes(needle)).map((x) => x.card);
    }
    return ok({ attempts: cards });
  } catch (e) {
    return prismaError(e);
  }
}

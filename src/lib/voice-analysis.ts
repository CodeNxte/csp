import "server-only";

export type VoiceMetrics = {
  fluency: number | null;
  grammar: number | null;
  vocabulary: number | null;
  clarity: number | null;
  confidence: number | null;
};

const numOrNull = (v: unknown): number | null =>
  v === null || v === undefined || Number.isNaN(Number(v)) ? null : Math.max(0, Math.min(100, Math.round(Number(v))));

/** Normalize any voice-analysis shape into the five canonical metrics (0-100 or null). */
export function unifyAnalysis(raw: unknown = {}): VoiceMetrics {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const scores = (r.scores && typeof r.scores === "object" ? r.scores : r) as Record<string, unknown>;
  return {
    fluency: numOrNull(scores.fluency),
    grammar: numOrNull(scores.grammar),
    vocabulary: numOrNull(scores.vocabulary),
    clarity: numOrNull(scores.clarity),
    confidence: numOrNull(scores.confidence),
  };
}

/** Average of the available metrics, rounded - null when none are present. */
export function overallOf(analysis: VoiceMetrics): number | null {
  const vals = [analysis?.fluency, analysis?.grammar, analysis?.vocabulary, analysis?.clarity, analysis?.confidence].filter(
    (v): v is number => typeof v === "number",
  );
  if (!vals.length) return null;
  return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
}

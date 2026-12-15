/**
 * Standardized Chart & Analytics Color System.
 * - Blue (#2563EB) for primary series
 * - Violet (#6D28D9) for secondary series
 * - Magenta (#D946EF) for selected AI insights
 * - Green (#16A34A) for positive progress
 * - Purple (#8B5CF6) for auxiliary AI series
 * - Slate (#64748B) for neutral baselines
 */
export const CHART_COLORS: readonly string[] = [
  "#2563EB", // chart1 - Primary Blue
  "#6D28D9", // chart2 - Secondary Violet
  "#D946EF", // chart3 - Selected AI Magenta
  "#16A34A", // chart4 - Positive Progress Green
  "#8B5CF6", // chart5 - Standard Purple
  "#64748B", // chart6 - Neutral Slate
] as const;

/** Semantic accuracy fill: pass / caution / risk, mapped to functional tokens. */
export const accuracyColor = (accuracy: number): string =>
  accuracy >= 70 ? "#16A34A" : accuracy >= 45 ? "#F59E0B" : "#DC2626";

/** Readiness gauge gradient endpoints (start -> end of the band). */
export interface GradientBand {
  start: string;
  end: string;
}

export const READINESS_GRADIENTS: Record<"pass" | "caution" | "risk", GradientBand> = {
  pass: { start: "#16A34A", end: "#22C55E" },
  caution: { start: "#F59E0B", end: "#FBBF24" },
  risk: { start: "#DC2626", end: "#EF4444" },
};

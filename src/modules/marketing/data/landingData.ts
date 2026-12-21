/**
 * Landing page shared data.
 *
 * Product facts (module names, quotas, durations) mirror the live application:
 * plans come from `src/lib/game.ts` (PLANS) — the same catalog served by
 * /api/billing/plans. Descriptions only name functionality that ships today.
 */

/** Cubic-bezier control points, shaped for framer-motion's `Easing`. */
export const easeOut: [number, number, number, number] = [0.22, 1, 0.36, 1];

/** Module chips for the hero marquee, showcasing live platform tools. */
export const MODULE_CHIPS = [
  "CareerScore™ Tracking",
  "Skill Engine Roadmaps",
  "Aptitude Tests",
  "ATS Resume Scanner",
  "AI Video Interviews",
  "Resume Interviews",
  "Vocabulary Practice",
  "Speed Drill Pronunciation",
  "AI Career Mentor",
  "AI Content Studio",
  "Role Explorer",
];

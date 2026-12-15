/**
 * CareerSphereAI - IST calendar-day key helper.
 *
 * Leaf, dependency-free module: the pure consistency engine
 * (`src/lib/consistency.ts`) uses it for day-boundary math without having to
 * reach into the server-guarded progress service. India has no DST, so a
 * fixed +05:30 offset is exact; UTC day keys mis-attribute late-night Indian
 * activity.
 */
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/** Calendar-day key (`YYYY-MM-DD`) in Asia/Kolkata. */
export function istDayKey(d: Date | string = new Date()): string {
  return new Date(new Date(d).getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
}

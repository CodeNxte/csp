/** Gamification types (leaderboard + progress snapshot re-export). */

import type { Nullable } from "./common";

/**
 * Re-exported progress payload shape. It lives next to the service that parses
 * it so the store and every consumer share exactly one declaration.
 */
export type { GamifyProgress } from "@/services/gamify.service";

export interface LeaderboardEntry {
  name: string;
  username?: string;
  xp: number;
  avatar?: Nullable<string>;
  consistency?: number;
  targetRole?: Nullable<string>;
  isCurrentUser?: boolean;
  rank?: number;
}

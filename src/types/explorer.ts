/** Explorer content (roles / skills / aptitude topics) and public profiles. */

import type { Nullable } from "./common";

export interface ExplorerCategory {
  id: string;
  name: string;
  slug?: string;
  [key: string]: unknown;
}

export interface ExplorerItem {
  name: string;
  title?: string;
  description?: string;
  [key: string]: unknown;
}

/**
 * The `/api/data/*` tree shape: a plain object keyed by category name, where each
 * category holds a `topics` map whose keys are the topic (skill / aptitude) names.
 *
 * Returned by GET /api/data/skills and GET /api/data/aptitude-topics. Both
 * endpoints answer `{}` on an empty catalog, so consumers should treat the whole
 * value as possibly-empty rather than assume at least one category.
 */
export type ExplorerTree = Record<string, { topics?: Record<string, unknown> } | undefined>;

/** One category's topic list, i.e. a single node of an {@link ExplorerTree}. */
export type ExplorerTreeTopics = Record<string, unknown>;

/** Public profile shown at /u/[username] and on the dashboard. */
export interface PublicProfile {
  username: string;
  name?: string;
  location?: Nullable<string>;
  bio?: Nullable<string>;
  avatar?: Nullable<string>;
  careerScore: number;
  xp: number;
  [key: string]: unknown;
}

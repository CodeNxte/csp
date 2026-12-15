/** GitHub integration widget types (dashboard profile stats). */

export interface GitHubStats {
  totalCommits?: number;
  totalRepos?: number;
  totalStars?: number;
  followers?: number;
  languages?: string[];
  [key: string]: unknown;
}

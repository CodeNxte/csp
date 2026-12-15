"use client";

import api, { type CompatResponse } from "@/services/api";
import type {
  ExplorerItem,
  ExplorerTree,
  PublicProfile,
  RoleContentItem,
} from "@/types";

/**
 * Unwrap the axios-shaped compat envelope.
 *
 * `res.data.data || res.data` is preserved verbatim from the pre-TypeScript
 * implementation: for endpoints answering with a bare object (no envelope) the
 * raw body is returned. The declared return type reflects the normal,
 * enveloped case.
 */
function unwrap<T>(res: CompatResponse<T>): T {
  return (res?.data?.data ?? (res as unknown)) as T;
}

/** Data Service - Fetches all content data from backend. Replaces local JSON imports with API calls. */
export const dataService = {
  // ─── Aptitude Topics ──────────────────────────────────────
  getAptitudeTopics: () =>
    api.get<ExplorerTree>("/api/data/aptitude-topics").then(unwrap),

  getAptitudeTopicsByCategory: (category: string) =>
    api
      .get<{ items: ExplorerItem[] }>(`/api/data/aptitude-topics/${category}`)
      .then(unwrap),

  // ─── Roles ────────────────────────────────────────────────
  getRoles: () => api.get<RoleContentItem[]>("/api/data/roles").then(unwrap),

  getRoleCategories: () =>
    api.get<string[]>("/api/data/roles/categories").then(unwrap),

  getRoleByName: (roleName: string) =>
    api.get<RoleContentItem>(`/api/data/roles/${roleName}`).then(unwrap),

  // ─── Skills ───────────────────────────────────────────────
  getSkills: () => api.get<ExplorerTree>("/api/data/skills").then(unwrap),

  getSkillCategories: () =>
    api.get<string[]>("/api/data/skills/categories").then(unwrap),

  getSkillsByCategory: (categoryName: string) =>
    api.get<Record<string, unknown>>(`/api/data/skills/category/${categoryName}`).then(unwrap),

  getSkillDetail: (categoryName: string, skillName: string) =>
    api
      .get<ExplorerItem>(`/api/data/skills/detail/${categoryName}/${skillName}`)
      .then(unwrap),

  // ─── Public Profile ─────────────────────────────────────────
  getPublicProfile: (username: string) =>
    api.get<PublicProfile>(`/api/data/public-profile/${username}`).then(unwrap),
};

export type DataService = typeof dataService;
export default dataService;

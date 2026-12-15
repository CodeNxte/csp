"use client";

import api from "@/services/api";

export interface SkillSuggestion {
  id: number;
  name: string;
  normalizedName: string;
}

export interface SkillWithLevel {
  id: number;
  name: string;
  level?: string | null;
  source?: string;
  verified?: boolean;
}

export const skillService = {
  /**
   * Search the common skill catalog for autocomplete suggestions.
   * @param q Partial search query (case-insensitive).
   * @param limit Max results (default 20).
   */
  search: async (q: string, limit: number = 20): Promise<SkillSuggestion[]> => {
    const res = await api.get<SkillSuggestion[]>("/api/skills", { params: { q, limit } });
    return res.data.data || res.data;
  },

  /**
   * Get the current user's skills.
   */
  getUserSkills: async (userId: number | string): Promise<SkillWithLevel[]> => {
    const res = await api.get<{ skills: SkillWithLevel[] }>(`/api/users/${userId}/skills`);
    return res.data.data?.skills || [];
  },

  /**
   * Save/replace the current user's skills.
   */
  saveUserSkills: async (
    userId: number | string,
    skills: Array<{ name: string; level?: string | null }>
  ): Promise<SkillWithLevel[]> => {
    const res = await api.put<{ skills: SkillWithLevel[] }>(`/api/users/${userId}/skills`, { skills });
    return res.data.data?.skills || [];
  },
};

export default skillService;
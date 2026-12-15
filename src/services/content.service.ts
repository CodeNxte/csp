"use client";

import api from "@/services/api";
import type {
  ContentItem,
  ContentQueryParams,
  ExplorerCategory,
  ExplorerItem,
} from "@/types";

/**
 * Content Service - Fetches all content from backend API
 * Replaces local data imports
 */
export const contentService = {
  // Vocabulary
  getVocabulary: () => api.get<ContentItem[]>("/api/content/vocabulary"),
  getVocabularyById: (id: number | string) => api.get<ContentItem>(`/api/content/vocabulary/${id}`),

   // Aptitude Questions
  getAptitudeQuestions: (params: ContentQueryParams = {}) =>
    api.get<ContentItem[]>("/api/content/aptitude", { params }),
  getAptitudeByTopic: (topic: string) =>
    api.get<ContentItem[]>("/api/content/aptitude", { params: { topic } }),
  getAptitudeByDifficulty: (difficulty: string) =>
    api.get<ContentItem[]>("/api/content/aptitude", { params: { difficulty } }),

  // Skills
  getSkills: () => api.get<ExplorerCategory[]>("/api/content/skills"),
  getSkillQuestions: (skillId: number | string) =>
    api.get<ExplorerItem[]>("/api/content/skill-questions", { params: { skillId } }),

  // Topics
  getTopics: () => api.get<ContentItem[]>("/api/content/topics"),

  // Roles
  getRoles: () => api.get<ContentItem[]>("/api/content/roles"),

  // Challenges
  getChallenges: () => api.get<ContentItem[]>("/api/content/challenges"),
  getChallengeTopics: () => api.get<ContentItem[]>("/api/content/challenge-topics"),

  // Interview
  getInterviewBank: () => api.get<ContentItem[]>("/api/content/interview-bank"),
  getInterviewSession: () => api.get<ContentItem[]>("/api/content/interview-session"),

  // Speed Drills (admin-managed pronunciation phrases)
  getSpeedDrills: () => api.get<ContentItem[]>("/api/content/speed-drills"),

  // Speaking Mock (admin-managed scenario library)
  getSpeakingScenarios: () => api.get<ContentItem[]>("/api/content/speaking-scenarios"),

  // Achievements
  getAchievements: () => api.get<ContentItem[]>("/api/content/achievements"),
};

export type ContentService = typeof contentService;
export default contentService;

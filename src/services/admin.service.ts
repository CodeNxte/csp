"use client";

import api from "@/services/api";
import type { ContentItem, ContentQueryParams } from "@/types";

/** `response.data.data || response.data` preserved from the original. */
function bodyOf<T>(res: { data: { success: boolean; data: T } }): T {
  return (res?.data?.data ?? (res as unknown)) as T;
}

/** `response.data.data || response.data || []` preserved from the original. */
function bodyOrEmpty<T>(res: { data: { success: boolean; data: T } }): T {
  return (res?.data?.data ?? (res as unknown) ?? []) as T;
}

/** `response.data` preserved from the original. */
function raw<T>(res: { data: { success: boolean; data: T } }): { success: boolean; data: T } {
  return res.data;
}

export const adminService = {
  getDashboardStats: async () => raw(await api.get<Record<string, unknown>>("/api/admin/dashboard")),

  getUsers: async (params: ContentQueryParams = {}) =>
    raw(await api.get<Record<string, unknown>>("/api/admin/users", { params })),

  getUserDetail: async (id: number | string) =>
    raw(await api.get<Record<string, unknown>>(`/api/admin/users/${id}`)),

  getUserSkills: async (id: number | string) =>
    raw(await api.get<Record<string, unknown>>(`/api/users/${id}/skills`)),

  updateUserSkills: async (id: number | string, skills: Array<{ name: string; level?: string | null }>) =>
    raw(await api.put<Record<string, unknown>>(`/api/users/${id}/skills`, { skills })),

  updateUser: async (id: number | string, data: Record<string, unknown>) =>
    raw(await api.patch<Record<string, unknown>>(`/api/admin/users/${id}`, data)),

  deleteUser: async (id: number | string) => raw(await api.delete<null>(`/api/admin/users/${id}`)),

  getAssessments: async () => raw(await api.get<Record<string, unknown>[]>("/api/admin/assessments")),

  getActivity: async () => raw(await api.get<Record<string, unknown>[]>("/api/admin/activity")),

  getLeaderboard: async () => raw(await api.get<Record<string, unknown>[]>("/api/admin/leaderboard")),

  getVocabulary: async () => raw(await api.get<ContentItem[]>("/api/admin/content/vocabulary")),

  createVocabulary: async (data: Record<string, unknown>) =>
    raw(await api.post<ContentItem>("/api/admin/content/vocabulary", data)),

  deleteVocabulary: async (id: number | string) =>
    raw(await api.delete<null>(`/api/admin/content/vocabulary/${id}`)),

  getAudit: async () => bodyOrEmpty(await api.get<Record<string, unknown>[]>("/api/admin/audit")),

  /** AI/voice request traces (admin monitoring). */
  getAiTraces: async (params: Record<string, string | number | undefined> = {}) =>
    raw(await api.get<Record<string, unknown>>("/api/admin/ai-traces", { params })),

  getSettings: async () => bodyOrEmpty(await api.get<ContentItem[]>("/api/admin/settings")),

  updateSetting: async (id: number | string, enabled: boolean) =>
    raw(await api.put<Record<string, unknown>>("/api/admin/settings", { id, enabled })),

  getQuestionAnalytics: async () =>
    bodyOrEmpty(await api.get<Record<string, unknown>[]>("/api/admin/question-analytics")),

  // -- Universal DB explorer (every Prisma model) --
  getDbTables: async () => bodyOrEmpty(await api.get<ContentItem[]>("/api/admin/db/tables")),

  getDbSchema: async (table: string) =>
    bodyOf(await api.get<Record<string, unknown>>(`/api/admin/db/${table}/schema`)),

  getDbRows: async (table: string, params: ContentQueryParams = {}) =>
    bodyOf(await api.get<Record<string, unknown>>(`/api/admin/db/${table}`, { params })),

  getDbRow: async (table: string, id: number | string) =>
    bodyOf(await api.get<Record<string, unknown>>(`/api/admin/db/${table}/${id}`)),

  updateDbRow: async (table: string, id: number | string, data: Record<string, unknown>) =>
    raw(await api.patch<Record<string, unknown>>(`/api/admin/db/${table}/${id}`, data)),

  deleteDbRow: async (table: string, id: number | string) =>
    raw(await api.delete<null>(`/api/admin/db/${table}/${id}`)),

  createDbRow: async (table: string, data: Record<string, unknown>) =>
    raw(await api.post<Record<string, unknown>>(`/api/admin/db/${table}`, data)),

  // -- Content JSON sample (sample template, validate, import) --
  getFullTemplate: async () =>
    bodyOf(await api.get<Record<string, unknown>>("/api/admin/content/sample-template")),

  getContentSample: async (key: string) =>
    bodyOf(await api.get<Record<string, unknown>>(`/api/admin/content/${key}/sample`)),

  validateContentImport: async (key: string, data: unknown) =>
    bodyOf(await api.post<Record<string, unknown>>(`/api/admin/content/${key}/validate`, { data })),

  importContent: async (key: string, data: unknown, opts: Record<string, unknown> = {}) =>
    bodyOf(await api.post<Record<string, unknown>>(`/api/admin/content/${key}/import`, { data, ...opts })),

  // -- AI Prompts (AppConfig-backed & verified real backend prompts) --
  getPrompts: async () =>
    bodyOrEmpty(await api.get<Record<string, unknown>[]>("/api/admin/prompts")),

  createPrompt: async (data: Record<string, unknown>) =>
    bodyOf(await api.post<Record<string, unknown>>("/api/admin/prompts", data)),

  updatePrompt: async (id: string, data: Record<string, unknown>) =>
    bodyOf(await api.patch<Record<string, unknown>>(`/api/admin/prompts/${encodeURIComponent(id)}`, data)),

  deletePrompt: async (id: string) =>
    bodyOf(await api.delete<null>(`/api/admin/prompts/${encodeURIComponent(id)}`)),

  // -- Application analytics (admin/super_admin) --
  getAnalytics: async () =>
    bodyOf(await api.get<Record<string, unknown>>("/api/admin/analytics")),

  // -- Broadcast (admin/super_admin) --
  broadcast: async (data: {
    title?: string;
    message: string;
    type?: string;
    mode?: string;
    targetUserId?: number | string | null;
    targetUserIds?: Array<number | string>;
    segment?: string;
    templateKey?: string;
  }) =>
    bodyOf(await api.post<{ message: string; deliveredCount?: number }>("/api/admin/broadcast", data)),

  getBroadcastPreview: async (segmentOrParams?: string | { segment?: string; userIds?: string }) => {
    const params = typeof segmentOrParams === "string" ? { segment: segmentOrParams } : segmentOrParams || {};
    return bodyOf(await api.get<{ recipientCount: number; segment?: string; mode: string }>("/api/admin/broadcast", { params }));
  },

  // -- Email templates (admin/super_admin) --
  getEmailTemplates: async (params: Record<string, string | number | boolean> = {}) =>
    bodyOrEmpty(await api.get<Record<string, unknown>[]>("/api/admin/email-templates", { params })),

  getEmailTemplate: async (id: number | string) =>
    bodyOf(await api.get<Record<string, unknown>>(`/api/admin/email-templates/${id}`)),

  createEmailTemplate: async (data: Record<string, unknown>) =>
    bodyOf(await api.post<Record<string, unknown>>("/api/admin/email-templates", data)),

  updateEmailTemplate: async (id: number | string, data: Record<string, unknown>) =>
    bodyOf(await api.patch<Record<string, unknown>>(`/api/admin/email-templates/${id}`, data)),

  deleteEmailTemplate: async (id: number | string) =>
    bodyOf(await api.delete<null>(`/api/admin/email-templates/${id}`)),

  // -- Notification templates (admin/super_admin) --
  getNotificationTemplates: async (params: Record<string, string | number | boolean> = {}) =>
    bodyOrEmpty(await api.get<Record<string, unknown>[]>("/api/admin/notification-templates", { params })),

  getNotificationTemplate: async (id: number | string) =>
    bodyOf(await api.get<Record<string, unknown>>(`/api/admin/notification-templates/${id}`)),

  createNotificationTemplate: async (data: Record<string, unknown>) =>
    bodyOf(await api.post<Record<string, unknown>>("/api/admin/notification-templates", data)),

  updateNotificationTemplate: async (id: number | string, data: Record<string, unknown>) =>
    bodyOf(await api.patch<Record<string, unknown>>(`/api/admin/notification-templates/${id}`, data)),

  deleteNotificationTemplate: async (id: number | string) =>
    bodyOf(await api.delete<null>(`/api/admin/notification-templates/${id}`)),

  // -- Email delivery log (admin/super_admin, read-only) --
  getEmailDeliveries: async (params: Record<string, string | number | boolean> = {}) =>
    bodyOf(await api.get<Record<string, unknown>>("/api/admin/email-deliveries", { params })),

  // -- Builder template registries (admin/super_admin) --
  getResumeTemplates: async (params: Record<string, string | number | boolean> = {}) =>
    bodyOrEmpty(await api.get<Record<string, unknown>[]>("/api/admin/resume-templates", { params })),

  createResumeTemplate: async (data: Record<string, unknown>) =>
    bodyOf(await api.post<Record<string, unknown>>("/api/admin/resume-templates", data)),

  updateResumeTemplate: async (id: number | string, data: Record<string, unknown>) =>
    bodyOf(await api.patch<Record<string, unknown>>(`/api/admin/resume-templates/${id}`, data)),

  deleteResumeTemplate: async (id: number | string) =>
    bodyOf(await api.delete<null>(`/api/admin/resume-templates/${id}`)),

  publishResumeTemplate: async (id: number | string) =>
    raw(await api.post<Record<string, unknown>>(`/api/admin/resume-templates/${id}/publish`)),

  getResumeTemplateVersions: async (id: number | string) =>
    bodyOrEmpty(await api.get<Record<string, unknown>[]>(`/api/admin/resume-templates/${id}/versions`)),

  resumeTemplateLifecycle: async (id: number | string, data: Record<string, unknown>) =>
    raw(await api.post<Record<string, unknown>>(`/api/admin/resume-templates/${id}/lifecycle`, data)),

  getResumeTemplateDetail: async (id: number | string) =>
    bodyOf(await api.get<Record<string, unknown>>(`/api/admin/resume-templates/${id}`)),

  // --- Email campaigns (admin/super_admin, stored in app_configs) ---
  getCampaigns: async (params: Record<string, string | number | boolean> = {}) =>
    bodyOrEmpty(await api.get<Record<string, unknown>[]>("/api/admin/campaigns", { params })),

  getCampaign: async (id: string) =>
    bodyOf(await api.get<Record<string, unknown>>(`/api/admin/campaigns/${encodeURIComponent(id)}`)),

  createCampaign: async (data: Record<string, unknown>) =>
    bodyOf(await api.post<Record<string, unknown>>("/api/admin/campaigns", data)),

  updateCampaign: async (id: string, data: Record<string, unknown>) =>
    bodyOf(await api.patch<Record<string, unknown>>(`/api/admin/campaigns/${encodeURIComponent(id)}`, data)),

  deleteCampaign: async (id: string) =>
    bodyOf(await api.delete<null>(`/api/admin/campaigns/${encodeURIComponent(id)}`)),

  executeCampaign: async (id: string, data: { dryRun?: boolean; testEmail?: string } = {}) =>
    bodyOf(await api.post<Record<string, unknown>>(`/api/admin/campaigns/${encodeURIComponent(id)}/execute`, data)),

  previewCampaign: async (id: string) =>
    bodyOf(await api.get<Record<string, unknown>>(`/api/admin/campaigns/${encodeURIComponent(id)}/preview`)),

  cancelCampaign: async (id: string) =>
    raw(await api.post<Record<string, unknown>>(`/api/admin/campaigns/${encodeURIComponent(id)}/cancel`)),

  // -- Banned Users (admin/super_admin) --
  getBannedUsers: async (params: Record<string, string | number | boolean> = {}) =>
    raw(await api.get<Record<string, unknown>>("/api/admin/banned-users", { params })),

  getBannedUser: async (id: number | string) =>
    raw(await api.get<Record<string, unknown>>(`/api/admin/banned-users/${id}`)),

  createBan: async (data: { email: string; reason: string; adminNotes?: string }) =>
    raw(await api.post<Record<string, unknown>>("/api/admin/banned-users", data)),

  updateBan: async (id: number | string, data: Record<string, unknown>) =>
    raw(await api.patch<Record<string, unknown>>(`/api/admin/banned-users/${id}`, data)),

  unbanUser: async (id: number | string) =>
    raw(await api.patch<Record<string, unknown>>(`/api/admin/banned-users/${id}`, { unban: true })),

  deleteBan: async (id: number | string) =>
    raw(await api.delete<null>(`/api/admin/banned-users/${id}`)),

  getBanHistory: async (id: number | string) =>
    bodyOrEmpty(await api.get<Record<string, unknown>[]>(`/api/admin/banned-users/${id}/history`)),


};

export type AdminService = typeof adminService;
export default adminService;

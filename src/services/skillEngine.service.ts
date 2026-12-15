"use client";

import api, { type CompatResponse } from "@/services/api";
import type {
  ExplorerCategory,
  GapAnalysis,
  GapAnalysisReportsResponse,
  GetSkillRoadmapResponse,
  HistoryQuery,
  HistoryItem,
  ListResponse,
  PerformanceOverview,
  PracticeTopicStartPayload,
  RoleCatalogEntry,
  RoleMatchResponse,
  SkillTestAnalysis,
  SkillTestHistoryEntry,
  SkillTestMeta,
  SkillTestResult,
  SkillTestSessionPayload,
  SkillTestStartPayload,
  StartSequentialTestInput,
  SubmitSkillTestInput,
  TargetRoleRoadmapView,
} from "@/types";

/** `res.data?.data ?? res.data` preserved verbatim from the original. */
function unwrap<T>(res: CompatResponse<T>): T {
  return (res?.data?.data ?? (res as unknown)) as T;
}

export const skillEngineService = {
  // ── Secure skill tests (scored server-side; phase-3 sequential flow) ──
  getTestMeta: async () => unwrap(await api.get<SkillTestMeta>("/api/skill-tests/meta")),

  getSession: async (sessionId: number | string) =>
    unwrap(await api.get<SkillTestSessionPayload>(`/api/skill-tests/session/${sessionId}`)),

  submitTest: async (sessionId: number | string, { answers, timeSpent }: SubmitSkillTestInput) =>
    unwrap(
      await api.post<SkillTestResult>(`/api/skill-tests/session/${sessionId}/submit`, {
        answers,
        timeSpent,
      }),
    ),

  getTestHistory: async (limit = 50, type?: string, search?: string) =>
    unwrap(
      await api.get<SkillTestHistoryEntry[]>("/api/skill-tests/history", {
        params: {
          limit,
          ...(type ? { type } : {}),
          ...(search ? { search } : {}),
        },
      }),
    ),

  startCustomSkillTest: async (params: {
    skill: string;
    role?: string;
    difficulty?: "All" | "Easy" | "Medium" | "Hard" | "Pro" | "Expert";
    count?: number;
    testType?: string;
    isFinal?: boolean;
    isCustom?: boolean;
    roadmapEvaluation?: boolean;
    customSkills?: string[];
  }) =>
    unwrap(await api.post<SkillTestStartPayload>("/api/skill-tests/start", params)),

  // ── Dashboard overview (all metrics from the database) ──
  getOverview: async () => unwrap(await api.get<PerformanceOverview>("/api/performance")),

  // ── Gap analysis (profile + tests vs. required role skills) ──
  getGapAnalysis: async (role?: string) =>
    unwrap(
      await api.get<GapAnalysis>("/api/skills/gap-analysis", {
        params: role ? { role } : {},
      }),
    ),

  // ── Resume-based skill analysis ──
  analyzeResumeText: async ({
    resumeText,
    targetRole,
  }: {
    resumeText: string;
    targetRole?: string;
  }) =>
    unwrap(
      await api.post<Record<string, unknown>>("/api/skills/analyze-resume", {
        resumeText,
        targetRole,
      }),
    ),

  analyzeResumeFile: async ({
    file,
    targetRole,
  }: {
    file: File;
    targetRole?: string;
  }) => {
    const form = new FormData();
    form.append("resume", file);
    if (targetRole) form.append("targetRole", targetRole);
    // The original forced `Content-Type: multipart/form-data`; the adapter
    // ignored it and the transport sets the boundary itself, so it is not re-added.
    return unwrap(await api.post<Record<string, unknown>>("/api/skills/analyze-resume", form));
  },

  getResumeAnalyses: async (limit = 20) =>
    unwrap(
      await api.get<ListResponse<Record<string, unknown>>>("/api/skills/resume-analyses", {
        params: { limit },
      }),
    ),

  // ── Roles (DB-driven) + per-role gaps ──
  getRoles: async () => unwrap(await api.get<RoleCatalogEntry[]>("/api/roles")),

  getRolesWithGaps: async (roles?: string[]) =>
    unwrap(
      await api.get<Record<string, unknown>>("/api/roles/with-gaps", {
        params: roles?.length ? { roles: roles.join(",") } : {},
      }),
    ),

  // ── Unified history (timestamped, user-specific, searchable) ──
  getHistory: async ({ type, from, to, search, limit = 20, offset = 0 }: HistoryQuery = {}) =>
    unwrap(
      await api.get<ListResponse<HistoryItem>>("/api/history", {
        params: { type, from, to, search, limit, offset },
      }),
    ),

  // ── Sequential Skill Test (roadmap-driven; the server picks the next skill) ──
  startSequentialTest: async ({ targetRole, roadmapId, itemOrder, skill, skillName, skillId }: StartSequentialTestInput) =>
    unwrap(
      await api.post<
        SkillTestStartPayload & {
          questionBank?: unknown;
          nextAvailable?: boolean;
          nextSkill?: string | null;
          resumed?: boolean;
          skill?: string;
          itemOrder?: number;
          sequence?: { current?: number; total?: number; remaining?: number };
          distribution?: { foundational: number; intermediate: number; advanced: number };
        }
      >("/api/skill-tests/sequential", {
        ...(targetRole ? { targetRole } : {}),
        ...(roadmapId ? { roadmapId } : {}),
        ...(typeof itemOrder === "number" ? { itemOrder } : {}),
        ...(skill ? { skill } : {}),
        ...(skillName ? { skillName } : {}),
        ...(typeof skillId === "number" ? { skillId } : {}),
      }),
    ),

  // ── Persist in-flight answers (refresh/crash recovery) ──
  saveInFlightAnswers: async (sessionId: number | string, answers: Array<{ questionId: number; selected: number }>, timeSpent?: number) =>
    unwrap(
      await api.patch<{ sessionId: number; savedCount: number; savedTimeSpent: number }>(
        `/api/skill-tests/session/${sessionId}`,
        { answers, timeSpent },
      ),
    ),

  // ── Persisted gap-analysis reports (per-test + comprehensive) ──
  getGapAnalysisReports: async (targetRole?: string) =>
    unwrap(
      await api.get<GapAnalysisReportsResponse>("/api/skill-tests/gap-analysis", {
        params: targetRole ? { targetRole } : {},
      }),
    ),

  // ── Genuinely matching roles (evidence-ranked, target role first) ──
  getRoleMatches: async (targetRole?: string) =>
    unwrap(
      await api.get<RoleMatchResponse>("/api/roles/match", {
        params: targetRole ? { targetRole } : {},
      }),
    ),

  // ── Finalized 50-Mark Exam (stage-scoped when a roadmapId is passed) ──
  startFinalAssessment: async (targetRole?: string, roadmapId?: number) =>
    unwrap(
      await api.post<SkillTestStartPayload & { sequence?: { total: number; skillsCovered: number }; skillsCovered?: string[] }>(
        "/api/skill-tests/final-assessment",
        {
          ...(targetRole ? { targetRole } : {}),
          ...(roadmapId ? { roadmapId } : {}),
        },
      ),
    ),

  // ── Extend assessment time (+30s per question, once per session) ──
  extendTime: async (sessionId: number | string) =>
    unwrap(await api.post<{ sessionId: number; extensionUsed: boolean; extensionSeconds: number; deadline: string | null; timeLimitSec: number }>(`/api/skill-tests/session/${sessionId}/extend-time`)),

  // ── Skill Analysis ──
  getSkillAnalysis: async (limit = 20) =>
    unwrap(await api.get<SkillTestAnalysis>(`/api/skill-tests/analysis?limit=${limit}`)),

  // ── Target Role Roadmap (permanent full curriculum, read-only) ──
  getTargetRoleRoadmap: async (targetRole?: string) =>
    unwrap(
      await api.get<TargetRoleRoadmapView>("/api/roadmap/target-role", {
        params: targetRole ? { targetRole } : {},
      }),
    ),

  // ── Roadmap practice test (untimed 10-question focus paper, 50% gate) ──
  startPracticeTest: async ({ topic, targetRole }: { topic: string; targetRole?: string }) =>
    unwrap(
      await api.post<PracticeTopicStartPayload | {
        resumed: true;
        sessionId: number;
        mode: "practice";
        skill: string;
        role: string | null;
      }>("/api/skill-tests/practice", {
        topic,
        ...(targetRole ? { targetRole } : {}),
      }),
    ),

  // ── Skill Categories ──
  getSkillCategories: async () =>
    unwrap(await api.get<ExplorerCategory[]>("/api/skills/categories")),

  // ── Initial Skill Roadmap ──
  // GET is read-only (never generates); POST creates when none is active or
  // regenerates adaptively (evidence-hash idempotent) with `adaptive: true`.
  getRoadmap: async (targetRole?: string) =>
    unwrap(
      await api.get<GetSkillRoadmapResponse>("/api/skill-roadmap", {
        params: targetRole ? { targetRole } : {},
      }),
    ),

  generateInitialRoadmap: async (targetRole?: string) =>
    unwrap(
      await api.post<GetSkillRoadmapResponse>("/api/skill-roadmap", targetRole ? { targetRole } : {}),
    ),

  regenerateAdaptiveRoadmap: async () =>
    unwrap(await api.post<GetSkillRoadmapResponse>("/api/skill-roadmap", { adaptive: true })),

  // ── Progressive Roadmap Tracks (Per-User Sequential Roadmap Architecture) ──
  getRoadmapTracks: async () =>
    unwrap(
      await api.get<{
        tracks: import("@/app/api/skill-roadmap/tracks/route").UserRoadmapTrack[];
        userDefaultRoleId: string;
        userDefaultRoleName: string;
        userProfileSkills: string[];
        allRoles: import("@/lib/skill-engine/crossRoleMatcher").RoleSkillSchema[];
      }>("/api/skill-roadmap/tracks")
    ),

  appendRoadmapTrack: async (data: {
    targetRoleId: string;
    targetRoleName: string;
    orderedSkills: Array<{
      skillName: string;
      category: "mustHave" | "goodToHave" | "coreTopics";
    }>;
  }) =>
    unwrap(
      await api.post<{
        track: import("@/app/api/skill-roadmap/tracks/route").UserRoadmapTrack;
      }>("/api/skill-roadmap/tracks", data)
    ),
};

export type SkillEngineService = typeof skillEngineService;
export default skillEngineService;

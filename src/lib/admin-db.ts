import { prisma } from "@/server/db";

const READ_ONLY_TABLES = new Set([
  "audit_logs",
  "ai_request_traces",
  "xp_events",
  "user_stats_history",
  "AuditLog",
  "AiRequestTrace",
  "XpEvent",
]);

const MODEL_MAP: Record<string, unknown> = {
  // Snake case keys
  users: prisma.user,
  resumes: prisma.resume,
  aptitude_questions: prisma.aptitudeQuestion,
  skill_catalog: prisma.skillCatalog,
  role_catalog: prisma.roleCatalog,
  skill_questions: prisma.skillQuestion,
  interview_questions: prisma.interviewQuestion,
  vocabulary_words: prisma.vocabularyWord,
  speed_drills: prisma.speedDrill,
  speaking_scenarios: prisma.speakingScenario,
  daily_challenges: prisma.dailyChallenge,
  achievements: prisma.achievement,
  notifications: prisma.notification,
  audit_logs: prisma.auditLog,
  xp_events: prisma.xpEvent,
  app_configs: prisma.appConfig,
  email_templates: prisma.emailTemplate,
  // PascalCase Prisma model names matching /api/admin/db/tables
  User: prisma.user,
  Skill: prisma.skill,
  RefreshToken: prisma.refreshToken,
  PasswordReset: prisma.passwordReset,
  Resume: prisma.resume,
  ResumeSnapshot: prisma.resumeSnapshot,
  AptitudeQuestion: prisma.aptitudeQuestion,
  XpEvent: prisma.xpEvent,
  Payment: prisma.payment,
  Subscription: prisma.subscription,
  Invoice: prisma.invoice,
  BillingWebhookEvent: prisma.billingWebhookEvent,
  ContentHistory: prisma.contentHistory,
  Notification: prisma.notification,
  OtpVerification: prisma.otpVerification,
  Referral: prisma.referral,
  UserPerformance: prisma.userPerformance,
  AssessmentAttempt: prisma.assessmentAttempt,
  UserActivity: prisma.userActivity,
  VocabularyWord: prisma.vocabularyWord,
  VocabularyProgress: prisma.vocabularyProgress,
  SkillQuestion: prisma.skillQuestion,
  DailyChallenge: prisma.dailyChallenge,
  ChallengeAttempt: prisma.challengeAttempt,
  AuditLog: prisma.auditLog,
  AppConfig: prisma.appConfig,
  CareerTarget: prisma.careerTarget,
  UserSkill: prisma.userSkill,
  ResumeInterview: prisma.resumeInterview,
  MockInterview: prisma.mockInterview,
  InterviewQuestion: prisma.interviewQuestion,
  RoleCatalog: prisma.roleCatalog,
  SkillTestSession: prisma.skillTestSession,
  Roadmap: prisma.roadmap,
  ResumeSkillAnalysis: prisma.resumeSkillAnalysis,
  AptitudeProgress: prisma.aptitudeProgress,
  BadgeUnlock: prisma.badgeUnlock,
  Achievement: prisma.achievement,
  AptitudeTopicCategory: prisma.aptitudeTopicCategory,
  AptitudeTopic: prisma.aptitudeTopic,
  AptitudeTopicLevel: prisma.aptitudeTopicLevel,
  VoiceSession: prisma.voiceSession,
  SpeedDrill: prisma.speedDrill,
  SpeakingScenario: prisma.speakingScenario,
  EmailTemplate: prisma.emailTemplate,
  NotificationTemplate: prisma.notificationTemplate,
  EmailDelivery: prisma.emailDelivery,
  ResumeTemplateRegistry: prisma.resumeTemplateRegistry,
  ResumeTemplateVersion: prisma.resumeTemplateVersion,
};

export function adminModelAllowed(table: string): boolean {
  return table in MODEL_MAP;
}

export function adminIsReadOnly(table: string): boolean {
  return READ_ONLY_TABLES.has(table);
}

export function adminDelegate(table: string) {
  return (MODEL_MAP[table] as {
    findFirst: (args?: Record<string, unknown>) => Promise<Record<string, unknown> | null>;
    findMany: (args?: Record<string, unknown>) => Promise<Record<string, unknown>[]>;
    findUnique: (args: Record<string, unknown>) => Promise<Record<string, unknown> | null>;
    count: (args?: Record<string, unknown>) => Promise<number>;
    create: (args: Record<string, unknown>) => Promise<Record<string, unknown>>;
    update: (args: Record<string, unknown>) => Promise<Record<string, unknown>>;
    delete: (args: Record<string, unknown>) => Promise<Record<string, unknown>>;
  }) ?? null;
}

export function adminSanitize(
  tableOrRow: string | Record<string, unknown>,
  maybeRow?: Record<string, unknown>,
): Record<string, unknown> {
  const row = typeof tableOrRow === "string" ? (maybeRow ?? {}) : tableOrRow;
  const copy = { ...row };
  delete copy.password;
  delete copy.passwordHash;
  return copy;
}

export function adminSanitizeWrite(
  _table: string,
  input: Record<string, unknown>,
): { data: Record<string, unknown>; blocked: string[]; hint?: string } {
  const blocked: string[] = [];
  const copy: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input || {})) {
    if (["id", "password", "passwordHash", "created_at", "createdAt"].includes(k)) {
      if (k === "password" || k === "passwordHash") blocked.push(k);
      continue;
    }
    copy[k] = v;
  }
  return {
    data: copy,
    blocked,
    ...(blocked.length ? { hint: "Sensitive credential fields cannot be edited directly." } : {}),
  };
}

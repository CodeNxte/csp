import "server-only";

import { prisma } from "./db";

type Rec = Record<string, unknown>;
// Every model in prisma/schema.prisma that is safe to expose to full admins
// through the generic explorer. Auth material (RefreshToken/PasswordReset/
// OtpVerification) is read-only and redacted by adminSanitize.
const MODELS = [
  "User", "Skill", "RefreshToken", "PasswordReset", "Resume", "ResumeSnapshot",
  "AptitudeQuestion", "XpEvent", "Payment", "Subscription", "Invoice",
  "BillingWebhookEvent", "ContentHistory", "Notification", "OtpVerification", "Referral",
  "UserPerformance", "AssessmentAttempt", "UserActivity",
  "VocabularyWord", "VocabularyProgress", "SkillQuestion", "DailyChallenge", "ChallengeAttempt",
  "AuditLog", "AppConfig", "CareerTarget", "UserSkill",
   "ResumeInterview", "MockInterview", "InterviewQuestion", "RoleCatalog",
   "SkillTestSession", "Roadmap", "ResumeSkillAnalysis", "AptitudeProgress", "BadgeUnlock",
   "Achievement", "AptitudeTopicCategory", "AptitudeTopic", "AptitudeTopicLevel",
   "VoiceSession", "SpeedDrill", "SpeakingScenario",
   "EmailTemplate", "NotificationTemplate", "EmailDelivery",
   "ResumeTemplateRegistry", "ResumeTemplateVersion",
] as const;
export const ADMIN_MODELS = MODELS;
const READ_ONLY = new Set(["RefreshToken", "PasswordReset", "OtpVerification", "Payment", "Subscription", "Invoice", "BillingWebhookEvent", "AuditLog", "UserPerformance", "AssessmentAttempt", "UserActivity", "ChallengeAttempt", "SkillTestSession", "AptitudeProgress", "BadgeUnlock", "Notification", "ContentHistory", "XpEvent", "VoiceSession", "EmailDelivery"]);
export const ADMIN_READ_ONLY = READ_ONLY;

type Delegate = {
  count: (args?: Rec) => Promise<number>;
  findMany: (args?: Rec) => Promise<Rec[]>;
  findFirst?: (args?: Rec) => Promise<Rec | null>;
  findUnique?: (args?: Rec) => Promise<Rec | null>;
  create?: (args: Rec) => Promise<Rec>;
  update?: (args: Rec) => Promise<Rec>;
  delete?: (args: Rec) => Promise<Rec>;
};

export function adminDelegate(model: string): Delegate | null {
  if (!MODELS.includes(model as (typeof MODELS)[number])) return null;
  return (prisma as unknown as Record<string, Delegate | undefined>)[model.charAt(0).toLowerCase() + model.slice(1)] ?? null;
}

export function adminSanitize(model: string, row: Rec): Rec {
  const copy = { ...row };
  if (model === "User") delete copy.password;
  if (model === "RefreshToken" || model === "PasswordReset") delete copy.tokenHash;
  if (model === "OtpVerification") delete copy.otpHash;
  return copy;
}

/**
 * Write-blocked fields for the generic explorer. These have dedicated,
 * guarded flows (e.g. /api/admin/users/:id with role allow-lists,
 * self-demote and last-admin guards) that a raw column write would bypass.
 */
const WRITE_BLOCKED: Record<string, { fields: Set<string>; hint: string }> = {
  User: {
    fields: new Set(["password", "role", "suspended", "verified", "planId", "email", "username"]),
    hint: "Use /api/admin/users/:id for identity, role, plan or suspension changes (guarded).",
  },
};

/** Strip `id` + blocked fields. Returns removed blocked-field names so callers can 400 loudly. */
export function adminSanitizeWrite(model: string, body: Rec): { data: Rec; blocked: string[]; hint?: string } {
  const data = { ...body };
  delete data.id;
  const blocked: string[] = [];
  const rule = WRITE_BLOCKED[model];
  if (rule) {
    for (const f of rule.fields) {
      if (data[f] !== undefined) {
        delete data[f];
        blocked.push(f);
      }
    }
    if (blocked.length) return { data, blocked, hint: rule.hint };
  }
  return { data, blocked };
}

export function adminModelAllowed(model: string) {
  return MODELS.includes(model as (typeof MODELS)[number]);
}
export function adminIsReadOnly(model: string) {
  return READ_ONLY.has(model);
}

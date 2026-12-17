import { prisma } from "@/lib/db";

const READ_ONLY_TABLES = new Set(["audit_logs", "ai_request_traces", "xp_events", "user_stats_history"]);

const MODEL_MAP: Record<string, unknown> = {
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

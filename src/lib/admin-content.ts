import { prisma } from "@/server/db";

export type AnyRec = Record<string, unknown>;

const VALID_KEYS = new Set([
  "aptitude",
  "skills",
  "roles",
  "skill_questions",
  "interview_questions",
  "vocabulary",
  "speed_drills",
  "speaking_scenarios",
  "daily_challenges",
  "achievements",
]);

export function isKey(key: string): boolean {
  return VALID_KEYS.has(key);
}

export function optStrDefault(val: unknown, fallback = ""): string {
  return typeof val === "string" && val.trim() ? val.trim() : fallback;
}

export function contentRowDelegate(key: string): {
  findMany: (args?: AnyRec) => Promise<AnyRec[]>;
  count: (args?: AnyRec) => Promise<number>;
  create: (args: AnyRec) => Promise<AnyRec>;
  deleteMany?: (args?: AnyRec) => Promise<{ count: number }>;
  update?: (args: AnyRec) => Promise<AnyRec>;
  delete?: (args: AnyRec) => Promise<AnyRec>;
} | null {
  const map: Record<string, unknown> = {
    aptitude: prisma.aptitudeQuestion,
    skills: prisma.skillCatalog,
    roles: prisma.roleCatalog,
    skill_questions: prisma.skillQuestion,
    interview_questions: prisma.interviewQuestion,
    vocabulary: prisma.vocabularyWord,
    speed_drills: prisma.speedDrill,
    speaking_scenarios: prisma.speakingScenario,
    daily_challenges: prisma.dailyChallenge,
    achievements: prisma.achievement,
  };
  return (map[key] as ReturnType<typeof contentRowDelegate>) ?? null;
}

export async function listRows(
  key: string,
  search: string,
  skip: number,
  take: number,
  _params?: URLSearchParams,
) {
  const delegate = contentRowDelegate(key);
  if (!delegate) return { rows: [], total: 0 };
  const all = await delegate.findMany({ take: 500 });
  const q = search.trim().toLowerCase();
  const filtered = q
    ? all.filter((r) => JSON.stringify(r).toLowerCase().includes(q))
    : all;
  return {
    rows: filtered.slice(skip, skip + take),
    total: filtered.length,
  };
}

export async function createRow(key: string, body: AnyRec) {
  const delegate = contentRowDelegate(key);
  if (!delegate) throw new Error("Unknown content collection");
  return delegate.create({ data: body });
}

export function validateRows(_key: string, input: AnyRec[] | { data?: AnyRec } | AnyRec) {
  const rows = Array.isArray(input)
    ? input
    : input && typeof input === "object" && Array.isArray((input as { data?: unknown }).data)
      ? ((input as { data: AnyRec[] }).data)
      : input && typeof input === "object" && "data" in input && (input as { data?: AnyRec }).data
        ? [((input as { data: AnyRec }).data)]
        : [input as AnyRec];

  const valid: AnyRec[] = [];
  const errors: Array<{ index: number; message: string }> = [];
  rows.forEach((r, index) => {
    if (!r || typeof r !== "object") {
      errors.push({ index, message: "Row must be an object" });
    } else {
      valid.push(r);
    }
  });
  return {
    valid: errors.length === 0,
    validRows: valid,
    validatedRows: valid,
    errors,
    total: rows.length,
    validCount: valid.length,
    errorCount: errors.length,
  };
}

export async function importRows(
  key: string,
  rows: AnyRec[],
  opts?: { replace?: boolean },
) {
  const delegate = contentRowDelegate(key);
  if (!delegate) throw new Error("Unknown content collection");
  if (opts?.replace && delegate.deleteMany) {
    await delegate.deleteMany({}).catch(() => null);
  }
  let imported = 0;
  let skipped = 0;
  let failed = 0;
  const failures: Array<{ index: number; error: string }> = [];
  const validationErrors: Array<{ index: number; message: string }> = [];

  for (let i = 0; i < rows.length; i++) {
    try {
      await delegate.create({ data: rows[i] });
      imported += 1;
    } catch (e) {
      const code = (e as { code?: string })?.code;
      if (code === "P2002") {
        skipped += 1;
      } else {
        failed += 1;
        failures.push({ index: i, error: e instanceof Error ? e.message : "Insert failed" });
      }
    }
  }
  return {
    imported,
    added: imported,
    skipped,
    failed,
    failures,
    validationErrors,
  };
}

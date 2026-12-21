import fs from "fs";
import path from "path";
import { getSessionUser, isAdminRole } from "@/server/auth/auth";
import { forbidden, ok, unauthorized } from "@/lib/api-response";

/** Importable collection keys, mirroring the legacy SAMPLE_TEMPLATES set. */
export const IMPORTABLE_KEYS = [
  "vocabulary", "aptitude", "skills", "skillQuestions", "topics", "roles", "challenges",
  "interviewBank", "interviewSession", "achievements", "speedDrills", "speakingScenarios", "aptitudeTopics",
] as const;

const TEMPLATE_FILES: Record<string, string> = {
  vocabulary: "vocabulary.json",
  aptitude: "aptitude.json",
  skills: "skills.json",
  skillQuestions: "skillQuestions.json",
  topics: "topics.json",
  roles: "roles.json",
  challenges: "challenges.json",
  interviewBank: "interviewBank.json",
  interviewSession: "interviewSession.json",
  achievements: "achievements.json",
  speedDrills: "speedDrills.json",
  speakingScenarios: "speakingScenarios.json",
  aptitudeTopics: "aptitude-topics.json",
};

const IMPORT_ORDER = IMPORTABLE_KEYS as unknown as string[];

/**
 * Read the shipped sample template for a collection from server-side storage
 * under src/data/sample-templates.
 */
export function readSampleTemplate(key: string): unknown[] | null {
  const file = TEMPLATE_FILES[key];
  if (!file) return null;
  try {
    const full = path.join(process.cwd(), "src", "data", "sample-templates", file);
    const raw = fs.readFileSync(full, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [parsed];
  } catch {
    return null;
  }
}

/** GET /api/admin/content/sample-template - the full bulk-import template. */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isAdminRole(session.role)) return forbidden("Admin access required");
  const collections: Record<string, unknown> = {};
  for (const key of IMPORT_ORDER) {
    const sample = readSampleTemplate(key);
    if (sample) collections[key] = { sample };
  }
  return ok({
    version: 1,
    description:
      "CareerSphereAI admin bulk-import template. Top-level keys are collection names; each holds an ARRAY of rows. Import skills before skillQuestions/roles that reference them.",
    importOrder: IMPORT_ORDER,
    collections,
  });
}

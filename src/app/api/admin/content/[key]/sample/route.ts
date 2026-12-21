import fs from "fs";
import path from "path";
import { getSessionUser, isAdminRole } from "@/server/auth/auth";
import { forbidden, notFound, ok, unauthorized } from "@/lib/api-response";

type Ctx = { params: Promise<{ key: string }> };

const TEMPLATE_FILES: Record<string, string> = {
  vocabulary: "vocabulary.json",
  aptitude: "aptitude.json",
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

const MODEL_MAP: Record<string, string> = {
  vocabulary: "vocabularyWord",
  aptitude: "aptitudeQuestion",
  skillQuestions: "skillQuestion",
  roles: "roleCatalog",
  challenges: "dailyChallenge",
  interviewBank: "interviewQuestion",
  interviewSession: "interviewQuestion",
  achievements: "achievement",
  speedDrills: "speedDrill",
  speakingScenarios: "speakingScenario",
  aptitudeTopics: "aptitudeTopicLevel",
  topics: "aptitudeTopic",
};

/** Derive required fields from the known schema per collection. */
function inferRequiredFields(key: string): string[] {
  const known: Record<string, string[]> = {
    vocabulary: ["word", "meaning"],
    aptitude: ["question", "options", "correctAnswer"],
    skillQuestions: ["question", "skillName", "options", "correctAnswer"],
    roles: ["title"],
    challenges: ["title"],
    interviewBank: ["category", "questions"],
    interviewSession: ["text"],
    achievements: ["name"],
    speedDrills: ["phrase"],
    speakingScenarios: ["title", "situation"],
    aptitudeTopics: ["topic", "level", "subtopics"],
    topics: ["name"],
  };
  return known[key] ?? [];
}

/**
 * GET /api/admin/content/:key/sample - one realistic example row for a
 * collection, read from the shipped static template so the download link and
 * this API can never drift apart. Includes an inferred schema for the frontend
 * to display required fields and provide client-side validation hints.
 */
export async function GET(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isAdminRole(session.role)) return forbidden("Admin access required");
  const key = (await ctx.params).key;
  const file = TEMPLATE_FILES[key];
  if (!file) return notFound("Unknown content collection");
  try {
    const raw = fs.readFileSync(path.join(process.cwd(), "src", "data", "sample-templates", file), "utf8");
    const url = new URL(req.url);
    if (url.searchParams.get("download") === "true") {
      return new Response(raw, {
        headers: {
          "Content-Type": "application/json",
          "Content-Disposition": `attachment; filename="${key}-sample.json"`,
        },
      });
    }
    const parsed = JSON.parse(raw);
    const sampleArray = Array.isArray(parsed) ? parsed : [parsed];
    return ok({
      key,
      sample: sampleArray,
      schema: {
        model: MODEL_MAP[key],
        required: inferRequiredFields(key),
        deduplicatedBy: key === "vocabulary" ? "word+meaning" : key === "roles" ? "title" : key === "achievements" ? "name" : key === "interviewBank" ? "category + question" : key === "interviewSession" ? "text" : key === "topics" ? "name" : key === "aptitudeTopics" ? "category + topic + level" : key === "speedDrills" ? "phrase" : key === "speakingScenarios" ? "title" : undefined,
        notes: "Download the sample JSON, fill it with data, then validate and import.",
      },
    });
  } catch {
    return notFound("Unknown content collection");
  }
}

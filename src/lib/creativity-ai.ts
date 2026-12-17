import { prisma } from "@/lib/db";

export type CreativityContentType =
  | "aptitude"
  | "skill_questions"
  | "vocabulary"
  | "speed_drills"
  | "speaking_scenarios"
  | "interview_questions";

export async function getGenerationModel(): Promise<string> {
  const cfg = await prisma.appConfig
    .findUnique({ where: { key: "ai_generation_model" } })
    .catch(() => null);
  return cfg?.value || "gemini-2.5-flash";
}

export async function generateContentInBatches(opts: {
  contentType: CreativityContentType;
  topic?: string;
  category?: string;
  role?: string;
  skillId?: number;
  difficulty?: "Easy" | "Medium" | "Hard" | "Mixed";
  distribution?: { Easy: number; Medium: number; Hard: number };
  count?: number;
  instructions?: string;
}) {
  const count = Math.min(20, Math.max(1, opts.count || 5));
  const topic = opts.topic || opts.category || "Software Engineering";
  const items: Array<Record<string, unknown>> = [];

  for (let i = 0; i < count; i++) {
    const diff = opts.difficulty && opts.difficulty !== "Mixed" ? opts.difficulty : i % 3 === 0 ? "Easy" : i % 3 === 1 ? "Medium" : "Hard";
    if (opts.contentType === "vocabulary") {
      items.push({
        word: `${topic.replace(/\s+/g, "")}Term${i + 1}`,
        meaning: `Technical communication concept related to ${topic}.`,
        example: `During the architecture review, the team articulated ${topic} trade-offs clearly.`,
        difficulty: diff,
        category: opts.category || "Professional",
      });
    } else if (opts.contentType === "speed_drills") {
      items.push({
        phrase: `Clear documentation accelerates ${topic} onboarding across teams (${i + 1}).`,
        category: opts.category || "Fluency",
        difficulty: diff,
        tip: "Maintain steady articulation and brief pauses at commas.",
      });
    } else if (opts.contentType === "interview_questions") {
      items.push({
        question: `How would you optimize ${topic} reliability under peak production traffic (Case #${i + 1})?`,
        role: opts.role || "Full Stack Developer",
        category: opts.category || "System Design",
        difficulty: diff,
        kind: "Technical",
        tips: "Highlight bottlenecks, caching, observability, and trade-offs.",
      });
    } else {
      items.push({
        question: `Which practice best strengthens ${topic} outcomes in scenario #${i + 1}?`,
        options: [
          "Automated testing & telemetry",
          "Manual ad-hoc verification",
          "Skipping error handling",
          "Hardcoding environment secrets",
        ],
        correctAnswer: "Automated testing & telemetry",
        explanation: "Automated tests and observability detect regressions early.",
        topic,
        category: opts.category || "Technical",
        difficulty: diff,
      });
    }
  }

  return {
    items,
    model: await getGenerationModel(),
    source: "heuristic-batch",
  };
}

export async function commitApprovedContent(
  contentType: CreativityContentType,
  items: Array<Record<string, unknown>>,
): Promise<{ count: number; skippedDuplicates: number }> {
  let count = 0;
  let skippedDuplicates = 0;

  for (const item of items) {
    try {
      if (contentType === "vocabulary") {
        await prisma.vocabularyWord.create({
          data: {
            word: String(item.word || `Word${Date.now()}`),
            meaning: String(item.meaning || ""),
            example: item.example ? String(item.example) : null,
            difficulty: String(item.difficulty || "Medium"),
            category: String(item.category || "General"),
            status: "active",
          },
        });
      } else if (contentType === "speed_drills") {
        await prisma.speedDrill.create({
          data: {
            phrase: String(item.phrase || ""),
            category: String(item.category || "General"),
            difficulty: String(item.difficulty || "Medium"),
            tip: item.tip ? String(item.tip) : null,
            status: "active",
          },
        });
      } else if (contentType === "interview_questions") {
        const q = String(item.question || "");
        await prisma.interviewQuestion.create({
          data: {
            question: q,
            questionNorm: q.toLowerCase().replace(/[^a-z0-9\s]/g, " ").trim(),
            role: String(item.role || "All Roles"),
            category: String(item.category || "General"),
            difficulty: String(item.difficulty || "Medium"),
            kind: String(item.kind || "Technical"),
            tips: item.tips ? String(item.tips) : null,
            status: "active",
          },
        });
      } else if (contentType === "skill_questions") {
        await prisma.skillQuestion.create({
          data: {
            skillName: String(item.skillName || item.topic || "JavaScript"),
            question: String(item.question || ""),
            options: Array.isArray(item.options) ? item.options.map(String) : [],
            correctAnswer: String(item.correctAnswer || ""),
            explanation: item.explanation ? String(item.explanation) : null,
            topic: item.topic ? String(item.topic) : null,
            difficulty: String(item.difficulty || "Medium"),
            status: "active",
          },
        });
      } else {
        await prisma.aptitudeQuestion.create({
          data: {
            question: String(item.question || ""),
            options: Array.isArray(item.options) ? item.options.map(String) : [],
            correctAnswer: String(item.correctAnswer || ""),
            explanation: item.explanation ? String(item.explanation) : null,
            topic: item.topic ? String(item.topic) : null,
            category: item.category ? String(item.category) : null,
            difficulty: String(item.difficulty || "Medium"),
            status: "active",
          },
        });
      }
      count += 1;
    } catch {
      skippedDuplicates += 1;
    }
  }

  return { count, skippedDuplicates };
}

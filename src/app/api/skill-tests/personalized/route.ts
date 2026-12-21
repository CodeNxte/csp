import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { profileIncompleteResponse } from "@/lib/profile-gate";
import { SkillQuestion } from "@prisma/client";

export const runtime = "nodejs";

const VALID_DIFFICULTIES = ["All", "Easy", "Medium", "Hard", "Pro", "Expert"];
const MAX_QUESTIONS = 100;
const SESSION_TTL_MS = 3 * 60 * 60 * 1000;

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Narrow bank-row shape consumed by the pool builder and categorizer -
 * matches the strict column select of the bank fetch below. */
type PersonalizedBankQuestion = Pick<
  SkillQuestion, "id" | "skillName" | "question" | "options" | "topic" | "difficulty"
>;

function buildPersonalizedQuestionPool(
  userSkills: { skillName: string; level: string | null }[],
  allQuestions: PersonalizedBankQuestion[],
  requested: number,
) {
  const userSkillNames = new Set(userSkills.map((s) => s.skillName.toLowerCase()));
  if (userSkillNames.size === 0) return [];

  // Group questions by matching user skill
  const skillQuestions = new Map<string, PersonalizedBankQuestion[]>();
  for (const q of allQuestions) {
    const qSkill = q.skillName.toLowerCase();
    if (!userSkillNames.has(qSkill)) continue;
    if (!skillQuestions.has(qSkill)) skillQuestions.set(qSkill, []);
    skillQuestions.get(qSkill)!.push(q);
  }

  const picked: PersonalizedBankQuestion[] = [];
  const pickedIds = new Set<number>();
  const perSkillQuota = Math.max(1, Math.ceil(requested / userSkillNames.size));

  for (const skillKey of userSkillNames) {
    const available = (skillQuestions.get(skillKey) || []).filter((q) => !pickedIds.has(q.id));
    const sample = shuffle(available).slice(0, perSkillQuota);
    for (const q of sample) {
      if (picked.length >= requested) break;
      pickedIds.add(q.id);
      picked.push(q);
    }
  }

  // If we still need more questions, sample remaining questions from the user's claimed skills
  if (picked.length < requested) {
    const allUserQs = Array.from(skillQuestions.values())
      .flat()
      .filter((q) => !pickedIds.has(q.id));
    const extras = shuffle(allUserQs).slice(0, requested - picked.length);
    for (const q of extras) {
      pickedIds.add(q.id);
      picked.push(q);
    }
  }

  return shuffle(picked).slice(0, requested);
}

// `selectedDifficulty` is accepted for call-site clarity but the buckets below
// always classify by each question's own difficulty, so it is intentionally unused.
function categorizeByDifficulty(questions: PersonalizedBankQuestion[], _selectedDifficulty: string) {
  const basic = questions.filter(q => { const d = (q.difficulty || "Medium").toLowerCase(); return ["easy", "basic", "beginner"].includes(d); });
  const intermediate = questions.filter(q => { const d = (q.difficulty || "Medium").toLowerCase(); return ["medium", "intermediate"].includes(d); });
  const advanced = questions.filter(q => { const d = (q.difficulty || "Medium").toLowerCase(); return ["hard", "pro", "expert", "advanced"].includes(d); });
  return { basic, intermediate, advanced };
}

export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const gate = await profileIncompleteResponse(req, session);
  if (gate) return gate;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const skill = typeof body?.["skill"] === "string" ? (body["skill"] as string) : undefined;
  const role = typeof body?.["role"] === "string" ? (body["role"] as string) : undefined;
  const rawDifficulty = typeof body?.["difficulty"] === "string" ? (body["difficulty"] as string) : "All";
  const diff = VALID_DIFFICULTIES.includes(rawDifficulty) ? rawDifficulty : "All";
  const requested = Math.min(Math.max(Number(body?.["count"] ?? 10), 5), MAX_QUESTIONS);

  try {
    const [, user] = await Promise.all([
      prisma.skillTestSession.updateMany({
        where: { userId: session.id, status: "in_progress", startedAt: { lt: new Date(Date.now() - SESSION_TTL_MS) } },
        data: { status: "expired" },
      }),
      prisma.user.findUnique({
        where: { id: session.id },
        select: {
          target_role: true,
          userSkills: { select: { skillName: true, level: true } },
        },
      }),
    ]);

    const userSkills = (user?.userSkills || []) as { skillName: string; level: string | null }[];
    if (userSkills.length === 0) {
      // The pool builder can never produce a question without user skills -
      // fail fast WITHOUT loading the question bank (previously a full-table
      // scan of the active bank ran just to return the same 404).
      return fail("No questions available for your profile skills. Please add skills to your profile.", 404);
    }

    const roleParam = role || user?.target_role || undefined;
    // Only the bank rows that can ever be picked are fetched: the user's own
    // claimed skills, active status, and a bounded page with a strict column
    // select (previously the whole active bank - every skill, full rows).
    const skillNames = userSkills.map((s) => s.skillName);
    const allQuestions = await prisma.skillQuestion.findMany({
      where: {
        status: "active",
        skillName: { in: skillNames, mode: "insensitive" },
      },
      orderBy: { id: "asc" },
      take: 500,
      select: {
        id: true,
        skillName: true,
        question: true,
        options: true,
        topic: true,
        difficulty: true,
      },
    });

    const picked = buildPersonalizedQuestionPool(
      userSkills,
      allQuestions,
      requested,
    );
    if (picked.length === 0) {
      return fail("No questions available for your profile skills. Please add skills to your profile.", 404);
    }
    const categorized = categorizeByDifficulty(picked, diff);
    const created = await prisma.skillTestSession.create({
      data: {
        userId: session.id, skill: skill || "personalized", role: roleParam || null,
        difficulty: diff, questionIds: picked.map((q) => BigInt(q.id)), totalQuestions: picked.length,
      },
    });
    // Durable test ID for the personalized attempt (report tracking).
    const personalizedTestCode = `TST-${String(created.id).padStart(6, "0")}`;
    await prisma.skillTestSession
      .update({ where: { id: created.id }, data: { testCode: personalizedTestCode } })
      .catch(() => null);
    return ok({
      sessionId: created.id,
      testId: personalizedTestCode,
      attemptNo: created.attemptNo,
      config: {
        skill: created.skill, role: created.role, difficulty: created.difficulty,
        totalQuestions: picked.length, personalized: true, targetRole: roleParam,
        currentSkills: (user?.userSkills?.map((s: { skillName: string }) => s.skillName) || []) as string[],
      },
      questions: picked.map((q, i) => ({
        id: q.id, index: i, question: q.question, options: q.options,
        difficulty: q.difficulty, topic: q.topic || q.skillName, skillName: q.skillName,
      })),
      questionDistribution: {
        basic: categorized.basic.length, intermediate: categorized.intermediate.length, advanced: categorized.advanced.length,
      },
    });
  } catch (e) {
    return prismaError(e);
  }
}

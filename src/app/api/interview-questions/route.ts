import { prisma } from "@/server/db";
import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { created, fail, forbidden, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

/**
 * GET /api/interview-questions - list bank questions with filters + pagination.
 * POST /api/interview-questions - create one question (admin only, duplicate-safe).
 * Port of routes.bank.js + services/interviewBank.service.js.
 */

export const BANK_DIFFICULTIES = ["Easy", "Medium", "Hard", "Expert"];
export const BANK_KINDS = ["Technical", "HR"];
export const BANK_STATUSES = ["active", "archived"];

export function normalizeQuestion(text = ""): string {
  return String(text || "").toLowerCase().replace(/[^a-z0-9\s?']/g, " ").replace(/\s+/g, " ").trim();
}

export interface BankRow {
  question: string;
  questionNorm: string;
  role: string;
  skill: string | null;
  category: string;
  difficulty: string;
  kind: string;
  tips: string | null;
  sampleAnswer: string | null;
  status: string;
}

export function sanitizeRow(input: Record<string, unknown> = {}): BankRow {
  const question = String(input.question || "").trim();
  if (question.length < 8) throw new Error("Question text must be at least 8 characters");
  if (question.length > 1000) throw new Error("Question text too long (max 1000)");
  return {
    question,
    questionNorm: normalizeQuestion(question),
    role: String(input.role || "All Roles").slice(0, 120),
    skill: input.skill ? String(input.skill).slice(0, 120) : null,
    category: String(input.category || "General").slice(0, 120),
    difficulty: typeof input.difficulty === "string" && BANK_DIFFICULTIES.includes(input.difficulty) ? input.difficulty : "Medium",
    kind: typeof input.kind === "string" && BANK_KINDS.includes(input.kind) ? input.kind : "Technical",
    tips: input.tips ? String(input.tips).slice(0, 2000) : null,
    sampleAnswer: input.sampleAnswer ? String(input.sampleAnswer).slice(0, 4000) : null,
    status: typeof input.status === "string" && BANK_STATUSES.includes(input.status) ? input.status : "active",
  };
}

import { queryInterviewQuestions } from "@/data/common-interview-questions";

export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const q = new URL(req.url).searchParams;
  try {
    const role = q.get("role");
    const skill = q.get("skill");
    const category = q.get("category");
    const difficulty = q.get("difficulty");
    const kind = q.get("kind");
    const search = q.get("search");
    const page = Math.max(1, Number(q.get("page")) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(q.get("pageSize")) || 20));

    // 1. Query built-in non-technical question bank
    const builtInResult = queryInterviewQuestions({
      category,
      difficulty,
      search,
      page: 1,
      pageSize: 500, // get all matching built-in items to combine
    });

    const mappedBuiltIn = builtInResult.items.map((item, index) => ({
      id: index + 10000,
      slug: String(item.id),
      question: item.question,
      category: item.category,
      difficulty: item.difficulty,
      kind: "HR / Non-Technical",
      role: "All Roles",
      skill: null,
      intent: item.intent || "Evaluates role competency and behavioral alignment.",
      sampleAnswer: item.sampleAnswer || "",
      tips: Array.isArray(item.tips) ? item.tips.join(" • ") : String(item.tips || ""),
      tipsList: Array.isArray(item.tips) ? item.tips : item.tips ? [String(item.tips)] : [],
      status: "active",
      isBuiltIn: true,
    }));

    // 2. Query any custom questions from DB
    const where: Record<string, unknown> = {};
    if (role) where.role = { contains: role, mode: "insensitive" };
    if (skill) where.skill = { contains: skill, mode: "insensitive" };
    if (category && category !== "All") where.category = category;
    if (difficulty && difficulty !== "All") where.difficulty = difficulty;
    if (kind && kind !== "All") where.kind = kind;
    else where.kind = { not: "Session" };
    where.status = q.get("status") || "active";
    if (search) where.question = { contains: search, mode: "insensitive" };

    const dbItems = await prisma.interviewQuestion.findMany({
      where: where as never,
      orderBy: [{ category: "asc" }, { createdAt: "desc" }],
      take: 200,
    }).catch(() => []);

    const mappedDb = dbItems.map((dbQ) => ({
      id: dbQ.id,
      slug: `db-${dbQ.id}`,
      question: dbQ.question,
      category: dbQ.category,
      difficulty: dbQ.difficulty,
      kind: dbQ.kind,
      role: dbQ.role,
      skill: dbQ.skill,
      intent: "Evaluates role competency and behavioral alignment.",
      sampleAnswer: dbQ.sampleAnswer || "",
      tips: dbQ.tips || "",
      tipsList: dbQ.tips ? [dbQ.tips] : [],
      status: dbQ.status,
      isBuiltIn: false,
    }));

    interface CombinedQuestionItem {
      id: number;
      slug: string;
      question: string;
      category: string;
      difficulty: string;
      kind: string;
      role: string;
      skill: string | null;
      intent: string;
      sampleAnswer: string;
      tips: string;
      tipsList: string[];
      status: string;
      isBuiltIn: boolean;
    }

    // Deduplicate by question text
    const seen = new Set<string>();
    const combined: CombinedQuestionItem[] = [];

    for (const item of [...mappedBuiltIn, ...mappedDb]) {
      const norm = normalizeQuestion(item.question);
      if (!seen.has(norm)) {
        seen.add(norm);
        combined.push(item);
      }
    }

    const total = combined.length;
    const start = (page - 1) * pageSize;
    const pagedItems = combined.slice(start, start + pageSize);

    return ok({
      items: pagedItems,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  } catch (e) {
    return prismaError(e);
  }
}

export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  try {
    const row = sanitizeRow(body);
    const existing = await prisma.interviewQuestion.findUnique({ where: { questionNorm: row.questionNorm } });
    if (existing) return ok({ created: false, duplicate: true, item: existing, message: "Duplicate prevented" });
    const item = await prisma.interviewQuestion.create({ data: row });
    return created({ created: true, item });
  } catch (e) {
    if (e instanceof Error && !("code" in e)) return fail(e.message, 400);
    return prismaError(e);
  }
}

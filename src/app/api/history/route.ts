import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

/** GET /api/history - unified activity feed (skill tests, activities, roadmaps, analyses, resumes). */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const url = new URL(req.url);
    const type = url.searchParams.get("type");
    const from = url.searchParams.get("from");
    const to = url.searchParams.get("to");
    const search = url.searchParams.get("search");
    const limitNum = Math.min(Math.max(parseInt(url.searchParams.get("limit") ?? "20", 10) || 20, 1), 100);
    const offsetNum = Math.max(parseInt(url.searchParams.get("offset") ?? "0", 10) || 0, 0);
    const dateFilter: { gte?: Date; lte?: Date } = {};
    if (from) dateFilter.gte = new Date(from);
    if (to) dateFilter.lte = new Date(to);
    const hasDates = Object.keys(dateFilter).length > 0;
    const searchFilter = search ? { contains: String(search), mode: "insensitive" as const } : null;

    let sessions: Array<{ id: number; skill: string; role: string | null; status: string; score: number | null; correct: number | null; totalQuestions: number; difficulty: string; startedAt: Date; submittedAt: Date | null }> = [];
    if (!type || type === "skill_test" || type === "all") {
      sessions = await prisma.skillTestSession.findMany({
        where: {
          userId: session.id,
          ...(type === "skill_test" ? { status: "submitted" } : {}),
          ...(hasDates ? { startedAt: dateFilter } : {}),
          ...(searchFilter ? { OR: [{ skill: searchFilter }, { role: searchFilter }] } : {}),
        },
        orderBy: { startedAt: "desc" },
        take: limitNum,
        skip: offsetNum,
      });
    }

    let activities: Array<{ id: number; type: string; detail: string; module: string | null; score: number | null; duration: string | null; status: string; created_at: Date }> = [];
    if (!type || type !== "skill_test") {
      activities = await prisma.userActivity.findMany({
        where: {
          userId: session.id,
          ...(type && type !== "all" ? { type: String(type) } : {}),
          ...(hasDates ? { created_at: dateFilter } : {}),
          ...(searchFilter ? { OR: [{ detail: searchFilter }, { module: searchFilter }, { type: searchFilter }] } : {}),
        },
        orderBy: { created_at: "desc" },
        take: limitNum,
        skip: offsetNum,
      });
    }

    let roadmaps: Array<{ id: number; title: string; targetRole: string; status: string; steps: unknown; source: string; totalDurationWeeks: number | null; createdAt: Date }> = [];
    if (!type || type === "roadmap" || type === "all") {
      roadmaps = await prisma.roadmap.findMany({
        where: {
          userId: session.id,
          ...(hasDates ? { createdAt: dateFilter } : {}),
          ...(searchFilter ? { OR: [{ title: searchFilter }, { targetRole: searchFilter }] } : {}),
        },
        orderBy: { createdAt: "desc" },
        take: limitNum,
        skip: offsetNum,
      });
    }

    let analyses: Array<{ id: number; targetRole: string | null; fileName: string | null; summary: string | null; source: string; createdAt: Date }> = [];
    if (!type || type === "resume_analysis" || type === "all") {
      analyses = await prisma.resumeSkillAnalysis.findMany({
        where: {
          userId: session.id,
          ...(hasDates ? { createdAt: dateFilter } : {}),
          ...(searchFilter ? { OR: [{ fileName: searchFilter }, { targetRole: searchFilter }] } : {}),
        },
        orderBy: { createdAt: "desc" },
        take: limitNum,
        skip: offsetNum,
      });
    }

    let resumes: Array<{ id: number; title: string; template: string; atsScore: number | null; updated_at: Date; created_at: Date }> = [];
    if (!type || type === "resume" || type === "all") {
      resumes = await prisma.resume.findMany({
        where: {
          userId: session.id,
          ...(hasDates ? { updated_at: dateFilter } : {}),
          ...(searchFilter ? { OR: [{ title: searchFilter }, { template: searchFilter }] } : {}),
        },
        orderBy: { updated_at: "desc" },
        select: { id: true, title: true, template: true, atsScore: true, updated_at: true, created_at: true },
        take: limitNum,
        skip: offsetNum,
      });
    }

    const items = [
      ...sessions.map((s) => ({
        kind: "skill_test",
        id: s.id,
        title: `Skill test - ${s.skill}${s.role ? ` (${s.role})` : ""}`,
        detail: s.status === "submitted" ? `Score ${s.score}% \u00B7 ${s.correct}/${s.totalQuestions} correct` : "In progress",
        score: s.score,
        status: s.status,
        created_at: s.submittedAt || s.startedAt,
        meta: { skill: s.skill, role: s.role, difficulty: s.difficulty },
      })),
      ...activities.map((a) => ({
        kind: "activity",
        id: a.id,
        title: a.detail || a.type,
        detail: a.module || "",
        score: a.score,
        status: a.status,
        created_at: a.created_at,
        meta: { type: a.type, module: a.module, duration: a.duration },
      })),
      ...roadmaps.map((r) => ({
        kind: "roadmap",
        id: r.id,
        title: r.title,
        detail: `Target: ${r.targetRole} \u00B7 ${Array.isArray(r.steps) ? r.steps.length : 0} steps \u00B7 ${r.source === "ai" ? "AI-generated" : "structured fallback"}`,
        score: null,
        status: r.status,
        created_at: r.createdAt,
        meta: { targetRole: r.targetRole, totalDurationWeeks: r.totalDurationWeeks },
      })),
      ...analyses.map((a) => ({
        kind: "resume_analysis",
        id: a.id,
        title: `Resume analysis${a.targetRole ? ` - ${a.targetRole}` : ""}`,
        detail: a.summary || "",
        score: null,
        status: "success",
        created_at: a.createdAt,
        meta: { fileName: a.fileName, source: a.source },
      })),
      ...resumes.map((r) => ({
        kind: "resume",
        id: r.id,
        title: `Resume - ${r.title}`,
        detail: r.atsScore != null ? `ATS score ${r.atsScore}` : `Template ${r.template}`,
        score: r.atsScore,
        status: "success",
        created_at: r.updated_at,
        meta: { template: r.template },
      })),
    ]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, limitNum);

    return ok({
      items,
      counts: {
        skillTests: sessions.length,
        activities: activities.length,
        roadmaps: roadmaps.length,
        resumeAnalyses: analyses.length,
        resumes: resumes.length,
      },
    });
  } catch (e) {
    return prismaError(e);
  }
}

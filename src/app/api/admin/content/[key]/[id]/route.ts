import { prisma } from "@/server/db";
import { getSessionUser, isAdminRole } from "@/server/auth/auth";
import { contentRowDelegate, optStrDefault } from "@/lib/admin-content";
import { invalidateContentCaches } from "@/lib/cache";
import { fail, forbidden, notFound, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

type Ctx = { params: Promise<{ key: string; id: string }> };

type AnyRec = Record<string, unknown>;

/**
 * Relational collections need field remapping the generic allow-list can't do
   * (e.g. topics: `module` → categoryId; aptitudeTopics: re-parent on
 * `topic`). Returns the updated leaf row, or null to fall through to the
 * generic path. Ported from the legacy admin content service.
 */
async function updateRelational(key: string, id: number, body: AnyRec): Promise<AnyRec | null> {
  if (key === "topics") {
    const data: AnyRec = {};
    if (body.name !== undefined) data.name = String(body.name).trim();
    if (body.module !== undefined) {
      const label = body.module === "Skill Test" ? "Skill Test" : optStrDefault(body.module, "Aptitude");
      let cat = await prisma.aptitudeTopicCategory.findFirst({ where: { name: label } });
      if (!cat) cat = await prisma.aptitudeTopicCategory.create({ data: { name: label } });
      data.categoryId = cat.id;
    }
    if (Object.keys(data).length === 0) return null;
    return prisma.aptitudeTopic.update({ where: { id }, data });
  }
  if (key === "aptitudeTopics") {
    const existing = await prisma.aptitudeTopicLevel.findUnique({ where: { id } });
    if (!existing) return null;
    const data: AnyRec = {};
    if (body.level !== undefined) data.level = body.level;
    if (body.subtopics !== undefined) {
      if (!Array.isArray(body.subtopics)) throw Object.assign(new Error("Subtopics must be an array"), { status: 400 });
      data.subtopics = body.subtopics.map(String);
    }
    if (body.topic !== undefined) {
      const categoryName = optStrDefault(body.category, "quantitative_aptitude");
      const topicName = optStrDefault(body.topic, "");
      let category = await prisma.aptitudeTopicCategory.findFirst({ where: { name: categoryName } });
      if (!category) category = await prisma.aptitudeTopicCategory.create({ data: { name: categoryName } });
      let topic = await prisma.aptitudeTopic.findFirst({ where: { name: topicName, categoryId: category.id } });
      if (!topic) topic = await prisma.aptitudeTopic.create({ data: { name: topicName, categoryId: category.id } });
      data.topicId = topic.id;
    }
    if (Object.keys(data).length === 0) return null;
    return prisma.aptitudeTopicLevel.update({ where: { id }, data });
  }
  return null;
}

/** PATCH /api/admin/content/:key/:id - update one row (audited). */
export async function PATCH(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isAdminRole(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const { key, id: rawId } = await ctx.params;
  const delegate = contentRowDelegate(key);
  if (!delegate) return notFound("Unknown content collection");
  const id = toIntId(rawId);
  if (id === null) return fail("Invalid ID format. Expected a positive integer.", 400);
  const body = ((await req.json().catch(() => ({}))) || {}) as AnyRec;

  // Relational collections remap fields (module→categoryId, re-parent on topic),
  // so they bypass the generic allow-list path entirely.
  if (key === "topics" || key === "aptitudeTopics") {
    try {
      const row = await updateRelational(key, id, body);
      if (!row) return fail("No editable fields provided", 400);
      await prisma.auditLog
        .create({ data: { adminId: session.id, adminName: session.email, action: `Updated ${key}/${rawId}`, target: `content/${key}`, severity: "info" } })
        .catch(() => {});
      invalidateContentCaches(key);
      return ok(row);
    } catch (e) {
      const err = e as Error & { status?: number };
      if (err.status) return fail(err.message, err.status);
      return prismaError(e);
    }
  }

  const { id: _drop, createdAt: _c1, created_at: _c2, ...rest } = body;
  void _drop;
  void _c1;
  void _c2;

  // FIELD ALLOW-LISTS per content type to prevent mass assignment
  const FIELD_ALLOWLISTS: Record<string, string[]> = {
    vocabulary: ["word", "meaning", "example", "tamilMeaning", "synonyms", "antonyms", "difficulty", "category", "pronunciation", "status"],
    aptitude: ["question", "options", "correctAnswer", "explanation", "topic", "subtopic", "level", "difficulty", "category", "status"],
     skillQuestions: ["question", "options", "correctAnswer", "skillName", "topic", "difficulty", "status"],
    roles: ["title", "category", "description", "normalSkills", "essentialSkills", "advancedSkills", "recommendedSkills", "tools", "coreTopics", "languages", "frameworks", "certifications", "aptitudeTopics", "status"],
    challenges: ["title", "type", "description", "instructions", "taskText", "category", "topic", "difficulty", "xpReward", "status"],
    interviewBank: ["question", "questionNorm", "role", "category", "difficulty", "kind", "tips", "sampleAnswer", "status"],
    interviewSession: ["text", "question", "status"],
    achievements: ["name", "description", "category", "icon", "points", "xpReward", "status"],
    speedDrills: ["phrase", "title", "category", "difficulty", "focusSounds", "tip", "timeLimitSec", "sortOrder", "status"],
    speakingScenarios: ["scenarioNo", "title", "category", "difficulty", "situation", "objective", "instructions", "conversationGoal", "estimatedDuration", "timeLimit", "sortOrder", "status"],
  };

  const allowed = FIELD_ALLOWLISTS[key] || [];
  const sanitized: AnyRec = {};
  for (const key of Object.keys(rest)) {
    if (allowed.includes(key)) {
      sanitized[key] = rest[key];
    }
  }
  if (Object.keys(sanitized).length === 0) return fail("No editable fields provided", 400);

  if (key === "skillQuestions" && sanitized.skillId !== undefined && sanitized.skillName === undefined) {
    sanitized.skillName = sanitized.skillId;
  }
  delete sanitized.skillId;

  // interviewSession edits arrive as { text } (the AI session-flow label) but
  // persist to the shared interview_questions.question column; recompute the
  // normalized key so the unique constraint stays consistent.
  if (key === "interviewSession" && sanitized.text !== undefined) {
    const q = String(sanitized.text).trim();
    if (!q) return fail("Question text is required", 400);
    sanitized.question = q;
    sanitized.questionNorm = `session:${q.toLowerCase().replace(/\s+/g, " ").trim()}`;
  }
  delete sanitized.text;

  try {
    const row = await delegate.update({ where: { id }, data: sanitized });
    await prisma.auditLog
      .create({ data: { adminId: session.id, adminName: session.email, action: `Updated ${key}/${rawId}`, target: `content/${key}`, severity: "info" } })
      .catch(() => {});
    invalidateContentCaches(key);
    return ok(row);
  } catch (e) {
    return prismaError(e);
  }
}

/** DELETE /api/admin/content/:key/:id - delete one row (audited). */
export async function DELETE(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isAdminRole(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const { key, id: rawId } = await ctx.params;
  const delegate = contentRowDelegate(key);
  if (!delegate) return notFound("Unknown content collection");
   const id = toIntId(rawId);
  if (id === null) return fail("Invalid ID format. Expected a positive integer.", 400);
  try {
    await delegate.delete({ where: { id } });
    await prisma.auditLog
      .create({ data: { adminId: session.id, adminName: session.email, action: `Deleted ${key}/${rawId}`, target: `content/${key}`, severity: "danger" } })
      .catch(() => {});
    invalidateContentCaches(key);
    return ok({ message: "Deleted" });
  } catch (e) {
    return prismaError(e);
  }
}

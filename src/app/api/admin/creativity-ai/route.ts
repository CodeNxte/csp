import "server-only";

import { getSessionUser, isAdminRole } from "@/server/auth/auth";
import { badRequest, forbidden, ok, prismaError, unauthorized } from "@/lib/api-response";
import { prisma } from "@/server/db";
import {
  generateContentInBatches,
  commitApprovedContent,
  getGenerationModel,
  type CreativityContentType,
} from "@/lib/creativity-ai";
import { writeAdminAudit } from "@/lib/admin-audit";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isAdminRole(session.role)) return forbidden("Admin access required");

  try {
    const model = await getGenerationModel();
    const [vocabCount, aptCount, skillQCount, speedDrillCount, scenarioCount, interviewQCount] = await Promise.all([
      prisma.vocabularyWord.count(),
      prisma.aptitudeQuestion.count(),
      prisma.skillQuestion.count(),
      prisma.speedDrill.count(),
      prisma.speakingScenario.count(),
      prisma.interviewQuestion.count(),
    ]);

    const scheduledJobs = await prisma.questionGenJob.findMany({
      take: 20,
      orderBy: { updatedAt: "desc" },
    });

    return ok({
      modelConfigured: model,
      counts: {
        vocabulary: vocabCount,
        aptitude: aptCount,
        skill_questions: skillQCount,
        speed_drills: speedDrillCount,
        speaking_scenarios: scenarioCount,
        interview_questions: interviewQCount,
      },
      scheduledJobs,
    });
  } catch (e) {
    return prismaError(e);
  }
}

export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isAdminRole(session.role)) return forbidden("Admin access required");

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return badRequest("Invalid JSON body");

  const action = String(body.action || "generate_preview");
  const contentType = String(body.contentType || "aptitude") as CreativityContentType;

  try {
    if (action === "generate_preview") {
      const topic = typeof body.topic === "string" ? body.topic.trim() : undefined;
      const category = typeof body.category === "string" ? body.category.trim() : undefined;
      const role = typeof body.role === "string" ? body.role.trim() : undefined;
      const skillId = typeof body.skillId === "number" ? body.skillId : undefined;
      const difficulty = (body.difficulty === "Easy" || body.difficulty === "Medium" || body.difficulty === "Hard" || body.difficulty === "Mixed")
        ? body.difficulty
        : "Mixed";
      const instructions = typeof body.instructions === "string" ? body.instructions.trim() : undefined;
      const count = typeof body.count === "number" ? body.count : 20;

      const distribution = (body.distribution && typeof body.distribution === "object")
        ? (body.distribution as { Easy: number; Medium: number; Hard: number })
        : undefined;

      const result = await generateContentInBatches({
        contentType,
        topic,
        category,
        role,
        skillId,
        difficulty,
        distribution,
        count,
        instructions,
      });

      return ok(result);
    }

    if (action === "commit_approved") {
      const items = Array.isArray(body.items) ? (body.items as Array<Record<string, unknown>>) : [];
      if (items.length === 0) return badRequest("No items to commit");

      const result = await commitApprovedContent(contentType, items);

      await writeAdminAudit({
        actor: { id: session.id, email: session.email, role: session.role },
        action: `creativity_ai.commit_${contentType}`,
        target: contentType,
        after: { committedCount: result.count, skippedDuplicates: result.skippedDuplicates },
        severity: "info",
      }).catch(() => null);

      return ok({
        success: true,
        committedCount: result.count,
        skippedDuplicates: result.skippedDuplicates,
        message: `Successfully added ${result.count} item(s) to ${contentType}.${result.skippedDuplicates > 0 ? ` (${result.skippedDuplicates} duplicate(s) skipped)` : ""}`,
      });
    }

    if (action === "schedule_job") {
      const skillName = typeof body.skillName === "string" ? body.skillName : "General";
      const targetCount = typeof body.targetCount === "number" ? body.targetCount : 50;
      const priority = typeof body.priority === "number" ? body.priority : 50;

      // Find or create skill catalog if applicable
      let catalog = await prisma.skillCatalog.findFirst({
        where: { name: { equals: skillName, mode: "insensitive" } },
      });
      if (!catalog) {
        catalog = await prisma.skillCatalog.create({
          data: {
            name: skillName,
            category: typeof body.category === "string" ? body.category : "Technical",
            description: `Auto-created catalog for scheduled question generation`,
          },
        });
      }

      const job = await prisma.questionGenJob.upsert({
        where: { skillCatalogId: catalog.id },
        create: {
          skillCatalogId: catalog.id,
          skillName: catalog.name,
          category: catalog.category,
          targetCount,
          priority,
          status: "pending",
          schedulerEnabled: true,
          lastRunBy: `admin:${session.id}`,
        },
        update: {
          targetCount,
          priority,
          status: "pending",
          schedulerEnabled: true,
          lastRunBy: `admin:${session.id}`,
        },
      });

      return ok({ success: true, job });
    }

    return badRequest(`Unknown action "${action}"`);
  } catch (e) {
    return prismaError(e);
  }
}

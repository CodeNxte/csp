import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { ok, badRequest, unauthorized, forbidden, prismaError } from "@/lib/api-response";
import { runJob } from "@/lib/question-gen-jobs";
import { writeAdminAudit } from "@/lib/admin-audit";
import { prisma } from "@/server/db";

export const runtime = "nodejs";
// Generation can take time; allow up to 5 minutes for a single job run
export const maxDuration = 300;

/**
 * POST /api/admin/question-gen/jobs/[id]/run
 * Runs one generation job immediately. Full admin only.
 */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Full admin required");

  const { id } = await params;
  const jobId = parseInt(id, 10);
  if (!Number.isFinite(jobId)) return badRequest("Invalid job ID");

  // Verify job exists
  const job = await prisma.questionGenJob.findUnique({ where: { id: jobId } });
  if (!job) return badRequest("Job not found");

  try {
    const result = await runJob(jobId, `admin:${session.id}`);

    await writeAdminAudit({
      actor: { id: session.id, email: session.email, role: session.role },
      action: "question_gen.run_job",
      target: "question_gen_jobs",
      entityId: String(jobId),
      after: {
        skill: result.skillName,
        inserted: result.inserted,
        status: result.status,
        model: result.model,
      },
      severity: "info",
    });

    return ok({ result });
  } catch (e) {
    return prismaError(e);
  }
}

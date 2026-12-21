import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { runRoleBasedAtsAnalysis } from "@/lib/ats-service";
import { extractTextFromBuffer } from "@/lib/resume-files";
import { prisma } from "@/server/db";
import { flattenContent } from "@/lib/ats";

const MAX_BYTES = 10 * 1024 * 1024;

async function resolveResumeTextAndId(
  sessionUserId: number,
  input: {
    file?: File | null;
    resumeId?: number | string | null;
    resumeText?: string | null;
    fileName?: string | null;
  }
): Promise<{ resumeId: number | null; resumeText: string; fileName: string } | { error: string; status: number }> {
  let fileName = input.fileName || "resume.pdf";
  let resumeId: number | null = null;
  let resumeText = (input.resumeText || "").trim();

  // 1. If file is uploaded, extract its text
  if (input.file && typeof input.file.arrayBuffer === "function" && input.file.size > 0) {
    if (input.file.size > MAX_BYTES) {
      return { error: "File exceeds 10MB limit", status: 400 };
    }
    fileName = input.file.name;
    try {
      const buf = Buffer.from(await input.file.arrayBuffer());
      resumeText = await extractTextFromBuffer(buf, input.file.name, input.file.type);
    } catch {
      return { error: "Could not read file. Supported formats: PDF, DOCX, TXT.", status: 400 };
    }
  }

  // 2. If resumeId is supplied or parsed
  const parsedId = input.resumeId !== undefined && input.resumeId !== null && input.resumeId !== "" ? Number(input.resumeId) : null;
  if (!resumeText && parsedId && Number.isFinite(parsedId) && parsedId > 0) {
    const stored = await prisma.resume.findFirst({
      where: { id: parsedId, userId: sessionUserId },
    });
    if (stored) {
      resumeId = stored.id;
      fileName = stored.title || "resume.pdf";
      const content = (stored.content && typeof stored.content === "object" ? stored.content : {}) as Record<string, unknown>;
      resumeText = typeof content.text === "string" ? content.text : flattenContent(content);
    }
  } else if (parsedId && Number.isFinite(parsedId)) {
    resumeId = parsedId;
  }

  // 3. If still no resume text or ID, fall back to user's latest saved resume
  if (!resumeText && !resumeId) {
    const latest = await prisma.resume.findFirst({
      where: { userId: sessionUserId },
      orderBy: { updated_at: "desc" },
    });
    if (latest) {
      resumeId = latest.id;
      fileName = latest.title || "resume.pdf";
      const content = (latest.content && typeof latest.content === "object" ? latest.content : {}) as Record<string, unknown>;
      resumeText = typeof content.text === "string" ? content.text : flattenContent(content);
    }
  }

  // 4. If still no text, synthesize from profile data
  if (!resumeText || resumeText.trim().length < 40) {
    const [user, skills] = await Promise.all([
      prisma.user.findUnique({
        where: { id: sessionUserId },
        select: { name: true, email: true, bio: true, target_role: true, college: true, graduation_year: true },
      }),
      prisma.userSkill.findMany({
        where: { userId: sessionUserId },
        select: { skillName: true, level: true },
      }),
    ]);
    const parts: string[] = [];
    if (user?.name) parts.push(`Name: ${user.name}`);
    if (user?.email) parts.push(`Email: ${user.email}`);
    if (user?.target_role) parts.push(`Professional Role: ${user.target_role}`);
    if (user?.bio) parts.push(`Summary: ${user.bio}`);
    if (skills.length > 0) parts.push(`Technical Skills: ${skills.map((s) => s.skillName).join(", ")}`);
    if (user?.college) parts.push(`Education: ${user.college} (${user.graduation_year || "Graduate"})`);

    const synth = parts.join("\n\n");
    if (synth.length >= 40) {
      resumeText = synth;
      fileName = `${user?.name || "Profile"} Resume.pdf`;
      const created = await prisma.resume.create({
        data: {
          userId: sessionUserId,
          title: fileName,
          content: { text: synth, source: "profile" },
        },
      }).catch(() => null);
      if (created) resumeId = created.id;
    }
  }

  if (!resumeText || resumeText.trim().length < 40) {
    return { error: "Resume appears empty or unreadable. Please upload a PDF/DOCX or add skills to your profile.", status: 400 };
  }

  return { resumeId, resumeText, fileName };
}

/**
 * POST /api/resume/ats/role-based - Run independent Role-Based ATS Analysis.
 */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();

  const rl = rateLimit.ai(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  try {
    const contentType = req.headers.get("content-type") || "";
    let file: File | null = null;
    let rawResumeId: unknown = undefined;
    let rawResumeText: unknown = undefined;
    let fileName: string | null = null;
    let rawTargetRole: unknown = undefined;
    let experienceLevel = "Experienced";
    let jobDescription = "";
    let targetCompany = "";

    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData().catch(() => null);
      const rawFile = form?.get("resume") || form?.get("file");
      if (rawFile instanceof File && rawFile.size > 0) {
        file = rawFile;
      }
      rawResumeId = form?.get("resumeId") || form?.get("resume_id") || form?.get("id");
      rawResumeText = form?.get("resumeText") || form?.get("text");
      rawTargetRole = form?.get("targetRole") || form?.get("target_role") || form?.get("role") || form?.get("targetSkill");
      experienceLevel = String(form?.get("experienceLevel") || "Experienced").trim();
      jobDescription = String(form?.get("jobDescription") || "").trim();
      targetCompany = String(form?.get("targetCompany") || "").trim();
    } else {
      const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
      rawResumeId = body.resumeId ?? body.resume_id ?? body.id;
      rawResumeText = body.resumeText ?? body.text ?? body.content ?? body.resume;
      if (typeof body.fileName === "string") fileName = body.fileName;
      rawTargetRole = body.targetRole ?? body.target_role ?? body.role ?? body.targetSkill;
      if (typeof body.experienceLevel === "string") experienceLevel = body.experienceLevel.trim();
      if (typeof body.jobDescription === "string") jobDescription = body.jobDescription.trim();
      if (typeof body.targetCompany === "string") targetCompany = body.targetCompany.trim();
    }

    let targetRole = typeof rawTargetRole === "string" ? rawTargetRole.trim() : "";
    if (!targetRole) {
      const user = await prisma.user.findUnique({
        where: { id: session.id },
        select: { target_role: true, careerTarget: { select: { targetRole: true } } },
      });
      targetRole = user?.target_role || user?.careerTarget?.targetRole || "Software Engineer";
    }

    if (jobDescription.length > 10000) {
      return fail("Job description exceeds 10,000 characters limit.", 400);
    }

    const resolved = await resolveResumeTextAndId(session.id, {
      file,
      resumeId: typeof rawResumeId === "number" || typeof rawResumeId === "string" ? rawResumeId : null,
      resumeText: typeof rawResumeText === "string" ? rawResumeText : (typeof rawResumeText === "object" && rawResumeText ? flattenContent(rawResumeText) : null),
      fileName,
    });

    if ("error" in resolved) {
      return fail(resolved.error, resolved.status);
    }

    const result = await runRoleBasedAtsAnalysis({
      userId: session.id,
      resumeText: resolved.resumeText,
      targetRole,
      experienceLevel,
      jobDescription,
      targetCompany,
      resumeId: resolved.resumeId,
      fileName: resolved.fileName,
    });

    return ok(result);
  } catch (e) {
    return prismaError(e);
  }
}

import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { analyzeResumeText, flattenContent } from "@/lib/ats";

/** POST /api/resume/ats/analyze - analyze pasted text (or a raw content object). */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.ai(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const body = (await req.json().catch(() => null)) as { resumeText?: unknown; content?: unknown; jobDescription?: unknown } | null;
  const resumeText = typeof body?.resumeText === "string" ? body.resumeText : "";
  const content = body?.content && typeof body.content === "object" ? body.content : {};
  const jobDescription = typeof body?.jobDescription === "string" ? body.jobDescription : "";
  const text = resumeText || flattenContent(content);
  if (!text || text.trim().length < 40) return fail("Provide at least a few lines of resume text to analyze.", 400);
  const analysis = await analyzeResumeText(text, jobDescription);
  return ok({ ...analysis, characters: text.length });
}

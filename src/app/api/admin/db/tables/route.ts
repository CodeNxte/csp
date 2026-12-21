import { prisma } from "@/server/db";
import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { fail, forbidden, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

const MODELS = [
  "User", "Skill", "RefreshToken", "PasswordReset", "Resume", "ResumeSnapshot",
  "AptitudeQuestion", "XpEvent", "Payment", "Subscription", "Invoice",
  "BillingWebhookEvent", "ContentHistory", "Notification", "OtpVerification", "Referral",
  "UserPerformance", "AssessmentAttempt", "UserActivity",
  "VocabularyWord", "VocabularyProgress", "SkillQuestion", "DailyChallenge", "ChallengeAttempt",
  "AuditLog", "AppConfig", "CareerTarget", "UserSkill",
   "ResumeInterview", "MockInterview", "InterviewQuestion", "RoleCatalog",
   "SkillTestSession", "Roadmap", "ResumeSkillAnalysis", "AptitudeProgress", "BadgeUnlock",
   "Achievement", "AptitudeTopicCategory", "AptitudeTopic", "AptitudeTopicLevel",
   "VoiceSession", "SpeedDrill", "SpeakingScenario",
   "EmailTemplate", "NotificationTemplate", "EmailDelivery",
   "ResumeTemplateRegistry", "ResumeTemplateVersion",
];

function groupFor(m: string): string {
  if (["User", "RefreshToken", "PasswordReset", "UserPerformance", "UserActivity", "AssessmentAttempt", "CareerTarget", "BadgeUnlock", "AptitudeProgress", "ChallengeAttempt", "SkillTestSession", "MockInterview", "ResumeInterview", "ResumeSkillAnalysis", "Notification", "Referral", "OtpVerification", "UserSkill", "Skill"].includes(m)) return "Users";
  if (["Resume", "ContentHistory", "Roadmap", "ResumeSnapshot", "ResumeTemplateRegistry", "ResumeTemplateVersion"].includes(m)) return "User Content";
  if (["Payment", "Subscription", "Invoice", "BillingWebhookEvent"].includes(m)) return "Billing";
  if (["AuditLog", "AppConfig", "EmailTemplate", "NotificationTemplate", "EmailDelivery"].includes(m)) return "System";
  return "App Data";
}

/** GET /api/admin/db/tables - every model + live counts (admin/super_admin). */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
     
    const client = prisma as unknown as Record<string, { count: () => Promise<number> } | undefined>;
    const counts = await Promise.all(
      MODELS.map(async (m) => {
        try {
          const delegateKey = m.charAt(0).toLowerCase() + m.slice(1);
          const d = client[delegateKey];
          return d ? await d.count() : 0;
        } catch {
          return 0;
        }
      }),
    );
    const order: Record<string, number> = { Users: 0, "User Content": 1, "App Data": 2, Jobs: 3, Billing: 4, System: 5 };
    const tables = MODELS.map((m, i) => ({
      name: m,
      label: m.replace(/([A-Z])/g, " $1").trim(),
      group: groupFor(m),
      count: counts[i],
    })).sort((a, b) => (order[a.group] ?? 9) - (order[b.group] ?? 9) || a.name.localeCompare(b.name));
    return ok(tables);
  } catch (e) {
    return prismaError(e);
  }
}

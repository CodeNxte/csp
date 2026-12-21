import "server-only";

import { prisma } from "@/server/db";
import { sendEmail } from "@/lib/email";
import { renderDefaultEmailTemplate } from "@/lib/email-template-definitions";
import { env } from "@/lib/env";
import { BADGES } from "@/lib/game";

/**
 * CareerSphereAI - Notification Mailer Service (server-side).
 *
 * Single integration point between domain events and the transactional email
 * pipeline. Every function:
 *   1. Loads its own data (caller passes identifiers, not hydrated objects).
 *   2. Renders the matching default template in-memory (pure fallback) and
 *      hands it to `sendEmail` together with the `templateKey` + variables so
 *      an admin-edited EmailTemplate row always wins when present.
 *   3. Never throws - returns `true`/`false` so event triggers can be fired
 *      fire-and-forget (`void`) without risking the primary user flow.
 *
 * All emails reuse the canonical Editorial Luxury wrapper defined in
 * `src/lib/email-template-definitions.ts` (#f4f6fb page, 540px white card,
 * CareerSphereAI header, #4f46e5 CTA, #fafbfe footer).
 */

/** Absolute base URL for every CTA link (trailing slash stripped). */
const APP_URL = env.clientUrl.replace(/\/+$/, "");

/** The 4 Career Score pillars, already rounded for display. */
export interface CareerCardPillars {
  skillScore: number;
  resumeScore: number;
  communicationScore: number;
  aptitudeScore: number;
}

/** Grade tier shared with the on-screen ShareCardModal (`getGradeLabel`). */
export function careerGradeLabel(score: number): string {
  if (score >= 80) return "Elite Performer";
  if (score >= 65) return "Career Ready";
  if (score >= 50) return "Rising Talent";
  return "Foundation Tier";
}

/** Percentile band shared with the on-screen ShareCardModal (`getPercentile`). */
export function careerPercentile(score: number): string {
  if (score >= 80) return "Top 5%";
  if (score >= 65) return "Top 20%";
  if (score >= 50) return "Top 40%";
  return "Top 70%";
}

/** Two uppercase initials for the card avatar (email-safe, no external images). */
function initialsOf(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

const clampScore = (n: number) => Math.max(0, Math.min(100, Math.round(n || 0)));

/**
 * Render the Shared Career Card as an email-safe HTML table block.
 * Mirrors the on-screen ShareCardModal design (navy #0B1B4D card, initials
 * avatar, big score, grade label, percentile, 4-pillar metric grid) using
 * only inline styles + table layout so it survives Gmail/Outlook rendering.
 */
export function buildCareerCardHtml(args: {
  name: string;
  targetRole: string;
  careerScore: number;
  rank?: number | null;
  pillars: CareerCardPillars;
}): string {
  const score = clampScore(args.careerScore);
  const grade = careerGradeLabel(score);
  const percentile = careerPercentile(score);
  const initials = initialsOf(args.name || "CareerSphereAI Candidate");
  const rankRow = args.rank
    ? `<tr><td align="center" style="padding-top:12px;"><span style="display:inline-block;background:rgba(255,255,255,0.12);color:#c7d2fe;font-size:11px;font-weight:bold;letter-spacing:1px;padding:5px 12px;border-radius:20px;">GLOBAL RANK&nbsp;&nbsp;#${args.rank}</span></td></tr>`
    : "";

  const pillarCell = (label: string, value: number, accent: string) => `
<td width="50%" align="center" style="background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.14);border-radius:8px;padding:12px 6px;">
<p style="font-size:10px;font-weight:bold;letter-spacing:1px;color:#94a3b8;margin:0 0 4px;">${label}</p>
<p style="font-size:19px;font-weight:bold;color:${accent};margin:0;">${clampScore(value)}</p>
</td>`;

  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0B1B4D;border-radius:16px;margin:24px 0;">
<tr><td style="padding:26px 22px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td align="center">
<table role="presentation" cellpadding="0" cellspacing="0"><tr><td align="center" style="width:58px;height:58px;background:#2563EB;border-radius:50%;font-size:20px;font-weight:bold;color:#ffffff;line-height:58px;">${initials}</td></tr></table>
<p style="font-size:17px;font-weight:bold;color:#ffffff;margin:12px 0 2px;">${args.name}</p>
<p style="font-size:12px;color:#94a3b8;margin:0 0 16px;">${args.targetRole || "Software Engineer"} · Career Readiness Card</p>
<p style="font-size:11px;font-weight:bold;letter-spacing:2px;color:#94a3b8;margin:0 0 4px;">CAREER SCORE</p>
<p style="font-size:46px;font-weight:bold;color:#ffffff;margin:0;line-height:1.1;">${score}<span style="font-size:18px;color:#94a3b8;">/100</span></p>
<p style="margin:12px 0 0;"><span style="display:inline-block;background:#2563EB;color:#ffffff;font-size:12px;font-weight:bold;padding:6px 14px;border-radius:20px;">${grade} · ${percentile}</span></p>
${rankRow}
</td></tr>
<tr><td style="padding-top:18px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:separate;border-spacing:6px 0;">
<tr>${pillarCell("SKILL", args.pillars.skillScore, "#60a5fa")}${pillarCell("RESUME ATS", args.pillars.resumeScore, "#a78bfa")}</tr>
<tr>${pillarCell("COMMUNICATION", args.pillars.communicationScore, "#60a5fa")}${pillarCell("APTITUDE", args.pillars.aptitudeScore, "#a78bfa")}</tr>
</table>
<p style="text-align:center;font-size:10px;color:#64748b;margin:14px 0 0;">Verified readiness snapshot · ${APP_URL.replace(/^https?:\/\//, "")}</p>
</td></tr>
</table>
</td></tr>
</table>`;
}

/** Minimal user projection every sender needs. */
interface MailUser {
  id: number;
  email: string;
  name: string;
  target_role: string | null;
  suspended: boolean;
  banned: boolean;
}

async function loadMailUser(userId: number): Promise<MailUser | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, name: true, target_role: true, suspended: true, banned: true },
  });
  return user && !user.suspended && !user.banned ? user : null;
}

/**
 * 1) Achievement Unlocked - instant event trigger.
 * Sends one email per newly unlocked badge with title, icon, description and XP.
 */
export async function sendAchievementUnlockedEmail(userId: number, badgeId: string): Promise<boolean> {
  try {
    const user = await loadMailUser(userId);
    if (!user) return false;

    const badge = BADGES.find((b) => b.id === badgeId);
    if (!badge) return false;

    // Admin-managed catalog row is the authoritative XP reward; static catalog is the fallback.
    const catalogRow = await prisma.achievement
      .findUnique({ where: { badgeId }, select: { xpReward: true } })
      .catch(() => null);
    const xpEarned = Math.max(0, catalogRow?.xpReward ?? badge.xpReward);

    const variables: Record<string, string> = {
      name: user.name,
      achievementTitle: badge.name,
      achievementIcon: badge.icon,
      achievementDescription: badge.description,
      xpEarned: String(xpEarned),
      achievementsUrl: `${APP_URL}/achievements`,
    };
    const rendered = renderDefaultEmailTemplate("achievement_unlocked", variables);

    return sendEmail({
      to: user.email,
      subject: rendered?.subject ?? `🏆 New Achievement Unlocked: ${badge.name}`,
      text: rendered?.text ?? "",
      html: rendered?.html ?? "",
      templateKey: "achievement_unlocked",
      variables,
      userId,
    });
  } catch (e) {
    console.error("[notification-mailer] achievement email failed:", e);
    return false;
  }
}

/**
 * 2) Leaderboard #1 Rank - instant rank-update trigger.
 * Called only when the user NEWLY claims #1 (guard lives in the trigger module).
 */
export async function sendLeaderboardRank1Email(userId: number, xp: number): Promise<boolean> {
  try {
    const user = await loadMailUser(userId);
    if (!user) return false;

    const variables: Record<string, string> = {
      name: user.name,
      xp: Math.max(0, Math.floor(xp)).toLocaleString("en-US"),
      leaderboardUrl: `${APP_URL}/leaderboard`,
    };
    const rendered = renderDefaultEmailTemplate("leaderboard_rank_1", variables);

    return sendEmail({
      to: user.email,
      subject: rendered?.subject ?? "👑 You are #1 on the CareerSphereAI Leaderboard!",
      text: rendered?.text ?? "",
      html: rendered?.html ?? "",
      templateKey: "leaderboard_rank_1",
      variables,
      userId,
    });
  } catch (e) {
    console.error("[notification-mailer] leaderboard #1 email failed:", e);
    return false;
  }
}

/**
 * 3) Career Score 90+ milestone - event trigger with once-per-high guard.
 * `previousMilestone` is the last emailed high score (null = first crossing).
 */
export async function sendCareerScoreMilestoneEmail(
  userId: number,
  score: number,
  pillars: CareerCardPillars,
  previousMilestone: number | null,
): Promise<boolean> {
  try {
    const user = await loadMailUser(userId);
    if (!user) return false;

    const [rankRow, _perfRow] = await Promise.all([
      // Global rank = number of eligible users strictly ahead (same ordering as
      // the leaderboard: XP desc, streak desc, earliest account first).
      prisma.user
        .findUnique({
          where: { id: userId },
          select: { xp: true, streak: true, created_at: true },
        })
        .then(async (self) => {
          if (!self) return null;
          const ahead = await prisma.user.count({
            where: {
              banned: false,
              suspended: false,
              OR: [
                { xp: { gt: self.xp } },
                { xp: self.xp, streak: { gt: self.streak } },
                { xp: self.xp, streak: self.streak, created_at: { lt: self.created_at } },
              ],
            },
          });
          return ahead + 1;
        })
        .catch(() => null),
      prisma.userPerformance.findUnique({
        where: { userId },
        select: { consistencyScore: true },
      }),
    ]);

    const cardHtml = buildCareerCardHtml({
      name: user.name,
      targetRole: user.target_role ?? "Software Engineer",
      careerScore: score,
      rank: rankRow && rankRow <= 3 ? rankRow : null,
      pillars,
    });

    const variables: Record<string, string> = {
      name: user.name,
      careerScore: String(clampScore(score)),
      gradeLabel: careerGradeLabel(score),
      percentile: careerPercentile(score),
      skillScore: String(clampScore(pillars.skillScore)),
      resumeScore: String(clampScore(pillars.resumeScore)),
      communicationScore: String(clampScore(pillars.communicationScore)),
      aptitudeScore: String(clampScore(pillars.aptitudeScore)),
      careerCardHtml: cardHtml,
      cardUrl: `${APP_URL}/career-score`,
    };
    const rendered = renderDefaultEmailTemplate("career_score_90", variables);

    const sent = await sendEmail({
      to: user.email,
      subject: rendered?.subject ?? `🌟 Elite Milestone: ${clampScore(score)}/100 Career Score on CareerSphereAI`,
      text: rendered?.text ?? "",
      html: rendered?.html ?? "",
      templateKey: "career_score_90",
      variables,
      userId,
    });

    // Record the emailed high ONLY on a successful send so the guard re-fires
    // on the next recalculation if the transport was temporarily down.
    if (sent) {
      await prisma.notification
        .create({
          data: {
            userId,
            type: "CAREER_SCORE_90_MILESTONE",
            title: `Career Score Milestone: ${clampScore(score)}`,
            message: `Elite 90+ Career Score email sent (previous milestone: ${previousMilestone ?? "none"}).`,
            read: true, // guard bookkeeping only - never surfaced as an unread toast
          },
        })
        .catch(() => null);
    }

    return sent;
  } catch (e) {
    console.error("[notification-mailer] career score milestone email failed:", e);
    return false;
  }
}

/** Weekly digest metrics produced by `src/lib/weekly-digest.ts`. */
export interface WeeklyDigestMetrics {
  weekRange: string;
  daysActive: number;
  xpEarned: number;
  skillTests: number;
  aptitudeTests: number;
  voiceSessions: number;
  interviewSessions: number;
  streak: number;
  summary: string;
}

/** 4) Friday Weekly Progress & Consistency Digest - scheduled weekly. */
export async function sendWeeklyProgressDigestEmail(
  userId: number,
  metrics: WeeklyDigestMetrics,
): Promise<boolean> {
  try {
    const user = await loadMailUser(userId);
    if (!user) return false;

    const variables: Record<string, string> = {
      name: user.name,
      weekRange: metrics.weekRange,
      daysActive: String(metrics.daysActive),
      xpEarned: metrics.xpEarned.toLocaleString("en-US"),
      skillTests: String(metrics.skillTests),
      aptitudeTests: String(metrics.aptitudeTests),
      voiceSessions: String(metrics.voiceSessions),
      interviewSessions: String(metrics.interviewSessions),
      streak: String(metrics.streak),
      streakSuffix: metrics.streak === 1 ? "" : "s",
      summary: metrics.summary,
      dashboardUrl: `${APP_URL}/dashboard`,
    };
    const rendered = renderDefaultEmailTemplate("weekly_friday_digest", variables);

    return sendEmail({
      to: user.email,
      subject: rendered?.subject ?? "📈 Your Weekly CareerSphereAI Progress Digest",
      text: rendered?.text ?? "",
      html: rendered?.html ?? "",
      templateKey: "weekly_friday_digest",
      variables,
      userId,
    });
  } catch (e) {
    console.error("[notification-mailer] weekly digest email failed:", e);
    return false;
  }
}

/** 5) Weekly Career Score + Shared Career Card - scheduled weekly. */
export async function sendWeeklyCareerCardEmail(
  userId: number,
  weekRange: string,
  scoreMovement: string,
): Promise<boolean> {
  try {
    const user = await loadMailUser(userId);
    if (!user) return false;

    // Authoritative 4-pillar snapshot (persists on first read if missing).
    const { getOrInitializePerformance } = await import("@/lib/career-score");
    const perf = await getOrInitializePerformance(userId);
    const pillars: CareerCardPillars = {
      skillScore: perf.skillScore ?? 0,
      resumeScore: perf.resumeScore ?? 0,
      communicationScore: perf.voiceScore ?? perf.grammarScore ?? 0,
      aptitudeScore: perf.aptitudeScore ?? 0,
    };
    const careerScore = perf.careerScore ?? perf.overallScore ?? 0;

    const variables: Record<string, string> = {
      name: user.name,
      weekRange,
      careerScore: String(clampScore(careerScore)),
      scoreMovement,
      gradeLabel: careerGradeLabel(careerScore),
      percentile: careerPercentile(careerScore),
      skillScore: String(clampScore(pillars.skillScore)),
      resumeScore: String(clampScore(pillars.resumeScore)),
      communicationScore: String(clampScore(pillars.communicationScore)),
      aptitudeScore: String(clampScore(pillars.aptitudeScore)),
      careerCardHtml: buildCareerCardHtml({
        name: user.name,
        targetRole: user.target_role ?? "Software Engineer",
        careerScore,
        rank: null,
        pillars,
      }),
      cardUrl: `${APP_URL}/career-score`,
    };
    const rendered = renderDefaultEmailTemplate("weekly_career_card", variables);

    return sendEmail({
      to: user.email,
      subject: rendered?.subject ?? `💳 Your Weekly Career Score: ${clampScore(careerScore)}/100`,
      text: rendered?.text ?? "",
      html: rendered?.html ?? "",
      templateKey: "weekly_career_card",
      variables,
      userId,
    });
  } catch (e) {
    console.error("[notification-mailer] weekly career card email failed:", e);
    return false;
  }
}

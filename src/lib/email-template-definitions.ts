export interface DefaultEmailTemplateDef {
  key: string;
  name: string;
  subject: string;
  bodyHtml: string;
  bodyText: string;
  description: string | null;
  variables: string[];
  status: string;
}

/**
 * The 8 canonical default email templates synchronized with the production database.
 * Used for database seeding, Data Management transfers, and fallback mail rendering.
 *
 * Shared visual system (Editorial Luxury email standard):
 * - `#f4f6fb` page background, 540px white card, `#e5e7f0` border, 16px radius
 * - Header: "C" badge (`#4f46e5`) + continuous brand name `CareerSphereAI` (AI in `#2563EB`)
 * - Eyebrow label `#2563EB`, headings `#182033`, body `#626d82`
 * - CTA button `bgcolor="#4f46e5"`, footer `#fafbfe` with `#edf0f6` top border
 */
export const DEFAULT_EMAIL_TEMPLATES: Record<string, DefaultEmailTemplateDef> = {
  otp_verification: {
    key: "otp_verification",
    name: "OTP Verification",
    subject: "Your CareerSphereAI verification code",
    bodyHtml: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6fb;padding:32px 12px;font-family:Arial,Helvetica,sans-serif;color:#182033;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:540px;background:#ffffff;border:1px solid #e5e7f0;border-radius:16px;overflow:hidden;">
<tr><td style="padding:25px 28px;border-bottom:1px solid #edf0f6;">
<span style="display:inline-block;background:#4f46e5;color:#ffffff;font-size:20px;font-weight:bold;padding:10px 13px;border-radius:10px;">C</span>
<span style="font-size:20px;font-weight:bold;margin-left:9px;">CareerSphere<span style="color:#2563EB;">AI</span></span>
<p style="margin:10px 0 0;color:#7b8498;font-size:11px;letter-spacing:1px;">YOUR AI-POWERED CAREER COMPANION</p>
</td></tr>
<tr><td style="padding:32px 28px;">
<p style="color:#2563EB;font-size:11px;font-weight:bold;letter-spacing:1.5px;">EMAIL VERIFICATION</p>
<h1 style="font-size:27px;line-height:1.3;margin:12px 0;color:#182033;">Let's verify it's you.</h1>
<p style="font-size:15px;line-height:1.8;color:#626d82;">Hi {{name}},</p>
<p style="font-size:15px;line-height:1.8;color:#626d82;">Welcome to CareerSphereAI! Use the verification code below to securely verify your account.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f6ff;border:1px solid #dfe3ff;border-radius:12px;margin:24px 0;">
<tr><td align="center" style="padding:24px 12px;">
<p style="font-size:11px;font-weight:bold;letter-spacing:2px;color:#737b91;margin:0 0 15px;">YOUR VERIFICATION CODE</p>
<p style="font-size:32px;font-weight:bold;letter-spacing:8px;color:#4338ca;margin:0;overflow-wrap:anywhere;"><strong>{{otp}}</strong></p>
<p style="font-size:12px;color:#737b91;margin:16px 0 0;">Enter this code on the verification screen.</p>
</td></tr></table>
<p style="font-size:13px;line-height:1.7;background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:13px;color:#92400e;">⏱ <strong>This code expires in {{expiresMinutes}} minutes.</strong><br>For your security, use it before it expires.</p>
<p style="font-size:13px;line-height:1.8;color:#626d82;margin-top:24px;"><strong>Keep your code private.</strong> Never share your verification code with anyone.</p>
<p style="font-size:13px;line-height:1.8;color:#7b8498;">If you did not request this code, you can safely ignore this email.</p>
</td></tr>
<tr><td align="center" style="background:#fafbfe;border-top:1px solid #edf0f6;padding:22px 20px;">
<p style="font-size:12px;color:#7b8498;margin:0;">Made for your next career milestone.</p>
<p style="font-size:12px;color:#9aa2b3;margin:9px 0 0;">© CareerSphereAI. All rights reserved.</p>
<p style="font-size:11px;color:#9aa2b3;margin:9px 0 0;">Automated security email · Please do not reply</p>
</td></tr>
</table>
</td></tr>
</table>`,
    bodyText: `CareerSphereAI - Email Verification

Hi {{name}},

Welcome to CareerSphereAI!

Your verification code is:

{{otp}}

This code expires in {{expiresMinutes}} minutes.

For your security, never share your verification code with anyone.

If you did not request this code, you can safely ignore this email.

Made for your next career milestone.
© CareerSphereAI. All rights reserved.`,
    description: null,
    variables: ["name", "otp", "expiresMinutes"],
    status: "active",
  },

  password_reset: {
    key: "password_reset",
    name: "Password Reset",
    subject: "Reset your CareerSphereAI password",
    bodyHtml: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6fb;padding:32px 12px;font-family:Arial,Helvetica,sans-serif;color:#182033;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:540px;background:#ffffff;border:1px solid #e5e7f0;border-radius:16px;overflow:hidden;">
<tr><td style="padding:25px 28px;border-bottom:1px solid #edf0f6;">
<span style="display:inline-block;background:#4f46e5;color:#ffffff;font-size:20px;font-weight:bold;padding:10px 13px;border-radius:10px;">C</span>
<span style="font-size:20px;font-weight:bold;margin-left:9px;">CareerSphere<span style="color:#2563EB;">AI</span></span>
<p style="margin:10px 0 0;color:#7b8498;font-size:11px;letter-spacing:1px;">YOUR AI-POWERED CAREER COMPANION</p>
</td></tr>
<tr><td style="padding:32px 28px;">
<p style="color:#2563EB;font-size:11px;font-weight:bold;letter-spacing:1.5px;">ACCOUNT SECURITY</p>
<h1 style="font-size:27px;line-height:1.3;margin:12px 0;color:#182033;">Reset your password.</h1>
<p style="font-size:15px;line-height:1.8;color:#626d82;">Hi {{name}},</p>
<p style="font-size:15px;line-height:1.8;color:#626d82;">We received a request to reset your CareerSphereAI account password. Click the button below to choose a new password and get back to your career journey.</p>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px auto;">
<tr><td align="center" bgcolor="#4f46e5" style="border-radius:9px;">
<a href="{{resetUrl}}" target="_blank" style="display:inline-block;padding:15px 30px;color:#ffffff;font-size:15px;font-weight:bold;text-decoration:none;border-radius:9px;">Reset My Password &rarr;</a>
</td></tr>
</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fffbeb;border:1px solid #fde68a;border-radius:9px;">
<tr><td style="padding:14px 16px;font-size:13px;line-height:1.8;color:#92400e;">
<strong>Security notice</strong><br>
This password reset link expires in <strong>1 hour</strong>. For your protection, request a new link if it expires.
</td></tr></table>
<p style="font-size:13px;line-height:1.8;color:#626d82;margin-top:24px;">If you didn't request a password reset, you can safely ignore this email. Your password will remain unchanged unless you complete the reset process.</p>
<p style="font-size:13px;line-height:1.8;color:#7b8498;">For your security, never share your password reset link with anyone.</p>
</td></tr>
<tr><td align="center" style="background:#fafbfe;border-top:1px solid #edf0f6;padding:22px 20px;">
<p style="font-size:12px;color:#7b8498;margin:0;">Made for your next career milestone.</p>
<p style="font-size:12px;color:#9aa2b3;margin:9px 0 0;">© CareerSphereAI. All rights reserved.</p>
<p style="font-size:11px;color:#9aa2b3;margin:9px 0 0;">Automated security email · Please do not reply</p>
</td></tr>
</table>
</td></tr>
</table>`,
    bodyText: `CareerSphereAI - Password Reset

Hi {{name}},

We received a request to reset your CareerSphereAI account password.

Reset your password using the link below:

{{resetUrl}}

This link expires in 1 hour.

If you didn't request a password reset, you can safely ignore this email. Your password will remain unchanged unless you complete the reset process.

For your security, never share your password reset link with anyone.

Made for your next career milestone.
© CareerSphereAI. All rights reserved.`,
    description: null,
    variables: ["name", "resetUrl"],
    status: "active",
  },

  banned_account_registration_attempt: {
    key: "banned_account_registration_attempt",
    name: "Banned Account Registration Attempt",
    subject: "Account Access Restricted",
    bodyHtml: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6fb;padding:32px 12px;font-family:Arial,Helvetica,sans-serif;color:#182033;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:540px;background:#ffffff;border:1px solid #e5e7f0;border-radius:16px;overflow:hidden;">
<tr><td style="padding:25px 28px;border-bottom:1px solid #edf0f6;">
<span style="display:inline-block;background:#4f46e5;color:#ffffff;font-size:20px;font-weight:bold;padding:10px 13px;border-radius:10px;">C</span>
<span style="font-size:20px;font-weight:bold;margin-left:9px;">CareerSphere<span style="color:#2563EB;">AI</span></span>
<p style="margin:10px 0 0;color:#7b8498;font-size:11px;letter-spacing:1px;">ACCOUNT SECURITY &amp; SUPPORT</p>
</td></tr>
<tr><td style="padding:32px 28px;">
<div style="display:inline-block;background:#fff1f2;color:#be123c;padding:7px 11px;border-radius:20px;font-size:11px;font-weight:bold;letter-spacing:1px;">REGISTRATION RESTRICTED</div>
<h1 style="font-size:26px;line-height:1.35;margin:20px 0 14px;color:#182033;">We couldn't complete your registration.</h1>
<p style="font-size:15px;line-height:1.8;color:#626d82;">Hello{{ name ? ', ' + name : '' }},</p>
<p style="font-size:15px;line-height:1.8;color:#626d82;">We are unable to proceed with your registration because the email address associated with this request is currently restricted from using CareerSphereAI.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fff7f7;border:1px solid #fecdd3;border-radius:10px;margin:22px 0;">
<tr><td style="padding:16px;font-size:13px;line-height:1.8;color:#881337;">
<strong>What does this mean?</strong><br/>
Registration cannot continue while this restriction remains in place. If you believe this decision is incorrect, our support team can help review your concern.
</td></tr></table>
<h2 style="font-size:17px;color:#182033;margin:26px 0 10px;">Need help?</h2>
<p style="font-size:14px;line-height:1.8;color:#626d82;">If you believe this restriction has been applied incorrectly, please contact our support team. Include a brief explanation of the issue so we can review your request.</p>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:22px 0;">
<tr><td align="center" bgcolor="#4f46e5" style="border-radius:9px;">
<a href="mailto:{{supportEmail}}" style="display:inline-block;padding:14px 24px;color:#ffffff;font-size:14px;font-weight:bold;text-decoration:none;border-radius:9px;">Contact Support</a>
</td></tr></table>
<p style="font-size:13px;line-height:1.8;color:#7b8498;">Support email: <a href="mailto:{{supportEmail}}" style="color:#2563EB;text-decoration:none;">{{supportEmail}}</a></p>
<p style="font-size:14px;line-height:1.8;color:#626d82;margin-top:24px;">Regards,<br/><strong style="color:#182033;">CareerSphereAI Support Team</strong></p>
</td></tr>
<tr><td align="center" style="background:#fafbfe;border-top:1px solid #edf0f6;padding:22px 20px;">
<p style="font-size:12px;color:#7b8498;margin:0;">Your career journey matters to us.</p>
<p style="font-size:12px;color:#9aa2b3;margin:9px 0 0;">© CareerSphereAI. All rights reserved.</p>
<p style="font-size:11px;color:#9aa2b3;margin:9px 0 0;">Automated notification · Please do not reply</p>
</td></tr>
</table>
</td></tr>
</table>`,
    bodyText: `CAREERSPHEREAI - REGISTRATION RESTRICTED

Hello{{ name ? ', ' + name : '' }},

We are unable to proceed with your registration because the email address associated with this request is currently restricted from using CareerSphereAI.

Registration cannot continue while this restriction remains in place.

If you believe this restriction has been applied incorrectly, please contact our support team at:

{{supportEmail}}

Please include a brief explanation of the issue so we can review your request.

Regards,
CareerSphereAI Support Team

Your career journey matters to us.
© CareerSphereAI. All rights reserved.`,
    description: null,
    variables: ["name", "email", "supportEmail"],
    status: "active",
  },

  // ── Automated & scheduled notification templates ──────────────────────────

  achievement_unlocked: {
    key: "achievement_unlocked",
    name: "Achievement Unlocked",
    subject: "🏆 New Achievement Unlocked: {{achievementTitle}}",
    bodyHtml: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6fb;padding:32px 12px;font-family:Arial,Helvetica,sans-serif;color:#182033;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:540px;background:#ffffff;border:1px solid #e5e7f0;border-radius:16px;overflow:hidden;">
<tr><td style="padding:25px 28px;border-bottom:1px solid #edf0f6;">
<span style="display:inline-block;background:#4f46e5;color:#ffffff;font-size:20px;font-weight:bold;padding:10px 13px;border-radius:10px;">C</span>
<span style="font-size:20px;font-weight:bold;margin-left:9px;">CareerSphere<span style="color:#2563EB;">AI</span></span>
<p style="margin:10px 0 0;color:#7b8498;font-size:11px;letter-spacing:1px;">YOUR AI-POWERED CAREER COMPANION</p>
</td></tr>
<tr><td style="padding:32px 28px;">
<p style="color:#2563EB;font-size:11px;font-weight:bold;letter-spacing:1.5px;">ACHIEVEMENT UNLOCKED</p>
<h1 style="font-size:27px;line-height:1.3;margin:12px 0;color:#182033;">Congratulations, {{name}}! 🎉</h1>
<p style="font-size:15px;line-height:1.8;color:#626d82;">You just unlocked a new achievement on CareerSphereAI. Every badge is a verified milestone on your career journey - keep the momentum going.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f6ff;border:1px solid #dfe3ff;border-radius:12px;margin:24px 0;">
<tr><td align="center" style="padding:26px 16px;">
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto 14px;"><tr><td align="center" style="width:64px;height:64px;background:#ffffff;border:2px solid #dfe3ff;border-radius:50%;font-size:30px;line-height:60px;">{{achievementIcon}}</td></tr></table>
<p style="font-size:20px;font-weight:bold;color:#182033;margin:0 0 6px;">{{achievementTitle}}</p>
<p style="font-size:14px;line-height:1.7;color:#626d82;margin:0;">{{achievementDescription}}</p>
<p style="margin:16px 0 0;"><span style="display:inline-block;background:#2563EB;color:#ffffff;font-size:13px;font-weight:bold;padding:7px 16px;border-radius:20px;">+{{xpEarned}} XP earned</span></p>
</td></tr></table>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:26px auto;">
<tr><td align="center" bgcolor="#4f46e5" style="border-radius:9px;">
<a href="{{achievementsUrl}}" target="_blank" style="display:inline-block;padding:15px 30px;color:#ffffff;font-size:15px;font-weight:bold;text-decoration:none;border-radius:9px;">View My Achievements &rarr;</a>
</td></tr>
</table>
<p style="font-size:13px;line-height:1.8;color:#7b8498;margin-top:22px;">Track every badge, streak, and XP reward from your Achievements dashboard.</p>
</td></tr>
<tr><td align="center" style="background:#fafbfe;border-top:1px solid #edf0f6;padding:22px 20px;">
<p style="font-size:12px;color:#7b8498;margin:0;">Made for your next career milestone.</p>
<p style="font-size:12px;color:#9aa2b3;margin:9px 0 0;">© CareerSphereAI. All rights reserved.</p>
<p style="font-size:11px;color:#9aa2b3;margin:9px 0 0;">Automated notification · Please do not reply</p>
</td></tr>
</table>
</td></tr>
</table>`,
    bodyText: `CareerSphereAI - Achievement Unlocked

Hi {{name}},

Congratulations! You just unlocked a new achievement on CareerSphereAI.

{{achievementIcon}} {{achievementTitle}}
{{achievementDescription}}

XP earned: +{{xpEarned}} XP

View your achievements: {{achievementsUrl}}

Made for your next career milestone.
© CareerSphereAI. All rights reserved.`,
    description: null,
    variables: ["name", "achievementTitle", "achievementIcon", "achievementDescription", "xpEarned", "achievementsUrl"],
    status: "active",
  },

  leaderboard_rank_1: {
    key: "leaderboard_rank_1",
    name: "Leaderboard #1 Rank",
    subject: "👑 You are #1 on the CareerSphereAI Leaderboard!",
    bodyHtml: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6fb;padding:32px 12px;font-family:Arial,Helvetica,sans-serif;color:#182033;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:540px;background:#ffffff;border:1px solid #e5e7f0;border-radius:16px;overflow:hidden;">
<tr><td style="padding:25px 28px;border-bottom:1px solid #edf0f6;">
<span style="display:inline-block;background:#4f46e5;color:#ffffff;font-size:20px;font-weight:bold;padding:10px 13px;border-radius:10px;">C</span>
<span style="font-size:20px;font-weight:bold;margin-left:9px;">CareerSphere<span style="color:#2563EB;">AI</span></span>
<p style="margin:10px 0 0;color:#7b8498;font-size:11px;letter-spacing:1px;">YOUR AI-POWERED CAREER COMPANION</p>
</td></tr>
<tr><td style="padding:32px 28px;">
<p style="color:#2563EB;font-size:11px;font-weight:bold;letter-spacing:1.5px;">LEADERBOARD MILESTONE</p>
<h1 style="font-size:27px;line-height:1.3;margin:12px 0;color:#182033;">Congratulations, {{name}}! 👑</h1>
<p style="font-size:15px;line-height:1.8;color:#626d82;"><strong>You achieved #1 on the CareerSphereAI Leaderboard!</strong> You are officially the top-ranked candidate in the global cohort - an elite milestone earned through consistent, verified practice.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:linear-gradient(135deg,#f5f6ff,#F1F5F9);border:1px solid #dfe3ff;border-radius:12px;margin:24px 0;">
<tr><td align="center" style="padding:26px 16px;">
<p style="font-size:11px;font-weight:bold;letter-spacing:2px;color:#737b91;margin:0 0 8px;">CURRENT GLOBAL RANK</p>
<p style="font-size:44px;font-weight:bold;color:#2563EB;margin:0;line-height:1.1;">#1</p>
<p style="font-size:15px;color:#626d82;margin:14px 0 0;">Total XP: <strong style="color:#182033;">{{xp}} XP</strong></p>
</td></tr></table>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:26px auto;">
<tr><td align="center" bgcolor="#4f46e5" style="border-radius:9px;">
<a href="{{leaderboardUrl}}" target="_blank" style="display:inline-block;padding:15px 30px;color:#ffffff;font-size:15px;font-weight:bold;text-decoration:none;border-radius:9px;">View the Leaderboard &rarr;</a>
</td></tr>
</table>
<p style="font-size:13px;line-height:1.8;color:#7b8498;margin-top:22px;">Defending the top spot takes consistency - keep completing tests and interviews to stay ahead of the cohort.</p>
</td></tr>
<tr><td align="center" style="background:#fafbfe;border-top:1px solid #edf0f6;padding:22px 20px;">
<p style="font-size:12px;color:#7b8498;margin:0;">Made for your next career milestone.</p>
<p style="font-size:12px;color:#9aa2b3;margin:9px 0 0;">© CareerSphereAI. All rights reserved.</p>
<p style="font-size:11px;color:#9aa2b3;margin:9px 0 0;">Automated notification · Please do not reply</p>
</td></tr>
</table>
</td></tr>
</table>`,
    bodyText: `CareerSphereAI - Leaderboard Milestone

Hi {{name}},

Congratulations! You achieved #1 on the CareerSphereAI Leaderboard!

You are officially the top-ranked candidate in the global cohort.

Current global rank: #1
Total XP: {{xp}} XP

View the leaderboard: {{leaderboardUrl}}

Made for your next career milestone.
© CareerSphereAI. All rights reserved.`,
    description: null,
    variables: ["name", "xp", "leaderboardUrl"],
    status: "active",
  },

  career_score_90: {
    key: "career_score_90",
    name: "Career Score 90+ Milestone",
    subject: "🌟 Elite Milestone: {{careerScore}}/100 Career Score on CareerSphereAI",
    bodyHtml: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6fb;padding:32px 12px;font-family:Arial,Helvetica,sans-serif;color:#182033;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:540px;background:#ffffff;border:1px solid #e5e7f0;border-radius:16px;overflow:hidden;">
<tr><td style="padding:25px 28px;border-bottom:1px solid #edf0f6;">
<span style="display:inline-block;background:#4f46e5;color:#ffffff;font-size:20px;font-weight:bold;padding:10px 13px;border-radius:10px;">C</span>
<span style="font-size:20px;font-weight:bold;margin-left:9px;">CareerSphere<span style="color:#2563EB;">AI</span></span>
<p style="margin:10px 0 0;color:#7b8498;font-size:11px;letter-spacing:1px;">YOUR AI-POWERED CAREER COMPANION</p>
</td></tr>
<tr><td style="padding:32px 28px;">
<p style="color:#2563EB;font-size:11px;font-weight:bold;letter-spacing:1.5px;">ELITE CAREER SCORE</p>
<h1 style="font-size:27px;line-height:1.3;margin:12px 0;color:#182033;">You are in the 90+ club, {{name}}! 🌟</h1>
<p style="font-size:15px;line-height:1.8;color:#626d82;">Your Career Score crossed <strong>90 out of 100</strong> - placing you among the most career-ready candidates on the platform. Recruiters look for this level of verified readiness.</p>
{{careerCardHtml}}
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:26px auto;">
<tr><td align="center" bgcolor="#4f46e5" style="border-radius:9px;">
<a href="{{cardUrl}}" target="_blank" style="display:inline-block;padding:15px 30px;color:#ffffff;font-size:15px;font-weight:bold;text-decoration:none;border-radius:9px;">View &amp; Share Your Career Card &rarr;</a>
</td></tr>
</table>
<p style="font-size:13px;line-height:1.8;color:#7b8498;margin-top:22px;">Your Shared Career Card is ready to download and share with recruiters - showcase it on LinkedIn or attach it to applications.</p>
</td></tr>
<tr><td align="center" style="background:#fafbfe;border-top:1px solid #edf0f6;padding:22px 20px;">
<p style="font-size:12px;color:#7b8498;margin:0;">Made for your next career milestone.</p>
<p style="font-size:12px;color:#9aa2b3;margin:9px 0 0;">© CareerSphereAI. All rights reserved.</p>
<p style="font-size:11px;color:#9aa2b3;margin:9px 0 0;">Automated notification · Please do not reply</p>
</td></tr>
</table>
</td></tr>
</table>`,
    bodyText: `CareerSphereAI - Elite Career Score Milestone

Hi {{name}},

Your Career Score crossed 90 out of 100 - placing you among the most career-ready candidates on the platform.

Career Score: {{careerScore}}/100 ({{gradeLabel}}, {{percentile}})
Skill Score: {{skillScore}}/100
Resume ATS Score: {{resumeScore}}/100
Communication Score: {{communicationScore}}/100
Aptitude Score: {{aptitudeScore}}/100

View and share your Career Card: {{cardUrl}}

Made for your next career milestone.
© CareerSphereAI. All rights reserved.`,
    description: null,
    variables: ["name", "careerScore", "gradeLabel", "percentile", "skillScore", "resumeScore", "communicationScore", "aptitudeScore", "careerCardHtml", "cardUrl"],
    status: "active",
  },

  weekly_friday_digest: {
    key: "weekly_friday_digest",
    name: "Weekly Progress Digest (Friday)",
    subject: "📈 Your Weekly CareerSphereAI Progress Digest",
    bodyHtml: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6fb;padding:32px 12px;font-family:Arial,Helvetica,sans-serif;color:#182033;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:540px;background:#ffffff;border:1px solid #e5e7f0;border-radius:16px;overflow:hidden;">
<tr><td style="padding:25px 28px;border-bottom:1px solid #edf0f6;">
<span style="display:inline-block;background:#4f46e5;color:#ffffff;font-size:20px;font-weight:bold;padding:10px 13px;border-radius:10px;">C</span>
<span style="font-size:20px;font-weight:bold;margin-left:9px;">CareerSphere<span style="color:#2563EB;">AI</span></span>
<p style="margin:10px 0 0;color:#7b8498;font-size:11px;letter-spacing:1px;">YOUR AI-POWERED CAREER COMPANION</p>
</td></tr>
<tr><td style="padding:32px 28px;">
<p style="color:#2563EB;font-size:11px;font-weight:bold;letter-spacing:1.5px;">WEEKLY PROGRESS DIGEST</p>
<h1 style="font-size:27px;line-height:1.3;margin:12px 0;color:#182033;">Your week in review, {{name}}.</h1>
<p style="font-size:15px;line-height:1.8;color:#626d82;">Here is everything you accomplished on CareerSphereAI between <strong>{{weekRange}}</strong>.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0;border-collapse:separate;border-spacing:6px 0;">
<tr>
<td width="50%" align="center" style="background:#f5f6ff;border:1px solid #dfe3ff;border-radius:10px;padding:16px 8px;">
<p style="font-size:11px;font-weight:bold;letter-spacing:1px;color:#737b91;margin:0 0 6px;">DAYS ACTIVE</p>
<p style="font-size:24px;font-weight:bold;color:#2563EB;margin:0;">{{daysActive}}</p>
</td>
<td width="50%" align="center" style="background:#f5f6ff;border:1px solid #dfe3ff;border-radius:10px;padding:16px 8px;">
<p style="font-size:11px;font-weight:bold;letter-spacing:1px;color:#737b91;margin:0 0 6px;">XP EARNED</p>
<p style="font-size:24px;font-weight:bold;color:#2563EB;margin:0;">+{{xpEarned}}</p>
</td>
</tr>
<tr>
<td width="50%" align="center" style="background:#F1F5F9;border:1px solid #e9dcfe;border-radius:10px;padding:16px 8px;">
<p style="font-size:11px;font-weight:bold;letter-spacing:1px;color:#737b91;margin:0 0 6px;">SKILL TESTS</p>
<p style="font-size:24px;font-weight:bold;color:#2563EB;margin:0;">{{skillTests}}</p>
</td>
<td width="50%" align="center" style="background:#F1F5F9;border:1px solid #e9dcfe;border-radius:10px;padding:16px 8px;">
<p style="font-size:11px;font-weight:bold;letter-spacing:1px;color:#737b91;margin:0 0 6px;">APTITUDE TESTS</p>
<p style="font-size:24px;font-weight:bold;color:#2563EB;margin:0;">{{aptitudeTests}}</p>
</td>
</tr>
<tr>
<td width="50%" align="center" style="background:#f5f6ff;border:1px solid #dfe3ff;border-radius:10px;padding:16px 8px;">
<p style="font-size:11px;font-weight:bold;letter-spacing:1px;color:#737b91;margin:0 0 6px;">VOICE PRACTICE</p>
<p style="font-size:24px;font-weight:bold;color:#2563EB;margin:0;">{{voiceSessions}}</p>
</td>
<td width="50%" align="center" style="background:#f5f6ff;border:1px solid #dfe3ff;border-radius:10px;padding:16px 8px;">
<p style="font-size:11px;font-weight:bold;letter-spacing:1px;color:#737b91;margin:0 0 6px;">AI INTERVIEWS</p>
<p style="font-size:24px;font-weight:bold;color:#2563EB;margin:0;">{{interviewSessions}}</p>
</td>
</tr>
</table>
<p style="font-size:13px;line-height:1.8;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:13px;color:#166534;">🔥 <strong>Current streak: {{streak}} day{{streakSuffix}}.</strong> {{summary}}</p>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:26px auto;">
<tr><td align="center" bgcolor="#4f46e5" style="border-radius:9px;">
<a href="{{dashboardUrl}}" target="_blank" style="display:inline-block;padding:15px 30px;color:#ffffff;font-size:15px;font-weight:bold;text-decoration:none;border-radius:9px;">Continue Your Streak &rarr;</a>
</td></tr>
</table>
<p style="font-size:13px;line-height:1.8;color:#7b8498;margin-top:22px;">Consistency compounds: candidates who practice weekly climb the leaderboard and raise their Career Score fastest.</p>
</td></tr>
<tr><td align="center" style="background:#fafbfe;border-top:1px solid #edf0f6;padding:22px 20px;">
<p style="font-size:12px;color:#7b8498;margin:0;">Made for your next career milestone.</p>
<p style="font-size:12px;color:#9aa2b3;margin:9px 0 0;">© CareerSphereAI. All rights reserved.</p>
<p style="font-size:11px;color:#9aa2b3;margin:9px 0 0;">Automated weekly digest · Please do not reply</p>
</td></tr>
</table>
</td></tr>
</table>`,
    bodyText: `CareerSphereAI - Weekly Progress Digest

Hi {{name}},

Here is everything you accomplished between {{weekRange}}.

Days active: {{daysActive}}
XP earned: +{{xpEarned}}
Skill tests attended: {{skillTests}}
Aptitude tests attended: {{aptitudeTests}}
Voice practice sessions: {{voiceSessions}}
AI interview sessions: {{interviewSessions}}

Current streak: {{streak}} day(s). {{summary}}

Continue your streak: {{dashboardUrl}}

Made for your next career milestone.
© CareerSphereAI. All rights reserved.`,
    description: null,
    variables: ["name", "weekRange", "daysActive", "xpEarned", "skillTests", "aptitudeTests", "voiceSessions", "interviewSessions", "streak", "streakSuffix", "summary", "dashboardUrl"],
    status: "active",
  },

  weekly_career_card: {
    key: "weekly_career_card",
    name: "Weekly Career Score + Career Card",
    subject: "💳 Your Weekly Career Score: {{careerScore}}/100",
    bodyHtml: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6fb;padding:32px 12px;font-family:Arial,Helvetica,sans-serif;color:#182033;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:540px;background:#ffffff;border:1px solid #e5e7f0;border-radius:16px;overflow:hidden;">
<tr><td style="padding:25px 28px;border-bottom:1px solid #edf0f6;">
<span style="display:inline-block;background:#4f46e5;color:#ffffff;font-size:20px;font-weight:bold;padding:10px 13px;border-radius:10px;">C</span>
<span style="font-size:20px;font-weight:bold;margin-left:9px;">CareerSphere<span style="color:#2563EB;">AI</span></span>
<p style="margin:10px 0 0;color:#7b8498;font-size:11px;letter-spacing:1px;">YOUR AI-POWERED CAREER COMPANION</p>
</td></tr>
<tr><td style="padding:32px 28px;">
<p style="color:#2563EB;font-size:11px;font-weight:bold;letter-spacing:1.5px;">WEEKLY CAREER SCORE</p>
<h1 style="font-size:27px;line-height:1.3;margin:12px 0;color:#182033;">Your career readiness, {{name}}.</h1>
<p style="font-size:15px;line-height:1.8;color:#626d82;">Here is your current Career Score snapshot for the week of <strong>{{weekRange}}</strong>. {{scoreMovement}}</p>
{{careerCardHtml}}
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:26px auto;">
<tr><td align="center" bgcolor="#4f46e5" style="border-radius:9px;">
<a href="{{cardUrl}}" target="_blank" style="display:inline-block;padding:15px 30px;color:#ffffff;font-size:15px;font-weight:bold;text-decoration:none;border-radius:9px;">View &amp; Share Your Career Card &rarr;</a>
</td></tr>
</table>
<p style="font-size:13px;line-height:1.8;color:#7b8498;margin-top:22px;">Your Shared Career Card renders your verified readiness snapshot - perfect for LinkedIn, portfolios, and applications.</p>
</td></tr>
<tr><td align="center" style="background:#fafbfe;border-top:1px solid #edf0f6;padding:22px 20px;">
<p style="font-size:12px;color:#7b8498;margin:0;">Made for your next career milestone.</p>
<p style="font-size:12px;color:#9aa2b3;margin:9px 0 0;">© CareerSphereAI. All rights reserved.</p>
<p style="font-size:11px;color:#9aa2b3;margin:9px 0 0;">Automated weekly digest · Please do not reply</p>
</td></tr>
</table>
</td></tr>
</table>`,
    bodyText: `CareerSphereAI - Weekly Career Score

Hi {{name}},

Your Career Score snapshot for the week of {{weekRange}}:

Career Score: {{careerScore}}/100 ({{gradeLabel}}, {{percentile}})
Skill Score: {{skillScore}}/100
Resume ATS Score: {{resumeScore}}/100
Communication Score: {{communicationScore}}/100
Aptitude Score: {{aptitudeScore}}/100

{{scoreMovement}}

View and share your Career Card: {{cardUrl}}

Made for your next career milestone.
© CareerSphereAI. All rights reserved.`,
    description: null,
    variables: ["name", "weekRange", "careerScore", "scoreMovement", "gradeLabel", "percentile", "skillScore", "resumeScore", "communicationScore", "aptitudeScore", "careerCardHtml", "cardUrl"],
    status: "active",
  },
};

export const DEFAULT_EMAIL_TEMPLATES_LIST = Object.values(DEFAULT_EMAIL_TEMPLATES);

/**
 * Interpolate `{{variable}}` placeholders safely within strings.
 */
export function substituteVariables(
  template: string,
  vars?: Record<string, string | number | null | undefined>,
): string {
  if (!vars) return template;
  return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (match, key: string) => {
    if (Object.prototype.hasOwnProperty.call(vars, key)) {
      const val = vars[key];
      return val !== null && val !== undefined ? String(val) : "";
    }
    return match;
  });
}

/**
 * Render a default email template with variables in-memory (pure, no DB dependency).
 */
export function renderDefaultEmailTemplate(
  key: string,
  variables?: Record<string, string | number | null | undefined>,
): { subject: string; html: string; text: string } | null {
  const def = DEFAULT_EMAIL_TEMPLATES[key];
  if (!def) return null;

  return {
    subject: substituteVariables(def.subject, variables),
    html: substituteVariables(def.bodyHtml, variables),
    text: substituteVariables(def.bodyText, variables),
  };
}

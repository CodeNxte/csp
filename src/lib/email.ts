import { prisma } from "@/server/db";
import { env } from "@/lib/env";

export interface SendEmailInput {
  to: string;
  subject: string;
  text: string;
  html?: string;
  userId?: number | null;
  templateKey?: string;
  variables?: Record<string, string | number | null | undefined>;
}

export interface SendEmailResult {
  sent: boolean;
  provider: string;
  error?: string;
}

/** Replace `{{name}}`-style placeholders with values from `variables`. */
export function applyVariables(
  value: string,
  variables?: Record<string, string | number | null | undefined>,
): string {
  if (!variables) return value;
  return value.replace(/\{\{\s*(\w+)\s*\}\}/g, (match, key: string) =>
    Object.prototype.hasOwnProperty.call(variables, key) && variables[key] != null
      ? String(variables[key])
      : match,
  );
}

export async function sendEmailWithResult(input: SendEmailInput): Promise<SendEmailResult> {
  let subject = input.subject;
  let text = input.text;
  let html = input.html ?? input.text;

  if (input.templateKey) {
    try {
      const tpl = await prisma.emailTemplate.findUnique({
        where: { key: input.templateKey, status: "active" },
      });
      if (tpl) {
        subject = applyVariables(tpl.subject, input.variables);
        html = applyVariables(tpl.bodyHtml, input.variables);
        if (tpl.bodyText) text = applyVariables(tpl.bodyText, input.variables);
      }
    } catch {
      /* active template missing/unavailable - fall back to caller-supplied content */
    }
  }

  const smtpConfigured = Boolean(env.smtp.host && env.smtp.user && env.smtp.pass);
  let sent = false;
  let errMsg: string | undefined;

  if (smtpConfigured) {
    try {
      const nodemailer = await import("nodemailer");
      const transporter = nodemailer.default.createTransport({
        host: env.smtp.host,
        port: env.smtp.port,
        secure: env.smtp.port === 465,
        auth: { user: env.smtp.user, pass: env.smtp.pass },
      });
      await transporter.sendMail({
        from: env.smtp.from,
        to: input.to,
        subject,
        text,
        html,
      });
      sent = true;
    } catch (e) {
      errMsg = e instanceof Error ? e.message : "SMTP send failed";
    }
  } else {
    sent = process.env.NODE_ENV !== "production";
    if (!sent) errMsg = "SMTP credentials not configured";
  }

  try {
    await prisma.emailDelivery.create({
      data: {
        userId: input.userId ?? null,
        toEmail: input.to,
        templateKey: input.templateKey ?? "transactional",
        subject,
        provider: smtpConfigured ? "smtp" : "preview",
        status: sent ? "sent" : "failed",
        error: errMsg ?? null,
        attempts: 1,
        sentAt: sent ? new Date() : null,
        lastAttemptAt: new Date(),
      },
    });
  } catch {
    /* best-effort ledger write */
  }

  return {
    sent,
    provider: smtpConfigured ? "smtp" : "preview",
    ...(errMsg ? { error: errMsg } : {}),
  };
}

export async function sendEmail(input: SendEmailInput): Promise<boolean> {
  const result = await sendEmailWithResult(input);
  return result.sent;
}

export function buildPasswordResetEmail(opts: { name: string; resetUrl: string }) {
  const firstName = opts.name.split(" ")[0] || "there";
  return {
    subject: "Reset your CareerSphereAI password",
    text: `Hi ${firstName},\n\nUse the link below to reset your CareerSphereAI password (valid for 1 hour):\n${opts.resetUrl}\n\nIf you did not request this, you can safely ignore this message.`,
    html: `<div style="font-family:'Playpen Sans',Arial,sans-serif;color:#111B55;max-width:560px;margin:0 auto;padding:24px;background:#F5F6FF;border-radius:16px;"><div style="background:#FFFFFF;padding:28px;border-radius:14px;border:1px solid #E1E5F5;"><h2 style="margin:0 0 12px;color:#111B55;">Reset your password</h2><p style="color:#68739B;line-height:1.6;">Hi ${firstName}, click the button below to choose a new password for your CareerSphereAI account. This link expires in 1 hour.</p><a href="${opts.resetUrl}" style="display:inline-block;margin:18px 0;padding:12px 24px;border-radius:999px;background:linear-gradient(135deg,#3185F6,#7138E8);color:#FFFFFF;font-weight:600;text-decoration:none;">Reset Password</a><p style="font-size:12px;color:#68739B;">If you didn't ask for a password reset, no action is needed.</p></div></div>`,
  };
}

export function buildOtpEmail(opts: { email: string; otp: string; type: string }) {
  const isReset = opts.type === "password_reset";
  const title = isReset ? "Your password reset code" : "Verify your CareerSphereAI email";
  return {
    subject: `${opts.otp} is your CareerSphereAI ${isReset ? "reset" : "verification"} code`,
    text: `${title}: ${opts.otp}\n\nThis code expires in 10 minutes. For your security, do not share it with anyone.`,
    html: `<div style="font-family:'Playpen Sans',Arial,sans-serif;color:#111B55;max-width:560px;margin:0 auto;padding:24px;background:#F5F6FF;border-radius:16px;"><div style="background:#FFFFFF;padding:28px;border-radius:14px;border:1px solid #E1E5F5;"><h2 style="margin:0 0 10px;color:#111B55;">${title}</h2><p style="color:#68739B;">Enter the 6-digit code below to continue:</p><div style="margin:18px 0;padding:16px;text-align:center;border-radius:12px;background:#F0EBFF;border:1px solid #E1E5F5;font-size:28px;font-weight:700;letter-spacing:8px;color:#7138E8;">${opts.otp}</div><p style="font-size:12px;color:#68739B;">This code expires in 10 minutes.</p></div></div>`,
  };
}

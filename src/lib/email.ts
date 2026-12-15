import "server-only";
import nodemailer from "nodemailer";
import { env } from "./env";
import { prisma } from "./db";
import { renderDefaultEmailTemplate } from "./email-templates";

/**
 * Email delivery - TypeScript port of the shared email service (Gmail via nodemailer).
 * When a `templateKey` is supplied, the admin-managed EmailTemplate row is the
 * single source of truth for subject/body (with `{{var}}` substitution from
 * `variables`) so /admin edits take effect; otherwise the caller-supplied
 * subject/text/html are used. Every send attempt (success or failure) is written
 * to EmailDelivery (best-effort) so the admin panel reflects real sends.
 * Best-effort overall: never throws; returns true/false. 8s timeout race like OTP flow.
 */
function transporter() {
  if (!env.email.user || !env.email.pass) return null;
  return nodemailer.createTransport({
    service: "gmail",
    auth: { user: env.email.user, pass: env.email.pass },
  });
}

/** Replace `{{name}}`-style placeholders with values from `variables` (unknown keys are left intact). */
export function applyVariables(value: string, variables?: Record<string, string>): string {
  if (!variables) return value;
  return value.replace(/\{\{\s*(\w+)\s*\}\}/g, (match, key: string) =>
    Object.prototype.hasOwnProperty.call(variables, key) ? variables[key] : match,
  );
}

export async function sendEmail(opts: {
  to: string;
  subject: string;
  text: string;
  html: string;
  templateKey?: string;
  variables?: Record<string, string>;
  userId?: number;
}): Promise<boolean> {
  let subject = opts.subject;
  let text = opts.text;
  let html = opts.html;
  if (opts.templateKey) {
    try {
      const tpl = await prisma.emailTemplate.findUnique({ where: { key: opts.templateKey, status: "active" } });
      if (tpl) {
        subject = applyVariables(tpl.subject, opts.variables);
        html = applyVariables(tpl.bodyHtml, opts.variables);
        if (tpl.bodyText) text = applyVariables(tpl.bodyText, opts.variables);
      }
    } catch {
      /* active template missing/unavailable - fall back to the caller-supplied content */
    }
  }

  let sent = false;
  let error: string | null = null;
  try {
    const t = transporter();
    if (t) {
      await t.sendMail({ from: env.email.from, to: opts.to, subject, text, html });
      sent = true;
    } else {
      error = "Gmail transport is not configured";
    }
  } catch (e) {
    error = (e as Error)?.message ?? String(e);
    console.error("[email] delivery failed", error);
  }

  try {
    await prisma.emailDelivery.create({
      data: {
        userId: opts.userId ?? null,
        toEmail: opts.to,
        templateKey: opts.templateKey ?? "",
        subject,
        provider: "gmail_smtp",
        status: sent ? "sent" : "failed",
        error: sent ? null : error,
        attempts: 1,
        sentAt: sent ? new Date() : null,
      },
    });
  } catch {
    /* best-effort: delivery logging must never break sending */
  }
  return sent;
}

export function buildOtpEmail(args: { name?: string; otp: string; type: string; expiresMinutes: number }) {
  const rendered = renderDefaultEmailTemplate("otp_verification", {
    name: args.name || "there",
    otp: args.otp,
    expiresMinutes: String(args.expiresMinutes),
  });
  if (rendered) return rendered;
  const greeting = args.name ? `Hi ${args.name},` : "Hi there,";
  const subject = "Your CareerSphereAI verification code";
  const text = `${greeting}\n\nYour verification code is ${args.otp}. It expires in ${args.expiresMinutes} minutes.\n\nIf you did not request this, ignore this email.`;
  const html = `<p>${greeting}</p><p>Your verification code is <strong>${args.otp}</strong>. It expires in ${args.expiresMinutes} minutes.</p><p>If you did not request this, ignore this email.</p>`;
  return { subject, text, html };
}

export function buildPasswordResetEmail(args: { name?: string; resetUrl: string }) {
  const rendered = renderDefaultEmailTemplate("password_reset", {
    name: args.name || "there",
    resetUrl: args.resetUrl,
  });
  if (rendered) return rendered;
  const greeting = args.name ? `Hi ${args.name},` : "Hi there,";
  const subject = "Reset your CareerSphereAI password";
  const text = `${greeting}\n\nReset your password here (valid 1 hour): ${args.resetUrl}\n\nIf you did not request this, ignore this email.`;
  const html = `<p>${greeting}</p><p><a href="${args.resetUrl}">Reset your password</a> (valid 1 hour).</p><p>If you did not request this, ignore this email.</p>`;
  return { subject, text, html };
}

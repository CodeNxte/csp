import crypto from "crypto";
import { prisma } from "@/lib/db";
import { sendEmail } from "@/lib/email";

export interface EmailCampaign {
  id: string;
  name: string;
  description?: string;
  templateKey: string;
  recipientType: string;
  recipientFilters?: Record<string, unknown>;
  scheduleType: string;
  scheduleConfig?: Record<string, unknown>;
  scheduledAt: string | null;
  nextRunAt?: string | null;
  batchSize?: number;
  maxRetries?: number;
  variables: Record<string, string>;
  status: string;
  sentCount: number;
  createdBy: number;
  createdAt: string;
  updatedAt: string;
}

const GRP = "email_campaigns";

export async function listCampaigns(): Promise<EmailCampaign[]> {
  const rows = await prisma.appConfig.findMany({ where: { grp: GRP } }).catch(() => []);
  return rows
    .map((r) => {
      try {
        return JSON.parse(r.value) as EmailCampaign;
      } catch {
        return null;
      }
    })
    .filter((c): c is EmailCampaign => Boolean(c));
}

export async function getCampaign(id: string): Promise<EmailCampaign | null> {
  const row = await prisma.appConfig.findUnique({ where: { key: `campaign:${id}` } }).catch(() => null);
  if (!row) return null;
  try {
    return JSON.parse(row.value) as EmailCampaign;
  } catch {
    return null;
  }
}

export async function createCampaign(
  data: {
    name: string;
    description?: string;
    templateKey: string;
    recipientType: string;
    recipientFilters?: Record<string, unknown>;
    scheduleType: string;
    scheduleConfig?: Record<string, unknown>;
    scheduledAt?: string | null;
    batchSize?: number;
    maxRetries?: number;
    variables?: Record<string, string>;
    status?: string;
  },
  adminId: number,
): Promise<EmailCampaign> {
  const id = crypto.randomBytes(6).toString("hex");
  const now = new Date().toISOString();
  const campaign: EmailCampaign = {
    id,
    name: data.name,
    description: data.description ?? "",
    templateKey: data.templateKey,
    recipientType: data.recipientType,
    recipientFilters: data.recipientFilters ?? {},
    scheduleType: data.scheduleType,
    scheduleConfig: data.scheduleConfig ?? {},
    scheduledAt: data.scheduledAt ?? null,
    nextRunAt: data.scheduledAt ?? null,
    batchSize: data.batchSize ?? 50,
    maxRetries: data.maxRetries ?? 3,
    variables: data.variables ?? {},
    status: data.status ?? "draft",
    sentCount: 0,
    createdBy: adminId,
    createdAt: now,
    updatedAt: now,
  };
  await prisma.appConfig.create({
    data: { key: `campaign:${id}`, value: JSON.stringify(campaign), label: campaign.name, grp: GRP },
  });
  return campaign;
}

export async function updateCampaign(id: string, patch: Partial<EmailCampaign>): Promise<EmailCampaign | null> {
  const existing = await getCampaign(id);
  if (!existing) return null;
  const updated: EmailCampaign = { ...existing, ...patch, id, updatedAt: new Date().toISOString() };
  await prisma.appConfig.update({
    where: { key: `campaign:${id}` },
    data: { value: JSON.stringify(updated), label: updated.name },
  });
  return updated;
}

export async function deleteCampaign(id: string): Promise<boolean> {
  await prisma.appConfig.delete({ where: { key: `campaign:${id}` } }).catch(() => null);
  return true;
}

export function isDue(campaign: EmailCampaign, nowOrIndex: Date | number = new Date()): boolean {
  const now = nowOrIndex instanceof Date ? nowOrIndex : new Date();
  const target = campaign.nextRunAt || campaign.scheduledAt;
  if (campaign.status !== "scheduled" || !target) return false;
  return new Date(target) <= now;
}

export async function previewCampaign(campaign: EmailCampaign) {
  const tpl = await prisma.emailTemplate.findUnique({ where: { key: campaign.templateKey } }).catch(() => null);
  const audienceCount = await prisma.user.count({ where: { banned: false } }).catch(() => 0);
  const html = tpl?.bodyHtml || `<p>${campaign.name}</p>`;
  const text = tpl?.bodyText || campaign.name;
  return {
    subject: tpl?.subject || campaign.name,
    bodyHtml: html,
    html,
    text,
    audienceCount,
    recipientCount: audienceCount,
  };
}

export async function executeCampaign(
  id: string,
  opts: { dryRun?: boolean; testEmail?: string | null } = {},
) {
  const campaign = await getCampaign(id);
  if (!campaign) {
    return {
      ok: false,
      error: "Campaign not found",
      sent: 0,
      failed: 1,
      total: 0,
      errors: ["Campaign not found"],
    };
  }
  const users = await prisma.user.findMany({ where: { banned: false }, take: 50, select: { id: true, email: true } });

  if (opts.dryRun) {
    return {
      ok: true,
      dryRun: true,
      audienceCount: users.length,
      total: users.length,
      sent: 0,
      failed: 0,
      errors: [] as string[],
    };
  }
  if (opts.testEmail) {
    await sendEmail({
      to: opts.testEmail,
      subject: `[Test] ${campaign.name}`,
      text: `Test preview for campaign ${campaign.name}`,
      templateKey: campaign.templateKey,
    });
    return {
      ok: true,
      testEmail: opts.testEmail,
      sent: 1,
      failed: 0,
      total: 1,
      errors: [] as string[],
    };
  }

  let sent = 0;
  let failed = 0;
  const errors: string[] = [];
  for (const u of users) {
    const res = await sendEmail({
      to: u.email,
      subject: campaign.name,
      text: `CareerSphereAI update: ${campaign.name}`,
      userId: u.id,
      templateKey: campaign.templateKey,
    });
    if (res.sent) sent += 1;
    else {
      failed += 1;
      if (res.error) errors.push(res.error);
    }
  }

  await updateCampaign(id, { status: "sent", sentCount: campaign.sentCount + sent });
  return { ok: true, sent, failed, total: users.length, audienceCount: users.length, errors };
}

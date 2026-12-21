import "server-only";

import { prisma } from "@/server/db";
import { applyVariables, sendEmail } from "@/lib/email";

/**
 * Email campaign service.
 *
 * Campaign definitions are stored as JSON in the existing `app_configs` table
 * (group "email_campaigns") so NO new table, column, index or migration is
 * required. Delivery rows are written once per recipient by `sendEmail` into
 * the existing `email_deliveries` table, which stays the single delivery truth
 * for the admin Delivery Log panel.
 *
 * SCHEDULING (verified in the repository): this project still has no scheduler
 * of its own - no cron dependency in package.json, no vercel.json crons block,
 * no instrumentation.ts and no queue - so `POST /api/admin/campaigns/due` is
 * the drain endpoint. An EXTERNAL cron must call it periodically with either a
 * full-admin session or `Authorization: Bearer $CRON_SECRET`. `executeCampaign`
 * sends synchronously inside that request and next.config.ts keeps request
 * handlers short, so the endpoint caps how many campaigns run per invocation and
 * a cron with a backlog calls it again rather than draining it in one request.
 * `computeNextRunAt` and `isDue` remain the durable schedule contract: the drain
 * only reads them, never writes them, so a deployment that never calls it simply
 * leaves schedules pending. `executeCampaign` additionally supports an immediate
 * admin-triggered send through `POST /api/admin/campaigns/:id/execute`.
 */

export type RecipientType = "all" | "role" | "status" | "plan" | "individual";
export type ScheduleType = "once" | "daily" | "weekly";
export type CampaignStatus = "draft" | "scheduled" | "running" | "completed" | "cancelled" | "failed";

export interface RecipientFilters {
  roles?: string[];
  statuses?: string[];
  planIds?: string[];
  targetRoles?: string[];
  userIds?: number[];
}

export interface ScheduleConfig {
  runAt?: string;
  timeOfDay?: string;
  daysOfWeek?: number[];
}

export interface CampaignDraft {
  name: string;
  description?: string;
  templateKey: string;
  variables?: Record<string, string>;
  recipientType: RecipientType;
  recipientFilters?: RecipientFilters;
  scheduleType: ScheduleType;
  scheduleConfig?: ScheduleConfig;
  status?: CampaignStatus;
  batchSize?: number;
  maxRetries?: number;
}

export interface EmailCampaign {
  id: string;
  name: string;
  description: string;
  templateKey: string;
  variables: Record<string, string>;
  recipientType: RecipientType;
  recipientFilters: RecipientFilters;
  scheduleType: ScheduleType;
  scheduleConfig: ScheduleConfig;
  status: CampaignStatus;
  maxRetries: number;
  batchSize: number;
  createdAt: string;
  updatedAt: string;
  createdBy: number;
  lastRunAt: string | null;
  nextRunAt: string | null;
  runCount: number;
  totalSent: number;
  totalFailed: number;
}

export interface CampaignRecipient {
  userId: number;
  email: string;
  name: string;
}

export interface ExecutionResult {
  success: boolean;
  sent: number;
  failed: number;
  total: number;
  errors: string[];
  deliveryIds: number[];
  dryRun: boolean;
}

export interface PreviewResult {
  subject: string;
  text: string;
  html: string;
  recipientCount: number;
}

const APP_CONFIG_GRP = "email_campaigns";
const KEY_PREFIX = "campaign_";
const MAX_BATCH = 200;
const MAX_RETRIES = 5;

/** In-process guard so two concurrent invocations cannot double-send. */
const activeExecutions = new Set<string>();

function configKey(id: string): string {
  return `${KEY_PREFIX}${id}`;
}

/** Strict address check. Whitespace is rejected, so CR/LF cannot pass. */
export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

/**
 * Strips control characters that are not tab or newline (defence in depth
 * against CR/LF injection into stored data) and caps the length.
 */
function clean(value: unknown, max: number, fallback = ""): string {
  if (typeof value !== "string") return fallback;
  return value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim().slice(0, max) || fallback;
}

function asCount(value: unknown, min: number, max: number, fallback: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(Math.max(Math.trunc(n), min), max);
}

const RECIPIENT_TYPES: RecipientType[] = ["all", "role", "status", "plan", "individual"];
const SCHEDULE_TYPES: ScheduleType[] = ["once", "daily", "weekly"];
const CAMPAIGN_STATUSES: CampaignStatus[] = ["draft", "scheduled", "running", "completed", "cancelled", "failed"];

function asRecipientType(value: unknown): RecipientType {
  const match = RECIPIENT_TYPES.find((t) => t === value);
  return match ?? "all";
}

function asScheduleType(value: unknown): ScheduleType {
  const match = SCHEDULE_TYPES.find((t) => t === value);
  return match ?? "once";
}

function asStatus(value: unknown): CampaignStatus {
  const match = CAMPAIGN_STATUSES.find((t) => t === value);
  return match ?? "draft";
}

function asStringList(value: unknown, max: number): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === "string" && v.trim().length > 0).slice(0, max);
}

function asUserIdList(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((v) => Number(v))
    .filter((v) => Number.isSafeInteger(v) && v > 0)
    .slice(0, 5000);
}

function asVariables(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(k)) continue;
    out[k] = clean(v, 2000);
  }
  return out;
}

function asRecipientFilters(value: unknown): RecipientFilters {
  if (!value || typeof value !== "object") return {};
  const v = value as Record<string, unknown>;
  return {
    roles: asStringList(v.roles, 20),
    statuses: asStringList(v.statuses, 10),
    planIds: asStringList(v.planIds, 20),
    targetRoles: asStringList(v.targetRoles, 20),
    userIds: asUserIdList(v.userIds),
  };
}

function asScheduleConfig(value: unknown): ScheduleConfig {
  if (!value || typeof value !== "object") return {};
  const v = value as Record<string, unknown>;
  const timeOfDay = clean(v.timeOfDay, 5);
  const runAt = clean(v.runAt, 40);
  const days = Array.isArray(v.daysOfWeek)
    ? v.daysOfWeek.map((d) => Number(d)).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6).slice(0, 7)
    : [];
  return {
    timeOfDay: timeOfDay || undefined,
    runAt: runAt || undefined,
    daysOfWeek: days.length ? days : undefined,
  };
}

function parseCampaign(value: string): EmailCampaign | null {
  try {
    const data = JSON.parse(value) as Record<string, unknown>;
    return {
      id: clean(data.id, 64),
      name: clean(data.name, 200),
      description: clean(data.description, 2000),
      templateKey: clean(data.templateKey, 120),
      variables: asVariables(data.variables),
      recipientType: asRecipientType(data.recipientType),
      recipientFilters: asRecipientFilters(data.recipientFilters),
      scheduleType: asScheduleType(data.scheduleType),
      scheduleConfig: asScheduleConfig(data.scheduleConfig),
      status: asStatus(data.status),
      maxRetries: asCount(data.maxRetries, 0, MAX_RETRIES, 3),
      batchSize: asCount(data.batchSize, 1, MAX_BATCH, 50),
      createdAt: clean(data.createdAt, 40),
      updatedAt: clean(data.updatedAt, 40),
      createdBy: asCount(data.createdBy, 0, Number.MAX_SAFE_INTEGER, 0),
      lastRunAt: typeof data.lastRunAt === "string" ? data.lastRunAt : null,
      nextRunAt: typeof data.nextRunAt === "string" ? data.nextRunAt : null,
      runCount: asCount(data.runCount, 0, Number.MAX_SAFE_INTEGER, 0),
      totalSent: asCount(data.totalSent, 0, Number.MAX_SAFE_INTEGER, 0),
      totalFailed: asCount(data.totalFailed, 0, Number.MAX_SAFE_INTEGER, 0),
    };
  } catch {
    return null;
  }
}

/** Read every campaign, oldest key first. Never throws. */
export async function listCampaigns(): Promise<EmailCampaign[]> {
  try {
    const rows = await prisma.appConfig.findMany({
      where: { grp: APP_CONFIG_GRP },
      orderBy: { key: "asc" },
    });
    const out: EmailCampaign[] = [];
    for (const row of rows) {
      if (!row.key.startsWith(KEY_PREFIX)) continue;
      const parsed = parseCampaign(row.value);
      if (parsed && parsed.id) out.push(parsed);
    }
    return out;
  } catch {
    return [];
  }
}

/** Read one campaign by id. Never throws. */
export async function getCampaign(id: string): Promise<EmailCampaign | null> {
  const safeId = clean(id, 64);
  if (!safeId) return null;
  try {
    const row = await prisma.appConfig.findUnique({
      where: { key: configKey(safeId) },
    });
    if (!row) return null;
    const parsed = parseCampaign(row.value);
    return parsed && parsed.id ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Sanitise and persist a new campaign. The caller (the API route) has already
 * enforced authorization; this only guarantees the stored shape is valid.
 */
export async function createCampaign(draft: CampaignDraft, createdBy: number): Promise<EmailCampaign> {
  const now = new Date().toISOString();
  const campaign = normalizeDraft(draft, {
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
    createdBy,
  });
  await prisma.appConfig.create({
    data: {
      key: configKey(campaign.id),
      grp: APP_CONFIG_GRP,
      label: clean(campaign.name, 200, "email campaign"),
      value: JSON.stringify(campaign),
    },
  });
  return campaign;
}

/** Apply a partial update. Recomputes nextRunAt from the stored schedule. */
export async function updateCampaign(id: string, patch: Partial<EmailCampaign>): Promise<EmailCampaign> {
  const safeId = clean(id, 64);
  const existing = await getCampaign(safeId);
  if (!existing) throw new Error("Campaign not found");
  const merged: EmailCampaign = {
    ...existing,
    ...patch,
    id: existing.id,
    createdAt: existing.createdAt,
    createdBy: existing.createdBy,
    updatedAt: new Date().toISOString(),
  };
  merged.nextRunAt = computeNextRunAt(merged);
  await prisma.appConfig.update({
    where: { key: configKey(safeId) },
    data: {
      value: JSON.stringify(merged),
      label: clean(merged.name, 200, "email campaign"),
    },
  });
  return merged;
}

/** Remove a campaign definition. Never throws. */
export async function deleteCampaign(id: string): Promise<boolean> {
  const safeId = clean(id, 64);
  if (!safeId) return false;
  try {
    await prisma.appConfig.delete({ where: { key: configKey(safeId) } });
    return true;
  } catch {
    return false;
  }
}

function normalizeDraft(
  draft: CampaignDraft,
  meta: { id: string; createdAt: string; updatedAt: string; createdBy: number },
): EmailCampaign {
  const scheduleConfig = asScheduleConfig(draft.scheduleConfig);
  const campaign: EmailCampaign = {
    id: meta.id,
    name: clean(draft.name, 200),
    description: clean(draft.description, 2000),
    templateKey: clean(draft.templateKey, 120),
    variables: asVariables(draft.variables),
    recipientType: asRecipientType(draft.recipientType),
    recipientFilters: asRecipientFilters(draft.recipientFilters),
    scheduleType: asScheduleType(draft.scheduleType),
    scheduleConfig,
    status: draft.status ?? (scheduleConfig.runAt ? "scheduled" : "draft"),
    maxRetries: asCount(draft.maxRetries, 0, MAX_RETRIES, 3),
    batchSize: asCount(draft.batchSize, 1, MAX_BATCH, 50),
    createdAt: meta.createdAt,
    updatedAt: meta.updatedAt,
    createdBy: meta.createdBy,
    lastRunAt: null,
    nextRunAt: null,
    runCount: 0,
    totalSent: 0,
    totalFailed: 0,
  };
  campaign.nextRunAt = computeNextRunAt(campaign);
  return campaign;
}

/**
 * Resolve the audience. Suspended users are excluded for the implicit
 * targeting modes; the "status" and "individual" modes are explicit admin
 * choices, so the filter they set is honoured exactly as given.
 */
export async function getCampaignRecipients(campaign: EmailCampaign): Promise<CampaignRecipient[]> {
  const filters = campaign.recipientFilters ?? {};
  const where: Record<string, unknown> = {};
  const allowSuspended = campaign.recipientType === "status" || campaign.recipientType === "individual";

  switch (campaign.recipientType) {
    case "all":
      where.suspended = false;
      where.verified = true;
      break;
    case "role":
      if (filters.roles?.length) where.role = { in: filters.roles };
      break;
    case "plan":
      if (filters.planIds?.length) where.planId = { in: filters.planIds };
      break;
    case "individual":
      if (!filters.userIds?.length) return [];
      where.id = { in: filters.userIds };
      break;
    case "status": {
      const or: Record<string, unknown>[] = [];
      for (const status of filters.statuses ?? []) {
        if (status === "active") or.push({ suspended: false, verified: true });
        if (status === "verified") or.push({ suspended: false, verified: true });
        if (status === "unverified") or.push({ suspended: false, verified: false });
        if (status === "suspended") or.push({ suspended: true });
      }
      if (or.length) where.OR = or;
      break;
    }
  }

  if (!allowSuspended) where.suspended = false;

  try {
    const users = await prisma.user.findMany({
      where,
      select: { id: true, email: true, name: true },
      orderBy: { id: "asc" },
    });
    return users.map((u) => ({
      userId: u.id,
      email: u.email,
      name: u.name || u.email.split("@")[0] || "there",
    }));
  } catch {
    return [];
  }
}

function utcMidnight(base: Date): Date {
  return new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate(), 0, 0, 0, 0));
}

function atUtcTime(base: Date, hours: number, minutes: number): Date {
  return new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate(), hours, minutes, 0, 0));
}

function parseTimeOfDay(value: string | undefined): { hours: number; minutes: number } | null {
  if (!value || !/^\d{1,2}:\d{2}$/.test(value)) return null;
  const [hours, minutes] = value.split(":").map((part) => Number(part));
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return { hours, minutes };
}

/**
 * Next fire time in UTC for a recurring schedule, or the stored instant for a
 * one-time campaign. Returns null when the schedule is incomplete.
 */
export function computeNextRunAt(campaign: EmailCampaign): string | null {
  if (campaign.scheduleType === "once") {
    const runAt = campaign.scheduleConfig.runAt;
    if (!runAt) return null;
    const parsed = new Date(runAt);
    if (Number.isNaN(parsed.getTime())) return null;
    return parsed.toISOString();
  }

  const time = parseTimeOfDay(campaign.scheduleConfig.timeOfDay);
  if (!time) return null;
  const now = new Date();

  if (campaign.scheduleType === "daily") {
    let candidate = atUtcTime(utcMidnight(now), time.hours, time.minutes);
    if (candidate.getTime() <= now.getTime()) {
      candidate = new Date(candidate.getTime() + 24 * 60 * 60 * 1000);
    }
    return candidate.toISOString();
  }

  if (campaign.scheduleType === "weekly") {
    const days = campaign.scheduleConfig.daysOfWeek ?? [];
    if (!days.length) return null;
    for (let offset = 0; offset <= 7; offset++) {
      const base = utcMidnight(now);
      base.setUTCDate(base.getUTCDate() + offset);
      if (!days.includes(base.getUTCDay())) continue;
      const candidate = atUtcTime(base, time.hours, time.minutes);
      if (candidate.getTime() > now.getTime()) return candidate.toISOString();
    }
    return null;
  }

  return null;
}

/** True when a scheduled campaign is due to run now. */
export function isDue(campaign: EmailCampaign): boolean {
  if (campaign.status !== "scheduled" && campaign.status !== "running") return false;
  if (!campaign.nextRunAt) return false;
  const due = new Date(campaign.nextRunAt);
  if (Number.isNaN(due.getTime())) return false;
  return due.getTime() <= Date.now();
}

/** Variables handed to the template for one recipient. */
function buildVariables(campaign: EmailCampaign, recipient: CampaignRecipient): Record<string, string> {
  return {
    name: recipient.name,
    email: recipient.email,
    ...(campaign.variables ?? {}),
  };
}

/**
 * Render the template for one representative recipient and count the audience.
 * Admin-only: the route is gated, so returning rendered HTML here is safe.
 */
export async function previewCampaign(campaign: EmailCampaign): Promise<PreviewResult> {
  const template = await prisma.emailTemplate.findUnique({
    where: { key: campaign.templateKey, status: "active" },
  });
  if (!template) {
    return { subject: "", text: "", html: "", recipientCount: 0 };
  }
  const recipients = await getCampaignRecipients(campaign);
  const sample = recipients[0] ?? { userId: 0, email: "", name: "there" };
  const variables = buildVariables(campaign, sample);
  return {
    subject: applyVariables(template.subject, variables),
    text: applyVariables(template.bodyText, variables),
    html: applyVariables(template.bodyHtml, variables),
    recipientCount: recipients.length,
  };
}

/**
 * Send the campaign now, or report the audience when dryRun is set.
 *
 * Reuses `sendEmail`, which renders the EmailTemplate and writes one
 * `email_deliveries` row per recipient. A per-campaign in-process guard plus a
 * status pre-check make an accidental double invocation a no-op rather than a
 * second blast. Recipient addresses and bodies are never logged.
 */
export async function executeCampaign(
  id: string,
  options: { dryRun?: boolean; testEmail?: string } = {},
): Promise<ExecutionResult> {
  const result: ExecutionResult = {
    success: false,
    sent: 0,
    failed: 0,
    total: 0,
    errors: [],
    deliveryIds: [],
    dryRun: Boolean(options.dryRun),
  };

  const campaign = await getCampaign(id);
  if (!campaign) {
    result.errors.push("Campaign not found");
    return result;
  }
  if (campaign.status === "cancelled") {
    result.errors.push("Campaign is cancelled");
    return result;
  }
  if (campaign.status === "completed") {
    result.errors.push("Campaign has already been sent");
    return result;
  }
  if (campaign.status === "running") {
    result.errors.push("Campaign is already running");
    return result;
  }

  const template = await prisma.emailTemplate.findUnique({
    where: { key: campaign.templateKey, status: "active" },
  });
  if (!template) {
    result.errors.push("Template not found or inactive");
    return result;
  }

  let recipients: CampaignRecipient[];
  const testEmail = clean(options.testEmail, 254);
  if (testEmail) {
    if (!isValidEmail(testEmail)) {
      result.errors.push("Test email address is not valid");
      return result;
    }
    recipients = [{ userId: 0, email: testEmail, name: "Test" }];
  } else {
    recipients = await getCampaignRecipients(campaign);
  }

  result.total = recipients.length;
  if (!recipients.length) {
    result.errors.push("No recipients match this campaign");
    return result;
  }

  if (result.dryRun) {
    result.success = true;
    return result;
  }

  if (activeExecutions.has(campaign.id)) {
    result.errors.push("Campaign is already running");
    return result;
  }
  activeExecutions.add(campaign.id);
  const startedAt = new Date();
  const sentRecipients: CampaignRecipient[] = [];

  try {
    const batchSize = Math.min(Math.max(campaign.batchSize || 50, 1), MAX_BATCH);
    for (let offset = 0; offset < recipients.length; offset += batchSize) {
      const batch = recipients.slice(offset, offset + batchSize);
      await Promise.all(
        batch.map(async (recipient) => {
          const ok = await sendToRecipient(campaign, recipient);
          if (ok) {
            result.sent += 1;
            sentRecipients.push(recipient);
          } else {
            result.failed += 1;
          }
        }),
      );
    }

    if (sentRecipients.length) {
      // Report the delivery rows this run created, so the panel links the one
      // delivery truth instead of inventing a second record.
      const rows = await prisma.emailDelivery.findMany({
        where: {
          templateKey: campaign.templateKey,
          toEmail: { in: sentRecipients.map((r) => r.email) },
          created_at: { gte: startedAt },
        },
        select: { id: true },
      });
      result.deliveryIds = rows.map((r) => r.id);
    }

    await finishRun(campaign, result);
    return result;
  } catch (e) {
    result.errors.push((e as Error)?.message ?? "Execution failed");
    return result;
  } finally {
    activeExecutions.delete(campaign.id);
  }
}

/** Send to one recipient with the campaign retry budget. Never logs the address. */
async function sendToRecipient(campaign: EmailCampaign, recipient: CampaignRecipient): Promise<boolean> {
  const attempts = Math.min(Math.max(campaign.maxRetries || 0, 0), MAX_RETRIES) + 1;
  const variables = buildVariables(campaign, recipient);
  for (let attempt = 1; attempt <= attempts; attempt++) {
    const ok = await sendEmail({
      to: recipient.email,
      subject: "",
      text: "",
      html: "",
      templateKey: campaign.templateKey,
      variables,
      userId: recipient.userId || undefined,
    });
    if (ok) return true;
  }
  return false;
}

/** Persist the run counters and schedule the next occurrence. */
async function finishRun(campaign: EmailCampaign, result: ExecutionResult): Promise<void> {
  const nextStatus: CampaignStatus =
    result.failed > 0 && result.sent === 0
      ? "failed"
      : campaign.scheduleType === "once"
        ? "completed"
        : "scheduled";
  await updateCampaign(campaign.id, {
    status: nextStatus,
    lastRunAt: new Date().toISOString(),
    runCount: campaign.runCount + 1,
    totalSent: campaign.totalSent + result.sent,
    totalFailed: campaign.totalFailed + result.failed,
  });
  result.success = result.sent > 0 && result.failed === 0;
}
import { z } from "zod";

/**
 * Server-side validation for campaign create and update requests.
 *
 * These schemas are the only trusted definition of a well-formed campaign.
 * Everything the admin panel submits is re-validated here on the server, so the
 * stored shape in app_configs is always valid regardless of the client.
 */

const RECIPIENT_TYPES = ["all", "role", "status", "plan", "individual"] as const;
const SCHEDULE_TYPES = ["once", "daily", "weekly"] as const;
const TARGET_STATUSES = ["active", "verified", "unverified", "suspended"] as const;

/** ISO instant that must be parseable and not in the past (5 minute grace). */
const runAtSchema = z
  .string()
  .max(40)
  .refine((value) => !Number.isNaN(new Date(value).getTime()), "Run time must be a valid date and time")
  .refine((value) => new Date(value).getTime() >= Date.now() - 5 * 60 * 1000, "Run time cannot be in the past");

/** HH:MM in UTC. Accepts 0:00 through 23:59. */
const timeOfDaySchema = z
  .string()
  .max(5)
  .regex(/^\d{1,2}:\d{2}$/, "Time of day must use HH:MM")
  .refine((value) => {
    const [hours, minutes] = value.split(":").map((part) => Number(part));
    return hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59;
  }, "Time of day must be between 00:00 and 23:59");

/** Template variable names, matching what sendEmail can substitute. */
const variablesSchema = z
  .record(z.string().max(120), z.string().max(2000))
  .refine(
    (value) => Object.keys(value).every((key) => /^[A-Za-z][A-Za-z0-9_]*$/.test(key)),
    "Variable names must be letters, digits and underscore only",
  );

export const campaignDraftSchema = z
  .object({
    name: z.string().trim().min(1, "Campaign name is required").max(200),
    description: z.string().trim().max(2000).optional(),
    templateKey: z
      .string()
      .trim()
      .min(1, "Template is required")
      .max(120)
      .regex(/^[\w\-.]+$/, "Template key may only contain letters, numbers, _ - and ."),
    variables: variablesSchema.optional(),
    recipientType: z.enum(RECIPIENT_TYPES),
    recipientFilters: z
      .object({
        roles: z.array(z.string().trim().max(40)).max(20).optional(),
        statuses: z.array(z.enum(TARGET_STATUSES)).max(10).optional(),
        planIds: z.array(z.string().trim().max(40)).max(20).optional(),
        targetRoles: z.array(z.string().trim().max(200)).max(20).optional(),
        userIds: z.array(z.coerce.number().int().positive()).max(5000).optional(),
      })
      .optional(),
    scheduleType: z.enum(SCHEDULE_TYPES),
    scheduleConfig: z.object({
      runAt: runAtSchema.optional(),
      timeOfDay: timeOfDaySchema.optional(),
      daysOfWeek: z.array(z.coerce.number().int().min(0).max(6)).max(7).optional(),
    }),
    batchSize: z.coerce.number().int().min(1).max(200).optional(),
    maxRetries: z.coerce.number().int().min(0).max(5).optional(),
    status: z.enum(["draft", "scheduled", "cancelled"]).optional(),
  })
  .superRefine((data, ctx) => {
    const config = data.scheduleConfig;
    if (data.scheduleType === "once" && !config.runAt) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["scheduleConfig", "runAt"],
        message: "A run time is required for a one-time campaign",
      });
    }
    if (data.scheduleType !== "once" && !config.timeOfDay) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["scheduleConfig", "timeOfDay"],
        message: "A time of day is required for a recurring campaign",
      });
    }
    if (data.scheduleType === "weekly" && !(config.daysOfWeek ?? []).length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["scheduleConfig", "daysOfWeek"],
        message: "Select at least one weekday, 0 is Sunday",
      });
    }
    if (data.recipientType === "individual" && !(data.recipientFilters?.userIds ?? []).length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["recipientFilters", "userIds"],
        message: "Select at least one user",
      });
    }
    if (data.scheduleType === "once" && data.status === "scheduled") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["status"],
        message: "A one-time campaign becomes scheduled when it has a run time",
      });
    }
  });

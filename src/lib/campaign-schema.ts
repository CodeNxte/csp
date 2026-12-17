import { z } from "zod";

export const campaignDraftSchema = z.object({
  name: z.string().trim().min(2).max(120),
  templateKey: z.string().trim().min(1).max(80),
  recipientType: z.enum(["all", "pro", "free", "inactive", "custom"]).default("all"),
  scheduleType: z.enum(["immediate", "scheduled", "recurring"]).default("immediate"),
  scheduledAt: z.string().optional().nullable(),
  variables: z.record(z.string(), z.string()).optional().default({}),
  status: z.enum(["draft", "scheduled", "sent", "cancelled"]).optional().default("draft"),
});

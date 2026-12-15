import { z } from "zod";

const relayEnvironmentSchema = z.object({
  GEMINI_API_KEY: z.string().trim().min(1),
  JWT_SECRET: z.string().min(32),
  LIVE_RELAY_ALLOWED_ORIGINS: z
    .string()
    .transform((value) => value.split(",").map((origin) => origin.trim()).filter(Boolean))
    .pipe(
      z.array(
        z.string().url().refine((value) => {
          const parsed = new URL(value);
          return parsed.origin === value;
        }, "Origins must not include a path"),
      ).min(1),
    ),
  VOICE_LIVE_MAX_SESSIONS: z.coerce.number().int().min(1).max(1000).default(50),
  VOICE_LIVE_MAX_PER_USER: z.coerce.number().int().min(1).max(100).default(2),
});

export function loadLiveRelayConfig(source = process.env) {
  const fallbackOrigin = source.ALLOWED_ORIGINS || process.env.ALLOWED_ORIGINS || "http://localhost:3000";
  const normalizedSource = {
    ...source,
    LIVE_RELAY_ALLOWED_ORIGINS:
      (typeof source.LIVE_RELAY_ALLOWED_ORIGINS === "string" && source.LIVE_RELAY_ALLOWED_ORIGINS.trim().length > 0)
        ? source.LIVE_RELAY_ALLOWED_ORIGINS
        : fallbackOrigin,
  };
  const parsed = relayEnvironmentSchema.safeParse(normalizedSource);
  if (!parsed.success) {
    const message = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid Gemini Live relay configuration: ${message}`);
  }

  const nodeEnv = source.NODE_ENV ?? process.env.NODE_ENV ?? "development";
  const origins = parsed.data.LIVE_RELAY_ALLOWED_ORIGINS;
  if (nodeEnv === "production") {
    const insecure = origins.filter((origin) => new URL(origin).protocol !== "https:");
    if (insecure.length > 0) {
      throw new Error(
        `Invalid Gemini Live relay configuration: LIVE_RELAY_ALLOWED_ORIGINS must use https in production (${insecure.join(", ")}).`,
      );
    }
  }

  return {
    apiKey: parsed.data.GEMINI_API_KEY,
    jwtSecret: parsed.data.JWT_SECRET,
    allowedOrigins: new Set(origins),
    maxSessionsTotal: parsed.data.VOICE_LIVE_MAX_SESSIONS,
    maxSessionsPerUser: parsed.data.VOICE_LIVE_MAX_PER_USER,
  };
}

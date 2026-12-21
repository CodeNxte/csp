import "server-only";
import { z } from "zod";
import { resolveDatabaseConfig } from "@/server/db/database-config";

const optionalNonEmptyString = (schema: z.ZodType<string>) =>
  z.preprocess((value) => (value === "" ? undefined : value), schema.optional());

const positiveInteger = (defaultValue: number, max: number) =>
  z.coerce.number().int().min(1).max(max).default(defaultValue);

const optionalPositiveInteger = (max: number) =>
  z.preprocess(
    (value) => (value === "" || value === undefined ? undefined : value),
    z.coerce.number().int().min(1).max(max).optional(),
  );

/**
 * Server-only environment validation.
 * Email: Gmail via nodemailer - GMAIL_USER + GMAIL_APP_PASSWORD.
 * Never import from Client Components.
 */
const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  CLIENT_URL: z.string().default("http://localhost:3000"),
  ALLOWED_ORIGINS: z.string().default("http://localhost:3000,http://localhost:5173"),
  AUTO_SEED: z.enum(["true", "false"]).default("false"),
  ENABLE_TESTING: z.enum(["true", "false"]).default("false"),

  // Resolved (and required) by resolveDatabaseConfig(); kept optional here so
  // development fallback and testing-database aliases follow one code path.
  DATABASE_URL: optionalNonEmptyString(z.string().trim().min(1)),
  DIRECT_URL: z.string().optional(),
  TEST_DB_URL: z.string().optional(),
  TEST_DATABASE_URL: z.string().optional(),
  TEST_DIRECT_URL: z.string().optional(),

  // Production must supply a real secret; development gets an explicit,
  // clearly-labelled fallback instead of silently re-parsing the whole env.
  JWT_SECRET: optionalNonEmptyString(
    z.string().min(32, "JWT_SECRET must be at least 32 characters"),
  ),
  JWT_EXPIRES_IN: z.string().default("15m"),
  JWT_REFRESH_EXPIRES_IN: z.string().default("7d"),

  QUESTION_GENERATION_MODEL: z.string().default("gpt-4o-mini:free"),
  GEMINI_MODEL: z.string().default("gemini-2.5-flash"),

  NEXT_PUBLIC_API_URL: z.string().default("http://localhost:3000"),
  NEXT_PUBLIC_APP_ENV: z.string().default("development"),
  NEXT_PUBLIC_APP_NAME: z.string().default("CareerSphereAI"),

  OCR_PDFTOPPM_BIN: z.string().default("pdftoppm"),
  OCR_TESSERACT_BIN: z.string().default("tesseract"),
  OCR_TESSERACT_LANG: z.string().default("eng"),
  OCR_DPI: positiveInteger(150, 600),
  OCR_MAX_PAGES: positiveInteger(8, 100),

  PUTER_AUTH_TOKEN: z.string().optional(),
  PUTER_LIVE_REQUESTS: z.enum(["true", "false"]).optional(),
  /** Explicit opt-in to Puter test_mode (synthetic filler responses). */
  AI_PUTER_TEST_MODE: z.enum(["true", "false"]).optional(),
  GEMINI_API_KEY: optionalNonEmptyString(z.string().trim().min(1)),
  NEXT_PUBLIC_LIVE_RELAY_URL: optionalNonEmptyString(
    z.string().url().refine((value) => {
      try {
        const url = new URL(value);
        return (
          (url.protocol === "wss:" ||
            (process.env.NODE_ENV !== "production" && url.protocol === "ws:")) &&
          url.pathname === "/api/voice/live-ws"
        );
      } catch {
        return false;
      }
    }, "Must be a websocket URL ending in /api/voice/live-ws"),
  ),
  VOICE_LIVE_MAX_SESSIONS: positiveInteger(50, 1000),
  VOICE_LIVE_MAX_PER_USER: positiveInteger(2, 100),
  LIVE_RELAY_ALLOWED_ORIGINS: z.string().optional(),

  API_RATE_LIMIT: optionalPositiveInteger(1_000_000),
  API_RATE_LIMIT_WINDOW_MS: optionalPositiveInteger(31_536_000_000),
  RATE_LIMIT_WINDOW_MS: positiveInteger(900_000, 31_536_000_000),
  RATE_LIMIT_MAX: positiveInteger(600, 1_000_000),
  AUTH_RATE_LIMIT: optionalPositiveInteger(1_000_000),
  AUTH_RATE_LIMIT_MAX: positiveInteger(20, 1_000_000),
  SIGNUP_RATE_LIMIT_MAX: positiveInteger(20, 1_000_000),
  OTP_RATE_LIMIT_MAX: positiveInteger(5, 1_000_000),
  AI_RATE_LIMIT: optionalPositiveInteger(1_000_000),
  AI_RATE_LIMIT_MAX: positiveInteger(100, 1_000_000),
  AI_RATE_LIMIT_WINDOW_MS: positiveInteger(900_000, 31_536_000_000),

  AI_QUOTA_RESUME: positiveInteger(10, 1_000_000),
  AI_QUOTA_INTERVIEW: positiveInteger(20, 1_000_000),
  AI_QUOTA_SKILL_ANALYSIS: positiveInteger(10, 1_000_000),
  AI_QUOTA_JOB_ANALYSIS: positiveInteger(10, 1_000_000),
  AI_QUOTA_MENTOR: positiveInteger(20, 1_000_000),

  MAX_FILE_SIZE: positiveInteger(10 * 1024 * 1024, 1024 * 1024 * 1024),
  UPLOAD_DIR: z.string().default("./uploads"),
  REDIS_URL: z.string().optional(),
  OTP_PEPPER: z.string().optional(),
  CRON_SECRET: z.string().optional(),

  FROM_EMAIL: z.string().default("noreply@careersphereai.com"),
  GMAIL_USER: z.string().optional(),
  GMAIL_APP_PASSWORD: z.string().optional(),

  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional(),
  SENTRY_DSN: z.string().optional(),
});

const nodeEnv = process.env.NODE_ENV ?? "development";
const isProduction = nodeEnv === "production";
const isBuildPhase = process.env.NEXT_PHASE === "phase-production-build";
const DEV_JWT_FALLBACK = "dev_only_secret_min_32_chars_long_xxxx";

type RawEnv = z.infer<typeof envSchema>;

function parseEnvironment(): { raw: RawEnv; ignoredInvalidKeys: string[] } {
  const parsed = envSchema.safeParse(process.env);
  if (parsed.success) return { raw: parsed.data, ignoredInvalidKeys: [] };

  const message = parsed.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("; ");

  // Production fails closed. Development ignores only the invalid keys and
  // keeps every other valid value (the old fallback re-parse discarded them).
  if (isProduction && !isBuildPhase) {
    throw new Error(`Invalid environment: ${message}`);
  }

  const ignoredInvalidKeys = [
    ...new Set(parsed.error.issues.map((issue) => String(issue.path[0] ?? ""))),
  ].filter(Boolean);
  const sanitized: NodeJS.ProcessEnv = { ...process.env };
  for (const key of ignoredInvalidKeys) delete sanitized[key];

  const retry = envSchema.safeParse(sanitized);
  if (!retry.success) {
    const retryMessage = retry.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment: ${retryMessage}`);
  }

  console.warn(`[env] Ignoring invalid variables in ${nodeEnv}: ${message}`);
  return { raw: retry.data, ignoredInvalidKeys };
}

const { raw, ignoredInvalidKeys } = parseEnvironment();

const usingDevJwtFallback = !raw.JWT_SECRET;
if (usingDevJwtFallback) {
  if (isProduction && !isBuildPhase) {
    throw new Error("JWT_SECRET is required in production and must be at least 32 characters.");
  }
  console.warn("[env] JWT_SECRET is not set; using the development-only fallback secret.");
}

const databaseConfig = resolveDatabaseConfig(process.env);
const isTestingDb = databaseConfig.isTestingDb;

export const env = {
  isProduction,
  isDevelopment: nodeEnv === "development",
  /** True when JWT signing uses the explicit development-only fallback. */
  usingDevJwtFallback,
  /** Variables dropped because validation failed (development/test only). */
  ignoredInvalidKeys,
  clientUrl: raw.CLIENT_URL,
  publicApiUrl: raw.NEXT_PUBLIC_API_URL,
  appEnv: raw.NEXT_PUBLIC_APP_ENV,
  appName: raw.NEXT_PUBLIC_APP_NAME,
  allowedOrigins: raw.ALLOWED_ORIGINS.split(",").map((s) => s.trim()).filter(Boolean),
  autoSeed: raw.AUTO_SEED === "true",
  isTestingDb,
  enableTesting: isTestingDb,
  databaseUrl: databaseConfig.databaseUrl,
  directUrl: databaseConfig.directUrl,
  rawDatabaseUrl: raw.DATABASE_URL,
  rawDirectUrl: raw.DIRECT_URL,
  testDbUrl: databaseConfig.testDatabaseUrl,
  testDirectUrl: raw.TEST_DIRECT_URL,
  geminiApiKey: raw.GEMINI_API_KEY,
  geminiModel: raw.GEMINI_MODEL,
  liveRelayUrl: raw.NEXT_PUBLIC_LIVE_RELAY_URL,
  voiceLive: {
    maxSessions: raw.VOICE_LIVE_MAX_SESSIONS,
    maxSessionsPerUser: raw.VOICE_LIVE_MAX_PER_USER,
  },
  jwtSecret: raw.JWT_SECRET ?? DEV_JWT_FALLBACK,
  jwt: {
    secret: raw.JWT_SECRET ?? DEV_JWT_FALLBACK,
    expiresIn: raw.JWT_EXPIRES_IN,
    refreshExpiresIn: raw.JWT_REFRESH_EXPIRES_IN,
  },
  smtp: {
    host: process.env.SMTP_HOST ?? (raw.GMAIL_USER && raw.GMAIL_APP_PASSWORD ? "smtp.gmail.com" : ""),
    port: Number(process.env.SMTP_PORT ?? "587"),
    user: process.env.SMTP_USER ?? raw.GMAIL_USER ?? "",
    pass: process.env.SMTP_PASS ?? raw.GMAIL_APP_PASSWORD ?? "",
    from: process.env.SMTP_FROM ?? raw.FROM_EMAIL,
  },
  ai: {
    geminiModel: raw.GEMINI_MODEL,
    questionGenerationModel: raw.QUESTION_GENERATION_MODEL || "gpt-4o-mini:free",
    puterAuthToken: raw.PUTER_AUTH_TOKEN,
    puterLiveRequests: raw.PUTER_LIVE_REQUESTS === "true",
    /** Puter test_mode (synthetic responses) is now an explicit opt-in. */
    puterTestMode: raw.AI_PUTER_TEST_MODE === "true",
    quotas: {
      resume: raw.AI_QUOTA_RESUME,
      interview: raw.AI_QUOTA_INTERVIEW,
      skillAnalysis: raw.AI_QUOTA_SKILL_ANALYSIS,
      jobAnalysis: raw.AI_QUOTA_JOB_ANALYSIS,
      mentor: raw.AI_QUOTA_MENTOR,
    },
  },
  ocr: {
    pdftoppmBin: raw.OCR_PDFTOPPM_BIN,
    tesseractBin: raw.OCR_TESSERACT_BIN,
    lang: raw.OCR_TESSERACT_LANG,
    dpi: raw.OCR_DPI,
    maxPages: raw.OCR_MAX_PAGES,
  },
  rateLimit: {
    windowMs: raw.API_RATE_LIMIT_WINDOW_MS ?? raw.RATE_LIMIT_WINDOW_MS,
    max: raw.API_RATE_LIMIT ?? raw.RATE_LIMIT_MAX,
    authMax: raw.AUTH_RATE_LIMIT ?? raw.AUTH_RATE_LIMIT_MAX,
    signupMax: raw.SIGNUP_RATE_LIMIT_MAX,
    otpMax: raw.OTP_RATE_LIMIT_MAX,
    aiMax: raw.AI_RATE_LIMIT ?? raw.AI_RATE_LIMIT_MAX,
    aiWindowMs: raw.AI_RATE_LIMIT_WINDOW_MS,
  },
  upload: { maxFileSize: raw.MAX_FILE_SIZE, dir: raw.UPLOAD_DIR },
  otp: { pepper: raw.OTP_PEPPER ?? "" },
  cron: { secret: raw.CRON_SECRET ?? "" },
  email: {
    from: raw.FROM_EMAIL,
    user: raw.GMAIL_USER,
    pass: raw.GMAIL_APP_PASSWORD,
  },
  razorpay: {
    keyId: raw.RAZORPAY_KEY_ID,
    keySecret: raw.RAZORPAY_KEY_SECRET,
    webhookSecret: raw.RAZORPAY_WEBHOOK_SECRET,
  },
  redisUrl: raw.REDIS_URL,
  sentryDsn: raw.SENTRY_DSN,
};

export type Env = typeof env;

const num = (v: string | undefined, fallback: number): number => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

const jwtSecret =
  process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 16
    ? process.env.JWT_SECRET
    : "careersphereai-dev-jwt-secret-change-in-production-32chars";

const usingDevJwtFallback = !process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16;

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  isProd: process.env.NODE_ENV === "production",
  isProduction: process.env.NODE_ENV === "production",
  clientUrl: process.env.CLIENT_URL || "http://localhost:3000",
  allowedOrigins: (process.env.ALLOWED_ORIGINS || "http://localhost:3000")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
  cronSecret: process.env.CRON_SECRET || "",
  cron: {
    secret: process.env.CRON_SECRET || "",
  },
  jwtSecret,
  usingDevJwtFallback,
  jwt: {
    secret: jwtSecret,
    expiresIn: process.env.JWT_EXPIRES_IN || "15m",
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d",
  },
  geminiApiKey: process.env.GEMINI_API_KEY || "",
  liveRelayUrl: process.env.NEXT_PUBLIC_LIVE_RELAY_URL || process.env.LIVE_RELAY_URL || "",
  ai: {
    geminiKey: process.env.GEMINI_API_KEY || "",
    geminiModel: process.env.GEMINI_MODEL || "gemini-2.5-flash",
    questionGenModel: process.env.QUESTION_GENERATION_MODEL || "gemini-2.5-flash",
    puterAuthToken: process.env.PUTER_AUTH_TOKEN || "",
    quotas: {
      mentor: num(process.env.AI_QUOTA_MENTOR, 5),
      resume: num(process.env.AI_QUOTA_RESUME, 3),
      interview: num(process.env.AI_QUOTA_INTERVIEW, 3),
      jobAnalysis: num(process.env.AI_QUOTA_JOB_ANALYSIS, 5),
      skillAnalysis: num(process.env.AI_QUOTA_SKILL_ANALYSIS, 10),
    },
  },
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID || "",
    keySecret: process.env.RAZORPAY_KEY_SECRET || "",
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || "",
  },
  smtp: {
    host: process.env.SMTP_HOST || "",
    port: num(process.env.SMTP_PORT, 587),
    user: process.env.SMTP_USER || process.env.GMAIL_USER || "",
    pass: process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD || "",
    from: process.env.FROM_EMAIL || "CareerSphereAI <noreply@careersphere.ai>",
  },
  email: {
    user: process.env.GMAIL_USER || "",
    appPassword: process.env.GMAIL_APP_PASSWORD || "",
    from: process.env.FROM_EMAIL || "CareerSphereAI <noreply@careersphere.ai>",
  },
  otpPepper: process.env.OTP_PEPPER || "careersphereai-otp-pepper",
  maxFileSize: num(process.env.MAX_FILE_SIZE, 10 * 1024 * 1024),
  upload: {
    maxFileSize: num(process.env.MAX_FILE_SIZE, 10 * 1024 * 1024),
  },
  enableTesting: process.env.ENABLE_TESTING === "true",
};

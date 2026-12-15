const nodeEnv = process.env.NODE_ENV ?? "development";
const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? process.env.APP_URL ?? "http://localhost:3000";

export const env = {
  NODE_ENV: nodeEnv,
  isProduction: nodeEnv === "production",
  DATABASE_URL: process.env.DATABASE_URL ?? "",
  JWT_SECRET: process.env.JWT_SECRET ?? "careersphere-dev-jwt-secret",
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET ?? "careersphere-dev-refresh-secret",
  usingDevJwtFallback: !process.env.JWT_SECRET,
  APP_URL: appUrl,
  clientUrl: appUrl,
  liveRelayUrl: process.env.LIVE_RELAY_URL ?? "",
  GEMINI_API_KEY: process.env.GEMINI_API_KEY ?? "",
  SMTP_HOST: process.env.SMTP_HOST ?? "",
  SMTP_PORT: Number(process.env.SMTP_PORT ?? "587"),
  SMTP_USER: process.env.SMTP_USER ?? "",
  SMTP_PASS: process.env.SMTP_PASS ?? "",
  SMTP_FROM: process.env.SMTP_FROM ?? "support@careersphere.ai",
  RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID ?? "",
  RAZORPAY_KEY_SECRET: process.env.RAZORPAY_KEY_SECRET ?? "",
  CRON_SECRET: process.env.CRON_SECRET ?? "",
  INTERNAL_AI_SECRET: process.env.INTERNAL_AI_SECRET ?? "",
  cron: {
    secret: process.env.CRON_SECRET ?? "",
  },
  upload: {
    maxFileSize: 10 * 1024 * 1024,
  },
  ai: {
    puterAuthToken: process.env.PUTER_AUTH_TOKEN ?? "",
    geminiApiKey: process.env.GEMINI_API_KEY ?? "",
    quotas: {
      mentor: 50,
      ats: 20,
      interview: 20,
    },
  },
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID ?? "",
    keySecret: process.env.RAZORPAY_KEY_SECRET ?? "",
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET ?? "",
    configured: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
  },
} as const;

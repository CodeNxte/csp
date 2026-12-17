import crypto from "crypto";
import { env } from "@/lib/env";

export function isInternalAiCall(req: Request): boolean {
  const token = req.headers.get("x-internal-ai-token")?.trim();
  if (!token || !env.jwtSecret) return false;
  const expected = crypto
    .createHmac("sha256", env.jwtSecret)
    .update("internal-ai-call")
    .digest("hex");
  const a = Buffer.from(token, "utf8");
  const b = Buffer.from(expected, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

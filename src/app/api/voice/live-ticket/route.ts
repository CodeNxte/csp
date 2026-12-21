import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { getSessionUser } from "@/server/auth/auth";
import { env } from "@/lib/env";
import { ok, prismaError, unauthorized } from "@/lib/api-response";

export const dynamic = "force-dynamic";

const RELAY_TICKET_AUDIENCE = "careersphereai-gemini-live";
const RELAY_TICKET_TTL_SECONDS = 60;

/** POST /api/voice/live-ticket - mint a single-use ticket for a live relay connection. */
export async function POST(req: Request) {
  try {
    const user = await getSessionUser(req);
    if (!user) return unauthorized();

    const ticket = jwt.sign(
      {
        userId: user.id,
        relayScope: "live",
        jti: crypto.randomUUID(),
      },
      env.jwt.secret,
      {
        audience: RELAY_TICKET_AUDIENCE,
        expiresIn: RELAY_TICKET_TTL_SECONDS,
      },
    );

    const appUrl = new URL(req.url);
    appUrl.protocol = appUrl.protocol === "https:" ? "wss:" : "ws:";
    appUrl.pathname = "/api/voice/live-ws";
    appUrl.search = "";
    appUrl.hash = "";

    const response = ok({
      ticket,
      relayUrl: env.liveRelayUrl ?? appUrl.toString(),
      expiresIn: RELAY_TICKET_TTL_SECONDS,
    });
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch (error) {
    return prismaError(error, { route: "/api/voice/live-ticket", method: "POST" });
  }
}

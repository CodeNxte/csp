// server.mjs
// CareerSphereAI — Unified Single-Backend Server
// Serves Next.js 16 App Router and the Gemini Live WebSocket relay on the same HTTP server and port.

import http from "node:http";
import net from "node:net";
import next from "next";
import { createLiveRelay } from "./server/live-relay.mjs";
import { loadLiveRelayConfig } from "./server/live-relay-config.mjs";

if (process.env.npm_lifecycle_event === "start") {
  process.env.NODE_ENV = process.env.NODE_ENV || "production";
}

const dev = process.env.NODE_ENV !== "production";
const hostname = process.env.HOSTNAME || "0.0.0.0";
const port = parseInt(process.env.PORT || "3000", 10);

async function probeLocalDatabase() {
  if (!process.env.DATABASE_URL) return;
  try {
    const parsed = new URL(process.env.DATABASE_URL);
    if (parsed.hostname !== "localhost" && parsed.hostname !== "127.0.0.1") return;
    const dbPort = parseInt(parsed.port || "5432", 10);
    const reachable = await new Promise((resolve) => {
      const sock = net.createConnection({ host: parsed.hostname, port: dbPort });
      const timer = setTimeout(() => {
        sock.destroy();
        resolve(false);
      }, 300);
      sock.once("connect", () => {
        clearTimeout(timer);
        sock.destroy();
        resolve(true);
      });
      sock.once("error", () => {
        clearTimeout(timer);
        sock.destroy();
        resolve(false);
      });
    });
    if (!reachable) {
      process.env.CS_DEMO_PREVIEW = "1";
      console.log("[CareerSphereAI] Local PostgreSQL not reachable; using sandbox preview store.");
    }
  } catch {
    // Ignore malformed URLs; let normal config handling decide
  }
}

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

async function main() {
  await probeLocalDatabase();
  console.log(`[CareerSphereAI] Booting unified backend in ${dev ? "development" : "production"} mode...`);
  await app.prepare();

  const server = http.createServer(async (req, res) => {
    try {
      await handle(req, res);
    } catch (err) {
      console.error("[CareerSphereAI] Request handling error:", err);
      if (!res.headersSent) {
        res.statusCode = 500;
        res.end("Internal Server Error");
      }
    }
  });

  // Embed the relay for local/full-Node deployments. Serverless deployments
  // must point the browser at a separately hosted relay instead.
  const liveRelayUrl = process.env.NEXT_PUBLIC_LIVE_RELAY_URL?.trim();
  const embeddedRelayConfigured = Boolean(
    process.env.GEMINI_API_KEY?.trim() && process.env.JWT_SECRET?.trim(),
  );
  const serverlessRuntime = Boolean(
    process.env.VERCEL ||
      process.env.AWS_LAMBDA_FUNCTION_NAME ||
      process.env.NETLIFY ||
      process.env.CF_PAGES,
  );

  // Voice is an optional feature. Only an explicit VOICE_LIVE_REQUIRED=true
  // turns a missing relay configuration into a fatal startup error; otherwise
  // the rest of the app (auth, dashboard, all non-voice APIs) boots normally.
  const voiceRequired = process.env.VOICE_LIVE_REQUIRED === "true";
  let liveRelay = null;
  if (liveRelayUrl) {
    console.log(`[CareerSphereAI] Voice mode: standalone relay (${liveRelayUrl}).`);
  } else if (serverlessRuntime) {
    // Serverless hosts cannot own a long-lived WebSocket upgrade listener;
    // GEMINI_API_KEY/JWT_SECRET may still be present for text AI and auth.
    if (voiceRequired) {
      throw new Error(
        "VOICE_LIVE_REQUIRED=true but NEXT_PUBLIC_LIVE_RELAY_URL is not set. " +
          "Serverless deployments must use a separately hosted relay.",
      );
    }
    console.warn(
      "[CareerSphereAI] Voice mode: disabled on serverless; set NEXT_PUBLIC_LIVE_RELAY_URL to the separately hosted relay to enable voice. All non-voice features are unaffected.",
    );
  } else if (embeddedRelayConfigured) {
    liveRelay = createLiveRelay({ server, ...loadLiveRelayConfig() });
    console.log("[CareerSphereAI] Voice mode: embedded relay enabled.");
  } else if (voiceRequired) {
    throw new Error(
      [
        "VOICE_LIVE_REQUIRED=true but no live relay is configured.",
        "Set NEXT_PUBLIC_LIVE_RELAY_URL to the separately hosted wss://.../api/voice/live-ws endpoint,",
        "or provide GEMINI_API_KEY and JWT_SECRET for the embedded relay.",
      ].join(" "),
    );
  } else {
    console.warn(
      [
        "[CareerSphereAI] Voice mode: disabled.",
        "Set NEXT_PUBLIC_LIVE_RELAY_URL (standalone relay) or GEMINI_API_KEY + JWT_SECRET (embedded relay) to enable voice.",
        "All non-voice features are unaffected.",
      ].join(" "),
    );
  }

  let shuttingDown = false;
  const gracefulShutdown = (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`[CareerSphereAI] ${signal} received, closing unified backend...`);

    const closeServer = () => {
      server.close(() => {
        console.log("[CareerSphereAI] Unified backend server closed.");
        process.exit(0);
      });
    };
    if (liveRelay) liveRelay.close(closeServer);
    else closeServer();

    // Force exit after 5 seconds if connections hang
    setTimeout(() => {
      console.warn("[CareerSphereAI] Forcing exit after timeout.");
      process.exit(0);
    }, 5000).unref?.();
  };

  process.on("SIGINT", () => gracefulShutdown("SIGINT"));
  process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));

  server.listen(port, hostname, () => {
    console.log(`> CareerSphereAI Unified Server listening on http://${hostname}:${port}`);
    console.log(`> App Router & API: http://${hostname}:${port}`);
    if (liveRelay) console.log(`> Voice Live relay: ws://${hostname}:${port}/api/voice/live-ws`);
  });
}

main().catch((err) => {
  console.error("[CareerSphereAI] Fatal error during startup:", err);
  process.exit(1);
});

// server/live-relay.mjs
// CareerSphereAI — Gemini Live WebSocket Relay (BidiGenerateContent, v1beta).
//
// The browser never holds the GEMINI_API_KEY or app JWT. It obtains a
// single-use ticket and opens a WebSocket at /api/voice/live-ws; this relay
// authenticates the upgrade, dials Google's v1beta BidiGenerateContent
// endpoint with the server-only key, and pipes every frame through untouched
// in both directions — so the client speaks the exact Google wire protocol
// (setup / realtimeInput / serverContent / setupComplete).
//
// Client → Google frames: setup, realtimeInput (audio/pcm 16 kHz), clientContent
// Google → Client frames: setupComplete, serverContent (transcripts + audio),
//                          error messages
//
// Replace of the retired local voice gateway (server/voice/*, sherpa-onnx).

import crypto from "node:crypto";
import { WebSocketServer, WebSocket } from "ws";
import jwt from "jsonwebtoken";

const GEMINI_LIVE_WS_HOST = "generativelanguage.googleapis.com";
const GEMINI_LIVE_WS_PATH =
  "/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent";

const RELAY_PATH = "/api/voice/live-ws";
const RELAY_TICKET_AUDIENCE = "careersphereai-gemini-live";
const MAX_MESSAGE_BYTES = 4 * 1024 * 1024; // JSON frames with base64 PCM stay small
const MAX_PENDING_FRAMES = 32; // frames buffered while the upstream handshake is in flight
const UPSTREAM_OPEN_TIMEOUT_MS = 10_000;

function log(...args) {
  console.log("[gemini-live-relay]", ...args);
}

/** Relay upgrades require a short-lived, single-use ticket minted by the app. */
function authenticateUpgrade(req, jwtSecret, consumedTickets) {
  let ticket = "";
  try {
    const url = new URL(req.url ?? "/", "http://localhost");
    ticket = url.searchParams.get("ticket") ?? "";
  } catch {
    return null;
  }
  if (!ticket) return null;
  try {
    const payload = jwt.verify(ticket, jwtSecret, { audience: RELAY_TICKET_AUDIENCE });
    const userId = Number(payload?.userId);
    const ticketId = payload?.jti;
    const expiresAt = Number(payload?.exp) * 1000;
    if (
      !Number.isSafeInteger(userId) ||
      userId <= 0 ||
      payload?.relayScope !== "live" ||
      typeof ticketId !== "string" ||
      !Number.isFinite(expiresAt) ||
      expiresAt <= Date.now()
    ) {
      return null;
    }

    for (const [id, expiry] of consumedTickets) {
      if (expiry <= Date.now()) consumedTickets.delete(id);
    }
    if (consumedTickets.has(ticketId)) return null;
    consumedTickets.set(ticketId, expiresAt);
    return { userId, email: String(payload?.email ?? "") };
  } catch {
    return null;
  }
}

/**
 * Create the relay. Attach exactly once to a persistent Node HTTP server.
 * Returns { wss, close() }.
 */
export function createLiveRelay({
  server,
  apiKey,
  jwtSecret,
  allowedOrigins = new Set(),
  maxSessionsTotal = 50,
  maxSessionsPerUser = 2,
} = {}) {
  if (!server) throw new Error("A Node HTTP server is required for the live relay.");
  if (!apiKey) throw new Error("GEMINI_API_KEY is required for the live relay.");
  if (!jwtSecret) throw new Error("JWT_SECRET is required for the live relay.");

  const wss = new WebSocketServer({ noServer: true, maxPayload: MAX_MESSAGE_BYTES });
  const sessions = new Map(); // downstream ws → { userId, upstream }
  const consumedTickets = new Map();
  let upstreamCounter = 0;

  const counts = () => {
    let total = 0;
    const perUser = new Map();
    for (const s of sessions.values()) {
      total += 1;
      perUser.set(s.userId, (perUser.get(s.userId) ?? 0) + 1);
    }
    return { total, perUser };
  };

  const closeDownstream = (ws, code, reason) => {
    try {
      ws.close(code, reason);
    } catch {
      try {
        ws.terminate();
      } catch {}
    }
  };

  const teardown = (downstream) => {
    const session = sessions.get(downstream);
    sessions.delete(downstream);
    if (session?.upstream) {
      const up = session.upstream;
      session.upstream = null;
      up.onclose = null;
      up.onerror = null;
      up.onmessage = null;
      try {
        up.close();
      } catch {}
    }
  };

  const handleUpgrade = (req, socket, head) => {
    let url;
    try {
      url = new URL(req.url ?? "/", "http://localhost");
    } catch {
      socket.destroy();
      return;
    }
    if (url.pathname !== RELAY_PATH) return; // not ours — ignore, other listeners may care

    const origin = req.headers?.origin;
    if (typeof origin !== "string" || !allowedOrigins.has(origin)) {
      socket.write("HTTP/1.1 403 Forbidden\r\n\r\n");
      socket.destroy();
      return;
    }

    const identity = authenticateUpgrade(req, jwtSecret, consumedTickets);
    if (!identity) {
      socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
      socket.destroy();
      return;
    }

    const { total, perUser } = counts();
    if (total >= maxSessionsTotal || (perUser.get(identity.userId) ?? 0) >= maxSessionsPerUser) {
      socket.write("HTTP/1.1 429 Too Many Requests\r\n\r\n");
      socket.destroy();
      return;
    }

    wss.handleUpgrade(req, socket, head, (downstream) => {
      attachSession(downstream, identity, apiKey);
    });
  };

  const attachSession = (downstream, identity, apiKey) => {
    const sessionId = `live-${crypto.randomUUID()}`;
    upstreamCounter += 1;
    const upstreamId = upstreamCounter;

    const keyHeader = encodeURIComponent(apiKey);
    const upstream = new WebSocket(
      `wss://${GEMINI_LIVE_WS_HOST}${GEMINI_LIVE_WS_PATH}?key=${keyHeader}`,
      { maxPayload: MAX_MESSAGE_BYTES, handshakeTimeout: UPSTREAM_OPEN_TIMEOUT_MS },
    );

    const session = { userId: identity.userId, upstream, sessionId };
    sessions.set(downstream, session);

    let upstreamReady = false;
    const pending = []; // frames queued while the upstream handshake is still in flight

    downstream.on("message", (data, isBinary) => {
      if (downstream.readyState !== WebSocket.OPEN) return;
      if (!upstreamReady || upstream.readyState !== WebSocket.OPEN) {
        // Browsers send BidiGenerateContent setup immediately on open — buffer it
        // (bounded) instead of dropping it, then flush when the upstream is ready.
        if (pending.length < MAX_PENDING_FRAMES) {
          pending.push({ data, isBinary });
        } else {
          log(`#${upstreamId} pending-frame limit exceeded; closing the downstream.`);
          closeDownstream(downstream, 1013, "upstream is still connecting; retry shortly");
          teardown(downstream);
        }
        return;
      }
      try {
        upstream.send(data, { binary: isBinary });
      } catch {
        closeDownstream(downstream, 1011, "upstream send failed");
      }
    });

    downstream.on("close", () => teardown(downstream));
    downstream.on("error", () => teardown(downstream));

    upstream.on("open", () => {
      upstreamReady = true;
      log(`#${upstreamId} session ${sessionId} open (user=${identity.userId}).`);
      for (const frame of pending.splice(0)) {
        try {
          upstream.send(frame.data, { binary: frame.isBinary });
        } catch {
          closeDownstream(downstream, 1011, "upstream send failed");
          return;
        }
      }
    });

    upstream.on("message", (data, isBinary) => {
      if (downstream.readyState !== WebSocket.OPEN) return;
      try {
        downstream.send(data, { binary: isBinary });
      } catch {
        teardown(downstream);
      }
    });

    upstream.on("close", (code, reason) => {
      log(`#${upstreamId} upstream closed (code=${code}).`);
      teardown(downstream);
      if (downstream.readyState === WebSocket.OPEN) {
        closeDownstream(downstream, code || 1000, reason?.toString?.() || "upstream closed");
      }
    });

    upstream.on("error", (err) => {
      log(`#${upstreamId} upstream error: ${err.message}`);
      teardown(downstream);
      if (downstream.readyState === WebSocket.OPEN) {
        closeDownstream(downstream, 1011, "upstream error");
      }
    });
  };

  // Register the upgrade listener (noServer mode → we handle /voice-ws style routing ourselves).
  server.on("upgrade", handleUpgrade);

  return {
    wss,
    close(cb) {
      server.off?.("upgrade", handleUpgrade);
      for (const [downstream] of sessions) {
        closeDownstream(downstream, 1001, "server shutting down");
        teardown(downstream);
      }
      wss.close(() => cb?.());
    },
  };
}

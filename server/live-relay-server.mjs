import "dotenv/config";
import http from "node:http";
import { createLiveRelay } from "./live-relay.mjs";
import { loadLiveRelayConfig } from "./live-relay-config.mjs";

const port = Number(process.env.LIVE_RELAY_PORT || process.env.PORT || 3010);
const hostname = process.env.LIVE_RELAY_HOST || "0.0.0.0";
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("LIVE_RELAY_PORT must be an integer between 1 and 65535.");
}

const server = http.createServer((req, res) => {
  if (req.method === "GET" && req.url === "/health") {
    res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
    res.end(JSON.stringify({ status: "ok", service: "gemini-live-relay" }));
    return;
  }
  res.writeHead(404);
  res.end();
});

const relay = createLiveRelay({ server, ...loadLiveRelayConfig() });
server.on("upgrade", (req, socket) => {
  try {
    if (new URL(req.url ?? "/", "http://localhost").pathname !== "/api/voice/live-ws") {
      socket.destroy();
    }
  } catch {
    socket.destroy();
  }
});

server.listen(port, hostname, () => {
  console.log(`[gemini-live-relay] Listening on http://${hostname}:${port}`);
});

let shuttingDown = false;
const shutdown = (signal) => {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`[gemini-live-relay] ${signal} received; closing relay.`);
  relay.close(() => {
    server.close(() => process.exit(0));
  });
  setTimeout(() => process.exit(1), 5000).unref?.();
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

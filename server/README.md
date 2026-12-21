# Isolated Real-Time WebSocket Relay Transport

This directory contains **only** the minimal Node.js WebSocket relay transport required for full-duplex Gemini Live streaming (`/api/voice/live-ws`).

- `live-relay.mjs`: Authenticates single-use relay tickets and proxies WebSocket frames between the browser and Google's `BidiGenerateContent` endpoint.
- `live-relay-config.mjs`: Validates relay origin, quota, and API key environment settings.
- `live-relay-server.mjs`: Standalone HTTP/WS entrypoint (`npm run relay:start`) used when deploying the Next.js app separately from the WebSocket relay.

All HTTP controllers, business logic, database access, and deterministic grammar rules (`src/server/voice/grammar-engine.mjs`) reside natively inside Next.js (`src/`).

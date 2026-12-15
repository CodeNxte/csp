# Voice Stack — Unified Gemini Live Engine (BidiGenerateContent v1beta)

All voice features in CareerSphereAI run on **one** engine: Gemini Live over a
WebSocket, using the locked `v1beta` BidiGenerateContent protocol.

## Architecture

```
Browser                                Node unified server (server.mjs, port 3000)
┌─────────────────────────────┐        ┌───────────────────────────────────────────┐
│ GeminiLiveVoiceEngine       │   ws   │ server/live-relay.mjs  /api/voice/live-ws │
│ mic capture (16 kHz PCM)    │◄──────►│ JWT auth on upgrade → dials Google WS:    │
│ 24 kHz playback scheduling  │        │ wss://generativelanguage.googleapis.com   │
│ setup/realtimeInput/audio   │        │ /ws/...BidiGenerateContent?key=<SECRET>   │
│ setupComplete gating        │        │ (frames piped through untouched)          │
└─────────────────────────────┘        └───────────────────────────────────────────┘
```

- The **browser never sees the API key**. The relay injects the server-only
  `GEMINI_API_KEY` and pipes every frame byte-for-byte in both directions, so
  the client speaks the exact Google wire protocol.
- Frames: `setup` → `setupComplete` (session gated on this, 6 s timeout →
  fallback) → `realtimeInput.audio` (`audio/pcm;rate=16000` base64) →
  `serverContent` (input/output transcriptions, `modelTurn` audio parts,
  `interrupted`, `turnComplete`).

## Model routing (1 Primary + 2 Fallbacks, automatic failover)

Registry: `src/lib/gemini-live/models.ts` — exactly 9 curated models. Every
task type gets a `[Primary, Fallback 1, Fallback 2]` chain; a session starts at
index 0 and walks the chain automatically on open error, timeout before
`setupComplete`, or error close codes (1006/1007/1008/1011). The user never has
to reconnect.

| Task type | Primary | Used by |
| --- | --- | --- |
| `VOICE_PRACTICE` | `gemini-3.1-flash-live-preview` | Voice Practice & general Live Call |
| `INTERVIEW_SESSION` | `gemini-2.5-flash-native-audio-preview-12-2025` | AI Mock Interviews & deep evaluation |
| `CAREER_COACHING` | `gemini-2.5-flash-exp-native-audio-thinking-dialog` | Analytical / Career Coaching live calls |
| `HIGH_STABILITY` | `gemini-2.5-flash-live-001` | Drills, pronunciation, one-shot TTS |

Users can override the primary in **Settings → AI Voice Settings** (9 curated
models only — there is deliberately no custom-model-ID option); the 2 automatic
fallbacks always remain behind it.

## User preferences (AI Voice Settings)

- Settings page tab **AI Voice Settings** (`src/features/system/SettingsPage/components/VoiceTab.tsx`):
  - **Sphere Voice**: Aoede (default), Kore, Puck, Charon, Fenrir, Leda, Orus,
    Zephyr — each with a live one-shot "Preview / Test Voice" button.
  - **Routing**: Smart Auto-Routing (recommended) or a preferred primary model.
  - Persisted in `localStorage` under `sphere_selected_voice` (plain voice
    name, default `"Aoede"`) plus `careersphere.voice.settings.v1` (routing
    preferences), and shared app state via `VoiceSettingsContext`.
- One-shot spoken playback (voice preview, read-aloud, word playback):
  `src/lib/gemini-live/gemini-tts-player.ts` opens a short-lived
  `HIGH_STABILITY` session, speaks the text, and closes.

## Feature wiring

| Feature | Task type | Files |
| --- | --- | --- |
| Live Speaking / Live Call | `VOICE_PRACTICE` | `VoicePractice/components/live/useLiveCall.ts` |
| AI Interview | `INTERVIEW_SESSION` | `InterviewStudio/components/video/useHandsFreeVoice.ts` |
| Career Coaching calls | `CAREER_COACHING` | (registered chain for coaching call surfaces) |
| Vocabulary / Speed Drill / Pronunciation | `HIGH_STABILITY` | `VoicePractice/Vocabulary/*`, `SpeedDrillRoadmap/*`, `src/lib/gemini-live/useVoiceAssessment.ts` |
| Speaking-mock recording | `HIGH_STABILITY` | `VoicePractice/components/speaking/RecordingView.tsx` |
| Read-aloud (any surface) | one-shot TTS | `src/lib/gemini-live/gemini-tts-player.ts` |

Pronunciation scoring runs **locally** (`src/lib/voice/pronunciation-matcher.ts`,
`pronunciation-evaluator.ts`, `transcript-validation.ts`) on the Gemini
input-transcription of each user utterance — no server ASR dependency.

## Deployment

- Requires `GEMINI_API_KEY` in `.env` (server-only). No model downloads —
  the old `models/` bootstrap (`npm run fetch:models`) is gone.
- Run as before: `npm run dev` / `npm run build && npm start` (unified server
  on port 3000, relay on the same port at `/api/voice/live-ws`).
- JWT auth on the relay upgrade (same tokens as the app). Concurrency limits:
  `VOICE_LIVE_MAX_SESSIONS` (50), `VOICE_LIVE_MAX_PER_USER` (2).
- Mic access requires HTTPS or localhost.

## Removed legacy stack

sherpa-onnx ASR/TTS, whisper.cpp fallback, Silero VAD (`@ricky0123/vad-web`),
the local voice gateway (`server/voice/`), browser `speechSynthesis`,
browser `SpeechRecognition`, and the old REST `/api/ai/tts` endpoint were all
deleted. Dependency leftovers were removed from `package.json`.

"use client";

/**
 * Shared microphone stream holder for the level-based practice flows
 * (Speed Drill levels & Vocabulary levels).
 *
 * Requirement: microphone permission is requested ONCE when the level starts
 * and the MediaStream stays alive for every card in the level — engine
 * sessions reuse it instead of re-calling getUserMedia (no repeated permission
 * prompts and no transient device-lock windows between attempts). The stream
 * is released when the level unmounts, handing the device back cleanly.
 *
 * The holder deliberately bypasses GeminiLiveVoiceEngine's own stream
 * lifecycle: engines constructed with `sharedStream` never stop its tracks.
 */

let sharedStream: MediaStream | null = null;
let acquiring: Promise<MediaStream> | null = null;

/** Transient device-lock errors worth a backoff retry (mirrors the engine). */
const TRANSIENT = /NotReadableError|TrackStartError|AbortError|OverconstrainedError/i;
const PERMANENT = /NotAllowedError|SecurityError|NotFoundError|DevicesNotFoundError/i;

/**
 * Acquire (or return the already-live) shared mic stream. Concurrent callers
 * share one acquisition promise. Frozen/ended streams are re-requested.
 */
export function acquireSharedMicStream(): Promise<MediaStream> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
    return Promise.reject(new Error("Microphone capture is not available in this browser."));
  }
  if (
    sharedStream &&
    sharedStream.getAudioTracks().some((t) => t.readyState === "live" && !t.muted)
  ) {
    return Promise.resolve(sharedStream);
  }
  if (sharedStream) {
    // Frozen/ended leftover: release and re-request.
    sharedStream.getTracks().forEach((t) => t.stop());
    sharedStream = null;
  }
  if (acquiring) return acquiring;

  acquiring = (async () => {
    const constraints: MediaStreamConstraints = {
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    };
    let lastErr: unknown = null;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      if (attempt > 0) {
        await new Promise((resolve) => setTimeout(resolve, 300 * attempt));
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        const tracks = stream.getAudioTracks();
        if (tracks.length > 0 && tracks.every((t) => t.readyState === "ended")) {
          stream.getTracks().forEach((t) => t.stop());
          lastErr = new Error("Microphone track ended immediately (frozen or locked device).");
          continue;
        }
        sharedStream = stream;
        return stream;
      } catch (err) {
        lastErr = err;
        const name = (err as { name?: string } | null)?.name ?? "";
        if (PERMANENT.test(name)) {
          break;
        }
        if (!TRANSIENT.test(name)) {
          break;
        }
      }
    }
    acquiring = null;
    throw lastErr instanceof Error ? lastErr : new Error("Could not access the microphone.");
  })();
  return acquiring;
}

/** Snapshot of the shared stream (null when not yet acquired / released). */
export function peekSharedMicStream(): MediaStream | null {
  return sharedStream;
}

/** Release the shared stream (level unmount). Stops every track. */
export function releaseSharedMicStream(): void {
  acquiring = null;
  if (sharedStream) {
    try {
      sharedStream.getTracks().forEach((t) => t.stop());
    } catch {
      /* already stopped */
    }
    sharedStream = null;
  }
}

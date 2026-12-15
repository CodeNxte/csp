"use client";
/**
 * Browser media helpers: camera & microphone probing/capture for the video
 * interview preview. Voice I/O itself runs through the unified Gemini Live
 * engine (see useHandsFreeVoice); these helpers only manage local preview
 * media and degrade gracefully.
 */

/** Outcome of probing a media device. */
export type ProbeState = "granted" | "denied" | "unavailable";

export interface CameraProbeResult {
  state: ProbeState;
  /** Always null: the probe releases its tracks immediately. */
  stream: MediaStream | null;
}

export interface MicProbeResult {
  state: ProbeState;
}

export async function probeCamera(): Promise<CameraProbeResult> {
  if (!navigator.mediaDevices?.getUserMedia) return { state: "unavailable", stream: null };
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 480 } },
      audio: false,
    });
    // Stop immediately; probe only. Room acquires its own stream on join.
    stream.getTracks().forEach((t) => t.stop());
    return { state: "granted", stream: null };
  } catch (err) {
    if ((err as { name?: string } | null)?.name === "NotAllowedError") {
      return { state: "denied", stream: null };
    }
    return { state: "unavailable", stream: null };
  }
}

export async function probeMic(): Promise<MicProbeResult> {
  if (!navigator.mediaDevices?.getUserMedia) return { state: "unavailable" };
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: { ideal: true },
        noiseSuppression: { ideal: true },
        autoGainControl: { ideal: true },
        channelCount: { ideal: 1 },
        sampleRate: { ideal: 16000 },
      },
      video: false,
    });
    stream.getTracks().forEach((t) => t.stop());
    return { state: "granted" };
  } catch (err) {
    if ((err as { name?: string } | null)?.name === "NotAllowedError") return { state: "denied" };
    return { state: "unavailable" };
  }
}

export async function acquirePreviewStream({
  video = true,
}: { video?: boolean } = {}): Promise<MediaStream | null> {
  if (!navigator.mediaDevices?.getUserMedia) return null;
  try {
    return await navigator.mediaDevices.getUserMedia({
      video: video ? { width: { ideal: 480 } } : false,
      audio: false,
    });
  } catch {
    return null;
  }
}

export function stopStream(stream: MediaStream | null | undefined): void {
  try {
    stream?.getTracks?.().forEach((t) => t.stop());
  } catch {
    /* noop */
  }
}

export const prefersReducedMotion = (): boolean =>
  typeof window !== "undefined" &&
  Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

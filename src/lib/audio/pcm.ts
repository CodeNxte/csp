/**
 * Generic client-side audio utilities shared by voice features and tests.
 *
 * Note: the Gemini Live engine (src/lib/gemini-live/GeminiLiveVoiceEngine.ts)
 * implements its own locked 16 kHz downsampling / 16-bit PCM conversion; these
 * helpers remain for standalone recorders and document-processing pipelines.
 */

export interface VoiceAudioConstraints {
  audio: typeof STANDARD_VOICE_AUDIO_CONSTRAINTS;
  video: false;
}

/** Strict human-voice acoustic constraints for the getUserMedia `audio` field. */
export const STANDARD_VOICE_AUDIO_CONSTRAINTS = {
  echoCancellation: { ideal: true },
  noiseSuppression: { ideal: true },
  autoGainControl: { ideal: true },
  channelCount: { ideal: 1 },
  sampleRate: { ideal: 16000 },
};

/** Convert Float32 samples to 16-bit little-endian PCM with optional decimation. */
export function downsampleToPcm16(input: Float32Array, factor: number): Int16Array {
  const f = Math.max(1, Math.round(factor));
  if (f === 1) {
    const out = new Int16Array(input.length);
    for (let i = 0; i < input.length; i++) {
      const s = Math.max(-1, Math.min(1, input[i]));
      out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return out;
  }
  const outLen = Math.ceil(input.length / f);
  const out = new Int16Array(outLen);
  for (let i = 0; i < outLen; i++) {
    let acc = 0;
    const start = i * f;
    const end = Math.min(start + f, input.length);
    for (let j = start; j < end; j++) {
      acc += input[j];
    }
    const avg = acc / (end - start);
    const clamped = Math.max(-1, Math.min(1, avg));
    out[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }
  return out;
}

export interface VoiceBandpassFilter {
  highpass: BiquadFilterNode;
  lowpass: BiquadFilterNode;
  output: BiquadFilterNode;
}

/**
 * Voice-band bandpass filter (85 Hz highpass + 3400 Hz lowpass,
 * Butterworth Q) to suppress rumble and hiss around the speech band.
 */
export function createVoiceBandpassFilter(ctx: AudioContext, source: AudioNode): VoiceBandpassFilter {
  const highpass = ctx.createBiquadFilter();
  highpass.type = "highpass";
  highpass.frequency.value = 85;
  highpass.Q.value = 0.707; // Butterworth characteristic
  const lowpass = ctx.createBiquadFilter();
  lowpass.type = "lowpass";
  lowpass.frequency.value = 3400;
  lowpass.Q.value = 0.707;
  source.connect(highpass);
  highpass.connect(lowpass);
  return { highpass, lowpass, output: lowpass };
}

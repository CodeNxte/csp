/** Voice practice (speaking/voice sessions) domain types. */

import type { ISODateString } from "./common";

/**
 * One conversational turn in a voice session.
 *
 * `"ai"` is the role the live-speaking and speaking-mock flows actually send and
 * persist; `"assistant"` is the LLM/chat convention accepted by the same
 * endpoints. Both are valid on the wire, so the union keeps both honest rather
 * than forcing a translation at every call site.
 */
export interface VoiceTurn {
  role: "user" | "ai" | "assistant";
  text: string;
  turnId?: string;
  [key: string]: unknown;
}

export interface VoiceSessionRecord {
  id: number | string;
  type: string;
  createdAt: ISODateString;
  durationSeconds?: number;
  score?: number | null;
  [key: string]: unknown;
}

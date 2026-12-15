export interface PuterTxt2SpeechOptions {
  provider?: "openai" | string;
  model?: "gpt-4o-mini-tts" | string;
  voice?: "coral" | "marin" | string;
  instructions?: string;
  speed?: number;
}

export interface PuterChatOptions {
  model?: string;
  temperature?: number;
  max_tokens?: number;
  stream?: boolean;
}

export interface PuterChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface PuterAI {
  chat: (
    promptOrMessages: string | PuterChatMessage[],
    options?: PuterChatOptions,
  ) => Promise<string | { message?: { content?: string } } | unknown>;
  txt2speech: (
    text: string,
    options?: PuterTxt2SpeechOptions,
  ) => Promise<HTMLAudioElement>;
}

export interface PuterInstance {
  ai: PuterAI;
}

declare global {
  interface Window {
    puter?: PuterInstance;
  }
}

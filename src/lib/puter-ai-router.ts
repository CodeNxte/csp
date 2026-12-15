/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
export type RouterModuleKey = string;

export const WHITELIST_MODELS = {
  GPT_5_4_NANO: "gpt-5.4-nano",
  GPT_5_MINI: "gpt-5-mini",
  GEMINI_3_5_FLASH_LITE: "gemini-3.5-flash-lite",
  GEMINI_2_5_FLASH: "gemini-2.5-flash",
  CLAUDE_HAIKU: "claude-haiku",
  CLAUDE_SONNET_5: "claude-sonnet-5",
} as const;

export const MODULE_ROUTING: Record<string, any> = {};

export function isWhitelistedModel(model: string): boolean {
  return Object.values(WHITELIST_MODELS).includes(model as any);
}

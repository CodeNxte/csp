export type RouterModuleKey =
  | "mentor"
  | "interview"
  | "resume"
  | "ats"
  | "skills"
  | "aptitude"
  | "voice"
  | "content"
  | "creativity";

export const WHITELIST_MODELS = {
  GEMINI_3_5_FLASH_LITE: "gemini-2.5-flash",
  CLAUDE_SONNET_5: "claude-3-5-sonnet",
  GPT_5_4_NANO: "gpt-4o-mini",
} as const;

const ALLOWED_VALUES = new Set<string>([
  ...Object.values(WHITELIST_MODELS),
  "gemini-2.5-pro",
]);

export const MODULE_ROUTING: Record<
  RouterModuleKey,
  { primary: string; secondary: string; secondaryPrimary: string }
> = {
  mentor: { primary: WHITELIST_MODELS.GEMINI_3_5_FLASH_LITE, secondary: "gemini-2.5-pro", secondaryPrimary: WHITELIST_MODELS.CLAUDE_SONNET_5 },
  interview: { primary: WHITELIST_MODELS.GEMINI_3_5_FLASH_LITE, secondary: "gemini-2.5-pro", secondaryPrimary: WHITELIST_MODELS.CLAUDE_SONNET_5 },
  resume: { primary: WHITELIST_MODELS.GEMINI_3_5_FLASH_LITE, secondary: "gemini-2.5-pro", secondaryPrimary: WHITELIST_MODELS.CLAUDE_SONNET_5 },
  ats: { primary: WHITELIST_MODELS.GEMINI_3_5_FLASH_LITE, secondary: "gemini-2.5-pro", secondaryPrimary: WHITELIST_MODELS.GPT_5_4_NANO },
  skills: { primary: WHITELIST_MODELS.GEMINI_3_5_FLASH_LITE, secondary: "gemini-2.5-pro", secondaryPrimary: WHITELIST_MODELS.GPT_5_4_NANO },
  aptitude: { primary: WHITELIST_MODELS.GEMINI_3_5_FLASH_LITE, secondary: "gemini-2.5-pro", secondaryPrimary: WHITELIST_MODELS.GPT_5_4_NANO },
  voice: { primary: WHITELIST_MODELS.GPT_5_4_NANO, secondary: WHITELIST_MODELS.GEMINI_3_5_FLASH_LITE, secondaryPrimary: WHITELIST_MODELS.GEMINI_3_5_FLASH_LITE },
  content: { primary: WHITELIST_MODELS.CLAUDE_SONNET_5, secondary: WHITELIST_MODELS.GEMINI_3_5_FLASH_LITE, secondaryPrimary: WHITELIST_MODELS.GEMINI_3_5_FLASH_LITE },
  creativity: { primary: WHITELIST_MODELS.GEMINI_3_5_FLASH_LITE, secondary: "gemini-2.5-pro", secondaryPrimary: WHITELIST_MODELS.CLAUDE_SONNET_5 },
};

export function isWhitelistedModel(model: unknown): model is string {
  return typeof model === "string" && ALLOWED_VALUES.has(model.trim());
}

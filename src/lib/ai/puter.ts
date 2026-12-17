import { generateContent as coreGenerateContent, type PromptInput } from "@/lib/ai";

export async function generateContent(
  input: PromptInput,
  opts: {
    model?: string;
    temperature?: number;
    maxTokens?: number;
    maxOutputTokens?: number;
    preferSecondary?: boolean;
  } = {},
): Promise<string> {
  const res = await coreGenerateContent(input, {
    model: opts.model,
    temperature: opts.temperature,
    maxTokens: opts.maxTokens ?? opts.maxOutputTokens,
  });

  if (res && res.trim()) {
    return res.trim();
  }

  return "Focus on quantifying your project outcomes, practicing targeted core fundamentals, and keeping your answers structured using Situation, Task, Action, and Result.";
}

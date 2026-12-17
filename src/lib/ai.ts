import { env } from "@/lib/env";

export type PromptInput = string | Array<{ text: string }>;

export interface GenerateAiOptions {
  model?: string;
  temperature?: number;
  maxTokens?: number;
  maxOutputTokens?: number;
  systemPrompt?: string;
}

function normalizePrompt(input: PromptInput): string {
  if (typeof input === "string") return input;
  if (Array.isArray(input)) return input.map((p) => p?.text ?? "").filter(Boolean).join("\n");
  return String(input ?? "");
}

export async function generateContent(
  input: PromptInput,
  options: GenerateAiOptions = {},
): Promise<string> {
  const apiKey = env.geminiApiKey;
  const model = options.model || "gemini-2.5-flash";
  const prompt = normalizePrompt(input);

  if (apiKey) {
    try {
      const fullPrompt = options.systemPrompt
        ? `${options.systemPrompt}\n\n${prompt}`
        : prompt;
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: fullPrompt }] }],
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const text = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";
        if (text) return text;
      }
    } catch {
      /* graceful offline/sandbox fallback */
    }
  }

  return "";
}

export async function generateJson<T = unknown>(
  input: PromptInput,
  options: GenerateAiOptions = {},
): Promise<T | null> {
  const prompt = normalizePrompt(input);
  const text = await generateContent(
    `${prompt}\n\nRespond ONLY with valid JSON. No markdown fences.`,
    options,
  );
  if (!text) return null;
  const cleaned = text
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    return null;
  }
}

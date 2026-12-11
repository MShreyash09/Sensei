import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";

import { requiredEnv } from "@/lib/env";

/** Shared by the chat route and the extension's page route. */

export const GATEWAY = "https://api.thesys.dev/v1";
// Read when a request arrives, not when the module loads: `next build` loads this file without secrets.
const gateway = () => createOpenAI({ baseURL: GATEWAY, apiKey: requiredEnv("THESYS_API_KEY") });

export type OwnKey = {
  provider: "gateway" | "openai" | "anthropic" | "google";
  key: string;
};

/** Which service a pasted key belongs to, from its prefix. */
export function parseKey(value: unknown): OwnKey | null {
  if (typeof value !== "string") return null;
  const key = value.trim();
  if (key.length < 20 || key.length > 300 || /\s/.test(key)) return null;
  if (key.startsWith("sk-th-")) return { provider: "gateway", key };
  if (key.startsWith("sk-ant-")) return { provider: "anthropic", key };
  if (key.startsWith("AIza")) return { provider: "google", key };
  if (key.startsWith("sk-")) return { provider: "openai", key };
  return null;
}

// The model used when the menu's choice belongs to another provider than the visitor's key.
const DIRECT_DEFAULT = {
  openai: "gpt-6.2-astra",
  anthropic: "claude-sonnet-5.5",
  google: "gemini-4-neon",
};

/**
 * The chat model for this request: Gateway with the app's key or the visitor's Gateway key, or the visitor's
 * provider called directly (Gateway takes provider keys only per organization, not per request).
 */
export function chatModel(gatewayId: string, own: OwnKey | null) {
  if (!own) return gateway().chat(gatewayId);
  if (own.provider === "gateway")
    return createOpenAI({ baseURL: GATEWAY, apiKey: own.key }).chat(gatewayId);
  const [provider, name] = gatewayId.split("/");
  const id = provider === own.provider ? name : DIRECT_DEFAULT[own.provider];
  // ponytail: Gateway ids are mapped to provider ids by rule (Anthropic uses dashes, no "-free" models
  // direct); add an explicit table if a provider names a model differently.
  switch (own.provider) {
    case "openai":
      // The Responses API: newer OpenAI models accept tools only there.
      return createOpenAI({ apiKey: own.key })(id);
    case "anthropic":
      return createAnthropic({ apiKey: own.key })(id.replace(/\./g, "-"));
    case "google":
      return createGoogleGenerativeAI({ apiKey: own.key })(
        id.replace(/-free$/, ""),
      );
  }
}

/** The chosen theme changes how answers look in the browser; this nudges the tone to match. */
export const THEME_RULES = {
  anime: "",
  professional: `

Theme: professional. Speak like a calm, precise senior colleague: clear, friendly, no hype. Panels show as clean numbered step cards, so make each panel title a concrete step, without a number (the cards number themselves). Leave out sfx and keep SenseiSays to one plain sentence.`,
  creative: `

Theme: creative, an old-world European travel journal. Write like a well-travelled friend sending postcards home: warm, curious, with everyday real-life examples. Panels show as postcards (title on the front, caption on the back, bubble as a P.S.). Use no Japanese, kanji or sound effects in any visible text: the ChapterTitle kanji is never shown, so the title must name the topic, leave sfx out, and Notebook tabs are plain words.`,
};

export function badRequest(message: string): Response {
  return Response.json({ error: { message } }, { status: 400 });
}

/** Answers are read aloud, so every visible text value is written in the listener's language. */
export function languageRule(name: string): string {
  if (name === "English") return "";
  return `

Write every text value the user sees (titles, bubbles, captions, takeaways, button labels, questions) in ${name}, in its native script. Component names and prop names stay in English. ChapterTitle kanji stays Japanese; sfx stay English comic sound effects.`;
}

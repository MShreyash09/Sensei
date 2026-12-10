import librarySpec from "@/generated/spec.json";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import { generateSystemPrompt } from "@openuidev/lang-core";
import { OpenUIClient } from "@openuidev/server";
import {
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  stepCountIs,
  streamText,
  toUIMessageStream,
  type UIMessage,
} from "ai";

import { requiredEnv } from "@/lib/env";
import { DEFAULT_LANGUAGE, findLanguage } from "@/lib/languages";
import { storeTurn } from "@/lib/history";
import { STARTER_ANSWERS } from "@/lib/starter-answers";
import { resolveRequestedModel } from "@/lib/models";
import { deviceUserId, ownsThread } from "@/lib/openui";
import { appTools } from "@/lib/tools";

// The generated spec carries the library and its prompt options; generateSystemPrompt takes them separately.
const { promptOptions, ...library } = librarySpec;

export const runtime = "nodejs";

const GATEWAY = "https://api.thesys.dev/v1";
// Read when a request arrives, not when the module loads: `next build` loads this file without secrets.
const gateway = () => createOpenAI({ baseURL: GATEWAY, apiKey: requiredEnv("THESYS_API_KEY") });

/** Set once a device has had its free answer with image and web search. Readable by the page, for its note. */
const FREE_SEARCH_COOKIE = "sensei_free_search";

export async function POST(req: Request) {
  const {
    messages,
    threadId,
    model: requestedModel,
    language = DEFAULT_LANGUAGE,
    theme = "anime",
    userKey,
  } = (await req.json()) as {
    messages?: UIMessage[];
    threadId?: string;
    model?: unknown;
    language?: unknown;
    theme?: unknown;
    userKey?: unknown;
  };

  if (!Array.isArray(messages) || messages.length === 0) {
    return badRequest("messages must be a non-empty UIMessage[]");
  }

  if (typeof threadId !== "string" || !threadId.trim()) {
    return badRequest("threadId is required");
  }

  const userId = deviceUserId(req);
  if (!userId || !(await ownsThread(threadId, userId, req.signal))) {
    return Response.json(
      { error: { message: "Thread not found" } },
      { status: 404 },
    );
  }

  const model = resolveRequestedModel(requestedModel);
  if (!model) {
    return badRequest("model is not available in this agent");
  }

  const lang = findLanguage(language);
  if (!lang) {
    return badRequest("language is not supported");
  }

  if (typeof theme !== "string" || !Object.hasOwn(THEME_RULES, theme)) {
    return badRequest("theme is not supported");
  }

  // A visitor's own key, from their browser. Used for this request only: never stored or logged.
  const own =
    userKey === undefined || userKey === "" ? null : parseKey(userKey);
  if (userKey && !own) {
    return badRequest(
      "That API key isn't one Sensei recognises. Use an OpenUI Gateway (sk-th-…), OpenAI (sk-…), Anthropic (sk-ant-…) or Google (AIza…) key.",
    );
  }

  // Search is billed to a Gateway key. The app's free quota gives each device one answer with image and web
  // search; a visitor's own Gateway key searches on their quota. Provider keys can't pay for search.
  // ponytail: a cookie counts devices, so clearing cookies resets it; use a server-side store if it's abused.
  const usedFree =
    req.headers.get("cookie")?.includes(`${FREE_SEARCH_COOKIE}=used`) ?? false;
  const ownSearch = own?.provider === "gateway";
  const search = ownSearch || !usedFree;
  const tools = !search
    ? { get_weather: appTools.get_weather }
    : ownSearch
      ? {
          get_weather: appTools.get_weather,
          ...new OpenUIClient({ apiKey: own.key }).search.tools(),
        }
      : appTools;

  const modelMessages = await convertToModelMessages(messages);
  const question = modelMessages.at(-1);
  if (question?.role !== "user") {
    return badRequest("messages must end with a user message");
  }

  // A starter question opening a new chat gets its ready-made answer: no model call, no search.
  const first =
    messages.length === 1
      ? messages[0].parts.find((p) => p.type === "text")?.text
      : undefined;
  const ready =
    first && lang.name === "English" ? STARTER_ANSWERS[first] : undefined;
  if (ready) {
    await storeTurn(threadId, [
      question,
      { role: "assistant", content: [{ type: "text", text: ready }] },
    ]);
    return createUIMessageStreamResponse({
      stream: streamReady(ready, req.signal),
    });
  }

  const result = streamText({
    model: chatModel(model, own),
    system:
      generateSystemPrompt({ cloud: true, library, promptOptions }) +
      THEME_RULES[theme as keyof typeof THEME_RULES] +
      languageRule(lang.name) +
      (search ? "" : NO_SEARCH),
    messages: modelMessages,
    tools,
    stopWhen: stepCountIs(5),
    reasoning: "low",
    abortSignal: req.signal,
    // Save the completed turn so OpenUI Cloud storage can reload the thread.
    // Only the new user message and this turn's replies; never the replayed history.
    onEnd: async ({ responseMessages }) => {
      try {
        await storeTurn(threadId, [question, ...responseMessages]);
      } catch (error) {
        console.error("Failed to save the turn to OpenUI Cloud:", error);
      }
    },
  });

  return createUIMessageStreamResponse({
    // Show the provider's or Gateway's own error message (wrong key, limit reached): it says what to fix.
    stream: toUIMessageStream({
      stream: result.stream,
      onError: (error) =>
        error instanceof Error ? error.message : "Something went wrong.",
    }),
    // This answer spends the device's free search.
    headers:
      search && !ownSearch
        ? {
            "Set-Cookie": `${FREE_SEARCH_COOKIE}=used; Path=/; Max-Age=31536000; SameSite=Lax`,
          }
        : undefined,
  });
}

/** Streams a ready-made answer in small pieces, so it builds on screen like a live one. */
function streamReady(text: string, signal: AbortSignal) {
  return createUIMessageStream({
    execute: async ({ writer }) => {
      const id = "ready";
      writer.write({ type: "text-start", id });
      for (let i = 0; i < text.length && !signal.aborted; i += 60) {
        writer.write({ type: "text-delta", id, delta: text.slice(i, i + 60) });
        await new Promise((r) => setTimeout(r, 25));
      }
      writer.write({ type: "text-end", id });
    },
  });
}

type OwnKey = {
  provider: "gateway" | "openai" | "anthropic" | "google";
  key: string;
};

/** Which service a pasted key belongs to, from its prefix. */
function parseKey(value: unknown): OwnKey | null {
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
function chatModel(gatewayId: string, own: OwnKey | null) {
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

/** When the device's free search is spent and there's no Gateway key of its own. */
const NO_SEARCH = `

Image and web search are off for this answer (the free search on this device is used up). Do not call image_search or web_search, and leave image out of every MangaPage panel.`;

/** The chosen theme changes how answers look in the browser; this nudges the tone to match. */
const THEME_RULES = {
  anime: "",
  professional: `

Theme: professional. Speak like a calm, precise senior colleague: clear, friendly, no hype. Panels show as clean numbered step cards, so make each panel title a concrete step, without a number (the cards number themselves). Leave out sfx and keep SenseiSays to one plain sentence.`,
  creative: `

Theme: creative, an old-world European travel journal. Write like a well-travelled friend sending postcards home: warm, curious, with everyday real-life examples. Panels show as postcards (title on the front, caption on the back, bubble as a P.S.). Use no Japanese, kanji or sound effects in any visible text: the ChapterTitle kanji is never shown, so the title must name the topic, leave sfx out, and Notebook tabs are plain words.`,
};

function badRequest(message: string): Response {
  return Response.json({ error: { message } }, { status: 400 });
}

/** Answers are read aloud, so every visible text value is written in the listener's language. */
function languageRule(name: string): string {
  if (name === "English") return "";
  return `

Write every text value the user sees (titles, bubbles, captions, takeaways, button labels, questions) in ${name}, in its native script. Component names and prop names stay in English. ChapterTitle kanji and sfx stay Japanese.`;
}

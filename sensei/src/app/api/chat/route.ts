import librarySpec from "@/generated/spec.json";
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

import { THEME_RULES, badRequest, chatModel, languageRule, parseKey } from "@/lib/chat-model";
import { DEFAULT_LANGUAGE, findLanguage } from "@/lib/languages";
import { storeTurn } from "@/lib/history";
import { STARTER_ANSWERS } from "@/lib/starter-answers";
import { resolveRequestedModel } from "@/lib/models";
import { deviceUserId, ownsThread } from "@/lib/openui";
import { dailySearchQuota } from "@/lib/search-quota";
import { appTools, oncePerAnswer } from "@/lib/tools";

// The generated spec carries the library and its prompt options; generateSystemPrompt takes them separately.
const { promptOptions, ...library } = librarySpec;

export const runtime = "nodejs";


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
    first && Object.hasOwn(STARTER_ANSWERS, first) ? STARTER_ANSWERS[first] : undefined;
  if (ready && lang.name === "English") {
    await storeTurn(threadId, [
      question,
      { role: "assistant", content: [{ type: "text", text: ready }] },
    ]);
    return createUIMessageStreamResponse({
      stream: streamReady(ready, req.signal),
    });
  }

  const quota = dailySearchQuota(req.headers.get("cookie") ?? "");
  const ownSearch = own?.provider === "gateway";
  // Localized starters are generated, but never spend a search or a daily slot.
  const search = !ready && (ownSearch || quota.remaining > 0);
  const searchTools = search && (ownSearch ? new OpenUIClient({ apiKey: own.key }).search.tools() : appTools);
  const tools = {
    get_weather: appTools.get_weather,
    ...(searchTools && {
      image_search: oncePerAnswer(searchTools.image_search),
      web_search: oncePerAnswer(searchTools.web_search),
    }),
  };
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
            "Set-Cookie": quota.nextCookie,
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

/** When the device's free search is spent and there's no Gateway key of its own. */
const NO_SEARCH = `

Image and web search are off for this answer. Do not call image_search or web_search, and leave image out of every MangaPage panel.`;


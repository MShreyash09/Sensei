import librarySpec from "@/generated/spec.json";
import { createOpenAI } from "@ai-sdk/openai";
import { generateSystemPrompt } from "@openuidev/lang-core";
import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  stepCountIs,
  streamText,
  toUIMessageStream,
  type UIMessage,
} from "ai";

import { requiredEnv } from "@/lib/env";
import { DEFAULT_LANGUAGE, findLanguage } from "@/lib/languages";
import { storeTurn } from "@/lib/history";
import { resolveRequestedModel } from "@/lib/models";
import { ownsThread } from "@/lib/openui";
import { appTools } from "@/lib/tools";

// The generated spec carries the library and its prompt options; generateSystemPrompt takes them separately.
const { promptOptions, ...library } = librarySpec;

export const runtime = "nodejs";

const apiKey = requiredEnv("THESYS_API_KEY");
const openai = createOpenAI({ baseURL: "https://api.thesys.dev/v1", apiKey });

export async function POST(req: Request) {
  const {
    messages,
    threadId,
    model: requestedModel,
    language = DEFAULT_LANGUAGE,
    theme = "anime",
  } = (await req.json()) as {
    messages?: UIMessage[];
    threadId?: string;
    model?: unknown;
    language?: unknown;
    theme?: unknown;
  };

  if (!Array.isArray(messages) || messages.length === 0) {
    return badRequest("messages must be a non-empty UIMessage[]");
  }

  if (typeof threadId !== "string" || !threadId.trim()) {
    return badRequest("threadId is required");
  }

  if (!(await ownsThread(threadId, req.signal))) {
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

  const modelMessages = await convertToModelMessages(messages);
  const question = modelMessages.at(-1);
  if (question?.role !== "user") {
    return badRequest("messages must end with a user message");
  }

  const result = streamText({
    model: openai.chat(model),
    system:
      generateSystemPrompt({ cloud: true, library, promptOptions }) +
      THEME_RULES[theme as keyof typeof THEME_RULES] +
      languageRule(lang.name),
    messages: modelMessages,
    tools: appTools,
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
    stream: toUIMessageStream({ stream: result.stream }),
  });
}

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

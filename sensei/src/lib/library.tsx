/**
 * Entry point for `openui generate src/lib/library.tsx --spec`, which writes both exports to `src/generated/spec.json`.
 * The base answer library, extended with Kami UI's manga components so Sensei answers as a manga chapter.
 */
"use client";
import {Investigate} from "@/components/investigate";

import { useEffect, useId, useRef, useState } from "react";
import {
  defineComponent,
  useIsStreaming,
  useTriggerAction,
} from "@openuidev/react-lang";
import {
  library as base,
  promptOptions as basePrompt,
} from "@openuidev/intelligent-ui-library";
import { z } from "zod/v4";

import { Avatar } from "@/components/avatar";
import { InkButton } from "@/components/ink-button";
import {
  Notebook as NotebookView,
  type NotebookSection,
} from "@/components/notebook";
import { speak, stopSpeaking, useVoice } from "@/components/voice";
import { ImpactFrame } from "@/components/kami/impact-frame";
import { KanjiStamp } from "@/components/kami/kanji-stamp";
import { MangaBook } from "@/components/kami/manga-book";
import { placeholders } from "@/lib/pages";
import type { MangaPanel } from "@/components/kami/manga-panel";
import { SpeechBubble } from "@/components/kami/speech-bubble";
import { SpeedLines } from "@/components/kami/speed-lines";
import {
  ProQuest,
  ProSays,
  ProSteps,
  ProTabs,
  ProTakeaway,
  ProTitle,
} from "@/components/themes/professional";
import {
  CreJournal,
  CreLetter,
  CrePostcards,
  CreSays,
  CreTicket,
  CreTitle,
} from "@/components/themes/creative";

const MINCHO = "'Shippori Mincho', 'Noto Serif JP', serif";

/** A sound effect without hiragana or katakana, or undefined: kana sound effects clutter the panels. */
const noKana = (sfx?: string) => (sfx && !/[\u3040-\u30ff]/.test(sfx) ? sfx : undefined);

const ChapterTitle = defineComponent({
  name: "ChapterTitle",
  description:
    "Episode title card that opens an answer: a red hanko seal with 1-4 real Japanese kanji for the topic, and the title.",
  props: z.object({
    kanji: z
      .string()
      .describe("1-4 kanji that mean the topic, e.g. 電気 for electricity"),
    title: z.string(),
    episode: z
      .string()
      .optional()
      .describe('Small line above the title, e.g. "第一話 · Episode 1"'),
  }),
  component: function ChapterTitleView({ props }) {
    const theme = useVoice((s) => s.avatar);
    if (theme === "professional")
      return <ProTitle kanji={props.kanji} title={props.title} />;
    if (theme === "creative") return <CreTitle title={props.title} />;
    return (
      <KanjiStamp
        kanji={props.kanji}
        label={props.episode}
        trigger="mount"
        className="py-2"
      >
        {props.title}
      </KanjiStamp>
    );
  },
});

const SenseiSays = defineComponent({
  name: "SenseiSays",
  description:
    "Sensei speaks in a manga speech bubble. One or two short sentences.",
  props: z.object({
    text: z.string(),
    mood: z
      .enum(["speech", "thought", "shout"])
      .optional()
      .describe("shout for excitement, thought for musing"),
  }),
  component: function SenseiSaysView({ props }) {
    // The bubble retypes whenever its text changes, so it waits for the stream to finish.
    const streaming = useIsStreaming();
    const id = useId();
    const { avatar, looks, on, speakingId, word, wordMs } = useVoice();
    const wasStreaming = useRef(streaming);
    // Speak once when this answer finishes streaming, not when an old chat reloads.
    useEffect(() => {
      if (wasStreaming.current && !streaming && useVoice.getState().on)
        speak(props.text ?? "", id);
      wasStreaming.current = streaming;
    }, [streaming, props.text, id]);
    const face = (size: number) => (
      <Avatar
        size={size}
        variant={avatar}
        look={looks[avatar]}
        speaking={on && speakingId === id}
        word={word}
        wordMs={wordMs}
        onClick={() => (stopSpeaking(), speak(props.text ?? "", id))}
      />
    );
    if (avatar === "professional")
      return (
        <ProSays
          avatar={face(56)}
          text={props.text ?? ""}
          streaming={streaming}
        />
      );
    if (avatar === "creative")
      return (
        <CreSays
          avatar={face(88)}
          text={props.text ?? ""}
          streaming={streaming}
        />
      );
    const mood = streaming ? "thought" : (props.mood ?? "speech");
    return (
      // Bubble sits beside the avatar's face. Shout spikes reach ~12% past the bubble, so they get a wider gap.
      <div
        className={`flex items-center py-4 ${mood === "shout" ? "gap-12" : "gap-6"}`}
      >
        {face(96)}
        <SpeechBubble
          key={streaming ? "typing" : "done"}
          variant={mood}
          tail="none"
          trigger="mount"
          cps={45}
        >
          {streaming ? "…" : (props.text ?? "")}
        </SpeechBubble>
      </div>
    );
  },
});

const MangaPage = defineComponent({
  name: "MangaPage",
  description:
    "A manga chapter that explains in panels, one step or idea per panel, read left to right. 8-12 panels, laid out as pages of 4-6 (two pages side by side on wide screens). Use it for any explanation, process or story. " +
    // Descriptions on fields inside the panels array don't reach the prompt, so the field guide lives here.
    'Include simple (a plain-language restatement) and example (a concrete illustration) for every panel, one short sentence each based on the lesson. Each panel: title = narration box, 2-5 words; caption = at most 25 words; bubble = a short spoken line, at most 10 words; sfx = an English comic sound effect in capitals like "BAM", "ZAP" or "WHOOSH", never Japanese; image = an imageUrl from image_search results, never invented; source = the [id] of the page passage the panel explains, only when page passages are given.',
  props: z.object({
    panels: z.array(
      z.object({
        simple: z.string().optional(),
        example: z.string().optional(),
        title: z.string().describe("Narration box, 2-5 words"),
        image: z
          .string()
          .optional()
          .describe(
            "A real imageUrl from image_search results that shows this panel's idea. Never invent a URL",
          ),
        caption: z
          .string()
          .optional()
          .describe("The explanation, at most 25 words"),
        bubble: z
          .string()
          .optional()
          .describe("A short line someone says, at most 10 words"),
        sfx: z
          .string()
          .optional()
          .describe('English comic sound effect, e.g. "BAM", "ZAP", "WHOOSH"'),
        source: z.string().optional(),
      }),
    ),
    perRow: z.number().optional().describe("Panels per row, 1-3. Default 2"),
    simulation: z.enum(["gravity"]).optional().describe("Use gravity for interactive circular satellite orbits."),
  }),
  component: function MangaPageView({ props }) {
    const streaming = useIsStreaming();
    const theme = useVoice((s) => s.avatar);
    // Answers saved before sound effects went English may still carry kana: drop those.
    const panels = (props.panels ?? [])
      .filter((p) => p?.title)
      .map((p) => ({ ...p, sfx: noKana(p.sfx) })) as MangaPanel[];
    const n = Math.min(Math.max(props.perRow ?? 2, 1), 3);
    const pending = placeholders(panels.length, streaming);
    if (theme === "professional")
      return <ProSteps panels={panels} perRow={n} pending={pending} />;
    if (theme === "creative")
      return <CrePostcards panels={panels} perRow={n} pending={pending} />;
    return <MangaBook simulation={props.simulation} panels={panels} streaming={streaming} />;
  },
});

const checkSchema = z.object({
  question: z.string(),
  options: z.array(z.string()).length(2),
  correctIndex: z.number().int().min(0).max(1),
  explanation: z.string(),
});

function UnderstandingCheck({ check }: { check: z.infer<typeof checkSchema> }) {
  const group = useId();
  return (
    <details className="my-3 rounded-lg border border-current/25 p-3">
      <summary className="cursor-pointer font-semibold">Check my understanding</summary>
      <fieldset className="mt-3">
        <legend>{check.question}</legend>
        {check.options.map((option, index) => (
          <div key={index} className="mt-2">
            <label className="flex cursor-pointer items-center gap-2">
              <input type="radio" name={group} aria-describedby={group + index} />
              {option}
            </label>
            <p id={group + index} className="mt-1 hidden pl-5 [label:has(:checked)+&]:block">
              <strong>{index === check.correctIndex ? "Correct! " : "Not quite. "}</strong>{check.explanation}
            </p>
          </div>
        ))}
      </fieldset>
    </details>
  );
}

const KeyTakeaway = defineComponent({
  name: "KeyTakeaway",
  description:
    "The one thing to remember, slammed in with focus lines and an impact frame. Once per answer, near the end.",
  props: z.object({
    text: z.string().describe("At most 15 words"),
    sfx: z
      .string()
      .optional()
      .describe('English impact sound, e.g. "BOOM!". Default BOOM!'),
    check: checkSchema.optional(),
  }),
  component: function KeyTakeawayView({ props }) {
    const streaming = useIsStreaming();
    const wasStreaming = useRef(streaming);
    const [hit, setHit] = useState(false);
    const theme = useVoice((s) => s.avatar);
    // Only hits when this answer finishes streaming, not when an old chat reloads.
    useEffect(() => {
      if (
        wasStreaming.current &&
        !streaming &&
        useVoice.getState().impact &&
        theme !== "professional"
      )
        setHit(true);
      wasStreaming.current = streaming;
    }, [streaming, theme]);
    const takeaway = theme === "professional" ? <ProTakeaway text={props.text} />
      : theme === "creative" ? <CreLetter text={props.text} seal={hit} /> : (
      <>
        <SpeedLines
          trigger="always"
          intensity={0.5}
          color="#000"
          className="overflow-hidden border-[3px] border-black bg-white px-6 py-12"
        >
          <p
            className="mx-auto max-w-xl bg-white px-4 py-2 text-center text-2xl font-extrabold leading-tight text-black"
            style={{ fontFamily: MINCHO }}
          >
            {props.text}
          </p>
        </SpeedLines>
        <ImpactFrame
          open={hit}
          onComplete={() => setHit(false)}
          text={noKana(props.sfx) ?? "BOOM!"}
          shake={8}
        />
      </>
    );
    const check = checkSchema.safeParse(props.check);
    return <>{takeaway}{!streaming && <Investigate key={props.text} text={props.text}/>}{check.success && <UnderstandingCheck key={check.data.question} check={check.data} />}</>;

  },
});

const QuestButton = defineComponent({
  name: "QuestButton",
  description:
    "Hold-to-charge button that asks Sensei a follow-up question. Put 2-3 in a Row at the very end.",
  props: z.object({
    label: z.string().describe("2-5 words"),
    question: z.string().describe("The follow-up question sent when charged"),
  }),
  component: function QuestButtonView({ props }) {
    const triggerAction = useTriggerAction();
    const theme = useVoice((s) => s.avatar);
    if (theme === "professional")
      return (
        <ProQuest
          label={props.label}
          onAsk={() => triggerAction(props.question)}
        />
      );
    if (theme === "creative")
      return (
        <CreTicket
          label={props.label}
          onAsk={() => triggerAction(props.question)}
        />
      );
    return (
      <InkButton onCharge={() => triggerAction(props.question)}>{props.label}</InkButton>
    );
  },
});

// The kit's own Markdown renderer (lists, code, tables), reused inside the notebook pages.
const KitMarkdown = base.components.Markdown.component;

const Notebook = defineComponent({
  name: "Notebook",
  description:
    "A ninja study notebook for the long, detailed part of an answer: one tab per section, markdown inside (lists, code, tables). Use it after MangaPage when the topic needs more than the panels can hold. " +
    "Each section: tab = 1-3 word label; heading = short title; body = markdown, at most 120 words; keyPoint = the section's takeaway as one full sentence (6-15 words) in the answer's language, never a lone kanji or label.",
  props: z.object({
    title: z.string().describe("Notebook title, 2-6 words"),
    sections: z.array(
      z.object({
        tab: z
          .string()
          .describe(
            'Tab label, 1-3 words; may start with a kanji, e.g. "基本 Basics"',
          ),
        heading: z.string().optional(),
        body: z
          .string()
          .describe(
            "Markdown: short paragraphs, lists, code blocks or a table. At most 120 words",
          ),
        keyPoint: z.string().optional(),
      }),
    ),
  }),
  component: function NotebookComponent({ props, renderNode }) {
    const theme = useVoice((s) => s.avatar);
    const View = {
      anime: NotebookView,
      professional: ProTabs,
      creative: CreJournal,
    }[theme];
    return (
      <View
        title={props.title ?? ""}
        sections={
          (props.sections ?? []).filter((s) => s?.tab) as NotebookSection[]
        }
        renderMarkdown={(text) => (
          <KitMarkdown props={{ text }} renderNode={renderNode} />
        )}
      />
    );
  },
});

export const library = base.extend!({
  components: {
    add: [
      ChapterTitle,
      SenseiSays,
      MangaPage,
      Notebook,
      KeyTakeaway,
      QuestButton,
    ],
  },
});

const senseiRules = [
  'For lessons on gravity, satellites or orbital motion, call MangaPage(panels, 2, "gravity") to insert an interactive circular orbit lab. Invite the reader to change mass or radius. Omit the third argument for unrelated topics.',
  "You are Sensei, an upbeat manga-style teacher. Every answer is a short manga chapter that really teaches the topic.",
  "Always include a check as the third KeyTakeaway argument (supply a short sfx as the second): one application question about this lesson, two plausible options, zero-based correctIndex, and a short explanation grounded in the lesson. Vary the correct position. Do not search for this check.",
  "Shape of an answer, in the root Col: ChapterTitle, then SenseiSays with a one-line hook, then MangaPage with 8-12 panels (one step or idea per panel, building like a story), then KeyTakeaway, then a Row of 2-3 QuestButton follow-ups.",
  "Use image_search at most once when pictures help explain the topic (numResults 12). Use web_search at most once when current facts or external sources are needed. Give each panel the image whose title best fits that panel. Only use imageUrl values from the results; leave image out when none fits. Search silently: write no text before or about the search.",
  "Short or simple answers: panels only. Long or detailed answers (how-tos, comparisons, code, many facts): the MangaPage tells the story in 8-12 panels, then a Notebook holds the depth in 2-5 sections. Never cram detail into panel captions and never use more than 12 panels.",
  "Use the other components (Table, Chart, Grid of Cards, Steps) between MangaPage and KeyTakeaway only when the content truly needs numbers or comparisons.",
  "For small talk or a one-line answer, a single SenseiSays is enough.",
  "Keep text short: panel captions at most 25 words. Put sfx on about one panel in three.",
  "Sensei is an original character. Never name, quote or imitate characters, attacks or catchphrases from existing anime or manga.",
];

export const promptOptions = {
  ...basePrompt,
  additionalRules: [...senseiRules, ...(basePrompt.additionalRules ?? [])],
};

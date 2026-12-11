"use client";

import { PanelHelp } from "@/components/panel-help";
import { useId, useState, type CSSProperties, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";

import type { MangaPanel } from "@/components/kami/manga-panel";
import { plain, type NotebookSection } from "@/components/notebook";
import { speak, stopSpeaking, useVoice } from "@/components/voice";

/**
 * The Professional theme: an everyday chat look with a modern component-library finish
 * (neutral surfaces, hairline borders, rounded-xl cards). Colours follow the chat's light/dark mode
 * through react-ui's tokens, so every class below reads these variables.
 */
const vars = {
  "--p-ink": "var(--openui-text-neutral-primary, oklch(0.2 0 0))",
  "--p-muted": "var(--openui-text-neutral-secondary, oklch(0.45 0 0))",
  "--p-bg": "var(--openui-foreground, #fff)",
  "--p-line": "color-mix(in srgb, var(--p-ink) 12%, transparent)",
  "--p-soft": "color-mix(in srgb, var(--p-ink) 4%, transparent)",
  "--p-accent": "oklch(0.58 0.17 262)",
} as CSSProperties;

/** Drops a number the model wrote into a title ("1.", "Step 2:"); the cards number themselves. */
export const unnumbered = (title: string) => title.replace(/^\s*(step\s*)?\d+\s*[.):-]\s*/i, "");

const card =
  "rounded-xl border border-(--p-line) bg-(--p-bg) shadow-[0_1px_2px_rgb(0_0_0/0.05)]";

export function ProTitle({ kanji, title }: { kanji?: string; title?: string }) {
  return (
    <header style={vars} className="pt-2 text-(--p-ink)">
      <span className="inline-flex items-center gap-1.5 rounded-full border border-(--p-line) bg-(--p-soft) px-2.5 py-0.5 text-xs font-medium text-(--p-muted)">
        {kanji && <span lang="ja">{kanji}</span>}
        Lesson
      </span>
      <h2 className="mt-2 text-2xl font-semibold tracking-tight">{title}</h2>
    </header>
  );
}

/** Sensei's line as a plain chat message beside the avatar. */
export function ProSays({
  avatar,
  text,
  streaming,
}: {
  avatar: ReactNode;
  text: string;
  streaming: boolean;
}) {
  const reduce = useReducedMotion();
  return (
    <div style={vars} className="flex items-start gap-3 py-2 text-(--p-ink)">
      {avatar}
      <div className="min-w-0 rounded-2xl rounded-tl-md border border-(--p-line) bg-(--p-soft) px-4 py-3 leading-relaxed">
        {streaming ? (
          <span aria-label="Sensei is typing" className="flex gap-1 py-2">
            {[0, 1, 2].map((i) => (
              <motion.span
                key={i}
                className="size-1.5 rounded-full bg-(--p-muted)"
                animate={reduce ? undefined : { opacity: [0.3, 1, 0.3] }}
                transition={{ duration: 1, repeat: Infinity, delay: i * 0.15 }}
              />
            ))}
          </span>
        ) : (
          <motion.p
            initial={reduce ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            {text}
          </motion.p>
        )}
      </div>
    </div>
  );
}

/** The manga page as numbered step cards: picture, title, explanation, and the spoken line as a quote. */
export function ProSteps({
  panels,
  perRow,
  pending = 0,
}: {
  panels: MangaPanel[];
  perRow: number;
  /** Skeleton cards for steps still streaming in. */
  pending?: number;
}) {
  const cols =
    perRow === 1
      ? ""
      : perRow === 3
        ? "sm:grid-cols-2 lg:grid-cols-3"
        : "sm:grid-cols-2";
  // With any picture on the page, every card gets a picture slot so the rows line up.
  const pictures = panels.some((p) => p.image);
  return (
    <ol style={vars} aria-busy={pending > 0} className={`grid gap-3 py-2 text-(--p-ink) ${cols}`}>
      {panels.map((p, i) => (
        <li key={i} className={`${card} flex flex-col overflow-hidden`}>
          {pictures && <Picture src={p.image} n={i + 1} />}
          <div className="grid gap-1.5 p-4">
            <h3 className="flex items-center gap-2 font-semibold">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-(--p-accent) text-xs font-semibold text-white">
                {i + 1}
              </span>
              {/* The badge numbers the step, so drop a number the model wrote itself ("1.", "Step 2:"). */}
              {unnumbered(p.title)}
            </h3>
            {p.caption && (
              <p className="text-sm leading-relaxed text-(--p-muted)">
                {p.caption}
              </p>
            )}
            <PanelHelp {...p} />
            {p.bubble && (
              <p className="mt-1 border-l-2 border-(--p-accent) pl-3 text-sm italic">
                “{p.bubble}”
              </p>
            )}
          </div>
        </li>
      ))}
      {Array.from({ length: pending }, (_, k) => (
        // A step on its way: picture, numbered badge and lines as soft shimmering blocks.
        <li key={`pending-${k}`} aria-hidden data-pending className={`${card} flex animate-pulse flex-col overflow-hidden motion-reduce:animate-none`}>
          <div className="aspect-video border-b border-(--p-line) bg-(--p-soft)" />
          {/* Same parts as a real card (title, caption, explain button, quote), so nothing jumps when it lands */}
          <div className="grid gap-2.5 p-4">
            <div className="flex items-center gap-2">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-(--p-line) text-xs font-semibold text-(--p-muted)">
                {panels.length + k + 1}
              </span>
              <span className="h-4 w-1/2 rounded bg-(--p-line)" />
            </div>
            <span className="h-3 w-full rounded bg-(--p-soft)" />
            <span className="h-3 w-full rounded bg-(--p-soft)" />
            <span className="h-3 w-3/5 rounded bg-(--p-soft)" />
            <span className="h-8 w-full rounded-md border border-(--p-line)" />
            <span className="h-3 w-2/5 rounded bg-(--p-soft)" />
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Whole picture in a 16:9 box over a blurred copy of itself; a numbered tile when there is none or it fails to load. */
function Picture({ src, n }: { src?: string; n: number }) {
  // The URL that failed: a half URL fails mid-stream, and the full one still gets its chance.
  const [failed, setFailed] = useState("");
  if (!src || src === failed)
    return (
      <div
        aria-hidden
        className="grid aspect-video place-items-center border-b border-(--p-line) text-5xl font-semibold text-(--p-accent) opacity-80"
        style={{
          background:
            "linear-gradient(135deg, color-mix(in srgb, var(--p-accent) 16%, transparent), color-mix(in srgb, var(--p-accent) 3%, transparent))",
        }}
      >
        {String(n).padStart(2, "0")}
      </div>
    );
  return (
    <div className="relative aspect-video overflow-hidden border-b border-(--p-line) bg-(--p-soft)">
      <img
        src={src}
        alt=""
        aria-hidden
        referrerPolicy="no-referrer"
        className="absolute inset-0 size-full scale-110 object-cover opacity-60 blur-xl"
      />
      <img
        src={src}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setFailed(src)}
        className="relative size-full object-contain"
      />
    </div>
  );
}

/** The notebook as a tabbed card: segmented tabs, markdown body, the key point as a callout. */
export function ProTabs({
  title,
  sections,
  renderMarkdown,
}: {
  title: string;
  sections: NotebookSection[];
  renderMarkdown: (text: string) => ReactNode;
}) {
  const [open, setOpen] = useState(0);
  const uid = useId();
  const speakingId = useVoice((s) => s.speakingId);
  const i = Math.min(open, Math.max(sections.length - 1, 0));
  const s = sections[i];
  const readId = `${uid}-${i}`;
  const reading = speakingId === readId;
  const ghost =
    "rounded-md px-2.5 py-1 text-sm font-medium hover:bg-(--p-soft) disabled:opacity-40";

  return (
    <section
      style={vars}
      aria-label={title}
      className={`${card} my-2 grid gap-4 p-5 text-(--p-ink)`}
    >
      <header className="flex items-center justify-between gap-3">
        <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
        {s && (
          <button
            type="button"
            onClick={() => (
              stopSpeaking(),
              !reading &&
                speak(
                  plain(`${s.heading ?? ""}. ${s.body}. ${s.keyPoint ?? ""}`),
                  readId,
                )
            )}
            className={`${ghost} shrink-0 border border-(--p-line)`}
          >
            {reading ? "■ Stop" : "🔊 Read aloud"}
          </button>
        )}
      </header>

      {sections.length > 1 && (
        <div
          role="tablist"
          aria-label={`${title} sections`}
          className="flex gap-1 overflow-x-auto rounded-lg bg-(--p-soft) p-1"
        >
          {sections.map((sec, n) => (
            <button
              key={n}
              type="button"
              role="tab"
              aria-selected={n === i}
              onClick={() => setOpen(n)}
              className={`shrink-0 rounded-md px-3 py-1 text-sm font-medium ${
                n === i
                  ? "bg-(--p-bg) shadow-[0_1px_2px_rgb(0_0_0/0.1)]"
                  : "text-(--p-muted) hover:text-(--p-ink)"
              }`}
            >
              {sec.tab}
            </button>
          ))}
        </div>
      )}

      {s && (
        <div role="tabpanel" className="grid gap-3">
          {s.heading && <h4 className="font-semibold">{s.heading}</h4>}
          <div className="leading-7">{renderMarkdown(s.body ?? "")}</div>
          {s.keyPoint && (
            <p className="flex gap-2 rounded-lg border border-(--p-line) border-l-4 border-l-(--p-accent) bg-(--p-soft) px-3 py-2 text-sm font-medium">
              <span aria-hidden className="text-(--p-accent)">
                ⓘ
              </span>
              {s.keyPoint}
            </p>
          )}
          {sections.length > 1 && (
            <nav
              className="flex items-center justify-between"
              aria-label="Sections"
            >
              <button
                type="button"
                disabled={i === 0}
                onClick={() => setOpen(i - 1)}
                className={ghost}
              >
                ← Previous
              </button>
              <span className="text-xs text-(--p-muted)">
                {i + 1} of {sections.length}
              </span>
              <button
                type="button"
                disabled={i === sections.length - 1}
                onClick={() => setOpen(i + 1)}
                className={ghost}
              >
                Next →
              </button>
            </nav>
          )}
        </div>
      )}
    </section>
  );
}

export function ProTakeaway({ text }: { text?: string }) {
  return (
    <aside
      style={vars}
      className={`${card} border-l-4 border-l-(--p-accent) p-4 text-(--p-ink)`}
    >
      <p className="text-xs font-semibold uppercase tracking-wider text-(--p-accent)">
        Key takeaway
      </p>
      <p className="mt-1 text-lg font-semibold leading-snug">{text}</p>
    </aside>
  );
}

/** A follow-up suggestion chip: one click asks it. */
export function ProQuest({
  label,
  onAsk,
}: {
  label?: string;
  onAsk: () => void;
}) {
  return (
    <button
      type="button"
      style={vars}
      onClick={onAsk}
      className="inline-flex items-center gap-1.5 rounded-full border border-(--p-line) bg-(--p-bg) px-3.5 py-1.5 text-sm font-medium text-(--p-ink) hover:bg-(--p-soft)"
    >
      {label}
      <span aria-hidden className="text-(--p-muted)">
        →
      </span>
    </button>
  );
}

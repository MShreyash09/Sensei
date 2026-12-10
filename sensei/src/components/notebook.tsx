"use client";

import { useId, useState, type CSSProperties, type ReactNode } from "react";

import { speak, stopSpeaking, useVoice } from "@/components/voice";

const MINCHO = "'Shippori Mincho', 'Noto Serif JP', serif";

export type NotebookSection = { tab: string; heading?: string; body: string; keyPoint?: string };

// Washi paper with faint ruling, in both light and dark mode. The --openui-intelligent-* vars recolour the
// kit's Markdown so its text stays ink-on-paper.
const paper: CSSProperties & Record<`--${string}`, string> = {
  background:
    "repeating-linear-gradient(to bottom, transparent 0 27px, rgba(70,90,140,.13) 27px 28px), radial-gradient(circle at 20% 10%, #fbf6ea, #f3ead6)",
  color: "#1f1a14",
  "--openui-intelligent-ink": "#1f1a14",
  "--openui-intelligent-muted": "#5b5146",
  "--openui-intelligent-canvas": "#f6efe0",
};

/** Markdown down to what a voice should say. */
export const plain = (md: string) =>
  md
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[#*_`>|]/g, "")
    .replace(/^\s*[-+]\s+/gm, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1");

/**
 * A ninja's study notebook for the long part of an answer: stab-bound washi pages, one tab per section,
 * a red seal on the key point, and a button that reads the open section aloud.
 */
export function Notebook({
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

  return (
    <section
      aria-label={title}
      className="relative my-2 flex overflow-hidden rounded-sm border-[3px] border-black shadow-[5px_5px_0_#000]"
      style={paper}
    >
      {/* Stab binding (yotsume toji): indigo spine with thread stitches */}
      <div aria-hidden className="relative w-7 shrink-0 bg-[#1f2a52]">
        <div className="absolute inset-y-3 left-1/2 flex -translate-x-1/2 flex-col justify-around">
          {[0, 1, 2, 3, 4].map((n) => (
            <span key={n} className="block h-[3px] w-4 rounded bg-[#e9dfc8]" />
          ))}
        </div>
      </div>
      <div aria-hidden className="w-px shrink-0 bg-[#c8102e]/60" />

      <div className="min-w-0 flex-1 px-5 pb-5 pt-4">
        <header className="mb-3 flex items-baseline justify-between gap-3">
          <h3 className="text-xl font-extrabold leading-tight" style={{ fontFamily: MINCHO }}>
            {title}
          </h3>
          <span className="shrink-0 text-xs font-bold tracking-[0.3em] text-[#c8102e]" style={{ fontFamily: MINCHO }}>
            忍 NOTES
          </span>
        </header>

        {sections.length > 1 && (
          <div role="tablist" aria-label={`${title} sections`} className="-mx-1 mb-4 flex gap-1 overflow-x-auto px-1 pb-1">
            {sections.map((sec, n) => (
              <button
                key={n}
                type="button"
                role="tab"
                aria-selected={n === i}
                onClick={() => setOpen(n)}
                className={`shrink-0 rounded-t-md border-2 border-b-0 border-black px-3 py-1 text-sm font-bold ${
                  n === i ? "bg-[#fffdf7] shadow-[2px_-2px_0_#000]" : "bg-[#e7dcc3] opacity-75 hover:opacity-100"
                }`}
                style={{ fontFamily: MINCHO }}
              >
                {sec.tab}
              </button>
            ))}
          </div>
        )}

        {s && (
          <div role="tabpanel" className="grid gap-3">
            <div className="flex items-start justify-between gap-3">
              {s.heading ? (
                <h4 className="text-lg font-bold underline decoration-[#c8102e] decoration-2 underline-offset-4" style={{ fontFamily: MINCHO }}>
                  {s.heading}
                </h4>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => (stopSpeaking(), !reading && speak(plain(`${s.heading ?? ""}. ${s.body}. ${s.keyPoint ?? ""}`), readId))}
                className="shrink-0 rounded border-2 border-black bg-white px-2 py-0.5 text-xs font-bold hover:bg-black hover:text-white"
              >
                {reading ? "■ Stop" : "📖 Read this"}
              </button>
            </div>

            <div className="leading-7">{renderMarkdown(s.body ?? "")}</div>

            {s.keyPoint && (
              <p className="mt-1 flex items-center gap-3 border-l-4 border-[#c8102e] bg-[#c8102e]/[0.06] py-2 pl-3 pr-2 font-semibold">
                <span
                  aria-hidden
                  className="grid size-9 shrink-0 rotate-[-8deg] place-items-center rounded-full border-2 border-[#c8102e] text-lg font-black text-[#c8102e]"
                  style={{ fontFamily: MINCHO }}
                >
                  要
                </span>
                {s.keyPoint}
              </p>
            )}

            {sections.length > 1 && (
              <nav className="flex justify-between pt-1 text-sm font-bold" aria-label="Notebook pages">
                <button type="button" disabled={i === 0} onClick={() => setOpen(i - 1)} className="disabled:opacity-30">
                  ← {sections[i - 1]?.tab ?? ""}
                </button>
                <span className="text-xs text-[#5b5146]">
                  {i + 1} / {sections.length}
                </span>
                <button type="button" disabled={i === sections.length - 1} onClick={() => setOpen(i + 1)} className="disabled:opacity-30">
                  {sections[i + 1]?.tab ?? ""} →
                </button>
              </nav>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

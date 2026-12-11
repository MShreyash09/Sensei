"use client";

import { PanelHelp } from "@/components/panel-help";
import { useState, type CSSProperties, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";

export interface MangaPanel {
  simple?: string;
  example?: string;
  /** Shown in the narration box at the top. */
  title: string;
  /** Panel artwork, such as a project screenshot. Shown in full colour (touch screens have no hover to reveal it). */
  image?: string;
  alt?: string;
  /** Narration box at the bottom. */
  caption?: ReactNode;
  /** Speech bubble text. */
  bubble?: string;
  /** Big sound effect, like "ドン" or "BOOM". */
  sfx?: string;
  /** Small chips under the caption, such as your stack. */
  tags?: string[];
  /** Makes the whole panel a link. */
  href?: string;
  /** Width relative to the other panels in its row. Default 1. */
  grow?: number;
  /** Id of the page passage this panel came from (extension only): a button asks the page to show it. */
  source?: string;
  /** A slot for a panel that hasn't streamed in yet: drawn as an empty, inking panel. */
  pending?: boolean;
}

/** Fired on window when a panel's source button is pressed; the extension scrolls the page to it. */
export const SOURCE_EVENT = "sensei-source";

export interface MangaPanelsProps {
  /** One array per row, read left to right, top to bottom. */
  rows: MangaPanel[][];
  /** How far the gutters between panels lean, in px. 0 = straight. */
  slant?: number;
  /** Gutter width in px. */
  gap?: number;
  /** Row height in px on screens wider than 640px. Panels stack on phones. */
  rowHeight?: number;
  /** Border colour on hover and focus. */
  accent?: string;
  className?: string;
}

const tone: CSSProperties = {
  backgroundImage: "radial-gradient(#000 1px, transparent 1.3px)",
  backgroundSize: "5px 5px",
};

const speedLines: CSSProperties = {
  background: "repeating-conic-gradient(from 0deg at 50% 50%, #000 0deg 1deg, transparent 1deg 6deg)",
  maskImage: "radial-gradient(circle at 50% 50%, transparent 30%, #000 75%)",
  WebkitMaskImage: "radial-gradient(circle at 50% 50%, transparent 30%, #000 75%)",
};

export function MangaPanels({ rows, slant = 28, gap = 14, rowHeight = 300, accent = "#ff3d7f", className = "" }: MangaPanelsProps) {
  const reduce = useReducedMotion();
  const pictures = rows.some((row) => row.some((p) => p.image));
  let n = 0;
  return (
    <div
      className={`flex flex-col bg-white ${className}`}
      // Vars live here so the rows' phone-width classes can override them (inline styles would win).
      style={{ gap, padding: gap, "--g": `${gap}px`, "--h": `${rowHeight}px`, "--s": `${slant}px`, "--ml": `${gap - slant}px`, "--mh": pictures ? "26rem" : "16rem" } as CSSProperties}
    >
      {rows.map((row, r) => {
        // Alternate the lean each row, like a real page.
        const dir = r % 2 ? -1 : 1;
        return (
          <div
            key={r}
            className="flex flex-col gap-[var(--g)] sm:h-[var(--h)] sm:flex-row sm:gap-0 max-sm:[--s:0px] max-sm:[--ml:0px]"
          >
            {row.map((p, i) => (
              <Panel
                key={i}
                p={p}
                first={i === 0}
                last={i === row.length - 1}
                dir={dir}
                index={n++}
                reduce={!!reduce}
                accent={accent}
              />
            ))}
          </div>
        );
      })}
    </div>
  );
}

function Panel({
  p,
  first,
  last,
  dir,
  index,
  reduce,
  accent,
}: {
  p: MangaPanel;
  first: boolean;
  last: boolean;
  dir: 1 | -1;
  index: number;
  reduce: boolean;
  accent: string;
}) {
  // Shared gutters lean the same way, so a panel's right edge runs parallel to its neighbour's left edge.
  // The next panel overlaps by the slant (negative --ml) so the gutter stays exactly `gap` wide.
  const S = "var(--s)";
  const R = "calc(100% - var(--s))";
  const clip = `polygon(${!first && dir === 1 ? S : "0"} 0, ${!last && dir === -1 ? R : "100%"} 0, ${
    !last && dir === 1 ? R : "100%"
  } 100%, ${!first && dir === -1 ? S : "0"} 100%)`;

  // The URL that failed to load. While an answer streams, the URL can arrive in pieces, so a half URL fails
  // first; remembering which one failed lets the full URL load when it arrives.
  const [failed, setFailed] = useState("");
  const image = p.image && p.image !== failed ? p.image : undefined;
  const Tag = p.href ? motion.a : motion.div;
  return (
    <Tag
      href={p.href}
      className="group relative block bg-black p-[3px] outline-none transition-colors hover:bg-[var(--accent)] focus-visible:bg-[var(--accent)] max-sm:h-[var(--mh)] sm:basis-0"
      style={{ flexGrow: p.grow ?? 1, marginLeft: first ? 0 : "var(--ml)", clipPath: clip, "--accent": accent } as CSSProperties}
      initial={reduce ? false : { opacity: 0, y: 40, scale: 0.96 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      // A sliver in view is enough: tall phone panels would otherwise stay hidden until mostly on screen.
      viewport={{ once: true, amount: 0.05 }}
      transition={{ duration: 0.6, delay: (index % 4) * 0.08, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="relative size-full overflow-hidden bg-white text-black" style={{ clipPath: clip }}>
        {!image && <div aria-hidden className="absolute inset-0 bg-gradient-to-br from-neutral-200 to-neutral-400" />}

        {/* Screentone shading fades out as the panel comes alive */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-30 mix-blend-multiply transition-opacity duration-500 group-hover:opacity-0"
          style={tone}
        />
        <div
          aria-hidden
          className={`pointer-events-none absolute inset-0 transition-opacity duration-300 group-hover:opacity-40 ${image ? "opacity-0" : "opacity-25"}`}
          style={speedLines}
        />

        {p.sfx && (
          <span
            aria-hidden
            className="absolute right-[calc(var(--s)+14px)] top-12 z-10 rotate-[-10deg] font-black leading-none text-white transition-transform duration-300 group-hover:scale-125"
            style={{
              fontFamily: "'Shippori Mincho', 'Noto Serif JP', serif",
              fontSize: "clamp(1.75rem, 4vw, 3.25rem)",
              WebkitTextStroke: "3px #000",
              paintOrder: "stroke fill",
              textShadow: "5px 5px 0 #000",
            }}
          >
            {p.sfx}
          </span>
        )}

        {p.pending ? (
          // Still being drawn: a blank title box and a thought bubble of dots, over the screentone and speed lines.
          <div aria-hidden data-pending className="relative flex h-full flex-col justify-between py-3" style={{ paddingInline: "calc(var(--s) + 12px)" }}>
            <span className="h-7 w-2/5 border-2 border-black bg-white shadow-[3px_3px_0_#000]" />
            <span className="flex gap-2 self-center rounded-[50%] border-2 border-black bg-white px-6 py-4">
              {[0, 1, 2].map((d) => (
                <motion.span
                  key={d}
                  className="size-2.5 rounded-full bg-black"
                  animate={reduce ? undefined : { opacity: [0.15, 1, 0.15], y: [0, -3, 0] }}
                  transition={{ duration: 0.9, repeat: Infinity, delay: d * 0.18 }}
                />
              ))}
            </span>
            <span className="h-12 w-4/5 bg-black/80" />
          </div>
        ) : (
        <div className="relative flex h-full flex-col overflow-y-auto justify-between gap-2 py-3" style={{ paddingInline: "calc(var(--s) + 12px)" }}>
          <h3 className="relative z-20 self-start border-2 border-black bg-white px-2 py-1 text-sm font-black uppercase tracking-wide shadow-[3px_3px_0_#000]">
            {p.title}
          </h3>

          {image && (
            // The whole picture, letterboxed over a blurred copy of itself, so nothing is cropped.
            <div className="relative min-h-0 flex-1 overflow-hidden border-2 border-black bg-black">
              <img
                src={image}
                alt=""
                aria-hidden
                referrerPolicy="no-referrer"
                className="absolute inset-0 size-full scale-110 object-cover opacity-60 blur-md"
              />
              <img
                src={image}
                alt={p.alt ?? ""}
                loading="lazy"
                referrerPolicy="no-referrer"
                // Hotlinked search images can 404 or block us: drop the frame and keep the text.
                onError={() => setFailed(image)}
                className="relative size-full object-contain"
              />
              {p.bubble && (
                <p className="absolute bottom-2 left-2 max-w-[75%] rounded-[50%] border-2 border-black bg-white px-4 py-2 text-center text-xs font-bold leading-snug">
                  {p.bubble}
                </p>
              )}
            </div>
          )}

          {p.bubble && !image && (
            <p className="relative max-w-[70%] self-center rounded-[50%] border-2 border-black bg-white px-5 py-3 text-center text-sm font-bold leading-snug">
              {p.bubble}
              <svg aria-hidden viewBox="0 0 20 16" className="absolute -bottom-[13px] left-[30%] w-5 overflow-visible">
                <path d="M0 0 L8 16 L16 0" fill="#fff" stroke="#000" strokeWidth="2" />
                <path d="M1 0 L15 0" stroke="#fff" strokeWidth="3" />
              </svg>
            </p>
          )}

          {(p.caption || p.simple || p.source || p.tags?.length) && (
            <div className="flex flex-col items-start gap-2">
              {p.caption && <p className="max-w-md bg-black px-3 py-2 text-sm leading-snug text-white">{p.caption}</p>}
              <PanelHelp {...p} />
              {p.source && (
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new CustomEvent(SOURCE_EVENT, { detail: p.source }))}
                  className="relative z-20 border-2 border-black bg-[#ffe14d] px-2 py-0.5 text-[11px] font-black uppercase shadow-[2px_2px_0_#000] hover:bg-white"
                >
                  ↗ Show on page
                </button>
              )}
              {!!p.tags?.length && (
                <ul className="flex flex-wrap gap-1.5">
                  {p.tags.map((t) => (
                    <li key={t} className="border border-black bg-white px-1.5 py-0.5 font-mono text-[10px] uppercase">
                      {t}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
        )}
      </div>
    </Tag>
  );
}

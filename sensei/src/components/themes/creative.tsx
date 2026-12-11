"use client";

import { PanelHelp } from "@/components/panel-help";
import {
  useId,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from "react";
import { motion, useReducedMotion } from "motion/react";

import type { MangaPanel } from "@/components/kami/manga-panel";
import { plain, type NotebookSection } from "@/components/notebook";
import { unnumbered } from "@/components/themes/professional";
import { speak, stopSpeaking, useVoice } from "@/components/voice";

/**
 * The Creative theme: an old-world European travel journal. Answers arrive as a lesson ticket, a handwritten
 * note, postcards, a leather journal, a wax-sealed letter and ticket stubs, over a watercolour town whose sky
 * follows the reader's clock. Paper stays cream in light and dark mode, so it pins its own ink colours.
 */
const INK = "#2b2118";
const SEPIA = "#7a5c3e";
const PAPER = "#fbf5e6";
const WAX = "#9b1c24";
const SERIF = "'Playfair Display', Georgia, serif";
const HAND = "'Caveat', 'Segoe Print', cursive";

const paper = {
  color: INK,
  "--openui-intelligent-ink": INK,
  "--openui-intelligent-muted": SEPIA,
  "--openui-intelligent-canvas": PAPER,
  "--openui-text-neutral-primary": INK,
  "--openui-text-neutral-secondary": SEPIA,
} as CSSProperties;

// ---------------------------------------------------------------- sky clock

export type Sky = "dawn" | "day" | "dusk" | "night";
const SKIES: Sky[] = ["dawn", "day", "dusk", "night"];

function skyNow(): Sky {
  // ?sky=night previews another time of day.
  const forced = new URLSearchParams(location.search).get("sky") as Sky;
  if (SKIES.includes(forced)) return forced;
  const h = new Date().getHours();
  return h >= 5 && h < 8
    ? "dawn"
    : h >= 8 && h < 17
      ? "day"
      : h >= 17 && h < 20
        ? "dusk"
        : "night";
}
const everyMinute = (cb: () => void) => {
  const t = setInterval(cb, 60_000);
  return () => clearInterval(t);
};

/** The time of day on the reader's clock ("day" on the server, so the first render matches). */
export const useSky = () =>
  useSyncExternalStore(everyMinute, skyNow, () => "day" as Sky);

// ---------------------------------------------------------------- scenery

// Fixed star positions, so server and client draw the same sky.
const STARS = Array.from({ length: 40 }, (_, i) => [
  (i * 397) % 1600,
  (i * 173) % 420,
  0.6 + ((i * 7) % 5) / 4,
]);

/**
 * The watercolour town behind the chat: sky (colours from the [data-sky] CSS variables), sun or moon, drifting
 * clouds, hills, and a row of gabled houses with a spire whose windows light up after dusk.
 */
export function Scene({ sky }: { sky: Sky }) {
  const lit = sky === "dusk" || sky === "night";
  const orb = {
    dawn: [260, 520, "#ffd9a0"],
    day: [1250, 170, "#fff6d6"],
    dusk: [1320, 500, "#ffb36b"],
    night: [1220, 150, "#f4f1dc"],
  }[sky];
  return (
    <svg
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0 size-full"
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMax slice"
    >
      <defs>
        <linearGradient id="scene-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: "var(--sky-top)" }} />
          <stop offset="0.55" style={{ stopColor: "var(--sky-mid)" }} />
          <stop offset="1" style={{ stopColor: "var(--sky-low)" }} />
        </linearGradient>
        <radialGradient id="scene-glow">
          <stop offset="0" stopColor={orb[2] as string} stopOpacity=".9" />
          <stop offset="1" stopColor={orb[2] as string} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1600" height="900" fill="url(#scene-sky)" />
      {sky === "night" && <NightSky />}
      <circle cx={orb[0]} cy={orb[1]} r="160" fill="url(#scene-glow)" />
      <circle
        cx={orb[0]}
        cy={orb[1]}
        r={sky === "night" ? 34 : 46}
        fill={orb[2] as string}
      />
      <g fill="#fff" opacity={sky === "night" ? 0.12 : 0.7}>
        {[
          [120, 160, 1],
          [700, 110, 1.3],
          [1100, 260, 0.9],
        ].map(([x, y, s], i) => (
          <g
            key={i}
            className="scene-cloud"
            style={{ animationDuration: `${90 + i * 40}s` }}
          >
            <g transform={`translate(${x} ${y}) scale(${s})`}>
              <ellipse cx="0" cy="0" rx="90" ry="26" />
              <ellipse cx="-40" cy="-14" rx="44" ry="28" />
              <ellipse cx="30" cy="-22" rx="52" ry="34" />
            </g>
          </g>
        ))}
      </g>
      {/* far hills, then the town */}
      <path
        d="M0 700 C200 620 380 660 560 640 C760 615 900 680 1100 650 C1300 620 1450 660 1600 640 V900 H0 Z"
        style={{ fill: "var(--hill)" }}
        opacity=".75"
      />
      <path
        style={{ fill: "var(--roof)" }}
        d="M0 900 V760 L40 730 L80 760 V740 H120 V700 L160 668 L200 700 V745 H230 V710 L262 690 V650 H274 V690 L300 710 V760 H340 V720 L380 690 L420 720 V770
           H470 V600 L482 560 L494 600 V690 L530 660 L570 690 V760 H610 V735 L650 705 L690 735 V780 H1600 V900 Z
           M900 900 V780 H930 V730 L970 700 L1010 730 V760 H1040 V700 H1052 V660 H1064 V700 L1100 680 L1140 705 V760 H1180 V720 L1225 685 L1270 720 V770
           H1300 V740 L1340 712 L1380 740 V700 L1420 670 L1460 700 V760 H1500 V730 L1550 700 L1600 730 V900 Z"
      />
      {sky === "night" && <Lanterns />}
      <g fill={lit ? "#f7c95b" : "#ffffff"} opacity={lit ? 0.95 : 0.35}>
        {[
          [52, 765],
          [140, 712],
          [150, 740],
          [180, 720],
          [280, 728],
          [360, 735],
          [395, 745],
          [512, 700],
          [545, 712],
          [630, 745],
          [948, 745],
          [985, 740],
          [1110, 715],
          [1125, 740],
          [1205, 735],
          [1240, 745],
          [1320, 750],
          [1400, 712],
          [1440, 720],
          [1530, 745],
        ].map(([x, y], i) => (
          <rect
            key={i}
            x={x}
            y={y}
            width="10"
            height="14"
            rx="1"
            className={sky === "night" ? "scene-flicker" : undefined}
            style={{ animationDelay: `${(i * 1.7) % 6}s` }}
          />
        ))}
      </g>
    </svg>
  );
}

// Stars packed along the Milky Way's diagonal band, fixed like STARS.
const BAND = Array.from({ length: 70 }, (_, i) => {
  const t = i / 70;
  return [
    t * 1600,
    40 + t * 380 + (((i * 61) % 90) - 45),
    0.4 + ((i * 3) % 4) / 5,
  ];
});

/** The night sky: a shimmering Milky Way, twinkling stars and two shooting stars. */
function NightSky() {
  return (
    <g>
      <defs>
        <radialGradient id="scene-band">
          <stop offset="0" stopColor="#e8dcff" stopOpacity=".28" />
          <stop offset=".6" stopColor="#b9a4e8" stopOpacity=".1" />
          <stop offset="1" stopColor="#b9a4e8" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="scene-horizon" cx=".5" cy="1" r=".7">
          <stop offset="0" stopColor="#ffb27a" stopOpacity=".45" />
          <stop offset="1" stopColor="#ffb27a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="scene-trail" x1="0" x2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#fff" />
        </linearGradient>
      </defs>
      {/* the town's warm glow on the horizon */}
      <rect y="380" width="1600" height="520" fill="url(#scene-horizon)" />
      <ellipse
        className="scene-shimmer"
        cx="800"
        cy="230"
        rx="900"
        ry="110"
        transform="rotate(14 800 230)"
        fill="url(#scene-band)"
      />
      <g fill="#fff">
        {[...STARS, ...BAND].map(([x, y, r], i) => (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={r}
            className="scene-twinkle"
            style={{ animationDelay: `${(i % 9) * 0.5}s` }}
          />
        ))}
      </g>
      {[
        [1300, 80, 0],
        [700, 40, 6.5],
      ].map(([x, y, delay], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(152)`}>
          <line
            className="scene-shoot"
            x1="0"
            x2="120"
            stroke="url(#scene-trail)"
            strokeWidth="2"
            strokeLinecap="round"
            style={{ animationDelay: `${delay}s` }}
          />
        </g>
      ))}
    </g>
  );
}

/** Paper lanterns rising slowly from the rooftops. */
function Lanterns() {
  return (
    <g>
      <defs>
        <radialGradient id="scene-lantern">
          <stop offset="0" stopColor="#ffe1a1" />
          <stop offset=".35" stopColor="#ffb054" stopOpacity=".8" />
          <stop offset="1" stopColor="#ff8a3d" stopOpacity="0" />
        </radialGradient>
      </defs>
      {[90, 260, 420, 560, 980, 1090, 1230, 1380, 1520].map((x, i) => (
        <g
          key={i}
          className="scene-lantern"
          style={{
            animationDuration: `${22 + (i % 4) * 6}s`,
            animationDelay: `${-i * 4.3}s`,
          }}
        >
          <circle cx={x} cy={760} r={14 + (i % 3) * 3} fill="url(#scene-lantern)" />
        </g>
      ))}
    </g>
  );
}

// ---------------------------------------------------------------- answer parts

/** The lesson's title on a taped travel ticket. The Japanese seal is an Anime thing, so it isn't shown here. */
export function CreTitle({ title }: { title?: string }) {
  return (
    <header style={paper} className="py-3">
      <div
        className="relative inline-block -rotate-1 rounded-sm border border-[#c9ad82] px-6 py-3 shadow-[2px_3px_0_rgb(60_40_20/0.15)]"
        style={{ background: PAPER }}
      >
        <span
          aria-hidden
          className="absolute -top-2 left-8 h-4 w-16 -rotate-6 bg-[#e9dca9]/85"
        />
        <p
          className="text-[10px] font-semibold uppercase tracking-[0.4em] text-[#7a5c3e]"
          style={{ fontFamily: SERIF }}
        >
          Today&apos;s lesson
        </p>
        <h2
          className="text-2xl font-extrabold italic leading-tight sm:text-3xl"
          style={{ fontFamily: SERIF }}
        >
          {title}
        </h2>
      </div>
    </header>
  );
}

/** Sensei's line as a handwritten note clipped beside him. */
export function CreSays({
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
    <div style={paper} className="flex items-center gap-5 py-3">
      {avatar}
      <div
        className="relative min-w-0 rotate-[0.6deg] rounded-sm px-5 py-3 shadow-[2px_3px_6px_rgb(60_40_20/0.18)]"
        style={{
          background: `repeating-linear-gradient(${PAPER} 0 29px, #d9e3ee 29px 30px)`,
        }}
      >
        <svg
          aria-hidden
          viewBox="0 0 16 40"
          className="absolute -top-3 left-5 h-9 w-4"
          fill="none"
          stroke="#8a8f96"
          strokeWidth="2"
        >
          <path d="M5 30 V8 a3 3 0 0 1 6 0 V34 a5 5 0 0 1 -10 0 V12" />
        </svg>
        {streaming ? (
          <motion.p
            className="text-2xl"
            style={{ fontFamily: HAND }}
            animate={reduce ? undefined : { opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 1.4, repeat: Infinity }}
          >
            writing…
          </motion.p>
        ) : (
          <motion.p
            className="text-[1.45rem] leading-[30px]"
            style={{ fontFamily: HAND }}
            initial={reduce ? false : { clipPath: "inset(0 100% 0 0)" }}
            animate={{ clipPath: "inset(0 0% 0 0)" }}
            transition={{ duration: 1.1, ease: "easeOut" }}
          >
            {text}
          </motion.p>
        )}
      </div>
    </div>
  );
}

/** A small tilt per card, the same on every render. */
const tilt = (i: number) => (((i * 37) % 5) - 2) * 0.7;

/** The manga page as postcards: a picture on the front; click (or Enter) to turn one over and read the back. */
export function CrePostcards({
  panels,
  perRow,
  pending = 0,
}: {
  panels: MangaPanel[];
  perRow: number;
  /** Blank postcards for cards still being written. */
  pending?: number;
}) {
  const cols =
    perRow === 1
      ? ""
      : perRow === 3
        ? "sm:grid-cols-2 lg:grid-cols-3"
        : "sm:grid-cols-2";
  return (
    <div style={paper} className="py-3">
      <ol aria-busy={pending > 0} className={`grid list-none gap-6 ${cols}`}>
        {panels.map((p, i) => (
          <li
            key={i}
            style={{ rotate: `${tilt(i)}deg` }}
            className="transition-[rotate,translate] duration-300 hover:-translate-y-1 hover:!rotate-0"
          >
            <Postcard p={p} n={i + 1} />
            <PanelHelp {...p} />
          </li>
        ))}
        {Array.from({ length: pending }, (_, k) => (
          // A postcard still being written: blank card, an empty stamp outline, a faint line of handwriting.
          <li key={`pending-${k}`} aria-hidden data-pending style={{ rotate: `${tilt(panels.length + k)}deg` }}>
            <div className="relative grid aspect-[4/3] w-full place-items-center rounded-sm border border-[#d8c6a6] bg-[#efe3c8] shadow-[3px_4px_10px_rgb(60_40_20/0.18)]">
              <span className="absolute right-4 top-4 h-14 w-11 rounded-[3px] border-2 border-dashed border-[#b89a6e]" />
              <span className="absolute inset-x-6 bottom-8 h-px bg-[#cbb48c]" />
              <span className="absolute inset-x-6 bottom-14 h-px bg-[#cbb48c]" />
              <span
                className="animate-pulse text-2xl text-[#7a5c3e]/70 motion-reduce:animate-none"
                style={{ fontFamily: HAND }}
              >
                writing…
              </span>
            </div>
            {/* Where the real card's "Explain this panel" strip will sit, so the grid doesn't grow when it lands */}
            <span className="mt-2 block h-8 rounded-sm border border-dashed border-[#d8c6a6]" />
          </li>
        ))}
      </ol>
      <p
        className="mt-3 text-center text-lg text-[#7a5c3e]"
        style={{ fontFamily: HAND }}
      >
        Tap a postcard to turn it over ↻
      </p>
    </div>
  );
}

function Postcard({ p, n }: { p: MangaPanel; n: number }) {
  const [back, setBack] = useState(false);
  // The URL that failed: a half URL fails mid-stream, and the full one still gets its chance.
  const [failed, setFailed] = useState("");
  const picture = p.image && p.image !== failed;
  const face =
    "absolute inset-0 overflow-hidden rounded-sm border border-[#d8c6a6] shadow-[3px_4px_10px_rgb(60_40_20/0.25)] [backface-visibility:hidden]";
  return (
    <button
      type="button"
      aria-pressed={back}
      aria-label={`Postcard ${n}: ${unnumbered(p.title)}. ${back ? "Showing the back" : "Turn over to read"}`}
      onClick={() => setBack((b) => !b)}
      className="block aspect-[4/3] w-full cursor-pointer text-left [perspective:1200px]"
    >
      <div
        className="relative size-full transition-transform duration-700 [transform-style:preserve-3d] motion-reduce:transition-none"
        style={{ transform: back ? "rotateY(180deg)" : "none" }}
      >
        {/* front: picture (or a painted wash), title in ink, a stamp */}
        <div aria-hidden={back} className={`${face} bg-[#efe3c8] p-2.5`}>
          <div className="relative size-full overflow-hidden">
            {picture ? (
              <>
                <img
                  src={p.image}
                  alt=""
                  aria-hidden
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 size-full scale-110 object-cover opacity-50 blur-lg"
                />
                <img
                  src={p.image}
                  alt=""
                  referrerPolicy="no-referrer"
                  onError={() => setFailed(p.image ?? "")}
                  className="relative size-full object-contain [filter:sepia(.25)_saturate(1.05)]"
                />
              </>
            ) : (
              <Painting n={n} />
            )}
            <span
              className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent px-3 pb-2 pt-8 text-2xl font-bold text-white"
              style={{ fontFamily: HAND }}
            >
              {unnumbered(p.title)}
            </span>
          </div>
          <Stamp n={n} className="absolute right-4 top-4" />
        </div>

        {/* back: the message, the P.S., address lines and a postmark */}
        <div
          aria-hidden={!back}
          className={`${face} grid grid-cols-[1fr_auto] gap-3 bg-[#fbf5e6] p-4 [transform:rotateY(180deg)]`}
        >
          <div className="min-w-0 overflow-y-auto border-r border-[#d8c6a6] pr-3">
            <p
              className="text-sm font-semibold italic text-[#7a5c3e]"
              style={{ fontFamily: SERIF }}
            >
              {unnumbered(p.title)}
            </p>
            {p.caption && (
              <p
                className="mt-1 text-xl leading-6"
                style={{ fontFamily: HAND }}
              >
                {p.caption}
              </p>
            )}
            {p.bubble && (
              <p
                className="mt-2 text-lg leading-6 text-[#9b1c24]"
                style={{ fontFamily: HAND }}
              >
                P.S. {p.bubble.replace(/^\s*P\.?\s*S\.?:?\s*/i, "")}
              </p>
            )}
          </div>
          <div className="flex w-20 flex-col items-center gap-3 sm:w-24">
            <Stamp n={n} />
            <span className="grid size-16 -rotate-12 place-items-center rounded-full border-2 border-[#7a5c3e]/60 text-center text-[9px] font-bold uppercase leading-tight tracking-wider text-[#7a5c3e]/80">
              Sensei
              <br />
              post
            </span>
            <span className="mt-auto grid w-full gap-3 pb-2">
              <span className="h-px bg-[#c9ad82]" />
              <span className="h-px bg-[#c9ad82]" />
              <span className="h-px bg-[#c9ad82]" />
            </span>
          </div>
        </div>
      </div>
    </button>
  );
}

/** A little watercolour landscape for a postcard with no photo; each card gets its own palette. */
function Painting({ n }: { n: number }) {
  const [sky, far, near, sun] = [
    ["#9cc3d5", "#9fb79a", "#6f8f62", "#f4d9a8"],
    ["#e9b9a0", "#b8a5a8", "#8a7186", "#fbe3b8"],
    ["#a9c7c0", "#c9b48a", "#9a7b4f", "#f6e2b0"],
    ["#b7b9dc", "#8f9cc0", "#5e6c98", "#f3e6c4"],
  ][(n - 1) % 4];
  return (
    <svg
      aria-hidden
      viewBox="0 0 160 120"
      preserveAspectRatio="xMidYMid slice"
      className="size-full"
    >
      <rect width="160" height="120" fill={sky} />
      <circle
        cx={30 + ((n * 37) % 100)}
        cy="38"
        r="14"
        fill={sun}
        opacity=".9"
      />
      <path
        d="M0 80 C30 62 55 70 80 64 C110 56 135 72 160 62 V120 H0 Z"
        fill={far}
        opacity=".85"
      />
      <path
        d="M0 98 C40 84 70 96 100 88 C125 82 145 92 160 86 V120 H0 Z"
        fill={near}
      />
    </svg>
  );
}

const STAMP_COLOURS = [
  "#9b1c24",
  "#2f5d50",
  "#2a4a7a",
  "#b06a1b",
  "#5b3a6b",
  "#3d5a2a",
];

/** A postage stamp with the step number: a white edge punched with perforations around a coloured face. */
function Stamp({ n, className = "" }: { n: number; className?: string }) {
  return (
    <span
      aria-hidden
      className={`grid h-12 w-10 place-items-center p-[4px] drop-shadow-sm ${className}`}
      style={{
        background:
          "radial-gradient(circle, transparent 1.6px, #fff 2px) -3px -3px / 6px 6px",
      }}
    >
      <span
        className="grid size-full place-items-center text-lg font-extrabold italic text-white"
        style={{
          background: STAMP_COLOURS[(n - 1) % STAMP_COLOURS.length],
          fontFamily: SERIF,
        }}
      >
        {n}
      </span>
    </span>
  );
}

/** The notebook as a leather travel journal: ribbon-bookmark tabs, dotted pages, N.B. on the key point. */
export function CreJournal({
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
  const ribbons = ["#7d8f69", "#c08a3e", "#b05a5a", "#5a7391", "#8a6b9c"];

  return (
    <section
      aria-label={title}
      className="relative my-3 rounded-lg p-2.5 pr-6 shadow-[0_6px_16px_rgb(40_25_10/0.35)]"
      style={{
        background: "radial-gradient(circle at 30% 20%, #8a5a36, #5e3a20 70%)",
      }}
    >
      {/* elastic strap */}
      <span
        aria-hidden
        className="absolute inset-y-0 right-2 w-2.5 rounded-sm bg-[#231710]"
      />
      <div
        style={{
          ...paper,
          background: `radial-gradient(#d8c8a8 1px, transparent 1.2px) 0 0 / 22px 22px, ${PAPER}`,
        }}
        className="rounded-md px-5 pb-5 pt-4"
      >
        <header className="mb-3 flex items-baseline justify-between gap-3">
          <h3
            className="text-2xl font-extrabold italic leading-tight"
            style={{ fontFamily: SERIF }}
          >
            {title}
          </h3>
          <span
            className="shrink-0 text-xl text-[#7a5c3e]"
            style={{ fontFamily: HAND }}
          >
            journal
          </span>
        </header>

        {sections.length > 1 && (
          <div
            role="tablist"
            aria-label={`${title} sections`}
            className="-mx-1 mb-4 flex gap-1.5 overflow-x-auto px-1 pt-1"
          >
            {sections.map((sec, n) => (
              <button
                key={n}
                type="button"
                role="tab"
                aria-selected={n === i}
                onClick={() => setOpen(n)}
                className={`shrink-0 rounded-b-md px-3 pb-1.5 text-lg font-bold text-white transition-[padding] ${n === i ? "pt-3" : "pt-1 opacity-80 hover:opacity-100"}`}
                style={{
                  background: ribbons[n % ribbons.length],
                  fontFamily: HAND,
                }}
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
                <h4
                  className="text-xl font-semibold italic"
                  style={{ fontFamily: SERIF }}
                >
                  {s.heading}
                </h4>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => (
                  stopSpeaking(),
                  !reading &&
                    speak(
                      plain(
                        `${s.heading ?? ""}. ${s.body}. ${s.keyPoint ?? ""}`,
                      ),
                      readId,
                    )
                )}
                className="shrink-0 rounded-full border border-[#7a5c3e] px-3 py-0.5 text-sm font-semibold text-[#7a5c3e] hover:bg-[#7a5c3e] hover:text-white"
                style={{ fontFamily: SERIF }}
              >
                {reading ? "■ Stop" : "Read aloud"}
              </button>
            </div>

            <div className="leading-7">{renderMarkdown(s.body ?? "")}</div>

            {s.keyPoint && (
              <p
                className="flex items-baseline gap-3 text-xl leading-7"
                style={{ fontFamily: HAND }}
              >
                <span className="shrink-0 text-2xl font-bold text-[#9b1c24]">
                  N.B.
                </span>
                <span className="underline decoration-[#9b1c24]/50 decoration-wavy underline-offset-4">
                  {s.keyPoint}
                </span>
              </p>
            )}

            {sections.length > 1 && (
              <nav
                className="flex items-center justify-between pt-1 text-lg"
                style={{ fontFamily: HAND }}
                aria-label="Journal pages"
              >
                <button
                  type="button"
                  disabled={i === 0}
                  onClick={() => setOpen(i - 1)}
                  className="disabled:opacity-30"
                >
                  ← turn back
                </button>
                <span
                  className="text-sm text-[#7a5c3e]"
                  style={{ fontFamily: SERIF }}
                >
                  page {i + 1} of {sections.length}
                </span>
                <button
                  type="button"
                  disabled={i === sections.length - 1}
                  onClick={() => setOpen(i + 1)}
                  className="disabled:opacity-30"
                >
                  turn the page →
                </button>
              </nav>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

/** The one thing to remember, as a letter closed with a wax seal. `seal` presses the seal on (no flashing). */
export function CreLetter({ text, seal }: { text?: string; seal: boolean }) {
  const reduce = useReducedMotion();
  return (
    <aside style={paper} className="relative mx-auto my-4 max-w-xl">
      <div className="relative overflow-hidden rounded-sm border border-[#d8c6a6] bg-[#f6ecd6] px-8 pb-8 pt-24 text-center shadow-[3px_5px_14px_rgb(60_40_20/0.25)]">
        {/* envelope flap */}
        <svg
          aria-hidden
          viewBox="0 0 100 20"
          preserveAspectRatio="none"
          className="absolute inset-x-0 top-0 h-12 w-full"
        >
          <path
            d="M0 0 L50 18 L100 0"
            fill="#efe0c2"
            stroke="#d8c6a6"
            strokeWidth=".4"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <p
          className="text-xs font-semibold uppercase tracking-[0.35em] text-[#7a5c3e]"
          style={{ fontFamily: SERIF }}
        >
          Remember this
        </p>
        <p
          className="mt-2 text-2xl font-semibold italic leading-snug"
          style={{ fontFamily: SERIF }}
        >
          {text}
        </p>
      </div>
      <motion.span
        key={seal ? "pressed" : "still"}
        aria-hidden
        className="absolute left-1/2 top-6 grid size-14 -translate-x-1/2 place-items-center rounded-full text-2xl font-extrabold italic text-[#f3c9b0] shadow-[0_3px_6px_rgb(0_0_0/0.35)]"
        style={{
          background: `radial-gradient(circle at 35% 30%, #c43a3f, ${WAX} 60%, #6e1016)`,
          fontFamily: SERIF,
        }}
        initial={
          seal && !reduce ? { scale: 1.8, opacity: 0, rotate: -25 } : false
        }
        animate={{ scale: 1, opacity: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 380, damping: 14 }}
      >
        S
      </motion.span>
    </aside>
  );
}

/** A follow-up as a perforated ticket stub: one click asks it. */
export function CreTicket({
  label,
  onAsk,
}: {
  label?: string;
  onAsk: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onAsk}
      className="group inline-flex items-stretch text-[#2b2118] transition-transform duration-200 hover:-translate-y-0.5 hover:-rotate-2"
      style={{
        // Notched ticket ends.
        mask: "radial-gradient(circle 7px at 0 50%, transparent 98%, #000) left / 51% 100% no-repeat, radial-gradient(circle 7px at 100% 50%, transparent 98%, #000) right / 51% 100% no-repeat",
      }}
    >
      <span
        className="grid place-items-center bg-[#b06a1b] px-3 text-xs font-bold uppercase tracking-widest text-[#fbf5e6]"
        style={{ fontFamily: SERIF }}
      >
        Ask
      </span>
      <span
        className="border-l-2 border-dashed border-[#b06a1b] bg-[#f3e3bf] py-2 pl-3 pr-5 text-left text-lg font-bold leading-tight group-hover:bg-[#f8ebcc]"
        style={{ fontFamily: HAND }}
      >
        {label}
      </span>
    </button>
  );
}

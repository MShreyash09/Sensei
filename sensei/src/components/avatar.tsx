"use client";

import { useId, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";

export type AvatarStyle = "anime" | "professional" | "creative";
export type Look = { skin: string; hair: string; eyes: string; outfit: string; glasses: boolean };

/** The male preset's look in each style. Users recolour these in Settings. */
export const DEFAULT_LOOKS: Record<AvatarStyle, Look> = {
  anime: { skin: "#ffe0c4", hair: "#1d1b30", eyes: "#b3262e", outfit: "#1f2a52", glasses: false },
  professional: { skin: "#f2c4a0", hair: "#3a2a22", eyes: "#5a3a22", outfit: "#22385c", glasses: true },
  creative: { skin: "#f0bf98", hair: "#151515", eyes: "#5a3520", outfit: "#f6a12b", glasses: false },
};

export const SKIN_TONES = ["#ffe0c4", "#f2c4a0", "#e0a57a", "#b87a4f", "#8a5634", "#5c3a24"];

/** Lighten (amt > 0) or darken (amt < 0) a #rrggbb colour. */
function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (s: number) => {
    const c = (n >> s) & 255;
    return Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt);
  };
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}

/**
 * Sensei's head and shoulders in each style. Blinks; the mouth moves while `speaking`. Click to replay.
 * `word` counts spoken words (speech word-boundary events): each one opens the mouth once, for `wordMs`.
 * Voices that report no words leave it at 0, and the mouth just flaps.
 */
export function Avatar({
  variant,
  look = DEFAULT_LOOKS[variant],
  speaking,
  word = 0,
  wordMs = 300,
  onClick,
  size = 56,
  label,
}: {
  variant: AvatarStyle;
  look?: Look;
  speaking: boolean;
  word?: number;
  wordMs?: number;
  onClick?: () => void;
  size?: number;
  label?: string;
}) {
  const reduce = useReducedMotion();
  const uid = useId().replace(/:/g, "");
  const talk = speaking && !reduce;
  const Style = { anime: Anime, professional: Professional, creative: Creative }[variant];
  const svg = (
    <svg viewBox="0 0 120 120" width={size} height={size} className="block">
      <defs>
        <clipPath id={`clip-${uid}`}>
          <circle cx="60" cy="60" r="58" />
        </clipPath>
        <linearGradient id={`bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff3cac" />
          <stop offset="0.5" stopColor="#784ba0" />
          <stop offset="1" stopColor="#2b86c5" />
        </linearGradient>
      </defs>
      <g clipPath={`url(#clip-${uid})`}>
        <Style look={look} talk={talk} lip={{ word, wordMs }} bg={`url(#bg-${uid})`} />
      </g>
      {variant === "anime" && <circle cx="60" cy="60" r="57" fill="none" stroke="#000" strokeWidth="4" />}
      {variant === "professional" && <circle cx="60" cy="60" r="58" fill="none" stroke="#cbd5e1" strokeWidth="2" />}
    </svg>
  );
  if (!onClick)
    return (
      <span aria-label={label} role={label ? "img" : undefined} className="shrink-0">
        {svg}
      </span>
    );
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label ?? (speaking ? "Sensei is speaking" : "Hear Sensei")}
      title="Hear it again"
      className="shrink-0 cursor-pointer rounded-full"
    >
      {svg}
    </button>
  );
}

type Lip = { word: number; wordMs: number };
type Part = { look: Look; talk: boolean; lip: Lip; bg: string };

const BODY = "M6 124 C8 102 26 93 45 90 L75 90 C94 93 112 102 114 124 Z";
const NECK = "M51 68 L51 92 Q60 98 69 92 L69 68 Z";

/** Closes both eyes every few seconds. */
function Blink({ children }: { children: ReactNode }) {
  return (
    <motion.g
      // SVG transforms here are relative to the group's own box: 50% 50% is the eye line.
      style={{ transformOrigin: "50% 50%" }}
      animate={{ scaleY: [1, 1, 0.1, 1] }}
      transition={{ duration: 4.2, times: [0, 0.93, 0.965, 1], repeat: Infinity }}
    >
      {children}
    </motion.g>
  );
}

/** A closed mouth at rest; an open, moving one while talking. */
function Mouth({
  talk,
  lip,
  closed,
  cy = 70,
  fill = "#7a2232",
  stroke,
}: {
  talk: boolean;
  lip: Lip;
  closed: ReactNode;
  cy?: number;
  fill?: string;
  stroke?: string;
}) {
  if (!talk) return <>{closed}</>;
  const synced = lip.word > 0;
  return (
    <motion.ellipse
      // A new key per word restarts the open-close, so the mouth moves with the words and rests between them.
      key={synced ? lip.word : "loop"}
      cx="60"
      cy={cy}
      rx="4.5"
      ry="3.6"
      fill={fill}
      stroke={stroke}
      strokeWidth={stroke ? 1.4 : 0}
      // Top edge stays put, like a jaw dropping.
      style={{ transformOrigin: "50% 0%" }}
      initial={{ scaleY: 0.2 }}
      animate={{ scaleY: synced ? [0.2, 1, 0.55, 0.2] : [0.2, 1, 0.45, 0.9, 0.2] }}
      transition={synced ? { duration: lip.wordMs / 1000 } : { duration: 0.5, repeat: Infinity }}
    />
  );
}

function Glasses({ ink }: { ink: string }) {
  return (
    <g fill="none" stroke={ink} strokeWidth="2.2" strokeLinecap="round">
      <circle cx="49" cy="53" r="7.5" />
      <circle cx="71" cy="53" r="7.5" />
      <path d="M56.5 52 Q60 50 63.5 52 M41.5 52 L37 50.5 M78.5 52 L83 50.5" />
    </g>
  );
}

/** Flat vector eyes, as in the professional and creative references. */
function SoftEyes({ eyes }: { eyes: string }) {
  return (
    <Blink>
      {[49, 71].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="53" rx="4.6" ry="3.7" fill="#fff" />
          <circle cx={x} cy="53" r="3" fill={eyes} />
          <circle cx={x} cy="53" r="1.5" fill="#111" />
          <circle cx={x + 1} cy="52" r="0.9" fill="#fff" />
          <path d={`M${x - 5} 51.5 Q${x} 47.8 ${x + 5} 51.5`} fill="none" stroke="#2b1d16" strokeWidth="1.4" strokeLinecap="round" />
        </g>
      ))}
    </Blink>
  );
}

/** Manga ink: thick outlines, big glossy eyes, spiky hair, a scholar's haori with gold trim and the red 師 headband. */
function Anime({ look, lip, talk }: Part) {
  const ink = "#000";
  return (
    <g stroke={ink} strokeLinejoin="round">
      <rect width="120" height="120" fill="#fff" stroke="none" />
      {/* speed-line backdrop */}
      <path
        d="M60 60 L0 20 L0 30Z M60 60 L120 18 L120 28Z M60 60 L0 70 L0 78Z M60 60 L120 66 L120 74Z"
        fill="#000"
        opacity=".12"
        stroke="none"
      />
      {/* tied-back hair behind the head */}
      <path d="M78 26 C96 28 106 46 100 76 C96 62 90 50 82 42 Z" fill={look.hair} strokeWidth="2" />
      <path
        d="M34 54 C30 30 42 14 60 14 C78 14 90 30 86 54 L83 70 C82 58 80 50 78 44 L42 44 C40 50 38 58 37 70 Z"
        fill={look.hair}
        strokeWidth="2"
      />
      {/* haori over a white kimono */}
      <path d={BODY} fill={look.outfit} strokeWidth="2.5" />
      <path d="M40 91 L55 124 M80 91 L65 124" stroke="#d4a017" strokeWidth="3.2" fill="none" />
      <path d="M46 90 L60 114 L74 90 L68 90 L60 103 L52 90 Z" fill="#fff" strokeWidth="1.5" />
      <path d={NECK} fill={look.skin} strokeWidth="2" />
      <path d="M51 72 Q60 81 69 72 L69 78 Q60 85 51 78 Z" fill={shade(look.skin, -0.18)} stroke="none" />
      {/* face */}
      <ellipse cx="37" cy="54" rx="3.6" ry="5.5" fill={look.skin} strokeWidth="1.8" />
      <ellipse cx="83" cy="54" rx="3.6" ry="5.5" fill={look.skin} strokeWidth="1.8" />
      <path d="M37 48 C37 28 47 21 60 21 C73 21 83 28 83 48 C83 62 76 75 60 82 C44 75 37 62 37 48 Z" fill={look.skin} strokeWidth="2.5" />
      <Blink>
        {[49, 71].map((x) => (
          <g key={x}>
            <ellipse cx={x} cy="54" rx="4.2" ry="5.6" fill={look.eyes} strokeWidth="1.2" />
            <ellipse cx={x} cy="55" rx="2.1" ry="3" fill="#111" stroke="none" />
            <circle cx={x + 1.6} cy="51.6" r="1.5" fill="#fff" stroke="none" />
            <path d={`M${x - 6} 50.5 Q${x} 45.5 ${x + 6} 50.5`} fill="none" strokeWidth="2.6" strokeLinecap="round" />
          </g>
        ))}
      </Blink>
      <path d="M42 42.5 L54 45 M78 42.5 L66 45" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      <path d="M60 58 L58.6 62.4 L60.8 62.4" strokeWidth="1.2" fill="none" />
      <Mouth
        talk={talk}
        lip={lip}
        cy={70}
        stroke={ink}
        closed={<path d="M55.5 69.5 Q60 72 64.5 69.5" strokeWidth="1.8" fill="none" strokeLinecap="round" />}
      />
      {look.glasses && <Glasses ink={ink} />}
      {/* spiky fringe */}
      <path
        d="M36 47 C36 28 46 17 60 17 C74 17 84 28 84 47 L79 38 L76.5 47 L71 33 L66.5 46 L60 31 L54 46 L49 33 L44 47 L41 38 Z"
        fill={look.hair}
        strokeWidth="2"
      />
      {/* 師 headband */}
      <path d="M36 32 Q60 22 84 32 L84 38.5 Q60 28.5 36 38.5 Z" fill="#c8102e" strokeWidth="1.5" />
      <path d="M83 33 L97 28 L94 37 Z M83 36 L96 44 L90 46.5 Z" fill="#c8102e" strokeWidth="1.5" />
      <text x="60" y="34.4" textAnchor="middle" fontSize="6.5" fontWeight="900" fill="#fff" stroke="none">
        師
      </text>
    </g>
  );
}

/** Clean flat vector: wavy hair, round glasses, a navy kimono-collar jacket. */
function Professional({ look, lip, talk }: Part) {
  const skinShade = shade(look.skin, -0.2);
  return (
    <g>
      <rect width="120" height="120" fill="#e8eef5" />
      <path d={BODY} fill={look.outfit} />
      <path d="M46 90 L60 110 L74 90 L68 89 L60 100 L52 89 Z" fill="#f3e6d0" />
      <path d="M44 91 L63 124 M76 91 L66 108" stroke={shade(look.outfit, -0.3)} strokeWidth="2" fill="none" />
      <path d={NECK} fill={look.skin} />
      <path d="M51 70 Q60 80 69 70 L69 77 Q60 84 51 77 Z" fill={skinShade} />
      <ellipse cx="37.5" cy="54" rx="4" ry="6" fill={look.skin} />
      <ellipse cx="82.5" cy="54" rx="4" ry="6" fill={look.skin} />
      <path d="M37 50 C37 30 47 23 60 23 C73 23 83 30 83 50 C83 68 74 80 60 81 C46 80 37 68 37 50 Z" fill={look.skin} />
      {/* thick brows, soft eyes */}
      <path
        d="M42 44 Q48 40 55 43 L55 45.6 Q48 43 42 46.6 Z M78 44 Q72 40 65 43 L65 45.6 Q72 43 78 46.6 Z"
        fill={shade(look.hair, -0.15)}
      />
      <SoftEyes eyes={look.eyes} />
      <path d="M60 56 Q58 62 60.5 63 Q62 63 62.3 62" stroke={skinShade} strokeWidth="1.4" fill="none" strokeLinecap="round" />
      <Mouth
        talk={talk}
        lip={lip}
        cy={70}
        closed={<path d="M54 68.5 Q60 73 66 68.5" stroke="#a0524a" strokeWidth="1.7" fill="none" strokeLinecap="round" />}
      />
      {look.glasses && <Glasses ink="#1a1a1a" />}
      {/* voluminous wavy hair */}
      <path
        d="M35 52 C30 34 36 18 52 13 C62 7 80 11 85 22 C92 28 91 42 86 52 C84 44 82 38 78 33 C70 38 58 36 50 29 C46 36 40 41 39 52 Z"
        fill={look.hair}
      />
      <path d="M50 16 C57 8 72 9 75 17 C67 13 58 14 50 16 Z M38 30 C40 22 46 18 50 18 C45 22 42 26 38 30 Z" fill={shade(look.hair, 0.18)} />
    </g>
  );
}

/** Bold and playful: messy hair, freckles, an orange hoodie on a gradient. */
function Creative({ look, lip, talk, bg }: Part) {
  const skinShade = shade(look.skin, -0.2);
  return (
    <g>
      <motion.rect
        width="120"
        height="120"
        fill={bg}
        style={{ transformOrigin: "50% 50%" }}
        animate={{ scale: talk ? [1, 1.08, 1] : 1 }}
        transition={talk ? { duration: 0.6, repeat: Infinity } : { duration: 0.2 }}
      />
      <path d={BODY} fill={look.outfit} />
      {/* hood behind the neck, tee, drawstrings */}
      <path d="M38 92 C42 80 78 80 82 92 L76 97 C70 89 50 89 44 97 Z" fill={shade(look.outfit, -0.18)} />
      <path d="M48 92 L60 107 L72 92 Z" fill="#3e8a9a" />
      <path d="M52 97 L51 114 M68 97 L69 114" stroke="#f4f4f4" strokeWidth="1.8" strokeLinecap="round" />
      <path d={NECK} fill={look.skin} />
      <path d="M51 70 Q60 80 69 70 L69 77 Q60 84 51 77 Z" fill={skinShade} />
      <ellipse cx="37.5" cy="54" rx="4" ry="6" fill={look.skin} />
      <ellipse cx="82.5" cy="54" rx="4" ry="6" fill={look.skin} />
      <path d="M37 50 C37 30 47 23 60 23 C73 23 83 30 83 50 C83 68 74 80 60 81 C46 80 37 68 37 50 Z" fill={look.skin} />
      <path d="M42 45 Q48 41 55 44 L55 46.2 Q48 44 42 47.4 Z M78 45 Q72 41 65 44 L65 46.2 Q72 44 78 47.4 Z" fill={shade(look.hair, 0.1)} />
      <SoftEyes eyes={look.eyes} />
      <g fill={shade(look.skin, -0.28)}>
        {[
          [44, 61],
          [47, 63],
          [50, 61],
          [70, 61],
          [73, 63],
          [76, 61],
        ].map(([x, y]) => (
          <circle key={`${x}${y}`} cx={x} cy={y} r="0.8" />
        ))}
      </g>
      <path d="M60 56 Q58.5 61 60.5 62.5" stroke={skinShade} strokeWidth="1.4" fill="none" strokeLinecap="round" />
      <Mouth
        talk={talk}
        lip={lip}
        cy={70}
        closed={<path d="M55 69.5 Q60 71.8 65 69.5" stroke="#a0524a" strokeWidth="1.7" fill="none" strokeLinecap="round" />}
      />
      {look.glasses && <Glasses ink="#1a1a1a" />}
      {/* messy hair */}
      <path
        d="M34 54 C28 36 36 16 56 13 C72 10 88 20 88 38 C88 46 86 52 85 56 C82 46 80 40 76 35 C74 42 68 44 62 39 C60 46 52 46 48 39 C46 46 42 48 38 44 C37 48 36 52 34 54 Z M49 15 C47 7 57 5 62 12 Z M65 13 C69 7 79 8 81 16 Z"
        fill={look.hair}
      />
    </g>
  );
}

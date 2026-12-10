"use client";

import { motion, useReducedMotion } from "motion/react";

import type { AvatarStyle } from "@/components/voice";

/** Sensei's face in each style. The mouth/bars/blob move while `speaking`. Click to replay. */
export function Avatar({ variant, speaking, onClick }: { variant: AvatarStyle; speaking: boolean; onClick?: () => void }) {
  const reduce = useReducedMotion();
  const talk = speaking && !reduce;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={speaking ? "Sensei is speaking" : "Hear Sensei"}
      title="Hear it again"
      className="size-14 shrink-0 cursor-pointer"
    >
      {variant === "anime" && <Anime talk={talk} />}
      {variant === "professional" && <Professional talk={talk} />}
      {variant === "creative" && <Creative talk={talk} />}
    </button>
  );
}

function Anime({ talk }: { talk: boolean }) {
  return (
    <svg viewBox="0 0 100 100" className="size-full">
      <circle cx="50" cy="50" r="47" fill="#fff" stroke="#000" strokeWidth="4" />
      {/* spiky hair behind the face */}
      <path d="M14 58 L10 30 L24 38 L22 14 L38 28 L46 6 L56 26 L72 10 L72 32 L90 26 L84 56 Z" fill="#111" />
      <ellipse cx="50" cy="60" rx="27" ry="29" fill="#ffe2c6" stroke="#000" strokeWidth="2.5" />
      {/* fringe + red headband */}
      <path d="M23 50 L30 34 L36 46 L44 30 L50 44 L58 30 L64 46 L70 34 L77 50 L76 38 Q50 22 24 38 Z" fill="#111" />
      <rect x="22" y="37" width="56" height="7" fill="#c8102e" stroke="#000" strokeWidth="2" />
      <text x="50" y="43.5" textAnchor="middle" fontSize="6" fontWeight="900" fill="#fff">師</text>
      {/* eyes blink every few seconds */}
      <motion.g
        style={{ transformOrigin: "50px 60px" }}
        animate={{ scaleY: [1, 1, 0.1, 1] }}
        transition={{ duration: 4, times: [0, 0.92, 0.96, 1], repeat: Infinity }}
      >
        <ellipse cx="39" cy="60" rx="5" ry="7" fill="#111" />
        <ellipse cx="61" cy="60" rx="5" ry="7" fill="#111" />
        <circle cx="40.5" cy="57.5" r="2" fill="#fff" />
        <circle cx="62.5" cy="57.5" r="2" fill="#fff" />
      </motion.g>
      <path d="M31 50 L45 52 M69 50 L55 52" stroke="#111" strokeWidth="2.5" strokeLinecap="round" />
      <motion.ellipse
        cx="50"
        cy="76"
        rx="5"
        ry="4"
        fill="#7a1022"
        stroke="#000"
        strokeWidth="1.5"
        style={{ transformOrigin: "50px 76px" }}
        animate={{ scaleY: talk ? [0.2, 1, 0.4, 0.9, 0.2] : 0.2 }}
        transition={talk ? { duration: 0.5, repeat: Infinity } : { duration: 0.15 }}
      />
    </svg>
  );
}

function Professional({ talk }: { talk: boolean }) {
  return (
    <div className="relative grid size-full place-items-center rounded-full bg-gradient-to-br from-slate-700 to-slate-900 text-white ring-2 ring-slate-300">
      {talk ? (
        <div className="flex h-5 items-end gap-[3px]">
          {[0, 0.15, 0.3, 0.1].map((d, i) => (
            <motion.span
              key={i}
              className="w-[3px] rounded bg-white"
              animate={{ height: ["20%", "100%", "35%", "80%", "20%"] }}
              transition={{ duration: 0.7, delay: d, repeat: Infinity }}
            />
          ))}
        </div>
      ) : (
        <span className="text-lg font-semibold tracking-tight">S</span>
      )}
    </div>
  );
}

function Creative({ talk }: { talk: boolean }) {
  return (
    <motion.div
      className="size-full bg-[conic-gradient(from_90deg,#ff3cac,#784ba0,#2b86c5,#00f5a0,#ff3cac)] shadow-[0_0_18px_rgba(255,60,172,.5)]"
      animate={{
        borderRadius: ["42% 58% 63% 37%", "60% 40% 35% 65%", "38% 62% 55% 45%", "42% 58% 63% 37%"],
        rotate: [0, 120, 240, 360],
        scale: talk ? [1, 1.12, 0.96, 1.08, 1] : 1,
      }}
      transition={{
        borderRadius: { duration: 6, repeat: Infinity },
        rotate: { duration: 12, repeat: Infinity, ease: "linear" },
        scale: talk ? { duration: 0.6, repeat: Infinity } : { duration: 0.2 },
      }}
    />
  );
}

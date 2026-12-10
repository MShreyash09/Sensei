"use client";

import { useId, type ReactNode } from "react";
import { motion, useReducedMotion, type Variants } from "motion/react";

export interface KanjiStampProps {
  /** Text on the seal. Four characters wrap into a 2×2 block, like a real hanko. */
  kanji: string;
  /** Title revealed beside the seal, such as an episode title. */
  children?: ReactNode;
  /** Small line above the title, such as "第一話 · Episode 1". */
  label?: ReactNode;
  /** Ink colour. */
  color?: string;
  /** Final tilt of the seal in degrees. */
  rotate?: number;
  /** Stamp on mount, or when scrolled into view. */
  trigger?: "mount" | "inView";
  /** Delay before stamping, in seconds. */
  delay?: number;
  className?: string;
}

/** An episode-title card: a red hanko seal thuds onto the page, then the title wipes in beside it. */
export function KanjiStamp({
  kanji,
  children,
  label,
  color = "#d62828",
  rotate = -8,
  trigger = "inView",
  delay = 0,
  className = "",
}: KanjiStampProps) {
  const reduce = useReducedMotion();
  const id = `ink-${useId().replace(/:/g, "")}`;

  const seal: Variants = {
    hidden: { scale: 2.6, opacity: 0, rotate: rotate - 14 },
    shown: {
      scale: [2.6, 0.9, 1],
      opacity: [0, 1, 1],
      rotate,
      transition: { delay, duration: 0.45, times: [0, 0.6, 1], ease: [0.2, 0, 0, 1] },
    },
  };
  // A small jolt on impact, as if the table was hit.
  const thud: Variants = {
    hidden: { x: 0 },
    shown: { x: [0, -3, 3, -2, 0], transition: { delay: delay + 0.27, duration: 0.2 } },
  };
  const wipe: Variants = {
    hidden: { clipPath: "inset(0 100% 0 0)" },
    shown: { clipPath: "inset(0 0% 0 0)", transition: { delay: delay + 0.4, duration: 0.6, ease: [0.65, 0, 0.35, 1] } },
  };

  const play = trigger === "inView" ? { whileInView: "shown", viewport: { once: true, amount: 0.6 } } : { animate: "shown" };

  return (
    <motion.div className={`inline-flex items-center gap-5 ${className}`} variants={thud} initial={reduce ? false : "hidden"} {...play}>
      {/* Rough edges and speckled ink, like a rubber stamp */}
      <svg aria-hidden width="0" height="0" className="absolute">
        <filter id={id}>
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" result="grain" />
          <feDisplacementMap in="SourceGraphic" in2="grain" scale="3" result="rough" />
          <feTurbulence type="fractalNoise" baseFrequency="1.4" seed="8" result="speck" />
          <feColorMatrix in="speck" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  3.2 0 0 0 -0.55" result="mask" />
          <feComposite in="rough" in2="mask" operator="in" />
        </filter>
      </svg>

      <motion.span
        variants={seal}
        className="grid shrink-0 place-items-center rounded-md border-[3px] p-1.5 font-extrabold leading-none [writing-mode:vertical-rl]"
        style={{
          color,
          borderColor: color,
          outline: `1.5px solid ${color}`,
          outlineOffset: 3,
          filter: `url(#${id})`,
          fontFamily: "'Shippori Mincho', 'Noto Serif JP', serif",
          fontSize: kanji.length > 2 ? "1.6rem" : "2.4rem",
          maxHeight: kanji.length > 3 ? "2.2em" : undefined,
        }}
      >
        {kanji}
      </motion.span>

      {(label || children) && (
        <motion.div variants={wipe} className="min-w-0">
          {label && <p className="font-mono text-xs uppercase tracking-[0.3em] opacity-60">{label}</p>}
          {children && <p className="mt-1 text-2xl font-extrabold leading-tight sm:text-3xl">{children}</p>}
        </motion.div>
      )}
    </motion.div>
  );
}

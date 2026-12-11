"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";

const tone = "radial-gradient(#fff 1px, transparent 1.4px) 0 0 / 5px 5px, #000";
const speedLines =
  "repeating-conic-gradient(from 0deg at 50% 50%, #000 0deg 1.5deg, transparent 1.5deg 9deg)";
// A jagged comic starburst, drawn once.
const BURST = Array.from({ length: 24 }, (_, i) => {
  const a = (i / 24) * Math.PI * 2;
  const r = i % 2 ? 30 : 50;
  return `${50 + r * Math.cos(a)},${50 + r * Math.sin(a)}`;
}).join(" ");

/**
 * A manga hold-to-ask button: a black-inked label on paper with a hard offset shadow. Holding fills it with
 * screentone ink from the left while speed lines gather; when full, a starburst pops with a shout and it fires.
 * Keyboard: hold Space or Enter.
 */
export function InkButton({
  onCharge,
  holdMs = 700,
  cry = "GO!",
  children,
}: {
  onCharge: () => void;
  holdMs?: number;
  cry?: string;
  children: ReactNode;
}) {
  const reduce = useReducedMotion();
  const hint = useId();
  const charge = useMotionValue(0);
  const shake = useMotionValue(0);
  const holding = useRef(false);
  const raf = useRef(0);
  const last = useRef(0);
  const cb = useRef(onCharge);
  useEffect(() => {
    cb.current = onCharge;
  });
  const [pops, setPops] = useState(0);
  const lines = useTransform(charge, (c) => c * 0.9);
  const linesScale = useTransform(charge, (c) => 1.3 - c * 0.3);

  // Charges while held, drains twice as fast when let go.
  const tick = (now: number) => {
    const dt = Math.min(now - last.current, 50);
    last.current = now;
    let c = charge.get() + (holding.current ? dt / holdMs : -dt / (holdMs / 2));
    if (c >= 1) {
      c = 0;
      holding.current = false; // release and press again to ask again
      setPops((p) => p + 1);
      cb.current();
    }
    c = Math.max(0, c);
    charge.set(c);
    shake.set(!reduce && c > 0.6 ? Math.sin(now / 16) * 2 * c : 0); // a fast jitter near full charge
    raf.current = c > 0 || holding.current ? requestAnimationFrame(tick) : 0;
  };
  const start = () => {
    holding.current = true;
    if (!raf.current) {
      last.current = performance.now();
      raf.current = requestAnimationFrame(tick);
    }
  };
  const stop = () => {
    holding.current = false;
  };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  return (
    <motion.span className="relative inline-grid" style={{ x: shake }}>
      {/* Speed lines gather around the button as it charges */}
      <motion.span
        aria-hidden
        className="pointer-events-none absolute -inset-x-8 -inset-y-6"
        style={{
          opacity: lines,
          scale: linesScale,
          background: speedLines,
          maskImage: "radial-gradient(ellipse at center, transparent 38%, #000 70%, transparent 100%)",
          WebkitMaskImage: "radial-gradient(ellipse at center, transparent 38%, #000 70%, transparent 100%)",
        }}
      />

      {/* Release: a starburst and the shout */}
      <AnimatePresence>
        {pops > 0 && (
          <motion.span key={pops} aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center">
            <motion.svg
              viewBox="0 0 100 100"
              className="absolute size-40 overflow-visible"
              initial={{ scale: 0.3, opacity: 1, rotate: -10 }}
              animate={{ scale: 1.25, opacity: 0, rotate: 8 }}
              transition={{ duration: reduce ? 0.01 : 0.55, ease: "easeOut" }}
            >
              <polygon points={BURST} fill="#ffe14d" stroke="#000" strokeWidth="3" strokeLinejoin="round" />
            </motion.svg>
            <motion.span
              className="absolute bottom-full mb-1 whitespace-nowrap font-black italic text-white"
              style={{ fontSize: 28, WebkitTextStroke: "2.5px #000", paintOrder: "stroke fill", textShadow: "3px 3px 0 #000" }}
              initial={{ opacity: 0, scale: 1.8, y: 8 }}
              animate={{ opacity: [0, 1, 1, 0], scale: 1, y: -6 }}
              transition={{ duration: reduce ? 0.01 : 0.9, times: [0, 0.15, 0.7, 1] }}
            >
              {cry}
            </motion.span>
          </motion.span>
        )}
      </AnimatePresence>

      <button
        type="button"
        aria-describedby={hint}
        title="Hold to ask"
        className="group relative isolate touch-none select-none overflow-hidden border-[3px] border-black bg-white px-5 py-2.5 text-sm font-black uppercase tracking-wide shadow-[4px_4px_0_#000] transition-[transform,box-shadow] duration-100 hover:-translate-x-px hover:-translate-y-px hover:shadow-[6px_6px_0_#000] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#ff3d7f] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[2px_2px_0_#000]"
        onPointerDown={(e) => {
          start();
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerUp={stop}
        onPointerCancel={stop}
        onLostPointerCapture={stop}
        onBlur={stop}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if ((e.key === " " || e.key === "Enter") && !e.repeat) {
            e.preventDefault();
            start();
          }
        }}
        onKeyUp={(e) => (e.key === " " || e.key === "Enter") && stop()}
      >
        {/* Screentone ink fills from the left while held */}
        <motion.span aria-hidden className="absolute inset-0 origin-left" style={{ background: tone, scaleX: charge }} />
        {/* Difference blending keeps the label readable: black on paper, white on ink */}
        <span className="relative flex items-center gap-2 text-white mix-blend-difference">
          {children}
          <span aria-hidden className="text-base leading-none transition-transform group-hover:translate-x-0.5">
            ➜
          </span>
        </span>
        <span id={hint} className="sr-only">
          Press and hold to ask.
        </span>
      </button>
    </motion.span>
  );
}
